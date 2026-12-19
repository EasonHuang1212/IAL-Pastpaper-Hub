import { NextRequest, NextResponse } from "next/server";
import { findPaperByIdAsync } from "@/lib/catalog";
import { fetchPaperPdf, isR2QuotaHardStopped } from "@/lib/storage";

export const dynamic = "force-dynamic";

const PEARSON_ORIGIN = "https://qualifications.pearson.com";

function getWorkersEdgeCache(): Cache | null {
  try {
    const c = globalThis.caches as unknown as { default?: Cache } | undefined;
    return c?.default ?? null;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const paper = await findPaperByIdAsync(id);

  if (!paper) {
    return NextResponse.json({ error: "Paper not found in catalog." }, { status: 404 });
  }

  const isDownload = request.nextUrl.searchParams.get("download") === "1";

  // Layer 0: Cloudflare Edge Cache (0 R2 Class B operations when hit!)
  const edgeCache = getWorkersEdgeCache();
  const cacheKeyUrl = new URL(request.url);
  cacheKeyUrl.search = isDownload ? "?download=1" : "";
  const cacheKey = new Request(cacheKeyUrl.toString(), { method: "GET" });

  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        const cloned = new Response(cached.body, cached);
        cloned.headers.set("X-Cache-Source", "cloudflare-edge-cache");
        return cloned;
      }
    } catch {
      // Ignore cache lookup issues
    }
  }

  // Free-tier hard cutoff: if R2 monthly read cap or emergency stop is triggered,
  // redirect official papers straight to Pearson (0 R2 ops, $0 cost)
  if (await isR2QuotaHardStopped()) {
    if (paper.source === "uploaded" || !paper.sourcePath) {
      return NextResponse.json(
        { error: "R2 免费额度熔断已触发，自传文件暂缓访问以防止产生超额费用。" },
        { status: 503, headers: { "X-R2-Quota-Guard": "r2-disabled-free-limit" } }
      );
    }
    return NextResponse.redirect(`${PEARSON_ORIGIN}${paper.sourcePath}`, {
      status: 302,
      headers: {
        "X-R2-Quota-Guard": "r2-disabled-free-limit",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const { data, source, contentType, quotaStatus } = await fetchPaperPdf(paper);
    const disposition = isDownload
      ? `attachment; filename="${paper.filename}"`
      : `inline; filename="${paper.filename}"`;

    const bodyBuffer = new ArrayBuffer(data.byteLength);
    new Uint8Array(bodyBuffer).set(data);

    const response = new NextResponse(bodyBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(data.byteLength),
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
        "X-Cache-Source": source,
        "X-R2-Quota-Guard": quotaStatus,
        "X-Paper-Code": paper.unitCode,
        "X-Exam-Session": `${paper.year}-${paper.month}`,
      },
    });

    if (edgeCache) {
      try {
        await edgeCache.put(cacheKey, response.clone());
      } catch {
        // Non-fatal
      }
    }

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch PDF";
    return NextResponse.json(
      { error: "Unable to retrieve paper PDF right now.", details: message },
      { status: 502 }
    );
  }
}
