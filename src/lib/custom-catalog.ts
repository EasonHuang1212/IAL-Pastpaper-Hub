import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { PaperAsset } from "./types";

const CUSTOM_CATALOG_KEY = "_custom/catalog.json";

interface CFRuntimeContext {
  env?: CloudflareEnv;
}

let memoryCache: PaperAsset[] | null = null;
let memoryCacheAt = 0;

function isCloudflareWorkersRuntime(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.userAgent === "string" &&
    navigator.userAgent.includes("Cloudflare-Workers")
  );
}

async function getSafeCF(): Promise<CFRuntimeContext> {
  try {
    return ((await getCloudflareContext({ async: true })) as unknown as CFRuntimeContext) ?? {};
  } catch {
    return {};
  }
}

export function invalidateCustomCatalogCache() {
  memoryCache = null;
  memoryCacheAt = 0;
}

export async function loadCustomPapers(): Promise<PaperAsset[]> {
  const now = Date.now();
  if (memoryCache && now - memoryCacheAt < 15_000) {
    return memoryCache;
  }

  const { env } = await getSafeCF();

  // 1. Read from Cloudflare R2 binding
  if (env?.PAPERS_BUCKET) {
    try {
      const obj = await env.PAPERS_BUCKET.get(CUSTOM_CATALOG_KEY);
      if (obj) {
        const list = (await obj.json()) as PaperAsset[];
        if (Array.isArray(list)) {
          memoryCache = list;
          memoryCacheAt = now;
          return list;
        }
      }
      memoryCache = [];
      memoryCacheAt = now;
      return [];
    } catch {
      return memoryCache ?? [];
    }
  }

  // 2. Local Node.js dev fallback (.cache/papers/_custom/catalog.json)
  if (!isCloudflareWorkersRuntime()) {
    try {
      const fs = await import("node:fs/promises");
      const path = await import("node:path");
      const dir = process.env.LOCAL_CACHE_DIR || ".cache/papers";
      const file = path.resolve(process.cwd(), dir, ...CUSTOM_CATALOG_KEY.split("/"));
      const raw = await fs.readFile(file, "utf8");
      const parsed = JSON.parse(raw) as PaperAsset[];
      if (Array.isArray(parsed)) {
        memoryCache = parsed;
        memoryCacheAt = now;
        return parsed;
      }
    } catch {
      // No local custom papers yet
    }
  }

  memoryCache = [];
  memoryCacheAt = now;
  return [];
}

async function persistCustomPapers(papers: PaperAsset[]): Promise<void> {
  const { env } = await getSafeCF();
  const payload = JSON.stringify(papers);

  if (env?.PAPERS_BUCKET) {
    await env.PAPERS_BUCKET.put(CUSTOM_CATALOG_KEY, payload, {
      httpMetadata: { contentType: "application/json" },
    });
  } else if (!isCloudflareWorkersRuntime()) {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = process.env.LOCAL_CACHE_DIR || ".cache/papers";
    const file = path.resolve(process.cwd(), dir, ...CUSTOM_CATALOG_KEY.split("/"));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, payload, "utf8");
  }

  memoryCache = papers;
  memoryCacheAt = Date.now();
}

export async function upsertCustomPaper(paper: PaperAsset): Promise<PaperAsset[]> {
  invalidateCustomCatalogCache();
  const existing = await loadCustomPapers();
  // Replace if same id or same r2Key exists
  const filtered = existing.filter((p) => p.id !== paper.id && p.r2Key !== paper.r2Key);
  const next = [paper, ...filtered];
  await persistCustomPapers(next);
  return next;
}

export async function removeCustomPaper(id: string): Promise<PaperAsset | null> {
  invalidateCustomCatalogCache();
  const existing = await loadCustomPapers();
  const target = existing.find((p) => p.id === id);
  if (!target) return null;

  const next = existing.filter((p) => p.id !== id);
  await persistCustomPapers(next);
  return target;
}
