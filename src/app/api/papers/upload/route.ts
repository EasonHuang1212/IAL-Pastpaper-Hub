import { NextRequest, NextResponse } from "next/server";
import { loadCustomPapers, removeCustomPaper, upsertCustomPaper } from "@/lib/custom-catalog";
import {
  buildCleanUploadedFilename,
  formatBytesText,
  parsePaperFilename,
} from "@/lib/paper-parser";
import {
  checkUploadAuth,
  deleteUploadedPaperPdf,
  saveUploadedPaperPdf,
} from "@/lib/storage";
import { getUnitMeta, SUBJECT_MAP } from "@/lib/subjects";
import type { DocType, ExamMonth, PaperAsset } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_MONTHS = new Set<ExamMonth>(["January", "June", "October"]);
const VALID_DOC_TYPES = new Set<DocType>(["QP", "MS", "ER", "OTHER"]);

function makeUploadId(r2Key: string): string {
  // Pure JS FNV-1a + timestamp-free deterministic short ID (zero Node crypto dependency)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < r2Key.length; i++) {
    const c = r2Key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
  return `u_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).slice(0, 4)}`;
}

/**
 * GET /api/papers/upload — Returns auth requirement flag and list of user-uploaded papers.
 */
export async function GET() {
  const [authInfo, customPapers] = await Promise.all([
    checkUploadAuth(null),
    loadCustomPapers(),
  ]);

  return NextResponse.json({
    ok: true,
    authRequired: authInfo.authRequired,
    uploadedCount: customPapers.length,
    papers: customPapers,
  });
}

/**
 * POST /api/papers/upload — Multipart PDF upload with automatic subject/year/month/unit parsing
 * and permanent storage into Cloudflare R2 (`ial/<subject>/<year>/<month>/...`) + `_custom/catalog.json`.
 */
export async function POST(request: NextRequest) {
  const providedToken = request.headers.get("x-upload-token");
  const auth = await checkUploadAuth(providedToken);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.reason || "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "请求体必须为 multipart/form-data 格式。" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "请上传有效的 PDF 文件。" }, { status: 400 });
  }

  const origName = file.name || "paper.pdf";
  const bytes = new Uint8Array(await file.arrayBuffer());

  // Extract ASCII header snippet from first 8 KB to help parse vague filenames (e.g. PDF Title)
  let headerSnippet = "";
  try {
    headerSnippet = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(8192, bytes.byteLength)));
  } catch {
    headerSnippet = "";
  }
  const titleHintMatch = headerSnippet.match(/\/Title\s*\(([^)]{3,120})\)/);
  const parsed = parsePaperFilename(origName, titleHintMatch?.[1] ?? "");

  // Apply explicit user overrides if supplied from the preview table
  const rawSubject = String(formData.get("subjectSlug") || parsed.subjectSlug).trim().toLowerCase();
  const subjectSlug = SUBJECT_MAP[rawSubject] ? rawSubject : parsed.subjectSlug;

  const rawYear = Number(formData.get("year") || parsed.year);
  const year = Number.isFinite(rawYear) && rawYear >= 2005 && rawYear <= 2035 ? rawYear : parsed.year;

  const rawMonth = String(formData.get("month") || parsed.month) as ExamMonth;
  const month: ExamMonth = VALID_MONTHS.has(rawMonth) ? rawMonth : parsed.month;
  const monthOrder: 1 | 6 | 10 = month === "January" ? 1 : month === "October" ? 10 : 6;

  const rawUnit = String(formData.get("unitCode") || parsed.unitCode)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  const unitCode = rawUnit || parsed.unitCode;

  const rawVariant = String(formData.get("variant") || parsed.variant)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const variant = rawVariant || "01";

  const rawDocType = String(formData.get("docType") || parsed.docType).toUpperCase() as DocType;
  const docType: DocType = VALID_DOC_TYPES.has(rawDocType) ? rawDocType : parsed.docType;

  const subMeta = SUBJECT_MAP[subjectSlug];
  const unitMeta = getUnitMeta(subjectSlug, unitCode);
  const customLabel = String(formData.get("unitLabel") || "").trim();
  const unitLabel = customLabel || unitMeta?.nameEn || parsed.unitLabel || unitCode;
  const specYear = subMeta?.currentSpecYear ?? parsed.specYear;

  const filename = buildCleanUploadedFilename(unitCode, variant, year, month, docType);
  const r2Key = `ial/${subjectSlug}/${year}/${month.toLowerCase()}/custom-${filename.toLowerCase()}`;
  const id = makeUploadId(r2Key);

  const asset: PaperAsset = {
    id,
    subjectSlug,
    specYear,
    unitCode,
    variant,
    unitLabel,
    year,
    month,
    monthOrder,
    docType,
    title: `${docType === "QP" ? "Question paper" : docType === "MS" ? "Mark scheme" : docType === "ER" ? "Examiner report" : "Material"} - ${unitCode} - ${month} ${year}`,
    description: `Uploaded (${origName})`,
    sizeText: formatBytesText(bytes.byteLength),
    sourcePath: "",
    r2Key,
    filename,
    source: "uploaded",
    uploadedAt: new Date().toISOString(),
  };

  try {
    const saved = await saveUploadedPaperPdf(asset, bytes);
    await upsertCustomPaper(asset);

    return NextResponse.json({
      ok: true,
      storage: saved.storage,
      paper: asset,
      parsed,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "上传保存失败" },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/papers/upload?id=<id> — Deletes a user-uploaded paper from R2 and custom catalog.
 */
export async function DELETE(request: NextRequest) {
  const providedToken = request.headers.get("x-upload-token");
  const auth = await checkUploadAuth(providedToken);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.reason || "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "缺少参数 id" }, { status: 400 });
  }

  const removed = await removeCustomPaper(id);
  if (!removed) {
    return NextResponse.json({ error: "未找到对应的自传试卷" }, { status: 404 });
  }

  await deleteUploadedPaperPdf(removed);
  return NextResponse.json({ ok: true, deletedId: id });
}
