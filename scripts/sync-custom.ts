/**
 * Upload your own authorized local PDF study materials / revision packs to Cloudflare R2 / S3.
 *
 * Strictly validates `%PDF` magic bytes and enforces a per-file size cap (default 25 MB)
 * to keep your Cloudflare R2 Free Tier (10 GB) clean and safe.
 *
 * Usage:
 *   npm run sync:custom -- --dir=./my-materials --prefix=custom/notes
 */

import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB per PDF safety limit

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
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // ignore
  }
}

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.slice(2).find((a) => a.startsWith(prefix))?.slice(prefix.length);
}

async function collectPdfs(dir: string): Promise<string[]> {
  const results: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectPdfs(full)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  await loadEnvFile(path.join(process.cwd(), ".env.local"));
  await loadEnvFile(path.join(process.cwd(), ".env"));

  const dirArg = getArg("dir");
  if (!dirArg) {
    throw new Error("Missing --dir=<folder>. Example: npm run sync:custom -- --dir=./my-notes");
  }
  const sourceDir = path.resolve(process.cwd(), dirArg);
  const prefix = (getArg("prefix") || "custom").replace(/^\/+|\/+$/g, "");

  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION || "auto";
  const bucket = process.env.S3_BUCKET || "";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || "";

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing S3/R2 credentials in .env.local (S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY)."
    );
  }

  const s3 = new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: endpoint.includes("r2.cloudflarestorage.com") || endpoint.includes("localhost"),
  });

  const files = await collectPdfs(sourceDir);
  console.log(`[sync:custom] Found ${files.length} PDF files in ${sourceDir}`);

  let uploaded = 0;
  let skipped = 0;

  for (const file of files) {
    const stat = await fs.stat(file);
    if (stat.size > MAX_FILE_BYTES) {
      console.warn(`[sync:custom] Skipping oversized file (>25 MB): ${file}`);
      skipped++;
      continue;
    }
    const buf = await fs.readFile(file);
    if (buf.length < 100 || buf.subarray(0, 4).toString("ascii") !== "%PDF") {
      console.warn(`[sync:custom] Skipping invalid PDF header: ${file}`);
      skipped++;
      continue;
    }

    const rel = path.relative(sourceDir, file).split(path.sep).join("/");
    const key = `${prefix}/${rel}`;

    try {
      await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      skipped++;
      continue;
    } catch {
      // Not present yet
    }

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buf,
        ContentType: "application/pdf",
        ContentDisposition: `inline; filename="${path.basename(file)}"`,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    uploaded++;
    console.log(`[sync:custom] Uploaded -> ${key} (${(buf.length / 1024).toFixed(1)} KB)`);
  }

  console.log(`[sync:custom] Done! Uploaded: ${uploaded}, Skipped: ${skipped}`);
}

main().catch((err) => {
  console.error("[sync:custom] Error:", err);
  process.exit(1);
});
