import { NextResponse } from "next/server";
import { getCatalogSummary } from "@/lib/catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const [summary, storage] = await Promise.all([
    Promise.resolve(getCatalogSummary()),
    getStorageRuntimeInfo(),
  ]);

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    catalog: {
      generatedAt: summary.generatedAt,
      totalPapers: summary.totalPapers,
      subjectCount: summary.subjects.length,
    },
    storage,
  });
}
