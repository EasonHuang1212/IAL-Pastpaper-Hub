import { NextRequest, NextResponse } from "next/server";
import { zipSync } from "fflate";
import { findPapersByIdsAsync } from "@/lib/catalog";
import { fetchPaperPdf } from "@/lib/storage";
import { SUBJECT_MAP } from "@/lib/subjects";

export const dynamic = "force-dynamic";

const MAX_BATCH_FILES = 30;
const FETCH_CONCURRENCY = 5;

async function fetchWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  });

  await Promise.all(workers);
  return results;
}

export async function POST(request: NextRequest) {
  let payload: { paperIds?: unknown; zipName?: unknown };
  try {
    payload = (await request.json()) as { paperIds?: unknown; zipName?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  if (!Array.isArray(payload.paperIds) || payload.paperIds.length === 0) {
    return NextResponse.json({ error: "paperIds must be a non-empty array." }, { status: 400 });
  }

  const ids = payload.paperIds
    .filter((v): v is string => typeof v === "string" && v.length > 0)
    .slice(0, MAX_BATCH_FILES);

  const papers = await findPapersByIdsAsync(ids);
  if (papers.length === 0) {
    return NextResponse.json({ error: "No matching papers found." }, { status: 404 });
  }

  const fetched = await fetchWithConcurrency(papers, FETCH_CONCURRENCY, async (paper) => {
    try {
      const result = await fetchPaperPdf(paper);
      return { paper, data: result.data, source: result.source, ok: true as const };
    } catch (err) {
      return {
        paper,
        error: err instanceof Error ? err.message : "Download failed",
        ok: false as const,
      };
    }
  });

  const zipEntries: Record<string, Uint8Array> = {};
  const manifestLines: string[] = [
    "Pearson Edexcel IAL Past Papers Archive",
    `Generated: ${new Date().toISOString()}`,
    `Included files:`,
    "",
  ];
  const failedLines: string[] = [];

  for (const item of fetched) {
    const subMeta = SUBJECT_MAP[item.paper.subjectSlug];
    const subjectFolder = (subMeta?.nameEn || item.paper.subjectSlug).replace(/[\\/:*?"<>|]/g, "");
    const sessionFolder = `${item.paper.year}-${item.paper.month}`;

    if (item.ok) {
      let entryPath = `${subjectFolder}/${sessionFolder}/${item.paper.filename}`;
      // Ensure unique ZIP entry name if duplicate filenames exist
      let suffix = 2;
      while (zipEntries[entryPath]) {
        entryPath = `${subjectFolder}/${sessionFolder}/${item.paper.filename.replace(/\.pdf$/i, "")}_${suffix}.pdf`;
        suffix++;
      }
      zipEntries[entryPath] = item.data;
      manifestLines.push(`- ${entryPath} [${item.source}]`);
    } else {
      failedLines.push(`- ${item.paper.filename}: ${item.error}`);
    }
  }

  if (Object.keys(zipEntries).length === 0) {
    return NextResponse.json(
      { error: "Failed to retrieve any PDF files for this batch.", failed: failedLines },
      { status: 502 }
    );
  }

  if (failedLines.length > 0) {
    manifestLines.push("", "Skipped / Failed files:", ...failedLines);
  }
  zipEntries["README_MANIFEST.txt"] = new TextEncoder().encode(manifestLines.join("\n"));

  // PDFs are already compressed internally -> level 0 (store) is instantaneous and Workers-friendly
  const zipped = zipSync(zipEntries, { level: 0 });
  const zipBody = new ArrayBuffer(zipped.byteLength);
  new Uint8Array(zipBody).set(zipped);

  const rawName = typeof payload.zipName === "string" ? payload.zipName : "Edexcel_IAL_PastPapers";
  const safeZipName =
    rawName
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || "Edexcel_IAL_PastPapers";

  return new NextResponse(zipBody, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${safeZipName}.zip"`,
      "Content-Length": String(zipped.byteLength),
      "Cache-Control": "no-store",
      "X-Included-Files": String(Object.keys(zipEntries).length - 1),
    },
  });
}
