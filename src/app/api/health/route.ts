import { NextResponse } from "next/server";
import { getCatalogSummary } from "@/lib/catalog";
import { loadCustomPapers } from "@/lib/custom-catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const [customPapers, storage] = await Promise.all([
    loadCustomPapers(),
    getStorageRuntimeInfo(),
  ]);
  const summary = getCatalogSummary(customPapers);

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    catalog: {
      generatedAt: summary.generatedAt,
      totalPapers: summary.totalPapers,
      uploadedPapers: summary.uploadedPapers,
      subjectCount: summary.subjects.length,
    },
    storage,
  });
}
