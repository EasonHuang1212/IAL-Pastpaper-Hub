import rawCatalog from "@/data/catalog.json";
import { loadCustomPapers } from "./custom-catalog";
import { EXAM_MONTHS, SUBJECT_MAP, SUBJECTS, getUnitMeta } from "./subjects";
import type {
  CatalogIndex,
  DocType,
  ExamMonth,
  PaperAsset,
  PaperBundle,
  SubjectStats,
} from "./types";

const catalog = rawCatalog as unknown as CatalogIndex;

let paperByIdMap: Map<string, PaperAsset> | null = null;

function getPaperMap(): Map<string, PaperAsset> {
  if (!paperByIdMap) {
    paperByIdMap = new Map<string, PaperAsset>();
    for (const p of catalog.papers) {
      paperByIdMap.set(p.id, p);
    }
  }
  return paperByIdMap;
}

export function getCatalogSummary(extraPapers: PaperAsset[] = []) {
  return {
    generatedAt: catalog.generatedAt,
    source: catalog.source,
    totalPapers: catalog.totalPapers + extraPapers.length,
    uploadedPapers: extraPapers.length,
    subjects: catalog.subjects,
  };
}

export function getPaperById(id: string): PaperAsset | undefined {
  return getPaperMap().get(id);
}

export async function findPaperByIdAsync(id: string): Promise<PaperAsset | undefined> {
  const official = getPaperMap().get(id);
  if (official) return official;
  const custom = await loadCustomPapers();
  return custom.find((p) => p.id === id);
}

export async function findPapersByIdsAsync(ids: string[]): Promise<PaperAsset[]> {
  const map = getPaperMap();
  const custom = await loadCustomPapers();
  const customMap = new Map(custom.map((p) => [p.id, p]));
  const out: PaperAsset[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    const item = map.get(id) ?? customMap.get(id);
    if (item) {
      seen.add(id);
      out.push(item);
    }
  }
  return out;
}

export interface SessionGroup {
  sessionKey: string; // e.g. "2025-June"
  year: number;
  month: ExamMonth;
  monthOrder: 1 | 6 | 10;
  bundleCount: number;
  qpCount: number;
  msCount: number;
  erCount: number;
  bundles: PaperBundle[];
}

export interface CatalogQueryOptions {
  subject?: string; // subject slug or "all"
  year?: number | null;
  month?: ExamMonth | "all";
  unit?: string; // unitCode or "all"
  spec?: "current" | "legacy" | "all";
  docType?: DocType | "all";
  q?: string;
  onlyUploaded?: boolean;
}

export interface CatalogQueryResult {
  totalBundles: number;
  totalFiles: number;
  uploadedFilesCount: number;
  sessions: SessionGroup[];
  facets: {
    years: { year: number; count: number }[];
    months: { month: ExamMonth; count: number }[];
    units: {
      unitCode: string;
      unitNameZh: string;
      unitNameEn: string;
      level: string;
      count: number;
    }[];
    specCounts: { current: number; legacy: number; all: number };
  };
  activeSubjectStats: SubjectStats | null;
}

function buildBundles(papers: PaperAsset[]): PaperBundle[] {
  const bundleMap = new Map<string, PaperBundle>();

  for (const p of papers) {
    const bundleKey = `${p.subjectSlug}|${p.year}|${p.month}|${p.unitCode}|${p.variant}`;
    let bundle = bundleMap.get(bundleKey);
    if (!bundle) {
      const unitMeta = getUnitMeta(p.subjectSlug, p.unitCode);
      bundle = {
        bundleKey,
        subjectSlug: p.subjectSlug,
        specYear: p.specYear,
        unitCode: p.unitCode,
        variant: p.variant,
        unitLabel: unitMeta?.nameEn || p.unitLabel || p.unitCode,
        unitNameZh: unitMeta?.nameZh || p.unitLabel || p.unitCode,
        level: unitMeta?.level ?? "IAL",
        year: p.year,
        month: p.month,
        monthOrder: p.monthOrder,
        others: [],
      };
      bundleMap.set(bundleKey, bundle);
    } else if (p.specYear > bundle.specYear) {
      bundle.specYear = p.specYear;
    }

    if (p.docType === "QP" && !bundle.qp) {
      bundle.qp = p;
    } else if (p.docType === "MS" && !bundle.ms) {
      bundle.ms = p;
    } else if (p.docType === "ER" && !bundle.er) {
      bundle.er = p;
    } else {
      bundle.others.push(p);
    }
  }

  return Array.from(bundleMap.values()).sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    if (b.monthOrder !== a.monthOrder) return b.monthOrder - a.monthOrder;
    if (a.subjectSlug !== b.subjectSlug) return a.subjectSlug.localeCompare(b.subjectSlug);
    if (a.unitCode !== b.unitCode) return a.unitCode.localeCompare(b.unitCode);
    return a.variant.localeCompare(b.variant);
  });
}

function matchesSearch(bundle: PaperBundle, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const sub = SUBJECT_MAP[bundle.subjectSlug];
  const monthZh =
    bundle.month === "January"
      ? "1月 冬季 jan january"
      : bundle.month === "June"
        ? "5月 6月 夏季 jun may june"
        : "10月 秋季 oct october";
  const hasUploaded =
    bundle.qp?.source === "uploaded" ||
    bundle.ms?.source === "uploaded" ||
    bundle.er?.source === "uploaded" ||
    bundle.others.some((o) => o.source === "uploaded");

  const haystack = [
    bundle.unitCode,
    bundle.variant,
    bundle.unitLabel,
    bundle.unitNameZh,
    String(bundle.year),
    bundle.month,
    monthZh,
    bundle.level,
    String(bundle.specYear),
    sub?.nameEn ?? "",
    sub?.nameZh ?? "",
    sub?.code ?? "",
    bundle.qp?.title ?? "",
    bundle.ms?.title ?? "",
    hasUploaded ? "uploaded 自传 自定义" : "",
  ]
    .join(" ")
    .toLowerCase();

  return tokens.every((tok) => haystack.includes(tok));
}

export function queryCatalog(
  options: CatalogQueryOptions,
  extraPapers: PaperAsset[] = []
): CatalogQueryResult {
  const subjectSlug = options.subject && options.subject !== "all" ? options.subject : "all";
  const specFilter = options.spec ?? "all";
  const monthFilter = options.month && options.month !== "all" ? options.month : "all";
  const yearFilter = options.year ?? null;
  const unitFilter = options.unit && options.unit !== "all" ? options.unit.toUpperCase() : "all";
  const docTypeFilter = options.docType && options.docType !== "all" ? options.docType : "all";
  const onlyUploaded = Boolean(options.onlyUploaded);
  const queryTokens = (options.q ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  // Merge custom uploaded papers first so user uploads take priority & pair cleanly with official files
  const mergedPapers = onlyUploaded
    ? extraPapers
    : extraPapers.length > 0
      ? [...extraPapers, ...catalog.papers]
      : catalog.papers;

  const subjectPapers =
    subjectSlug === "all"
      ? mergedPapers
      : mergedPapers.filter((p) => p.subjectSlug === subjectSlug);

  const allSubjectBundles = buildBundles(subjectPapers);

  let currentCount = 0;
  let legacyCount = 0;
  for (const b of allSubjectBundles) {
    const sub = SUBJECT_MAP[b.subjectSlug];
    const isCurrent = sub ? b.specYear >= sub.currentSpecYear : true;
    if (isCurrent) currentCount++;
    else legacyCount++;
  }

  const specAndSearchBundles = allSubjectBundles.filter((b) => {
    const sub = SUBJECT_MAP[b.subjectSlug];
    const isCurrent = sub ? b.specYear >= sub.currentSpecYear : true;
    if (specFilter === "current" && !isCurrent) return false;
    if (specFilter === "legacy" && isCurrent) return false;
    if (!matchesSearch(b, queryTokens)) return false;
    if (docTypeFilter !== "all") {
      if (docTypeFilter === "QP" && !b.qp) return false;
      if (docTypeFilter === "MS" && !b.ms) return false;
      if (docTypeFilter === "ER" && !b.er) return false;
      if (docTypeFilter === "OTHER" && b.others.length === 0) return false;
    }
    return true;
  });

  const yearCounts = new Map<number, number>();
  const monthCounts = new Map<ExamMonth, number>([
    ["January", 0],
    ["June", 0],
    ["October", 0],
  ]);
  const unitCounts = new Map<
    string,
    { unitCode: string; unitNameZh: string; unitNameEn: string; level: string; count: number }
  >();

  for (const b of specAndSearchBundles) {
    yearCounts.set(b.year, (yearCounts.get(b.year) ?? 0) + 1);
    monthCounts.set(b.month, (monthCounts.get(b.month) ?? 0) + 1);
    const existingUnit = unitCounts.get(b.unitCode);
    if (existingUnit) {
      existingUnit.count++;
    } else {
      unitCounts.set(b.unitCode, {
        unitCode: b.unitCode,
        unitNameZh: b.unitNameZh,
        unitNameEn: b.unitLabel,
        level: b.level,
        count: 1,
      });
    }
  }

  const filteredBundles = specAndSearchBundles.filter((b) => {
    if (yearFilter !== null && b.year !== yearFilter) return false;
    if (monthFilter !== "all" && b.month !== monthFilter) return false;
    if (unitFilter !== "all" && b.unitCode !== unitFilter) return false;
    return true;
  });

  const sessionMap = new Map<string, SessionGroup>();
  let totalFiles = 0;

  for (const b of filteredBundles) {
    const fileCount = (b.qp ? 1 : 0) + (b.ms ? 1 : 0) + (b.er ? 1 : 0) + b.others.length;
    totalFiles += fileCount;

    const sessionKey = `${b.year}-${b.month}`;
    let group = sessionMap.get(sessionKey);
    if (!group) {
      group = {
        sessionKey,
        year: b.year,
        month: b.month,
        monthOrder: b.monthOrder,
        bundleCount: 0,
        qpCount: 0,
        msCount: 0,
        erCount: 0,
        bundles: [],
      };
      sessionMap.set(sessionKey, group);
    }
    group.bundles.push(b);
    group.bundleCount++;
    if (b.qp) group.qpCount++;
    if (b.ms) group.msCount++;
    if (b.er) group.erCount++;
  }

  const sessions = Array.from(sessionMap.values()).sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return b.monthOrder - a.monthOrder;
  });

  const activeSubjectStats =
    subjectSlug === "all"
      ? null
      : catalog.subjects.find((s) => s.slug === subjectSlug) ?? null;

  return {
    totalBundles: filteredBundles.length,
    totalFiles,
    uploadedFilesCount: extraPapers.length,
    sessions,
    facets: {
      years: Array.from(yearCounts.entries())
        .map(([year, count]) => ({ year, count }))
        .sort((a, b) => b.year - a.year),
      months: EXAM_MONTHS.map((m) => ({
        month: m.value,
        count: monthCounts.get(m.value) ?? 0,
      })),
      units: Array.from(unitCounts.values()).sort((a, b) => a.unitCode.localeCompare(b.unitCode)),
      specCounts: {
        current: currentCount,
        legacy: legacyCount,
        all: allSubjectBundles.length,
      },
    },
    activeSubjectStats,
  };
}

export function getSubjectsWithStats(extraPapers: PaperAsset[] = []) {
  const statsMap = new Map(catalog.subjects.map((s) => [s.slug, s]));
  const extraBySub = new Map<string, PaperAsset[]>();
  for (const p of extraPapers) {
    const arr = extraBySub.get(p.subjectSlug) ?? [];
    arr.push(p);
    extraBySub.set(p.subjectSlug, arr);
  }

  return SUBJECTS.map((meta) => {
    const base = statsMap.get(meta.slug) ?? {
      slug: meta.slug,
      totalFiles: 0,
      qpCount: 0,
      msCount: 0,
      erCount: 0,
      years: [],
      months: [],
      units: [],
      latestYear: null,
      latestMonth: null,
    };
    const extras = extraBySub.get(meta.slug) ?? [];
    if (extras.length === 0) return { ...meta, stats: base };

    // Determine newest year/month across official + uploaded papers
    let latestYear = base.latestYear;
    let latestMonth = base.latestMonth;
    let latestScore =
      (latestYear ?? 0) * 100 +
      (latestMonth === "October" ? 10 : latestMonth === "June" ? 6 : latestMonth === "January" ? 1 : 0);

    for (const e of extras) {
      const score = e.year * 100 + e.monthOrder;
      if (score > latestScore) {
        latestScore = score;
        latestYear = e.year;
        latestMonth = e.month;
      }
    }

    return {
      ...meta,
      stats: {
        ...base,
        totalFiles: base.totalFiles + extras.length,
        qpCount: base.qpCount + extras.filter((p) => p.docType === "QP").length,
        msCount: base.msCount + extras.filter((p) => p.docType === "MS").length,
        erCount: base.erCount + extras.filter((p) => p.docType === "ER").length,
        latestYear,
        latestMonth,
      },
    };
  });
}
