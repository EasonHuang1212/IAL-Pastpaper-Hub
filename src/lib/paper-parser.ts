import { getUnitMeta, SUBJECT_MAP } from "./subjects";
import type { DocType, ExamMonth } from "./types";

export interface ParsedPaperMeta {
  subjectSlug: string;
  unitCode: string;
  variant: string;
  unitLabel: string;
  year: number;
  month: ExamMonth;
  monthOrder: 1 | 6 | 10;
  docType: DocType;
  specYear: number;
  confidence: "high" | "medium" | "low";
  detectedSignals: string[];
}

const UNIT_PREFIX_TO_SUBJECT: Record<string, string> = {
  WMA: "mathematics",
  WST: "mathematics",
  WME: "mathematics",
  WFM: "mathematics",
  WDM: "mathematics",
  "9MA": "mathematics",
  "8MA": "mathematics",
  "666": "mathematics",
  "667": "mathematics",
  "668": "mathematics",
  "669": "mathematics",
  WPH: "physics",
  "6PH": "physics",
  WCH: "chemistry",
  "6CH": "chemistry",
  WBI: "biology",
  "6BI": "biology",
  WEC: "economics",
  "6EC": "economics",
  WBS: "business",
  "6BS": "business",
  WAC: "accounting",
  "6AC": "accounting",
  WPS: "psychology",
  "6PS": "psychology",
  WIT: "information-technology",
  WHI: "history",
  "6HI": "history",
  WGE: "geography",
  "6GE": "geography",
};

const SUBJECT_KEYWORD_RULES: { slug: string; pattern: RegExp }[] = [
  { slug: "mathematics", pattern: /\b(math|maths|mathematics|pure\s*[1-4]|further|mechanics|statistics|decision|p[1-4]|s[1-3]|m[1-3]|fp[1-3]|d1)\b|数学|纯数|力学|统计/i },
  { slug: "physics", pattern: /\b(phys|physics)\b|物理/i },
  { slug: "chemistry", pattern: /\b(chem|chemistry)\b|化学/i },
  { slug: "biology", pattern: /\b(bio|biology)\b|生物/i },
  { slug: "economics", pattern: /\b(econ|economics)\b|经济/i },
  { slug: "business", pattern: /\b(bus|business)\b|商科|商业/i },
  { slug: "accounting", pattern: /\b(acc|accounting)\b|会计/i },
  { slug: "psychology", pattern: /\b(psych|psychology)\b|心理/i },
  { slug: "information-technology", pattern: /\b(info[\s_-]*tech|it[\s_-]*unit|ial[\s_-]*it)\b|信息技术/i },
  { slug: "history", pattern: /\b(hist|history)\b|历史/i },
  { slug: "geography", pattern: /\b(geog|geography)\b|地理/i },
];

const SHORT_MATH_MAP: Record<string, string> = {
  P1: "WMA11",
  P2: "WMA12",
  P3: "WMA13",
  P4: "WMA14",
  S1: "WST01",
  S2: "WST02",
  S3: "WST03",
  M1: "WME01",
  M2: "WME02",
  M3: "WME03",
  FP1: "WFM01",
  FP2: "WFM02",
  FP3: "WFM03",
  D1: "WDM11",
};

function mapMonthNumber(mm: number): { month: ExamMonth; monthOrder: 1 | 6 | 10 } {
  if (mm >= 1 && mm <= 3) return { month: "January", monthOrder: 1 };
  if (mm >= 9 && mm <= 12) return { month: "October", monthOrder: 10 };
  return { month: "June", monthOrder: 6 };
}

/**
 * Smartly parses Edexcel IAL exam metadata (Subject, Unit Code, Variant, Year, Exam Month, DocType)
 * from a PDF filename (and optional extra text hint such as PDF title / header snippet).
 */
export function parsePaperFilename(filename: string, extraText = ""): ParsedPaperMeta {
  const cleanName = filename.replace(/\.pdf$/i, "");
  // Normalize underscores/hyphens/dots to spaces so JS `\b` word boundaries match cleanly
  const normalized = `${cleanName} ${extraText}`.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  const signals: string[] = [];

  // 1. Detect official Unit Code (e.g. WMA11, WPH12, WCH14, WHI01A, 6PH01, 6663)
  let unitCode = "";
  let variant = "01";

  // Pattern A: Official filename with variant (wma11-01a-que-20260115 or whi01_1b_rms)
  const pearsonFileMatch = cleanName.match(
    /(?:^|[^a-z0-9])(w[a-z]{2}\d{2}|6[a-z]{2}\d{2}|66\d{2})[_-]([0-9a-z]{1,3})(?:[_-]|$)/i
  );
  if (pearsonFileMatch) {
    unitCode = pearsonFileMatch[1].toUpperCase();
    const candVar = pearsonFileMatch[2].toUpperCase();
    if (!/^(QUE|RMS|MSC|PEF|QP|MS|ER|JAN|JUN|MAY|OCT|NOV|20\d{2})$/.test(candVar)) {
      variant = candVar;
    }
    signals.push(`单元代码 ${unitCode}`);
  } else {
    // Pattern B: Standalone unit code anywhere (e.g. "WPH12_Jun2026_MS" or "WMA11 Jan 2026 QP")
    const codeMatch = normalized.match(/\b(W[A-Z]{2}\d{2}[A-Z]?|6[A-Z]{2}\d{2}|66[6-9]\d)\b/i);
    if (codeMatch) {
      unitCode = codeMatch[1].toUpperCase();
      const optSuffix = unitCode.match(/^(W[A-Z]{2}\d{2})([A-Z])$/);
      if (optSuffix) {
        unitCode = optSuffix[1];
        variant = `1${optSuffix[2]}`;
      }
      signals.push(`单元代码 ${unitCode}`);
    } else {
      // Pattern C: Friendly Maths shorthand like "P1", "P4", "M1", "S2", "FP1", "D1"
      const shortMath = normalized.match(/\b(FP[1-3]|P[1-4]|S[1-3]|M[1-3]|D1)\b/i);
      if (shortMath) {
        unitCode = SHORT_MATH_MAP[shortMath[1].toUpperCase()] || shortMath[1].toUpperCase();
        signals.push(`模块简称 ${shortMath[1].toUpperCase()} → ${unitCode}`);
      }
    }
  }

  // Check Regional / Option variant tokens if still default "01"
  if (variant === "01") {
    const varMatch = normalized.match(/\b(01A|01R|1A|1B|1C|1D|2A|2B|3A|3B|4A|4B)\b/i);
    if (varMatch) {
      variant = varMatch[1].toUpperCase();
    } else if (/\bregional\b/i.test(normalized)) {
      variant = "01A";
    }
  }

  // 2. Detect Subject from unit code prefix first, then keywords
  let subjectSlug = "";
  if (unitCode.length >= 3) {
    const p3 = unitCode.slice(0, 3).toUpperCase();
    if (UNIT_PREFIX_TO_SUBJECT[p3]) {
      subjectSlug = UNIT_PREFIX_TO_SUBJECT[p3];
      signals.push(`学科 ${SUBJECT_MAP[subjectSlug]?.nameZh ?? subjectSlug}`);
    }
  }
  if (!subjectSlug) {
    for (const rule of SUBJECT_KEYWORD_RULES) {
      if (rule.pattern.test(normalized)) {
        subjectSlug = rule.slug;
        signals.push(`学科关键词 → ${SUBJECT_MAP[subjectSlug]?.nameZh ?? subjectSlug}`);
        break;
      }
    }
  }
  if (!subjectSlug) {
    subjectSlug = "mathematics";
  }

  // If still no unitCode, check "Unit 1" .. "Unit 6" + subject prefix
  if (!unitCode) {
    const uMatch = normalized.match(/\b(?:unit|u)\s*([1-6])\b/i);
    if (uMatch) {
      const n = uMatch[1];
      const prefixBySub: Record<string, string> = {
        physics: `WPH1${n}`,
        chemistry: `WCH1${n}`,
        biology: `WBI1${n}`,
        economics: `WEC1${n}`,
        business: `WBS1${n}`,
        accounting: `WAC1${n}`,
        psychology: `WPS0${n}`,
        "information-technology": `WIT1${n}`,
        history: `WHI0${n}`,
        geography: `WGE0${n}`,
      };
      unitCode = prefixBySub[subjectSlug] || `UNIT${n}`;
      signals.push(`推断单元 ${unitCode}`);
    } else {
      unitCode = "CUSTOM";
    }
  }

  // 3. Detect Year & Exam Month (January / June / October)
  let year: number | null = null;
  let month: ExamMonth | null = null;
  let monthOrder: 1 | 6 | 10 = 6;

  // Priority A: Explicit Month + Year or Year + Month (e.g. "Jan 2026", "2026 October", "May June 2025", "Oct26", "Jun2026", "2026年1月")
  const monthNameFirst = normalized.match(
    /\b(january|jan|may\s*june|june|jun|may|october|oct|november|nov)\s*(20\d{2}|\d{2})\b/i
  );
  const yearFirstMonthName = normalized.match(
    /\b(20\d{2})\s*(january|jan|may\s*june|june|jun|may|october|oct|november|nov)\b/i
  );
  const zhDate = normalized.match(/(20\d{2})\s*年?\s*(10|11|12|1|2|3|5|6|7)\s*月/);
  const yyyymmdd = cleanName.match(/(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])([0-3]\d)(?:[^0-9]|$)/);
  const yyyyMm = cleanName.match(/(?:^|[^0-9])(20\d{2})[_-](0[1-9]|1[0-2])(?:[^0-9]|$)/);

  const parseMonthWord = (w: string): { month: ExamMonth; monthOrder: 1 | 6 | 10 } => {
    const low = w.toLowerCase();
    if (low.startsWith("jan")) return { month: "January", monthOrder: 1 };
    if (low.startsWith("oct") || low.startsWith("nov")) return { month: "October", monthOrder: 10 };
    return { month: "June", monthOrder: 6 };
  };

  if (monthNameFirst) {
    const mInfo = parseMonthWord(monthNameFirst[1]);
    const rawY = Number(monthNameFirst[2]);
    year = rawY < 100 ? 2000 + rawY : rawY;
    month = mInfo.month;
    monthOrder = mInfo.monthOrder;
    signals.push(`考季 ${year} ${month}`);
  } else if (yearFirstMonthName) {
    year = Number(yearFirstMonthName[1]);
    const mInfo = parseMonthWord(yearFirstMonthName[2]);
    month = mInfo.month;
    monthOrder = mInfo.monthOrder;
    signals.push(`考季 ${year} ${month}`);
  } else if (zhDate) {
    year = Number(zhDate[1]);
    const mInfo = mapMonthNumber(Number(zhDate[2]));
    month = mInfo.month;
    monthOrder = mInfo.monthOrder;
    signals.push(`中文考季 ${year} ${month}`);
  } else if (yyyymmdd) {
    let y = Number(yyyymmdd[1]);
    const mm = Number(yyyymmdd[2]);
    const isMsOrEr = /(?:rms|msc|pef|mark|examiner)/i.test(cleanName);
    if (isMsOrEr && mm === 1 && Number(yyyymmdd[3]) >= 15) {
      y = y - 1;
      month = "October";
      monthOrder = 10;
    } else if (isMsOrEr && (mm === 2 || mm === 3)) {
      month = "January";
      monthOrder = 1;
    } else if (isMsOrEr && (mm === 7 || mm === 8)) {
      month = "June";
      monthOrder = 6;
    } else {
      const mInfo = mapMonthNumber(mm);
      month = mInfo.month;
      monthOrder = mInfo.monthOrder;
    }
    year = y;
    signals.push(`日期戳推断 ${year} ${month}`);
  } else if (yyyyMm) {
    year = Number(yyyyMm[1]);
    const mInfo = mapMonthNumber(Number(yyyyMm[2]));
    month = mInfo.month;
    monthOrder = mInfo.monthOrder;
    signals.push(`年月 ${year} ${month}`);
  } else {
    const yOnly = normalized.match(/\b(201[3-9]|202\d|2030)\b/);
    if (yOnly) {
      year = Number(yOnly[1]);
      signals.push(`年份 ${year}`);
    }
    const mOnly = normalized.match(/\b(january|jan|june|jun|may|october|oct|november|nov)\b/i);
    if (mOnly) {
      const mInfo = parseMonthWord(mOnly[1]);
      month = mInfo.month;
      monthOrder = mInfo.monthOrder;
      signals.push(`考试月 ${month}`);
    }
  }

  const nowYear = new Date().getUTCFullYear();
  const finalYear = year ?? nowYear;
  const finalMonth: ExamMonth = month ?? "June";
  const finalMonthOrder: 1 | 6 | 10 =
    finalMonth === "January" ? 1 : finalMonth === "October" ? 10 : 6;

  // 4. Detect Document Type (QP / MS / ER / OTHER)
  let docType: DocType = "QP";
  const low = normalized.toLowerCase();
  if (
    /\b(rms|msc|ms)\b/i.test(low) ||
    low.includes("mark scheme") ||
    low.includes("markscheme") ||
    low.includes("答案") ||
    low.includes("评分")
  ) {
    docType = "MS";
    signals.push("文档类型 MS (官方答案)");
  } else if (
    /\b(pef|er)\b/i.test(low) ||
    low.includes("examiner report") ||
    low.includes("考官报告")
  ) {
    docType = "ER";
    signals.push("文档类型 ER (考官报告)");
  } else if (
    /\b(que|qp)\b/i.test(low) ||
    low.includes("question paper") ||
    low.includes("试题") ||
    low.includes("真题")
  ) {
    docType = "QP";
    signals.push("文档类型 QP (试题卷)");
  } else if (
    low.includes("booklet") ||
    low.includes("insert") ||
    low.includes("formula") ||
    low.includes("data")
  ) {
    docType = "OTHER";
    signals.push("文档类型 资料/公式手册");
  }

  // 5. Resolve Spec Year & Friendly Unit Label
  const subMeta = SUBJECT_MAP[subjectSlug];
  const unitMeta = getUnitMeta(subjectSlug, unitCode);
  const specYear =
    /^W[A-Z]{2}0\d$/i.test(unitCode) && subMeta?.currentSpecYear === 2018
      ? 2013
      : subMeta?.currentSpecYear ?? 2018;
  const unitLabel = unitMeta?.nameEn || unitCode;

  // Confidence rating
  const hasRealUnit = unitCode !== "CUSTOM";
  const hasRealDate = year !== null && month !== null;
  const confidence: ParsedPaperMeta["confidence"] =
    hasRealUnit && hasRealDate ? "high" : hasRealUnit || hasRealDate ? "medium" : "low";

  return {
    subjectSlug,
    unitCode,
    variant,
    unitLabel,
    year: finalYear,
    month: finalMonth,
    monthOrder: finalMonthOrder,
    docType,
    specYear,
    confidence,
    detectedSignals: signals,
  };
}

export function buildCleanUploadedFilename(
  unitCode: string,
  variant: string,
  year: number,
  month: ExamMonth,
  docType: DocType
): string {
  const safeCode = unitCode.replace(/[^A-Za-z0-9-]/g, "").toUpperCase() || "CUSTOM";
  const varPart = variant && variant !== "01" ? `_${variant.replace(/[^A-Za-z0-9]/g, "")}` : "";
  return `${safeCode}${varPart}_${year}_${month}_${docType}.pdf`;
}

export function formatBytesText(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
