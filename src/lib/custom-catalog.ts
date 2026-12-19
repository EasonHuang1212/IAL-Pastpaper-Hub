import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { PaperAsset } from "./types";

const CUSTOM_CATALOG_KEY = "_custom/catalog.json";

interface CFRuntimeContext {
  env?: CloudflareEnv;
}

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

/**
 * Always reads fresh `_custom/catalog.json` from Cloudflare R2 (strong read-after-write
 * consistency across all Worker isolates; avoids stale per-isolate memory cache after uploads).
 */
export async function loadCustomPapers(): Promise<PaperAsset[]> {
  const { env } = await getSafeCF();

  // 1. Read directly from Cloudflare R2 binding
  if (env?.PAPERS_BUCKET) {
    try {
      const obj = await env.PAPERS_BUCKET.get(CUSTOM_CATALOG_KEY);
      if (obj) {
        const list = (await obj.json()) as PaperAsset[];
        if (Array.isArray(list)) return list;
      }
      return [];
    } catch {
      return [];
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
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // No local custom papers yet
    }
  }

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
}

export async function upsertCustomPaper(paper: PaperAsset): Promise<PaperAsset[]> {
  const existing = await loadCustomPapers();
  const filtered = existing.filter((p) => p.id !== paper.id && p.r2Key !== paper.r2Key);
  const next = [paper, ...filtered];
  await persistCustomPapers(next);
  return next;
}

export async function removeCustomPaper(id: string): Promise<PaperAsset | null> {
  const existing = await loadCustomPapers();
  const target = existing.find((p) => p.id === id);
  if (!target) return null;

  const next = existing.filter((p) => p.id !== id);
  await persistCustomPapers(next);
  return target;
}
