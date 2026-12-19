import { NextRequest, NextResponse } from "next/server";
import { getCatalogSummary } from "@/lib/catalog";
import { SUBJECT_MAP } from "@/lib/subjects";

export const dynamic = "force-dynamic";

const PEARSON_DISCOVERY_URL =
  "https://qualifications.pearson.com/en/qualifications/edexcel-international-advanced-levels/mathematics-2018.coursematerials.html";

interface LivePaperPreview {
  title: string;
  unitCode: string;
  examSeries: string;
  docType: string;
  sizeText: string;
  sourceUrl: string;
}

interface AlgoliaConfig {
  appId: string;
  apiKey: string;
  indexName: string;
}

interface AlgoliaHit {
  title?: string;
  url?: string;
  size?: string;
  gating?: boolean;
  category?: string[];
}

async function discoverConfig(): Promise<AlgoliaConfig> {
  const res = await fetch(PEARSON_DISCOVERY_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) throw new Error(`Pearson discovery returned HTTP ${res.status}`);
  const html = await res.text();
  const appId = html.match(/value="([^"]+)"\s+class="algoliaAppId"/)?.[1];
  const apiKey = html.match(/value="([^"]+)"\s+class="algoliaAPIKey"/)?.[1];
  const indexName = html.match(/value="([^"]+)"\s+class="algoliaIndexName"/)?.[1];
  if (!appId || !apiKey || !indexName) {
    throw new Error("Could not extract Pearson public search configuration");
  }
  return { appId, apiKey, indexName };
}

/**
 * Live check against Pearson's official public catalog for newly unlocked
 * `/content/dam/pdf/` papers in the target subject (strictly public-only).
 */
export async function GET(request: NextRequest) {
  const subjectSlug = request.nextUrl.searchParams.get("subject") || "mathematics";
  const subjectMeta = SUBJECT_MAP[subjectSlug] ?? SUBJECT_MAP.mathematics;
  const summary = getCatalogSummary();
  const localStat = summary.subjects.find((s) => s.slug === subjectMeta.slug);

  try {
    const cfg = await discoverConfig();
    const filter = [
      'category:"Pearson-UK:Qualification-Family/International-Advanced-Level"',
      'category:"Pearson-UK:Category/Exam-materials"',
      `category:"Pearson-UK:Qualification-Subject/${subjectMeta.pearsonSubject}"`,
    ].join(" AND ");

    // Probe available exam series facets first
    const facetRes = await fetch(
      `https://${cfg.appId}-dsn.algolia.net/1/indexes/${encodeURIComponent(cfg.indexName)}/query`,
      {
        method: "POST",
        headers: {
          "X-Algolia-Application-Id": cfg.appId,
          "X-Algolia-API-Key": cfg.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: "",
          filters: filter,
          hitsPerPage: 0,
          facets: ["category"],
          maxValuesPerFacet: 120,
        }),
      }
    );
    if (!facetRes.ok) {
      throw new Error(`Pearson catalog query failed: HTTP ${facetRes.status}`);
    }
    const facetData = (await facetRes.json()) as {
      facets?: { category?: Record<string, number> };
    };
    const catCounts = facetData.facets?.category ?? {};

    // Parse all official exam series and sort newest-first
    const monthRank: Record<string, number> = {
      January: 1,
      June: 6,
      May: 6,
      October: 10,
      November: 10,
    };
    const seriesList = Object.keys(catCounts)
      .filter((k) => k.startsWith("Pearson-UK:Exam-Series/"))
      .map((k) => {
        const raw = k.replace("Pearson-UK:Exam-Series/", "");
        const m = raw.match(/(January|June|May|October|November)[-\s]*(20\d{2})/i);
        if (!m) return null;
        return {
          facet: k,
          label: raw.replace("-", " "),
          year: Number(m[2]),
          monthOrder: monthRank[m[1]] ?? 6,
          totalIndexed: catCounts[k] ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => (b.year !== a.year ? b.year - a.year : b.monthOrder - a.monthOrder));

    // Inspect the 4 most recent series to see which ones are publicly unlocked vs locked by Pearson
    const latestSeriesStatus: {
      label: string;
      year: number;
      publicUnlockedCount: number;
      lockedCount: number;
      samplePublicPapers: LivePaperPreview[];
    }[] = [];

    for (const s of seriesList.slice(0, 4)) {
      const seriesRes = await fetch(
        `https://${cfg.appId}-dsn.algolia.net/1/indexes/${encodeURIComponent(cfg.indexName)}/query`,
        {
          method: "POST",
          headers: {
            "X-Algolia-Application-Id": cfg.appId,
            "X-Algolia-API-Key": cfg.apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: "",
            filters: `${filter} AND category:"${s.facet}"`,
            hitsPerPage: 100,
            attributesToRetrieve: ["title", "url", "size", "gating", "category"],
          }),
        }
      );
      if (!seriesRes.ok) continue;
      const sData = (await seriesRes.json()) as { hits: AlgoliaHit[] };
      let publicUnlockedCount = 0;
      let lockedCount = 0;
      const samplePublicPapers: LivePaperPreview[] = [];

      for (const h of sData.hits) {
        const url = h.url || "";
        if (url.startsWith("/content/dam/pdf/") && !h.gating && url.toLowerCase().endsWith(".pdf")) {
          publicUnlockedCount++;
          if (samplePublicPapers.length < 6) {
            const codeMatch = (h.title || "").match(/\(([A-Z0-9]{4,6})\)/i);
            const docFacet = (h.category || []).find((c) => c.startsWith("Pearson-UK:Document-Type/"));
            samplePublicPapers.push({
              title: h.title || "Untitled",
              unitCode: codeMatch?.[1]?.toUpperCase() || "IAL",
              examSeries: s.label,
              docType: docFacet ? docFacet.replace("Pearson-UK:Document-Type/", "") : "PDF",
              sizeText: h.size || "",
              sourceUrl: `https://qualifications.pearson.com${url}`,
            });
          }
        } else if (url.startsWith("/content/dam/secure/") || h.gating) {
          lockedCount++;
        }
      }

      latestSeriesStatus.push({
        label: s.label,
        year: s.year,
        publicUnlockedCount,
        lockedCount,
        samplePublicPapers,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        checkedAt: new Date().toISOString(),
        subject: {
          slug: subjectMeta.slug,
          nameZh: subjectMeta.nameZh,
          nameEn: subjectMeta.nameEn,
        },
        localLatest: localStat
          ? `${localStat.latestMonth ?? ""} ${localStat.latestYear ?? ""}`.trim()
          : null,
        officialSeries: latestSeriesStatus,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=900",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: "暂时无法实时连接培生官网公开索引，请稍后重试或使用站外检索直达链接。",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}
