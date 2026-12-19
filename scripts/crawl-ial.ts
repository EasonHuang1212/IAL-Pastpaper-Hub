/**
 * Pearson Edexcel IAL Public Catalog Indexer
 *
 * Fetches ONLY publicly available, unlocked PDFs (`/content/dam/pdf/...`) from
 * Pearson's public qualifications catalog. Locked/teacher-only resources
 * (`/content/dam/secure/...` or gated assets) are strictly excluded.
 *
 * Usage:
 *   npm run crawl                  # Index the 11 core popular IAL subjects
 *   npm run crawl -- --subjects=mathematics,physics
 */

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { SUBJECTS, getUnitMeta } from "../src/lib/subjects";
import type { CatalogIndex, DocType, ExamMonth, PaperAsset, SubjectMeta, SubjectStats } from "../src/lib/types";

const PEARSON_DISCOVERY_URL =
  "https://qualifications.pearson.com/en/qualifications/edexcel-international-advanced-levels/mathematics-2018.coursematerials.html";

const DOC_TYPE_MAP: Record<string, DocType> = {
  "Question-paper": "QP",
  "Mark-scheme": "MS",
  "Examiner-report": "ER",
  Booklet: "OTHER",
  "Resource-booklet": "OTHER",
  "Pre-release-material": "OTHER",
  "Specimen-paper-and-mark-scheme": "OTHER",
  "Sample-assessment-material": "OTHER",
};

const TARGET_DOC_TYPE_FACETS = [
  "Question-paper",
  "Mark-scheme",
  "Examiner-report",
  "Booklet",
  "Resource-booklet",
];

interface AlgoliaHit {
  objectID: string;
  title?: string;
  description?: string;
  url?: string;
  size?: string;
  extension?: string;
  gating?: boolean;
  category?: string[];
}

interface AlgoliaConfig {
  appId: string;
  apiKey: string;
  indexName: string;
}

async function discoverPublicSearchConfig(): Promise<AlgoliaConfig> {
  const res = await fetch(PEARSON_DISCOVERY_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Pearson discovery page: HTTP ${res.status}`);
  }
  const html = await res.text();
  const appId = html.match(/value="([^"]+)"\s+class="algoliaAppId"/)?.[1];
  const apiKey = html.match(/value="([^"]+)"\s+class="algoliaAPIKey"/)?.[1];
  const indexName = html.match(/value="([^"]+)"\s+class="algoliaIndexName"/)?.[1];

  if (!appId || !apiKey || !indexName) {
    throw new Error("Could not extract public Pearson search configuration from course materials page.");
  }
  return { appId, apiKey, indexName };
}

async function queryAlgolia(
  cfg: AlgoliaConfig,
  params: Record<string, unknown>
): Promise<{ hits: AlgoliaHit[]; nbHits: number; nbPages: number; facets?: Record<string, Record<string, number>> }> {
  const res = await fetch(
    `https://${cfg.appId}-dsn.algolia.net/1/indexes/${encodeURIComponent(cfg.indexName)}/query`,
    {
      method: "POST",
      headers: {
        "X-Algolia-Application-Id": cfg.appId,
        "X-Algolia-API-Key": cfg.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    }
  );
  if (!res.ok) {
    throw new Error(`Pearson search API returned HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function fetchAllHitsForFilter(cfg: AlgoliaConfig, filterStr: string): Promise<AlgoliaHit[]> {
  const first = await queryAlgolia(cfg, {
    query: "",
    filters: filterStr,
    hitsPerPage: 200,
    page: 0,
    attributesToRetrieve: [
      "objectID",
      "title",
      "description",
      "url",
      "size",
      "extension",
      "gating",
      "category",
    ],
  });

  const hits: AlgoliaHit[] = [...first.hits];
  const maxPages = Math.min(first.nbPages, 5); // Algolia standard query window is 1000 hits
  for (let page = 1; page < maxPages; page++) {
    const next = await queryAlgolia(cfg, {
      query: "",
      filters: filterStr,
      hitsPerPage: 200,
      page,
      attributesToRetrieve: [
        "objectID",
        "title",
        "description",
        "url",
        "size",
        "extension",
        "gating",
        "category",
      ],
    });
    hits.push(...next.hits);
  }
  return hits;
}

function parseExamSeries(categories: string[], title: string, url: string): { year: number; month: ExamMonth; monthOrder: 1 | 6 | 10 } | null {
  // 1. Official Pearson Exam-Series facet (most reliable)
  const seriesFacet = categories.find((c) => c.startsWith("Pearson-UK:Exam-Series/"));
  if (seriesFacet) {
    const raw = seriesFacet.replace("Pearson-UK:Exam-Series/", "");
    const m = raw.match(/(January|Jan|May-June|May|June|Jun|October|Oct|November|Nov)[\s_-]*(\d{4})/i);
    if (m) {
      const monthStr = m[1].toLowerCase();
      const year = Number(m[2]);
      if (monthStr.startsWith("jan")) return { year, month: "January", monthOrder: 1 };
      if (monthStr.startsWith("oct") || monthStr.startsWith("nov")) return { year, month: "October", monthOrder: 10 };
      return { year, month: "June", monthOrder: 6 };
    }
  }

  // 2. Fallback: Title pattern e.g. "June 2024", "January 2023", "October 2022"
  const titleMatch = title.match(/\b(January|June|May|October|November)\s+(20\d{2})\b/i);
  if (titleMatch) {
    const monthStr = titleMatch[1].toLowerCase();
    const year = Number(titleMatch[2]);
    if (monthStr.startsWith("jan")) return { year, month: "January", monthOrder: 1 };
    if (monthStr.startsWith("oct") || monthStr.startsWith("nov")) return { year, month: "October", monthOrder: 10 };
    return { year, month: "June", monthOrder: 6 };
  }

  // 3. Fallback: Filename date stamp e.g. 20231013
  const fileMatch = url.match(/(20\d{2})(0[1-9]|1[0-2])\d{2}\.pdf$/i);
  if (fileMatch) {
    const year = Number(fileMatch[1]);
    const mm = Number(fileMatch[2]);
    if (mm <= 3) return { year, month: "January", monthOrder: 1 };
    if (mm >= 9) return { year, month: "October", monthOrder: 10 };
    return { year, month: "June", monthOrder: 6 };
  }

  return null;
}

function parseDocType(categories: string[], url: string, title: string): DocType {
  for (const cat of categories) {
    if (cat.startsWith("Pearson-UK:Document-Type/")) {
      const key = cat.replace("Pearson-UK:Document-Type/", "");
      if (DOC_TYPE_MAP[key]) return DOC_TYPE_MAP[key];
    }
  }
  const lower = `${title} ${url}`.toLowerCase();
  if (lower.includes("_que_") || lower.includes("-que-") || lower.includes("question paper")) return "QP";
  if (lower.includes("_rms_") || lower.includes("-rms-") || lower.includes("_msc_") || lower.includes("mark scheme")) return "MS";
  if (lower.includes("_pef_") || lower.includes("-pef-") || lower.includes("examiner report")) return "ER";
  return "OTHER";
}

function parseSpecYear(categories: string[], url: string, fallbackYear: number): number {
  const acc = categories.find((c) => c.startsWith("Pearson-UK:Accreditation-From-date/"));
  if (acc) {
    const n = Number(acc.replace("Pearson-UK:Accreditation-From-date/", ""));
    if (Number.isFinite(n) && n >= 2000 && n <= 2030) return n;
  }
  const urlMatch = url.match(/\/(20\d{2})\/Exam-materials\//i);
  if (urlMatch) return Number(urlMatch[1]);
  return fallbackYear;
}

function parseUnitAndVariant(
  subjectSlug: string,
  title: string,
  description: string,
  url: string,
  categories: string[]
): { unitCode: string; variant: string; unitLabel: string } {
  const basename = path.posix.basename(url, ".pdf").toLowerCase();

  // Pattern 1: Standard IAL filename e.g. wma11-01-que-20250509 or whi01-1a-rms-20231019 or wph14-01a-que
  const fileMatch = basename.match(
    /^([a-z0-9]{4,6})[_-]([0-9a-z]{1,4})(?:[_-](?:que|rms|msc|pef|ins|src|dat|bk|er|ms|qp))/i
  );

  // Pattern 2: Parenthesized code in title e.g. "Unit 1 (WMA11)" or "Unit 1A (WHI01)" or "(6679)"
  const titleCodeMatch = title.match(/\(([A-Z]{2,3}\d{2}[A-Z]?|\d{4}[A-Z]?|6[A-Z]{2}\d{2})\)/i);
  const descCodeMatch = description.match(/\b([A-Z]{3}\d{2}[A-Z]?)\b/);

  let unitCode = (fileMatch?.[1] || titleCodeMatch?.[1] || descCodeMatch?.[1] || "").toUpperCase();
  let variant = (fileMatch?.[2] || "01").toUpperCase();

  // Normalize History/English option codes like WHI01A -> unitCode=WHI01, variant=1A
  const optSuffix = unitCode.match(/^(W[A-Z]{2}\d{2})([A-Z])$/);
  if (optSuffix) {
    unitCode = optSuffix[1];
    if (variant === "01") variant = `1${optSuffix[2]}`;
  }

  // Extract Paper/Option letter from title if variant is generic "01" (e.g., "Unit 1A (WHI01)" or "Paper 1B")
  if (variant === "01") {
    const paperOpt = title.match(/(?:Unit|Paper|Option)\s+(\d[A-Z])\b/i);
    if (paperOpt) {
      variant = paperOpt[1].toUpperCase();
    }
  }

  if (!unitCode) {
    const unitFacet = categories.find((c) => c.startsWith("Pearson-UK:Unit/"));
    unitCode = unitFacet
      ? unitFacet.replace("Pearson-UK:Unit/", "").replace(/[^A-Za-z0-9]/g, "").toUpperCase()
      : "GENERAL";
  }

  // Friendly unit label
  const known = getUnitMeta(subjectSlug, unitCode);
  let unitLabel = known?.nameEn || "";
  if (!unitLabel) {
    if (description && description.length > 3 && !/^unit\s*\d+$/i.test(description.trim())) {
      unitLabel = description.trim();
    } else {
      // Strip "Question paper - " and " - June 2024"
      unitLabel = title
        .replace(/^(Question paper|Mark scheme|Examiner report|Booklet|Resource booklet)\s*[-–:]\s*/i, "")
        .replace(/\s*[-–]\s*(January|June|May|October|November)\s+20\d{2}.*$/i, "")
        .trim();
    }
  }

  return { unitCode, variant, unitLabel: unitLabel || unitCode };
}

function makeShortId(sourcePath: string): string {
  return crypto.createHash("sha256").update(sourcePath).digest("hex").slice(0, 12);
}

function makeCleanFilename(
  unitCode: string,
  variant: string,
  year: number,
  month: ExamMonth,
  docType: DocType,
  origBasename: string
): string {
  const safeCode = unitCode.replace(/[^A-Za-z0-9-]/g, "");
  const variantPart = variant && variant !== "01" ? `_${variant.replace(/[^A-Za-z0-9]/g, "")}` : "";
  if (docType === "OTHER") {
    const cleanOrig = origBasename.replace(/[^A-Za-z0-9._-]/g, "_");
    return `${safeCode}${variantPart}_${year}_${month}_${cleanOrig}`;
  }
  return `${safeCode}${variantPart}_${year}_${month}_${docType}.pdf`;
}

async function crawlSubject(cfg: AlgoliaConfig, subject: SubjectMeta): Promise<PaperAsset[]> {
  const pearsonNames = subject.pearsonSubjects ?? [subject.pearsonSubject];
  const rawHitsMap = new Map<string, AlgoliaHit>();

  for (const pName of pearsonNames) {
    const subjectFilter = `category:"Pearson-UK:Qualification-Family/International-Advanced-Level" AND category:"Pearson-UK:Category/Exam-materials" AND category:"Pearson-UK:Qualification-Subject/${pName}"`;

    for (const dt of TARGET_DOC_TYPE_FACETS) {
      const baseFilter = `${subjectFilter} AND category:"Pearson-UK:Document-Type/${dt}"`;
      const probe = await queryAlgolia(cfg, {
        query: "",
        filters: baseFilter,
        hitsPerPage: 0,
        facets: ["category"],
        maxValuesPerFacet: 200,
      });

      if (probe.nbHits === 0) continue;

      if (probe.nbHits <= 950) {
        const hits = await fetchAllHitsForFilter(cfg, baseFilter);
        for (const h of hits) {
          if (h.url) rawHitsMap.set(h.url, h);
        }
      } else {
        // Slice by Exam-Series facet so we never hit Algolia's 1000-hit pagination cap
        const catFacets = probe.facets?.category ?? {};
        const seriesFacets = Object.keys(catFacets).filter((k) => k.startsWith("Pearson-UK:Exam-Series/"));
        for (const sf of seriesFacets) {
          const hits = await fetchAllHitsForFilter(cfg, `${baseFilter} AND category:"${sf}"`);
          for (const h of hits) {
            if (h.url) rawHitsMap.set(h.url, h);
          }
        }
      }
    }
  }

  const assets: PaperAsset[] = [];
  const seenPaths = new Set<string>();

  for (const hit of rawHitsMap.values()) {
    const url = hit.url?.trim();
    if (!url) continue;

    // STRICT COMPLIANCE FILTER:
    // Only include publicly accessible PDF files under `/content/dam/pdf/`.
    // Strictly skip locked/teacher-only `/content/dam/secure/` or gated documents.
    if (!url.startsWith("/content/dam/pdf/")) continue;
    if (hit.gating === true) continue;
    if (!url.toLowerCase().endsWith(".pdf")) continue;
    if (seenPaths.has(url)) continue;

    const categories = hit.category ?? [];
    const title = (hit.title ?? "").trim();
    const description = (hit.description ?? "").trim();

    const series = parseExamSeries(categories, title, url);
    if (!series) continue;

    const docType = parseDocType(categories, url, title);
    const specYear = parseSpecYear(categories, url, subject.currentSpecYear);
    const { unitCode, variant, unitLabel } = parseUnitAndVariant(
      subject.slug,
      title,
      description,
      url,
      categories
    );

    const origBasename = path.posix.basename(url);
    const filename = makeCleanFilename(unitCode, variant, series.year, series.month, docType, origBasename);
    const r2Key = `ial/${subject.slug}/${series.year}/${series.month.toLowerCase()}/${origBasename.toLowerCase()}`;

    seenPaths.add(url);
    assets.push({
      id: makeShortId(url),
      subjectSlug: subject.slug,
      specYear,
      unitCode,
      variant,
      unitLabel,
      year: series.year,
      month: series.month,
      monthOrder: series.monthOrder,
      docType,
      title,
      description,
      sizeText: (hit.size ?? "").trim(),
      sourcePath: url,
      r2Key,
      filename,
    });
  }

  // Sort newest year -> latest exam month (Oct > Jun > Jan) -> unitCode -> variant -> QP/MS/ER
  const docRank: Record<DocType, number> = { QP: 0, MS: 1, ER: 2, OTHER: 3 };
  assets.sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    if (b.monthOrder !== a.monthOrder) return b.monthOrder - a.monthOrder;
    if (a.unitCode !== b.unitCode) return a.unitCode.localeCompare(b.unitCode);
    if (a.variant !== b.variant) return a.variant.localeCompare(b.variant);
    return docRank[a.docType] - docRank[b.docType];
  });

  return assets;
}

async function main() {
  const args = process.argv.slice(2);
  const subjectsArg = args.find((a) => a.startsWith("--subjects="))?.split("=")[1];
  const selectedSlugs = subjectsArg
    ? new Set(subjectsArg.split(",").map((s) => s.trim().toLowerCase()))
    : null;

  const targetSubjects = selectedSlugs
    ? SUBJECTS.filter((s) => selectedSlugs.has(s.slug))
    : SUBJECTS;

  console.log(`[crawl] Discovering Pearson public search config...`);
  const cfg = await discoverPublicSearchConfig();
  console.log(`[crawl] Public index ready: ${cfg.indexName} (App: ${cfg.appId})`);

  const allPapers: PaperAsset[] = [];
  const subjectStats: SubjectStats[] = [];

  for (const subject of targetSubjects) {
    process.stdout.write(`[crawl] Indexing ${subject.nameEn} (${subject.nameZh})... `);
    const papers = await crawlSubject(cfg, subject);
    allPapers.push(...papers);

    const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => b - a);
    const months = [...new Set(papers.map((p) => p.month))];
    const units = [...new Set(papers.map((p) => p.unitCode))].sort();
    const qpCount = papers.filter((p) => p.docType === "QP").length;
    const msCount = papers.filter((p) => p.docType === "MS").length;
    const erCount = papers.filter((p) => p.docType === "ER").length;

    subjectStats.push({
      slug: subject.slug,
      totalFiles: papers.length,
      qpCount,
      msCount,
      erCount,
      years,
      months,
      units,
      latestYear: papers[0]?.year ?? null,
      latestMonth: papers[0]?.month ?? null,
    });

    console.log(
      `${papers.length} public PDFs (QP: ${qpCount}, MS: ${msCount}, ER: ${erCount}, latest: ${papers[0]?.month ?? "-"} ${papers[0]?.year ?? "-"})`
    );
  }

  const catalog: CatalogIndex = {
    generatedAt: new Date().toISOString(),
    source: "https://qualifications.pearson.com (public unlocked /content/dam/pdf/ catalog)",
    totalPapers: allPapers.length,
    subjects: subjectStats,
    papers: allPapers,
  };

  const outPath = path.join(process.cwd(), "src", "data", "catalog.json");
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(catalog), "utf8");

  const stat = await fs.stat(outPath);
  console.log(
    `\n[crawl] Done! Indexed ${allPapers.length} public unlocked PDFs across ${targetSubjects.length} subjects.`
  );
  console.log(`[crawl] Catalog saved to ${outPath} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error("[crawl] Fatal error:", err);
  process.exit(1);
});
