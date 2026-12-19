/**
 * IAL Past Paper Batch Downloader & S3/R2/OSS/COS Cloud Storage Sync Tool
 *
 * Modes:
 *   --mode=local  Downloads public PDFs organized cleanly into:
 *                 1) downloads/IAL/<Subject>/<Year>/<Month>/<CleanFilename>.pdf
 *                 2) .cache/papers/<r2Key> (instant cache for local Next.js dev server)
 *
 *   --mode=s3     Uploads PDFs directly to Cloudflare R2 / Aliyun OSS / Tencent COS / MinIO
 *                 via the S3-compatible API. Uses existing local cache if present, or streams
 *                 from Pearson public `/content/dam/pdf/...` URLs and skips already-uploaded keys.
 *
 * Examples:
 *   npm run sync:local -- --subjects=mathematics,physics --years=2025,2024 --types=QP,MS
 *   npm run sync:local -- --spec=current --limit=200
 *   npm run sync:r2 -- --spec=current --types=QP,MS
 */

import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import { SUBJECT_MAP } from "../src/lib/subjects";
import type { CatalogIndex, PaperAsset } from "../src/lib/types";

const PEARSON_ORIGIN = "https://qualifications.pearson.com";

async function loadEnvFile(filePath: string) {
  try {
    const content = await fs.readFile(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore missing env file
  }
}

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.slice(2).find((a) => a.startsWith(prefix))?.slice(prefix.length);
}

async function fileExists(p: string): Promise<boolean> {
  try {
    const st = await fs.stat(p);
    return st.isFile() && st.size > 1000;
  } catch {
    return false;
  }
}

async function fetchPdfBuffer(sourcePath: string, retries = 3): Promise<Buffer> {
  if (!sourcePath.startsWith("/content/dam/pdf/")) {
    throw new Error(`Refusing non-public path: ${sourcePath}`);
  }
  const url = `${PEARSON_ORIGIN}${sourcePath}`;
  let lastErr: unknown;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "application/pdf,*/*",
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${sourcePath}`);
      }
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length < 100 || buf.subarray(0, 4).toString("ascii") !== "%PDF") {
        throw new Error(`Response for ${sourcePath} was not a valid PDF (${buf.length} bytes)`);
      }
      return buf;
    } catch (err) {
      lastErr = err;
      const causeCode = (err as { cause?: { code?: string } })?.cause?.code;
      if (causeCode === "ENOTFOUND" || causeCode === "EAI_AGAIN") {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
      }
    }
  }
  throw lastErr;
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
}

async function main() {
  await loadEnvFile(path.join(process.cwd(), ".env.local"));
  await loadEnvFile(path.join(process.cwd(), ".env"));

  const mode = (getArg("mode") || "local").toLowerCase();
  if (mode !== "local" && mode !== "s3") {
    throw new Error(`Invalid --mode=${mode}. Use --mode=local or --mode=s3.`);
  }

  const subjectsFilter = getArg("subjects")
    ?.split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const yearsFilter = getArg("years")
    ?.split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  const monthsFilter = getArg("months")
    ?.split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const typesFilter = getArg("types")
    ?.split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const specMode = (getArg("spec") || "all").toLowerCase(); // "current" or "all"
  const limit = Number(getArg("limit") || "0");
  const maxGb = Number(getArg("max-gb") || "8.5"); // Hard safety cap below R2's 10 GB free limit
  const maxBucketBytes = maxGb * 1024 * 1024 * 1024;
  const concurrency = Math.max(1, Math.min(12, Number(getArg("concurrency") || "6")));

  const catalogPath = path.join(process.cwd(), "src", "data", "catalog.json");
  const rawCatalog = await fs.readFile(catalogPath, "utf8");
  const catalog = JSON.parse(rawCatalog) as CatalogIndex;

  let targets: PaperAsset[] = catalog.papers;

  if (subjectsFilter?.length) {
    const set = new Set(subjectsFilter);
    targets = targets.filter((p) => set.has(p.subjectSlug));
  }
  if (yearsFilter?.length) {
    const set = new Set(yearsFilter);
    targets = targets.filter((p) => set.has(p.year));
  }
  if (monthsFilter?.length) {
    const set = new Set(monthsFilter);
    targets = targets.filter((p) => set.has(p.month.toLowerCase()));
  }
  if (typesFilter?.length) {
    const set = new Set(typesFilter);
    targets = targets.filter((p) => set.has(p.docType));
  }
  if (specMode === "current") {
    targets = targets.filter((p) => {
      const sub = SUBJECT_MAP[p.subjectSlug];
      return sub ? p.specYear >= sub.currentSpecYear : true;
    });
  }
  if (limit > 0) {
    targets = targets.slice(0, limit);
  }

  console.log(
    `[sync] Mode: ${mode.toUpperCase()} | Matched papers: ${targets.length} | Concurrency: ${concurrency}`
  );
  if (targets.length === 0) {
    console.log("[sync] Nothing to process.");
    return;
  }

  const cacheRoot = path.resolve(process.cwd(), process.env.LOCAL_CACHE_DIR || ".cache/papers");
  const downloadsRoot = path.resolve(process.cwd(), "downloads", "IAL");

  let s3Client: S3Client | null = null;
  let s3Bucket = "";
  let s3Prefix = "";
  let bucketUsedBytes = 0;
  let quotaStopped = false;

  if (mode === "s3") {
    const endpoint = process.env.S3_ENDPOINT;
    const region = process.env.S3_REGION || "auto";
    s3Bucket = process.env.S3_BUCKET || "";
    const accessKeyId = process.env.S3_ACCESS_KEY_ID || "";
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || "";
    s3Prefix = (process.env.S3_KEY_PREFIX || "").replace(/^\/+|\/+$/g, "");

    if (!endpoint || !s3Bucket || !accessKeyId || !secretAccessKey) {
      throw new Error(
        "Missing S3/R2 credentials in .env.local. Required: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY."
      );
    }

    s3Client = new S3Client({
      region,
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: endpoint.includes("r2.cloudflarestorage.com") || endpoint.includes("localhost"),
    });

    // Inspect current bucket size so we NEVER exceed the free-tier safety ceiling (default 8.5 GB)
    let token: string | undefined;
    do {
      const listRes = await s3Client.send(
        new ListObjectsV2Command({ Bucket: s3Bucket, ContinuationToken: token })
      );
      for (const obj of listRes.Contents ?? []) {
        bucketUsedBytes += obj.Size ?? 0;
      }
      token = listRes.IsTruncated ? listRes.NextContinuationToken : undefined;
    } while (token);

    console.log(
      `[sync] Target S3/R2 bucket: ${s3Bucket} | Currently used: ${(bucketUsedBytes / 1048576).toFixed(1)} MB / ${(maxBucketBytes / 1048576).toFixed(0)} MB hard limit`
    );
  }

  let completed = 0;
  let skipped = 0;
  let downloadedBytes = 0;
  let failed = 0;

  await runPool(targets, concurrency, async (paper) => {
    const cacheFile = path.join(cacheRoot, ...paper.r2Key.split("/"));
    const subjectMeta = SUBJECT_MAP[paper.subjectSlug];
    const subjectFolder = subjectMeta ? `${subjectMeta.nameEn.replace(/[\\/:*?"<>|]/g, "")}` : paper.subjectSlug;
    const organizedFile = path.join(
      downloadsRoot,
      subjectFolder,
      String(paper.year),
      paper.month,
      paper.filename
    );

    try {
      if (mode === "local") {
        const hasCache = await fileExists(cacheFile);
        const hasOrganized = await fileExists(organizedFile);
        if (hasCache && hasOrganized) {
          skipped++;
          completed++;
          return;
        }
        const buf = hasCache ? await fs.readFile(cacheFile) : await fetchPdfBuffer(paper.sourcePath);
        if (!hasCache) {
          await fs.mkdir(path.dirname(cacheFile), { recursive: true });
          await fs.writeFile(cacheFile, buf);
          downloadedBytes += buf.length;
        }
        if (!hasOrganized) {
          await fs.mkdir(path.dirname(organizedFile), { recursive: true });
          await fs.writeFile(organizedFile, buf);
        }
        completed++;
      } else if (mode === "s3" && s3Client) {
        if (quotaStopped || bucketUsedBytes >= maxBucketBytes) {
          quotaStopped = true;
          skipped++;
          completed++;
          return;
        }
        const objectKey = s3Prefix ? `${s3Prefix}/${paper.r2Key}` : paper.r2Key;
        // Skip if object already exists in R2 / OSS / COS
        try {
          await s3Client.send(new HeadObjectCommand({ Bucket: s3Bucket, Key: objectKey }));
          skipped++;
          completed++;
          return;
        } catch {
          // Not found -> upload
        }

        const hasCache = await fileExists(cacheFile);
        const buf = hasCache ? await fs.readFile(cacheFile) : await fetchPdfBuffer(paper.sourcePath);
        if (bucketUsedBytes + buf.length > maxBucketBytes) {
          quotaStopped = true;
          console.warn(
            `[sync] Reached ${maxGb} GB free-tier hard storage limit. Stopping further uploads automatically!`
          );
          skipped++;
          completed++;
          return;
        }
        await s3Client.send(
          new PutObjectCommand({
            Bucket: s3Bucket,
            Key: objectKey,
            Body: buf,
            ContentType: "application/pdf",
            ContentDisposition: `inline; filename="${paper.filename}"`,
            CacheControl: "public, max-age=31536000, immutable",
            Metadata: {
              subject: paper.subjectSlug,
              unit: paper.unitCode,
              year: String(paper.year),
              month: paper.month,
              doctype: paper.docType,
            },
          })
        );
        bucketUsedBytes += buf.length;
        downloadedBytes += buf.length;
        completed++;
      }

      if (completed % 25 === 0 || completed === targets.length) {
        const mb = (downloadedBytes / 1024 / 1024).toFixed(1);
        console.log(
          `[sync] Progress: ${completed}/${targets.length} (skipped: ${skipped}, failed: ${failed}, transferred: ${mb} MB)`
        );
      }
    } catch (err) {
      failed++;
      completed++;
      console.error(`[sync] Failed ${paper.filename} (${paper.sourcePath}):`, (err as Error).message);
    }
  });

  const mb = (downloadedBytes / 1024 / 1024).toFixed(2);
  console.log(
    `\n[sync] Finished! Processed: ${targets.length} | Newly synced: ${targets.length - skipped - failed} | Skipped existing: ${skipped} | Failed: ${failed} | Transferred: ${mb} MB`
  );
  if (mode === "local") {
    console.log(`[sync] Organized folders: ${downloadsRoot}`);
    console.log(`[sync] Local Next.js cache: ${cacheRoot}`);
  }
}

main().catch((err) => {
  console.error("[sync] Fatal error:", err);
  process.exit(1);
});
