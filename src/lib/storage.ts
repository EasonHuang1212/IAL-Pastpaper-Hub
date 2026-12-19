import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { PaperAsset } from "./types";

const PEARSON_ORIGIN = "https://qualifications.pearson.com";

export type CacheSource =
  | "cloudflare-r2"
  | "cdn-mirror"
  | "local-cache"
  | "pearson-origin"
  | "pearson-origin-cached"
  | "quota-paused-origin";

export interface FetchedPdf {
  data: Uint8Array;
  source: CacheSource;
  contentType: string;
  quotaStatus: "ok" | "writes-paused" | "r2-disabled";
}

export interface QuotaLedger {
  month: string; // YYYY-MM
  storedBytes: number;
  monthlyWrites: number;
  monthlyReads: number;
  updatedAt: string;
}

export interface StorageRuntimeInfo {
  runtime: "cloudflare-workers" | "nodejs";
  r2Bound: boolean;
  publicCdnConfigured: boolean;
  autoCacheEnabled: boolean;
  modeLabel: string;
  quotaGuard: {
    maxStorageMb: number;
    maxSingleFileMb: number;
    maxMonthlyWrites: number;
    maxMonthlyReads: number;
    emergencyStop: boolean;
    status: "active" | "writes-paused" | "r2-disabled" | "local-only";
    currentMonth: string;
    estimatedStoredMb: number;
    estimatedWrites: number;
    estimatedReads: number;
  };
}

interface CFRuntimeContext {
  env?: CloudflareEnv;
  ctx?: {
    waitUntil?: (promise: Promise<unknown>) => void;
  };
}

// Per-isolate in-memory quota cache to avoid extra R2 reads/writes on every request
let cachedLedger: QuotaLedger | null = null;
let cachedLedgerLoadedAt = 0;
let pendingReadDelta = 0;

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function ledgerKeyFor(month: string): string {
  return `_quota/ledger-${month}.json`;
}

function parseLimit(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function getLimits(env?: CloudflareEnv) {
  return {
    maxStorageMb: parseLimit(env?.R2_MAX_STORAGE_MB ?? process.env.R2_MAX_STORAGE_MB, 8500),
    maxSingleFileMb: parseLimit(env?.R2_MAX_SINGLE_FILE_MB ?? process.env.R2_MAX_SINGLE_FILE_MB, 20),
    maxMonthlyWrites: parseLimit(
      env?.R2_MAX_MONTHLY_WRITES ?? process.env.R2_MAX_MONTHLY_WRITES,
      80000
    ),
    maxMonthlyReads: parseLimit(
      env?.R2_MAX_MONTHLY_READS ?? process.env.R2_MAX_MONTHLY_READS,
      500000
    ),
    emergencyStop:
      (env?.R2_EMERGENCY_STOP ?? process.env.R2_EMERGENCY_STOP ?? "false").toLowerCase() === "true",
  };
}

async function getSafeCloudflareContext(): Promise<CFRuntimeContext> {
  try {
    const context = (await getCloudflareContext({ async: true })) as unknown as CFRuntimeContext;
    return context ?? {};
  } catch {
    return {};
  }
}

function isCloudflareWorkersRuntime(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.userAgent === "string" &&
    navigator.userAgent.includes("Cloudflare-Workers")
  );
}

/**
 * Loads (or refreshes every 60s) the lightweight monthly R2 quota ledger.
 * On first load in a new month, scans existing bucket object sizes once (capped)
 * so total stored bytes stay accurate even across pre-synced objects.
 */
async function loadQuotaLedger(bucket: R2BucketBinding): Promise<QuotaLedger> {
  const month = currentYearMonth();
  const now = Date.now();
  if (cachedLedger && cachedLedger.month === month && now - cachedLedgerLoadedAt < 60_000) {
    return cachedLedger;
  }

  try {
    const obj = await bucket.get(ledgerKeyFor(month));
    if (obj) {
      const parsed = (await obj.json()) as Partial<QuotaLedger>;
      cachedLedger = {
        month,
        storedBytes: Number(parsed.storedBytes) || 0,
        monthlyWrites: Number(parsed.monthlyWrites) || 0,
        monthlyReads: Number(parsed.monthlyReads) || 0,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
      cachedLedgerLoadedAt = now;
      return cachedLedger;
    }
  } catch {
    // Initialize fresh ledger below
  }

  // First time in this month: measure current stored bytes via paginated R2 list (up to 10 pages = 10,000 objects)
  let storedBytes = 0;
  let cursor: string | undefined;
  let listPages = 0;
  try {
    while (listPages < 10) {
      const page = await bucket.list({ prefix: "ial/", cursor, limit: 1000 });
      for (const item of page.objects) {
        storedBytes += item.size;
      }
      listPages++;
      if (!page.truncated || !page.cursor) break;
      cursor = page.cursor;
    }
  } catch {
    // Ignore list errors
  }

  cachedLedger = {
    month,
    storedBytes,
    monthlyWrites: listPages,
    monthlyReads: 0,
    updatedAt: new Date().toISOString(),
  };
  cachedLedgerLoadedAt = now;
  return cachedLedger;
}

async function flushQuotaLedger(
  bucket: R2BucketBinding,
  ledger: QuotaLedger,
  ctx?: CFRuntimeContext["ctx"]
) {
  ledger.updatedAt = new Date().toISOString();
  const writePromise = bucket
    .put(ledgerKeyFor(ledger.month), JSON.stringify(ledger), {
      httpMetadata: { contentType: "application/json" },
    })
    .catch(() => undefined);

  if (ctx?.waitUntil) {
    ctx.waitUntil(writePromise);
  } else {
    await writePromise;
  }
}

export async function getStorageRuntimeInfo(): Promise<StorageRuntimeInfo> {
  const { env } = await getSafeCloudflareContext();
  const isWorkers = isCloudflareWorkersRuntime() || Boolean(env?.PAPERS_BUCKET);
  const r2Bound = Boolean(env?.PAPERS_BUCKET);
  const publicCdn = Boolean(env?.R2_PUBLIC_BASE_URL || process.env.R2_PUBLIC_BASE_URL);
  const autoCache =
    (env?.AUTO_CACHE_TO_R2 ?? process.env.AUTO_CACHE_TO_R2 ?? "true").toLowerCase() !== "false";
  const limits = getLimits(env);

  let ledger: QuotaLedger | null = null;
  if (env?.PAPERS_BUCKET && !limits.emergencyStop) {
    ledger = await loadQuotaLedger(env.PAPERS_BUCKET);
  }

  const storedMb = ledger ? Math.round((ledger.storedBytes / 1048576) * 10) / 10 : 0;
  const writes = ledger?.monthlyWrites ?? 0;
  const reads = (ledger?.monthlyReads ?? 0) + pendingReadDelta;

  let status: StorageRuntimeInfo["quotaGuard"]["status"] = "local-only";
  if (r2Bound) {
    if (limits.emergencyStop || reads >= limits.maxMonthlyReads) {
      status = "r2-disabled";
    } else if (storedMb >= limits.maxStorageMb || writes >= limits.maxMonthlyWrites) {
      status = "writes-paused";
    } else {
      status = "active";
    }
  }

  let modeLabel = "本地缓存代理模式 (Local Cache + Origin)";
  if (r2Bound) {
    if (status === "r2-disabled") {
      modeLabel = "R2 免费限额保护已触发（自动降级直链）";
    } else if (status === "writes-paused") {
      modeLabel = "Cloudflare R2 只读模式（已达 8.5GB 安全上限）";
    } else {
      modeLabel = autoCache
        ? "Cloudflare R2 自动回源缓存（含免费限额熔断）"
        : "Cloudflare R2 对象存储加速";
    }
  } else if (publicCdn) {
    modeLabel = "自定义对象存储 CDN 加速";
  } else if (isWorkers) {
    modeLabel = "Cloudflare Workers 边缘代理";
  }

  return {
    runtime: isWorkers ? "cloudflare-workers" : "nodejs",
    r2Bound,
    publicCdnConfigured: publicCdn,
    autoCacheEnabled: autoCache,
    modeLabel,
    quotaGuard: {
      maxStorageMb: limits.maxStorageMb,
      maxSingleFileMb: limits.maxSingleFileMb,
      maxMonthlyWrites: limits.maxMonthlyWrites,
      maxMonthlyReads: limits.maxMonthlyReads,
      emergencyStop: limits.emergencyStop,
      status,
      currentMonth: currentYearMonth(),
      estimatedStoredMb: storedMb,
      estimatedWrites: writes,
      estimatedReads: reads,
    },
  };
}

async function readLocalCache(r2Key: string, cacheDir: string): Promise<Uint8Array | null> {
  if (isCloudflareWorkersRuntime()) return null;
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const filePath = path.resolve(process.cwd(), cacheDir, ...r2Key.split("/"));
    const buf = await fs.readFile(filePath);
    if (buf.byteLength > 100) {
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    return null;
  } catch {
    return null;
  }
}

async function writeLocalCache(r2Key: string, data: Uint8Array, cacheDir: string): Promise<void> {
  if (isCloudflareWorkersRuntime()) return;
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const filePath = path.resolve(process.cwd(), cacheDir, ...r2Key.split("/"));
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, data);
  } catch {
    // Non-fatal in read-only environments
  }
}

function isValidPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 100 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

/**
 * Checks whether R2 read operations are currently halted by the free-tier circuit breaker.
 * When halted, callers can safely redirect directly to the official Pearson URL ($0 R2 cost).
 */
export async function isR2QuotaHardStopped(): Promise<boolean> {
  const { env } = await getSafeCloudflareContext();
  if (!env?.PAPERS_BUCKET) return false;
  const limits = getLimits(env);
  if (limits.emergencyStop) return true;
  const ledger = await loadQuotaLedger(env.PAPERS_BUCKET);
  return ledger.monthlyReads + pendingReadDelta >= limits.maxMonthlyReads;
}

/**
 * Multi-tier PDF retrieval with Cache-Aside auto-warming AND strict Cloudflare R2
 * Free-Tier auto-cutoff guardrails:
 *   - Stops R2 writes automatically at 8.5 GB storage or 80,000 monthly writes
 *   - Stops R2 reads automatically at 500,000 monthly reads (vs 10M free limit)
 *   - Rejects caching any single file > 20 MB
 */
export async function fetchPaperPdf(paper: PaperAsset): Promise<FetchedPdf> {
  const isUploaded = paper.source === "uploaded";
  if (!isUploaded && !paper.sourcePath.startsWith("/content/dam/pdf/")) {
    throw new Error("Blocked non-public resource path.");
  }

  const { env, ctx } = await getSafeCloudflareContext();
  const storageMode = (env?.STORAGE_MODE ?? process.env.STORAGE_MODE ?? "auto").toLowerCase();
  const publicCdnBase = (env?.R2_PUBLIC_BASE_URL ?? process.env.R2_PUBLIC_BASE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  const autoCache =
    (env?.AUTO_CACHE_TO_R2 ?? process.env.AUTO_CACHE_TO_R2 ?? "true").toLowerCase() !== "false";
  const localCacheDir = env?.LOCAL_CACHE_DIR ?? process.env.LOCAL_CACHE_DIR ?? ".cache/papers";
  const limits = getLimits(env);

  let ledger: QuotaLedger | null = null;
  let r2ReadsAllowed = false;
  let r2WritesAllowed = false;
  let quotaStatus: FetchedPdf["quotaStatus"] = "ok";

  if (storageMode !== "origin" && env?.PAPERS_BUCKET) {
    if (limits.emergencyStop) {
      quotaStatus = "r2-disabled";
    } else {
      ledger = await loadQuotaLedger(env.PAPERS_BUCKET);
      const totalReads = ledger.monthlyReads + pendingReadDelta;
      if (totalReads >= limits.maxMonthlyReads) {
        quotaStatus = "r2-disabled";
      } else {
        r2ReadsAllowed = true;
        const maxBytes = limits.maxStorageMb * 1024 * 1024;
        if (ledger.storedBytes >= maxBytes || ledger.monthlyWrites >= limits.maxMonthlyWrites) {
          quotaStatus = "writes-paused";
        } else {
          r2WritesAllowed = true;
        }
      }
    }
  }

  // Tier 1: Cloudflare R2 native binding (only when within free-tier safety cap)
  if (r2ReadsAllowed && env?.PAPERS_BUCKET && ledger) {
    try {
      const obj = await env.PAPERS_BUCKET.get(paper.r2Key);
      pendingReadDelta++;
      if (pendingReadDelta >= 50) {
        ledger.monthlyReads += pendingReadDelta;
        ledger.monthlyWrites += 1;
        pendingReadDelta = 0;
        await flushQuotaLedger(env.PAPERS_BUCKET, ledger, ctx);
      }
      if (obj) {
        const arr = await obj.arrayBuffer();
        const bytes = new Uint8Array(arr);
        if (isValidPdfBytes(bytes)) {
          return {
            data: bytes,
            source: "cloudflare-r2",
            contentType: "application/pdf",
            quotaStatus,
          };
        }
      }
    } catch {
      // Fall through to next tier
    }
  }

  // Tier 2: Custom R2 / Aliyun OSS / Tencent COS public CDN domain
  if (storageMode !== "origin" && publicCdnBase) {
    try {
      const cdnRes = await fetch(`${publicCdnBase}/${paper.r2Key}`, {
        headers: { Accept: "application/pdf,*/*" },
      });
      if (cdnRes.ok) {
        const bytes = new Uint8Array(await cdnRes.arrayBuffer());
        if (isValidPdfBytes(bytes)) {
          return {
            data: bytes,
            source: "cdn-mirror",
            contentType: "application/pdf",
            quotaStatus,
          };
        }
      }
    } catch {
      // Fall through
    }
  }

  // Tier 3: Local disk cache (Node.js dev/self-hosted mode)
  if (storageMode !== "origin" && !isCloudflareWorkersRuntime()) {
    const localBytes = await readLocalCache(paper.r2Key, localCacheDir);
    if (localBytes && isValidPdfBytes(localBytes)) {
      return {
        data: localBytes,
        source: "local-cache",
        contentType: "application/pdf",
        quotaStatus,
      };
    }
  }

  // Uploaded custom papers live solely in R2 or local cache — never fetch Pearson origin
  if (isUploaded) {
    throw new Error(`Uploaded file not found in storage: ${paper.filename}`);
  }

  // Tier 4: Official Pearson public origin (/content/dam/pdf/...)
  const originUrl = `${PEARSON_ORIGIN}${paper.sourcePath}`;
  const originRes = await fetch(originUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "application/pdf,*/*",
    },
  });

  if (!originRes.ok) {
    throw new Error(`Origin returned HTTP ${originRes.status} for ${paper.filename}`);
  }

  const bytes = new Uint8Array(await originRes.arrayBuffer());
  if (!isValidPdfBytes(bytes)) {
    throw new Error(`Origin returned invalid PDF payload for ${paper.filename}`);
  }

  // Write-back caching (Cache-Aside) strictly guarded by Free-Tier safety caps
  let cachedNow = false;
  const maxSingleBytes = limits.maxSingleFileMb * 1024 * 1024;
  const maxTotalBytes = limits.maxStorageMb * 1024 * 1024;

  if (
    autoCache &&
    r2WritesAllowed &&
    env?.PAPERS_BUCKET &&
    ledger &&
    bytes.byteLength <= maxSingleBytes &&
    ledger.storedBytes + bytes.byteLength <= maxTotalBytes
  ) {
    ledger.storedBytes += bytes.byteLength;
    ledger.monthlyWrites += 2; // 1 for PDF put + 1 for ledger update
    ledger.monthlyReads += pendingReadDelta;
    pendingReadDelta = 0;

    const putPromise = env.PAPERS_BUCKET.put(paper.r2Key, bytes, {
      httpMetadata: {
        contentType: "application/pdf",
        contentDisposition: `inline; filename="${paper.filename}"`,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: {
        subject: paper.subjectSlug,
        unit: paper.unitCode,
        year: String(paper.year),
        month: paper.month,
        docType: paper.docType,
      },
    })
      .then(() => flushQuotaLedger(env.PAPERS_BUCKET!, ledger!, ctx))
      .catch(() => undefined);

    if (ctx?.waitUntil) {
      ctx.waitUntil(putPromise);
    } else {
      await putPromise;
    }
    cachedNow = true;
  } else if (autoCache && !isCloudflareWorkersRuntime()) {
    await writeLocalCache(paper.r2Key, bytes, localCacheDir);
    cachedNow = true;
  }

  const source: CacheSource = cachedNow
    ? "pearson-origin-cached"
    : quotaStatus !== "ok"
      ? "quota-paused-origin"
      : "pearson-origin";

  return {
    data: bytes,
    source,
    contentType: "application/pdf",
    quotaStatus,
  };
}

/**
 * Verifies the admin upload passcode configured in `UPLOAD_ADMIN_TOKEN`.
 * In local Node.js development without a token set, uploads are allowed directly.
 * On Cloudflare Workers in production, a token MUST be configured and matched.
 */
export async function checkUploadAuth(providedToken: string | null): Promise<{
  ok: boolean;
  authRequired: boolean;
  reason?: string;
}> {
  const { env } = await getSafeCloudflareContext();
  const configured = (env?.UPLOAD_ADMIN_TOKEN ?? process.env.UPLOAD_ADMIN_TOKEN ?? "").trim();

  if (!configured) {
    if (isCloudflareWorkersRuntime() || Boolean(env?.PAPERS_BUCKET)) {
      return {
        ok: false,
        authRequired: true,
        reason: "服务端尚未配置 UPLOAD_ADMIN_TOKEN，请在 Cloudflare Worker 环境变量中设置管理口令。",
      };
    }
    return { ok: true, authRequired: false };
  }

  if (!providedToken || providedToken.trim() !== configured) {
    return {
      ok: false,
      authRequired: true,
      reason: "上传管理口令不正确，请输入正确的口令后再试。",
    };
  }

  return { ok: true, authRequired: true };
}

/**
 * Stores a user-uploaded PDF into Cloudflare R2 (or local `.cache/papers/` in dev),
 * strictly enforcing `%PDF` header validation and the 8.5 GB / 20 MB Free-Tier Guardrail.
 */
export async function saveUploadedPaperPdf(
  paper: PaperAsset,
  bytes: Uint8Array
): Promise<{ storage: "cloudflare-r2" | "local-cache" }> {
  if (!isValidPdfBytes(bytes)) {
    throw new Error("文件不是有效的 PDF（缺少 %PDF 文件头），已拒绝入库。");
  }

  const { env, ctx } = await getSafeCloudflareContext();
  const limits = getLimits(env);
  const maxSingleBytes = limits.maxSingleFileMb * 1024 * 1024;
  if (bytes.byteLength > maxSingleBytes) {
    throw new Error(`单文件超过 ${limits.maxSingleFileMb} MB 安全上限，已拒绝上传。`);
  }

  if (env?.PAPERS_BUCKET) {
    if (limits.emergencyStop) {
      throw new Error("R2 紧急停用开关已开启，当前禁止写入。");
    }
    const ledger = await loadQuotaLedger(env.PAPERS_BUCKET);
    const maxTotalBytes = limits.maxStorageMb * 1024 * 1024;
    if (ledger.storedBytes + bytes.byteLength > maxTotalBytes) {
      throw new Error(`已触发 ${limits.maxStorageMb} MB 免费额度存储熔断上限，无法继续上传。`);
    }
    if (ledger.monthlyWrites >= limits.maxMonthlyWrites) {
      throw new Error(`已触发本月 ${limits.maxMonthlyWrites} 次写入熔断上限，无法继续上传。`);
    }

    await env.PAPERS_BUCKET.put(paper.r2Key, bytes, {
      httpMetadata: {
        contentType: "application/pdf",
        contentDisposition: `inline; filename="${paper.filename}"`,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: {
        subject: paper.subjectSlug,
        unit: paper.unitCode,
        year: String(paper.year),
        month: paper.month,
        docType: paper.docType,
        source: "uploaded",
      },
    });

    ledger.storedBytes += bytes.byteLength;
    ledger.monthlyWrites += 2;
    await flushQuotaLedger(env.PAPERS_BUCKET, ledger, ctx);
    return { storage: "cloudflare-r2" };
  }

  const localCacheDir = env?.LOCAL_CACHE_DIR ?? process.env.LOCAL_CACHE_DIR ?? ".cache/papers";
  await writeLocalCache(paper.r2Key, bytes, localCacheDir);
  return { storage: "local-cache" };
}

export async function deleteUploadedPaperPdf(paper: PaperAsset): Promise<void> {
  const { env } = await getSafeCloudflareContext();
  if (env?.PAPERS_BUCKET) {
    await env.PAPERS_BUCKET.delete(paper.r2Key);
    return;
  }
  if (!isCloudflareWorkersRuntime()) {
    try {
      const fs = await import("node:fs/promises");
      const path = await import("node:path");
      const localCacheDir = process.env.LOCAL_CACHE_DIR ?? ".cache/papers";
      const filePath = path.resolve(process.cwd(), localCacheDir, ...paper.r2Key.split("/"));
      await fs.unlink(filePath);
    } catch {
      // ignore missing file
    }
  }
}
