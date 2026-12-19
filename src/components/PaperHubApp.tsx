"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudUpload,
  Columns2,
  FileText,
  GraduationCap,
  LayoutGrid,
  LayoutList,
  Layers,
  Leaf,
  List,
  Loader2,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Snowflake,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { CatalogQueryResult, SessionGroup } from "@/lib/catalog";
import type { StorageRuntimeInfo } from "@/lib/storage";
import { EXAM_MONTHS, getMonthMeta, SUBJECT_MAP } from "@/lib/subjects";
import type { DocType, ExamMonth, PaperAsset, PaperBundle } from "@/lib/types";
import { BasketDrawer } from "./BasketDrawer";
import { CloudflareGuideModal } from "./CloudflareGuideModal";
import { LatestSessionModal } from "./LatestSessionModal";
import { MultiSelectDropdown } from "./MultiSelectDropdown";
import { PdfPreviewModal } from "./PdfPreviewModal";
import { SessionGroupCard } from "./SessionGroupCard";
import {
  SUBJECT_ACCENT_STYLES,
  SUBJECT_ICONS,
  SubjectSidebar,
  type SubjectWithStats,
} from "./SubjectSidebar";
import { UploadPaperModal } from "./UploadPaperModal";

interface PaperHubAppProps {
  initialSummary: {
    generatedAt: string;
    totalPapers: number;
    uploadedPapers: number;
  };
  initialStorage: StorageRuntimeInfo;
  initialSubjects: SubjectWithStats[];
  initialResult: CatalogQueryResult;
  initialSubjectSlug: string;
}

interface ToastState {
  id: number;
  type: "success" | "error" | "info";
  message: string;
}

const PRACTICED_STORAGE_KEY = "ial-practiced-bundles-v1";

const DOC_TYPE_OPTIONS: { value: DocType; label: string; sublabel: string }[] = [
  { value: "QP", label: "QP 试题卷", sublabel: "Question Paper" },
  { value: "MS", label: "MS 官方答案", sublabel: "Mark Scheme" },
  { value: "ER", label: "ER 考官报告", sublabel: "Examiner Report" },
  { value: "OTHER", label: "其他资料", sublabel: "Booklet / Insert" },
];

export function PaperHubApp({
  initialSummary,
  initialStorage,
  initialSubjects,
  initialResult,
  initialSubjectSlug,
}: PaperHubAppProps) {
  // Multi-select filter state
  const [subject, setSubject] = useState<string>(initialSubjectSlug);
  const [spec, setSpec] = useState<"current" | "all" | "legacy">("current");
  const [selectedMonths, setSelectedMonths] = useState<ExamMonth[]>([]);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [selectedDocTypes, setSelectedDocTypes] = useState<string[]>([]);
  const [onlyUploaded, setOnlyUploaded] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [groupBy, setGroupBy] = useState<"session" | "unit">("session");
  const [viewLayout, setViewLayout] = useState<"grid" | "list">("grid");
  const [reloadTick, setReloadTick] = useState<number>(0);

  // Data state
  const [summary, setSummary] = useState(initialSummary);
  const [result, setResult] = useState<CatalogQueryResult>(initialResult);
  const [storage, setStorage] = useState<StorageRuntimeInfo>(initialStorage);
  const [subjects, setSubjects] = useState<SubjectWithStats[]>(initialSubjects);
  const [loading, setLoading] = useState<boolean>(false);

  // UI overlays
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [previewState, setPreviewState] = useState<{
    bundle: PaperBundle;
    tab: "QP" | "MS" | "ER";
  } | null>(null);
  const [basketMap, setBasketMap] = useState<Map<string, PaperAsset>>(new Map());
  const [practicedKeys, setPracticedKeys] = useState<Set<string>>(new Set());
  const [basketOpen, setBasketOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [latestModalOpen, setLatestModalOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const unitStripRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    try {
      const raw = localStorage.getItem(PRACTICED_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw) as string[];
        if (Array.isArray(arr)) setPracticedKeys(new Set(arr));
      }
    } catch {
      // ignore
    }
  }, []);

  const togglePracticed = useCallback((bundleKey: string) => {
    setPracticedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(bundleKey)) next.delete(bundleKey);
      else next.add(bundleKey);
      try {
        localStorage.setItem(PRACTICED_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ial-theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (
        (e.key === "/" && !inInput) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput.trim()), 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const showToast = useCallback((type: ToastState["type"], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  // Multi-select API query
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    const params = new URLSearchParams({
      subject: onlyUploaded ? "all" : subject,
      spec: onlyUploaded ? "all" : spec,
      q: debouncedQuery,
      uploaded: onlyUploaded ? "1" : "0",
    });
    if (selectedMonths.length > 0) params.set("months", selectedMonths.join(","));
    if (selectedYears.length > 0) params.set("years", selectedYears.join(","));
    if (selectedUnits.length > 0) params.set("units", selectedUnits.join(","));
    if (selectedDocTypes.length > 0) params.set("docTypes", selectedDocTypes.join(","));

    fetch(`/api/catalog?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setResult(data.result);
        if (data.storage) setStorage(data.storage);
        if (data.subjects) setSubjects(data.subjects);
        if (data.summary) setSummary(data.summary);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          showToast("error", "加载目录失败，请重试。");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
  }, [
    subject,
    spec,
    selectedMonths,
    selectedYears,
    selectedUnits,
    selectedDocTypes,
    onlyUploaded,
    debouncedQuery,
    reloadTick,
    showToast,
  ]);

  const handleSelectSubject = (slug: string) => {
    setOnlyUploaded(false);
    setSubject(slug);
    setSelectedYears([]);
    setSelectedMonths([]);
    setSelectedUnits([]);
    setSelectedDocTypes([]);
    setSpec("current");
  };

  const handleResetFilters = () => {
    setOnlyUploaded(false);
    setSpec("all");
    setSelectedMonths([]);
    setSelectedYears([]);
    setSelectedUnits([]);
    setSelectedDocTypes([]);
    setSearchInput("");
    setDebouncedQuery("");
  };

  const toggleMonth = (m: ExamMonth) => {
    setSelectedMonths((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const toggleUnit = (unitDisplay: string) => {
    setSelectedUnits((prev) =>
      prev.includes(unitDisplay) ? prev.filter((x) => x !== unitDisplay) : [...prev, unitDisplay]
    );
  };

  const selectLevelUnits = (level: "IAS" | "IA2") => {
    const matching = result.facets.units
      .filter((u) => u.level === level)
      .map((u) => u.unitDisplay);
    if (matching.length === 0) return;
    const allAlreadySelected = matching.every((u) => selectedUnits.includes(u));
    if (allAlreadySelected) {
      setSelectedUnits((prev) => prev.filter((u) => !matching.includes(u)));
    } else {
      setSelectedUnits((prev) => Array.from(new Set([...prev, ...matching])));
    }
  };

  const selectedPaperIds = useMemo(() => new Set(basketMap.keys()), [basketMap]);
  const basketItems = useMemo(() => Array.from(basketMap.values()), [basketMap]);

  const handleTogglePapers = useCallback((papers: PaperAsset[]) => {
    if (papers.length === 0) return;
    setBasketMap((prev) => {
      const next = new Map(prev);
      const allPresent = papers.every((p) => next.has(p.id));
      if (allPresent) {
        for (const p of papers) next.delete(p.id);
      } else {
        for (const p of papers) next.set(p.id, p);
      }
      return next;
    });
  }, []);

  const handleRemoveBasketItem = useCallback((id: string) => {
    setBasketMap((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const handleClearBasket = useCallback(() => {
    setBasketMap(new Map());
  }, []);

  const handleDownloadZip = useCallback(
    async (papers: PaperAsset[], zipName: string, label: string) => {
      try {
        showToast("info", `正在准备 ${label} (${papers.length} 份 PDF)...`);
        const res = await fetch("/api/download-batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paperIds: papers.map((p) => p.id),
            zipName,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `HTTP ${res.status}`);
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${zipName.replace(/[^A-Za-z0-9._-]+/g, "_")}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("success", `已开始下载 ${label} ZIP 压缩包`);
      } catch (err) {
        showToast("error", `打包失败：${(err as Error).message}`);
      }
    },
    [showToast]
  );

  const practicedProgress = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const s of result.sessions) {
      for (const b of s.bundles) {
        total++;
        if (practicedKeys.has(b.bundleKey)) done++;
      }
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }, [result.sessions, practicedKeys]);

  const unitGroups = useMemo(() => {
    if (groupBy !== "unit") return [];
    const map = new Map<
      string,
      {
        unitDisplay: string;
        unitNameZh: string;
        unitLabel: string;
        level: string;
        bundles: PaperBundle[];
      }
    >();
    for (const session of result.sessions) {
      for (const b of session.bundles) {
        const key = `${b.subjectSlug}|${b.unitDisplay}`;
        let entry = map.get(key);
        if (!entry) {
          entry = {
            unitDisplay: b.unitDisplay,
            unitNameZh: b.unitNameZh,
            unitLabel: b.unitLabel,
            level: b.level,
            bundles: [],
          };
          map.set(key, entry);
        }
        entry.bundles.push(b);
      }
    }
    return Array.from(map.values());
  }, [groupBy, result.sessions]);

  const activeSubjectMeta = !onlyUploaded && subject !== "all" ? SUBJECT_MAP[subject] : null;
  const activeAccent =
    SUBJECT_ACCENT_STYLES[activeSubjectMeta?.accent ?? "sky"] ?? SUBJECT_ACCENT_STYLES.sky;
  const ActiveSubjectIcon = activeSubjectMeta
    ? SUBJECT_ICONS[activeSubjectMeta.slug] ?? BookOpen
    : onlyUploaded
      ? CloudUpload
      : GraduationCap;

  const hasActiveFilters =
    selectedMonths.length > 0 ||
    selectedYears.length > 0 ||
    selectedUnits.length > 0 ||
    selectedDocTypes.length > 0 ||
    debouncedQuery.length > 0 ||
    onlyUploaded;

  const yearOptions = useMemo(
    () =>
      result.facets.years.map((y) => ({
        value: String(y.year),
        label: `${y.year} 年`,
        count: y.count,
      })),
    [result.facets.years]
  );

  const unitOptions = useMemo(
    () =>
      result.facets.units.map((u) => ({
        value: u.unitDisplay,
        label: `${u.unitDisplay} · ${u.unitNameZh}`,
        sublabel: u.unitNameEn !== u.unitNameZh ? u.unitNameEn : u.level,
        count: u.count,
      })),
    [result.facets.units]
  );

  const hasIasUnits = result.facets.units.some((u) => u.level === "IAS");
  const hasIa2Units = result.facets.units.some((u) => u.level === "IA2");

  // SVG circular mastery ring math
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - practicedProgress.pct / 100);

  return (
    <div className="app-canvas min-h-dvh text-[var(--fg-primary)]">
      {/* Frosted Editorial Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-[1640px] items-center justify-between gap-3 px-4 lg:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="打开学科导航菜单"
              className="btn-tactile inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-500 text-white shadow-md">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-black tracking-tight sm:text-base">
                    IAL PaperHub
                  </span>
                  <span className="hidden rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 sm:inline">
                    Edexcel Studio
                  </span>
                </div>
                <p className="hidden text-[11px] font-medium text-[var(--fg-muted)] sm:block">
                  培生爱德思 A-Level 真题与个人卷库
                </p>
              </div>
            </div>
          </div>

          {/* Centered Pill Search Bar */}
          <div className="relative flex-1 max-w-lg">
            <label htmlFor="paper-search" className="sr-only">
              搜索单元、学科、年份或考试月
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
              aria-hidden="true"
            />
            <input
              id="paper-search"
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="搜索 Unit 1 / Unit P1、年份、考季或学科..."
              className="h-10 w-full rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-14 pl-10 text-sm text-[var(--fg-primary)] shadow-2xs placeholder:text-[var(--fg-muted)] transition-all focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="清空搜索词"
                className="absolute top-1/2 right-3 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--fg-muted)] sm:inline">
                /
              </kbd>
            )}
          </div>

          {/* Action Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-4 text-xs font-bold text-white shadow-sm hover:from-indigo-700 hover:to-blue-700"
              title="拖入个人 PDF 试卷自动识别归类至 R2"
            >
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">上传试卷</span>
            </button>

            <button
              type="button"
              onClick={() => setLatestModalOpen(true)}
              className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--fg-secondary)] hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300"
              title="实时检测官网新考季解禁状态 / PaperLords 与全网快捷直达"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span className="hidden xl:inline">新考季检测</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Cloudflare R2 存储与限额熔断状态"
              title={storage.modeLabel}
              className="btn-tactile inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-sky-600 hover:border-sky-500/60 dark:text-sky-400"
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "切换到明亮象牙白主题" : "切换到午夜极光暗色主题"}
              className="btn-tactile inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)]"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setBasketOpen(true)}
              className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-slate-900 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-950"
              aria-label={`打开批量下载篮，当前已选 ${basketItems.length} 份文件`}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">下载篮</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-bold tabular-nums dark:bg-slate-900/15">
                {basketItems.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Floating Layout */}
      <div className="mx-auto flex max-w-[1640px]">
        <SubjectSidebar
          subjects={subjects}
          activeSubject={subject}
          onlyUploaded={onlyUploaded}
          totalCatalogFiles={summary.totalPapers}
          uploadedCount={summary.uploadedPapers}
          onSelectSubject={handleSelectSubject}
          onToggleOnlyUploaded={() => {
            setOnlyUploaded((v) => !v);
            setSelectedMonths([]);
            setSelectedYears([]);
            setSelectedUnits([]);
            setSelectedDocTypes([]);
          }}
          onOpenUpload={() => setUploadOpen(true)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main id="main-content" className="min-w-0 flex-1 px-4 py-5 pb-28 sm:px-6 lg:px-7 space-y-5">
          {/* Atmospheric Aurora Subject Hero Banner */}
          <div
            className={`glass-dock relative overflow-hidden rounded-[28px] bg-gradient-to-br p-5 sm:p-6 ${
              onlyUploaded
                ? "from-violet-600/12 via-purple-500/8 to-fuchsia-500/10"
                : activeAccent.heroBg
            }`}
          >
            {/* Subtle Decorative Aurora Orb */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-gradient-to-br opacity-20 blur-3xl ${
                onlyUploaded ? "from-violet-500 to-fuchsia-500" : activeAccent.gradient
              }`}
            />

            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${
                    onlyUploaded ? "from-violet-600 to-purple-500" : activeAccent.gradient
                  }`}
                >
                  <ActiveSubjectIcon className="h-7 w-7" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <h1 className="text-2xl font-black tracking-tight text-[var(--fg-primary)] sm:text-[28px]">
                      {onlyUploaded
                        ? "我的自传卷库"
                        : activeSubjectMeta
                          ? activeSubjectMeta.nameZh
                          : "全部 IAL 热门学科"}
                    </h1>
                    {activeSubjectMeta && (
                      <span className="text-sm font-semibold text-[var(--fg-muted)] sm:text-base">
                        {activeSubjectMeta.nameEn}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 max-w-2xl text-sm text-[var(--fg-secondary)]">
                    {onlyUploaded
                      ? "您上传并由平台自动识别归类的个人 PDF 试卷库，持久化保存在亚太区 Cloudflare R2。"
                      : activeSubjectMeta
                        ? activeSubjectMeta.descriptionZh
                        : `完整收录 ${subjects.length} 门热门 IAL 学科共 ${summary.totalPapers.toLocaleString()} 份官网公开真题、答案与考官报告。`}
                  </p>

                  {/* Compact Glass Stat Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-bold tabular-nums text-[var(--fg-primary)] shadow-2xs ring-1 ring-[var(--border-default)]">
                      <span>{result.totalBundles}</span>
                      <span className="font-medium text-[var(--fg-muted)]">套真题</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-bold tabular-nums text-[var(--brand-primary)] shadow-2xs ring-1 ring-[var(--border-default)]">
                      <span>{result.totalFiles}</span>
                      <span className="font-medium text-[var(--fg-muted)]">份 PDF</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadOpen(true)}
                      className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-violet-500/12 px-3 py-1 text-xs font-bold tabular-nums text-violet-700 ring-1 ring-violet-500/20 hover:bg-violet-500/20 dark:text-violet-300"
                    >
                      <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{summary.uploadedPapers} 自传</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Animated SVG Circular Revision Mastery Ring */}
              <div className="flex items-center gap-3.5 self-start rounded-2xl bg-[var(--bg-surface)]/85 px-4 py-3 shadow-sm ring-1 ring-[var(--border-default)] backdrop-blur-md md:self-center shrink-0">
                <div className="relative flex h-16 w-16 items-center justify-center">
                  <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5.5"
                      className="text-slate-200 dark:text-slate-800"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke={activeAccent.ringStroke}
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500 ease-out"
                    />
                  </svg>
                  <span className="absolute text-xs font-black tabular-nums text-[var(--fg-primary)]">
                    {practicedProgress.pct}%
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-[var(--fg-primary)]">复习刷题进度</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                    已刷 {practicedProgress.done} / {practicedProgress.total} 套
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    点击卡片右上角圆圈打卡
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sleek Single-Deck Multi-Select Filter Dock */}
          <div className="glass-dock relative z-20 rounded-[24px] p-4 space-y-3">
            {/* Row 1: Exam Months Multi-Select + Multi-Select Popover Dropdowns + View Switchers */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {/* Exam Month Multi-Select Segmented Pills */}
                <div
                  role="group"
                  aria-label="考试月多选"
                  className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-[var(--bg-subtle)]/80 p-1"
                >
                  <button
                    type="button"
                    aria-pressed={selectedMonths.length === 0}
                    onClick={() => setSelectedMonths([])}
                    className={`btn-tactile inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-bold transition-all ${
                      selectedMonths.length === 0
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <span>全部考季</span>
                  </button>
                  {EXAM_MONTHS.map((m) => {
                    const count =
                      result.facets.months.find((x) => x.month === m.value)?.count ?? 0;
                    const active = selectedMonths.includes(m.value);
                    const MonthIcon =
                      m.value === "January" ? Snowflake : m.value === "June" ? Sun : Leaf;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleMonth(m.value)}
                        title="点击可多选多个考季"
                        className={`btn-tactile inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition-all ${
                          active
                            ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs"
                            : "text-[var(--fg-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--fg-primary)]"
                        }`}
                      >
                        {active ? (
                          <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                        ) : (
                          <MonthIcon className="h-3 w-3 opacity-75" aria-hidden="true" />
                        )}
                        <span>{m.labelZh.replace("考季", "")}</span>
                        <span className="text-[10px] font-medium opacity-75 tabular-nums">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Multi-Select Popovers: Year, Unit, DocType */}
                <MultiSelectDropdown
                  label="年份"
                  placeholder={`年份 (${result.facets.years.length})`}
                  options={yearOptions}
                  selected={selectedYears}
                  onChange={setSelectedYears}
                  icon={<Calendar className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                  maxWidthClass="min-w-[106px]"
                />

                <MultiSelectDropdown
                  label="Unit 单元"
                  placeholder={`Unit (${result.facets.units.length})`}
                  options={unitOptions}
                  selected={selectedUnits}
                  onChange={setSelectedUnits}
                  icon={<Layers className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                  maxWidthClass="min-w-[116px]"
                />

                <MultiSelectDropdown
                  label="文件类型"
                  placeholder="类型"
                  options={DOC_TYPE_OPTIONS}
                  selected={selectedDocTypes}
                  onChange={setSelectedDocTypes}
                  icon={<FileText className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                  maxWidthClass="min-w-[96px]"
                />

                {!onlyUploaded && result.facets.specCounts.legacy > 0 && (
                  <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setSpec("current");
                        setSelectedUnits([]);
                        setSelectedYears([]);
                      }}
                      className={`h-8 cursor-pointer rounded-lg px-2.5 font-bold transition-colors ${
                        spec === "current"
                          ? "bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                      }`}
                    >
                      新考纲
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSpec("all");
                        setSelectedUnits([]);
                      }}
                      className={`h-8 cursor-pointer rounded-lg px-2.5 font-bold transition-colors ${
                        spec === "all"
                          ? "bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                      }`}
                    >
                      全部
                    </button>
                  </div>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-blue-600 hover:bg-[var(--brand-soft)] dark:text-sky-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>清空</span>
                  </button>
                )}

                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" aria-label="加载中" />
                )}
              </div>

              {/* Right: Card/List Toggle + GroupBy Toggle */}
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-[var(--bg-subtle)]/80 p-1">
                  <button
                    type="button"
                    onClick={() => setViewLayout("grid")}
                    aria-label="Bento 卡片视图"
                    title="Bento 卡片网格"
                    className={`btn-tactile inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-lg transition-all ${
                      viewLayout === "grid"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewLayout("list")}
                    aria-label="紧凑列表视图"
                    title="紧凑列表"
                    className={`btn-tactile inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-lg transition-all ${
                      viewLayout === "list"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="inline-flex rounded-xl bg-[var(--bg-subtle)]/80 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setGroupBy("session")}
                    className={`btn-tactile inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-bold transition-all ${
                      groupBy === "session"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>按考季</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupBy("unit")}
                    className={`btn-tactile inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-bold transition-all ${
                      groupBy === "unit"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>按 Unit</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Clean Single-Line Scrollable Multi-Select Unit Strip with Scroll Cue */}
            {activeSubjectMeta && result.facets.units.length > 0 && (
              <div className="relative flex items-center gap-1.5 border-t border-[var(--border-default)] pt-3">
                <div
                  ref={unitStripRef}
                  className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto pr-8"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedUnits([])}
                    className={`btn-tactile shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                      selectedUnits.length === 0
                        ? "bg-slate-900 text-white shadow-2xs dark:bg-white dark:text-slate-950"
                        : "bg-[var(--bg-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    全部 Unit
                  </button>

                  {hasIasUnits && hasIa2Units && (
                    <>
                      <button
                        type="button"
                        onClick={() => selectLevelUnits("IAS")}
                        className="btn-tactile shrink-0 cursor-pointer rounded-full border border-dashed border-sky-500/50 bg-sky-500/8 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-500/15 dark:text-sky-300"
                      >
                        + AS 全部
                      </button>
                      <button
                        type="button"
                        onClick={() => selectLevelUnits("IA2")}
                        className="btn-tactile shrink-0 cursor-pointer rounded-full border border-dashed border-indigo-500/50 bg-indigo-500/8 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        + A2 全部
                      </button>
                    </>
                  )}

                  {result.facets.units.map((u) => {
                    const active = selectedUnits.includes(u.unitDisplay);
                    const cleanShortZh = u.unitNameZh.replace(/\s*\(.*$/, "");
                    return (
                      <button
                        key={u.unitDisplay}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleUnit(u.unitDisplay)}
                        title={`${u.unitDisplay}: ${u.unitNameEn}（点击可多选）`}
                        className={`btn-tactile inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                          active
                            ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm"
                            : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:border-blue-500/60 hover:text-[var(--fg-primary)]"
                        }`}
                      >
                        {active && <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />}
                        <span>{u.unitDisplay}</span>
                        <span className="text-[11px] font-medium opacity-75">{cleanShortZh}</span>
                      </button>
                    );
                  })}
                </div>

                {result.facets.units.length > 7 && (
                  <button
                    type="button"
                    aria-label="向右查看更多 Unit 单元"
                    title="查看更多 Unit"
                    onClick={() => {
                      unitStripRef.current?.scrollBy({ left: 260, behavior: "smooth" });
                    }}
                    className="btn-tactile shrink-0 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] shadow-xs hover:border-blue-500 hover:text-[var(--brand-primary)]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Removable Active Filter Chips */}
            {(selectedYears.length > 0 ||
              selectedMonths.length > 0 ||
              selectedUnits.length > 0 ||
              selectedDocTypes.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                <span className="text-[11px] font-bold text-[var(--fg-muted)]">已选:</span>
                {selectedYears.map((y) => (
                  <button
                    key={`tag-y-${y}`}
                    type="button"
                    onClick={() => setSelectedYears((prev) => prev.filter((x) => x !== y))}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 hover:opacity-80 dark:text-sky-300"
                  >
                    <span>{y}年</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                {selectedMonths.map((m) => (
                  <button
                    key={`tag-m-${m}`}
                    type="button"
                    onClick={() => toggleMonth(m)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-teal-500/12 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 hover:opacity-80 dark:text-teal-300"
                  >
                    <span>{getMonthMeta(m).labelZh}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                {selectedUnits.map((u) => (
                  <button
                    key={`tag-u-${u}`}
                    type="button"
                    onClick={() => toggleUnit(u)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 hover:opacity-80 dark:text-indigo-300"
                  >
                    <span>{u}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                {selectedDocTypes.map((d) => (
                  <button
                    key={`tag-d-${d}`}
                    type="button"
                    onClick={() => setSelectedDocTypes((prev) => prev.filter((x) => x !== d))}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-amber-500/14 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 hover:opacity-80 dark:text-amber-300"
                  >
                    <span>{d}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Past Paper Bento Grid / Sessions */}
          <div className="space-y-6">
            {result.sessions.length === 0 ? (
              <div className="glass-dock flex flex-col items-center justify-center rounded-[28px] border-dashed px-6 py-16 text-center">
                <BookMarked
                  className="mb-3 h-11 w-11 text-[var(--fg-muted)] opacity-45"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-[var(--fg-primary)]">
                  {onlyUploaded ? "您还没有上传过个人试卷" : "当前多选条件下未找到匹配真题"}
                </h2>
                <p className="mt-1 max-w-md text-sm text-[var(--fg-muted)]">
                  {onlyUploaded
                    ? "点击下方按钮拖入 PDF，系统会自动解析学科、年份、考试月与 Unit 并归类存入 R2。"
                    : "可以点击「新考季检测」查询培生官网解禁状态或站外直达，也可上传您手头的 PDF 试卷自动入库。"}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-5 text-xs font-bold text-white shadow-sm"
                  >
                    <CloudUpload className="h-4 w-4" aria-hidden="true" />
                    <span>上传个人试卷</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLatestModalOpen(true)}
                    className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--fg-primary)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>新考季检测 / 站外搜</span>
                  </button>
                  {!onlyUploaded && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--fg-secondary)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>清空筛选</span>
                    </button>
                  )}
                </div>
              </div>
            ) : groupBy === "session" ? (
              result.sessions.map((session, idx) => (
                <SessionGroupCard
                  key={`${onlyUploaded ? "up" : subject}-${session.sessionKey}`}
                  session={session}
                  viewLayout={viewLayout}
                  defaultCollapsed={!hasActiveFilters && idx >= 2}
                  showSubjectBadge={subject === "all" || onlyUploaded}
                  selectedPaperIds={selectedPaperIds}
                  practicedBundleKeys={practicedKeys}
                  onTogglePapers={handleTogglePapers}
                  onTogglePracticed={togglePracticed}
                  onPreviewBundle={(bundle, tab) => setPreviewState({ bundle, tab })}
                  onDownloadZip={handleDownloadZip}
                  activeSubjectSlug={subject}
                />
              ))
            ) : (
              unitGroups.map((ug) => {
                const syntheticSession: SessionGroup = {
                  sessionKey: ug.unitDisplay,
                  year: ug.bundles[0]?.year ?? 2025,
                  month: ug.bundles[0]?.month ?? "June",
                  monthOrder: ug.bundles[0]?.monthOrder ?? 6,
                  bundleCount: ug.bundles.length,
                  qpCount: ug.bundles.filter((b) => Boolean(b.qp)).length,
                  msCount: ug.bundles.filter((b) => Boolean(b.ms)).length,
                  erCount: ug.bundles.filter((b) => Boolean(b.er)).length,
                  bundles: ug.bundles,
                };
                return (
                  <section
                    key={`${ug.unitDisplay}-${ug.bundles[0]?.subjectSlug}`}
                    className="card-bento overflow-hidden rounded-[24px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/50 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`rounded-xl px-2.5 py-1 text-xs font-extrabold ring-1 ${activeAccent.unitPill}`}
                        >
                          {ug.unitDisplay}
                        </span>
                        <span className="text-sm font-bold text-[var(--fg-primary)]">
                          {ug.unitNameZh}
                        </span>
                        <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--fg-secondary)] ring-1 ring-[var(--border-default)]">
                          {ug.level}
                        </span>
                        <span className="text-xs font-medium text-[var(--fg-muted)]">
                          {ug.bundles.length} 套真题 ({syntheticSession.qpCount} QP ·{" "}
                          {syntheticSession.msCount} MS)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const allQpMs = ug.bundles
                            .flatMap((b) => [b.qp, b.ms])
                            .filter((x): x is PaperAsset => Boolean(x))
                            .slice(0, 30);
                          handleDownloadZip(
                            allQpMs,
                            `${ug.unitDisplay.replace(/\s+/g, "_")}_PastPapers_Recent`,
                            `${ug.unitDisplay} 历年专题包`
                          );
                        }}
                        className="btn-tactile inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--fg-primary)] hover:border-blue-500 hover:text-[var(--brand-primary)]"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>打包本单元近 15 套</span>
                      </button>
                    </div>
                    <ul className="divide-y divide-[var(--border-default)]">
                      {ug.bundles.map((b) => {
                        const mm = getMonthMeta(b.month);
                        return (
                          <li
                            key={b.bundleKey}
                            className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--bg-subtle)]/40"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-sm font-extrabold tabular-nums text-[var(--fg-primary)]">
                                {b.year}
                              </span>
                              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-bold text-[var(--fg-secondary)]">
                                {mm.labelZh} · {b.month}
                              </span>
                              {b.variant !== "01" && (
                                <span className="rounded-lg bg-violet-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:text-violet-300">
                                  {b.variant}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {b.qp && (
                                <a
                                  href={`/api/papers/${b.qp.id}/file?download=1`}
                                  download={b.qp.filename}
                                  className="btn-tactile inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] px-2.5 text-xs font-bold text-[var(--qp-fg)]"
                                >
                                  QP 试题
                                </a>
                              )}
                              {b.ms && (
                                <a
                                  href={`/api/papers/${b.ms.id}/file?download=1`}
                                  download={b.ms.filename}
                                  className="btn-tactile inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-bg)] px-2.5 text-xs font-bold text-[var(--ms-fg)]"
                                >
                                  MS 答案
                                </a>
                              )}
                              {b.er && (
                                <a
                                  href={`/api/papers/${b.er.id}/file?download=1`}
                                  download={b.er.filename}
                                  className="btn-tactile inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--er-border)] bg-[var(--er-bg)] px-2 text-xs font-bold text-[var(--er-fg)]"
                                >
                                  ER
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewState({ bundle: b, tab: b.qp ? "QP" : "MS" })
                                }
                                className="btn-tactile inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-default)] px-2.5 text-xs font-semibold text-[var(--fg-secondary)] hover:border-blue-500 hover:text-[var(--brand-primary)]"
                              >
                                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>对照</span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <PdfPreviewModal
        bundle={previewState?.bundle ?? null}
        initialTab={previewState?.tab ?? "QP"}
        onClose={() => setPreviewState(null)}
      />

      <BasketDrawer
        items={basketItems}
        open={basketOpen}
        onOpenChange={setBasketOpen}
        onRemoveItem={handleRemoveBasketItem}
        onClearAll={handleClearBasket}
        onDownloadZip={handleDownloadZip}
      />

      <CloudflareGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        storage={storage}
        totalPapers={summary.totalPapers}
      />

      <LatestSessionModal
        open={latestModalOpen}
        onClose={() => setLatestModalOpen(false)}
        subjectSlug={subject}
        searchQuery={searchInput}
        selectedUnits={selectedUnits}
      />

      <UploadPaperModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        defaultSubjectSlug={subject}
        onUploadSuccess={(uploaded) => {
          showToast("success", `成功解析并入库 ${uploaded.length} 份试卷至 R2！`);
          if (uploaded[0]) {
            setOnlyUploaded(false);
            setSubject(uploaded[0].subjectSlug);
            setSpec("all");
            setSelectedYears([]);
            setSelectedMonths([]);
            setSelectedUnits([]);
            setSelectedDocTypes([]);
          }
          setReloadTick((t) => t + 1);
        }}
        onDeleteSuccess={() => {
          showToast("info", "已从 R2 移除该自传试卷");
          setReloadTick((t) => t + 1);
        }}
      />

      {/* Live Toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-20 right-4 z-50 flex flex-col gap-2"
      >
        {toast && (
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-xl backdrop-blur-md ${
              toast.type === "success"
                ? "border-emerald-500/40 bg-emerald-950/95 text-emerald-100"
                : toast.type === "error"
                  ? "border-red-500/40 bg-red-950/95 text-red-100"
                  : "border-sky-500/40 bg-slate-900/95 text-slate-100"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}
