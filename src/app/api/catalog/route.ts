import { NextRequest, NextResponse } from "next/server";
import { getCatalogSummary, getSubjectsWithStats, queryCatalog } from "@/lib/catalog";
import { loadCustomPapers } from "@/lib/custom-catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";
import type { DocType, ExamMonth } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_MONTHS = new Set<ExamMonth>(["January", "June", "October"]);
const VALID_DOC_TYPES = new Set<DocType>(["QP", "MS", "ER", "OTHER"]);

function parseCsvParam(raw: string | null): string[] {
  if (!raw || raw === "all") return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== "all");
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const subject = sp.get("subject") || "mathematics";

  // Multi-select years (`years=2025,2024` or legacy `year=2025`)
  const yearsRaw = parseCsvParam(sp.get("years") ?? sp.get("year"));
  const years = yearsRaw.map((v) => Number(v)).filter((n) => Number.isFinite(n));

  // Multi-select exam months (`months=January,October` or legacy `month=January`)
  const monthsRaw = parseCsvParam(sp.get("months") ?? sp.get("month"));
  const months = monthsRaw.filter((m): m is ExamMonth => VALID_MONTHS.has(m as ExamMonth));

  // Multi-select units (`units=Unit 1,Unit 2` or legacy `unit=WPH11`)
  const units = parseCsvParam(sp.get("units") ?? sp.get("unit"));

  // Multi-select doc types (`docTypes=QP,MS` or legacy `docType=QP`)
  const docTypesRaw = parseCsvParam(sp.get("docTypes") ?? sp.get("docType")).map((d) =>
    d.toUpperCase()
  );
  const docTypes = docTypesRaw.filter((d): d is DocType => VALID_DOC_TYPES.has(d as DocType));

  const specParam = sp.get("spec") || "current";
  const spec =
    specParam === "current" || specParam === "legacy" || specParam === "all"
      ? specParam
      : "current";
  const q = sp.get("q") || "";
  const onlyUploaded = sp.get("uploaded") === "1";

  const [customPapers, storage] = await Promise.all([
    loadCustomPapers(),
    getStorageRuntimeInfo(),
  ]);

  const result = queryCatalog(
    {
      subject,
      years,
      months,
      units,
      docTypes,
      spec,
      q,
      onlyUploaded,
    },
    customPapers
  );

  const summary = getCatalogSummary(customPapers);
  const subjects = getSubjectsWithStats(customPapers);

  return NextResponse.json(
    {
      summary: {
        generatedAt: summary.generatedAt,
        totalPapers: summary.totalPapers,
        uploadedPapers: summary.uploadedPapers,
      },
      storage,
      subjects,
      result,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
