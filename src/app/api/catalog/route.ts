import { NextRequest, NextResponse } from "next/server";
import { getCatalogSummary, getSubjectsWithStats, queryCatalog } from "@/lib/catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";
import type { DocType, ExamMonth } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_MONTHS = new Set<ExamMonth>(["January", "June", "October"]);
const VALID_DOC_TYPES = new Set<DocType>(["QP", "MS", "ER", "OTHER"]);

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const subject = sp.get("subject") || "mathematics";
  const yearParam = sp.get("year");
  const parsedYear = yearParam && yearParam !== "all" ? Number(yearParam) : null;
  const monthParam = sp.get("month") || "all";
  const month: ExamMonth | "all" = VALID_MONTHS.has(monthParam as ExamMonth)
    ? (monthParam as ExamMonth)
    : "all";
  const unit = sp.get("unit") || "all";
  const specParam = sp.get("spec") || "current";
  const spec =
    specParam === "current" || specParam === "legacy" || specParam === "all"
      ? specParam
      : "current";
  const docTypeParam = (sp.get("docType") || "all").toUpperCase();
  const docType: DocType | "all" = VALID_DOC_TYPES.has(docTypeParam as DocType)
    ? (docTypeParam as DocType)
    : "all";
  const q = sp.get("q") || "";

  const [result, storage] = await Promise.all([
    Promise.resolve(
      queryCatalog({
        subject,
        year: Number.isFinite(parsedYear) ? parsedYear : null,
        month,
        unit,
        spec,
        docType,
        q,
      })
    ),
    getStorageRuntimeInfo(),
  ]);

  const summary = getCatalogSummary();
  const subjects = getSubjectsWithStats();

  return NextResponse.json(
    {
      summary: {
        generatedAt: summary.generatedAt,
        totalPapers: summary.totalPapers,
      },
      storage,
      subjects,
      result,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300",
      },
    }
  );
}
