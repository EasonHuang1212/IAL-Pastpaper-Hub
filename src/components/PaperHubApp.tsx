"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BookMarked,
  Calendar,
  CheckCircle2,
  Cloud,
  Filter,
  GraduationCap,
  LayoutList,
  Loader2,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { CatalogQueryResult, SessionGroup } from "@/lib/catalog";
import type { StorageRuntimeInfo } from "@/lib/storage";
import { EXAM_MONTHS, getMonthMeta, SUBJECT_MAP } from "@/lib/subjects";
import type { ExamMonth, PaperAsset, PaperBundle } from "@/lib/types";
import { BasketDrawer } from "./BasketDrawer";
import { CloudflareGuideModal } from "./CloudflareGuideModal";
import { LatestSessionHelper } from "./LatestSessionHelper";
import { PdfPreviewModal } from "./PdfPreviewModal";
import { SessionGroupCard } from "./SessionGroupCard";
import { SubjectSidebar, type SubjectWithStats } from "./SubjectSidebar";

interface PaperHubAppProps {
  initialSummary: {
    generatedAt: string;
    totalPapers: number;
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

export function PaperHubApp({
  initialSummary,
  initialStorage,
  initialSubjects,
  initialResult,
  initialSubjectSlug,
}: PaperHubAppProps) {
  // Filter state
  const [subject, setSubject] = useState<string>(initialSubjectSlug);
  const [spec, setSpec] = useState<"current" | "all" | "legacy">("current");
  const [month, setMonth] = useState<ExamMonth | "all">("all");
  const [year, setYear] = useState<string>("all");
  const [unit, setUnit] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [groupBy, setGroupBy] = useState<"session" | "unit">("session");

  // Data state
  const [result, setResult] = useState<CatalogQueryResult>(initialResult);
  const [storage, setStorage] = useState<StorageRuntimeInfo>(initialStorage);
  const [subjects] = useState<SubjectWithStats[]>(initialSubjects);
  const [loading, setLoading] = useState<boolean>(false);

  // UI state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [previewState, setPreviewState] = useState<{
    bundle: PaperBundle;
    tab: "QP" | "MS" | "ER";
  } | null>(null);
  const [basketMap, setBasketMap] = useState<Map<string, PaperAsset>>(new Map());
  const [basketOpen, setBasketOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  // Sync theme state on mount
  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ial-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  };

  // Keyboard shortcut: "/" or Ctrl+K focuses search bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.key === "/" && !inInput) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Debounce search input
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

  // Fetch filtered catalog from backend API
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
      subject,
      spec,
      month,
      year,
      unit,
      q: debouncedQuery,
    });

    fetch(`/api/catalog?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setResult(data.result);
        if (data.storage) setStorage(data.storage);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          showToast("error", "加载目录失败，请重试。");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
  }, [subject, spec, month, year, unit, debouncedQuery, showToast]);

  const handleSelectSubject = (slug: string) => {
    setSubject(slug);
    setYear("all");
    setMonth("all");
    setUnit("all");
    // For subjects that only have one spec year, "current" covers everything cleanly
    setSpec("current");
  };

  const handleResetFilters = () => {
    setSpec("all");
    setMonth("all");
    setYear("all");
    setUnit("all");
    setSearchInput("");
    setDebouncedQuery("");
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

  // Alternate "Group by Unit" view derived cleanly from the current filtered sessions
  const unitGroups = useMemo(() => {
    if (groupBy !== "unit") return [];
    const map = new Map<string, { unitCode: string; unitNameZh: string; unitLabel: string; level: string; bundles: PaperBundle[] }>();
    for (const session of result.sessions) {
      for (const b of session.bundles) {
        const key = `${b.subjectSlug}|${b.unitCode}`;
        let entry = map.get(key);
        if (!entry) {
          entry = {
            unitCode: b.unitCode,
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
    return Array.from(map.values()).sort((a, b) => a.unitCode.localeCompare(b.unitCode));
  }, [groupBy, result.sessions]);

  const activeSubjectMeta = subject !== "all" ? SUBJECT_MAP[subject] : null;
  const hasActiveFilters =
    month !== "all" || year !== "all" || unit !== "all" || debouncedQuery.length > 0;

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 lg:px-6">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="打开学科导航菜单"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-700 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight sm:text-base">
                    IAL PaperHub
                  </span>
                  <span className="hidden rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-primary)] sm:inline">
                    Edexcel
                  </span>
                </div>
                <p className="hidden text-[11px] text-[var(--fg-muted)] sm:block">
                  培生爱德思 A-Level 真题与答案速查站
                </p>
              </div>
            </div>
          </div>

          {/* Center: Instant Global Search */}
          <div className="relative flex-1 max-w-xl">
            <label htmlFor="paper-search" className="sr-only">
              搜索单元代码、学科、年份或考试月
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
              aria-hidden="true"
            />
            <input
              id="paper-search"
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="搜单元代码 (WMA11 / WPH12)、年份、考季或知识点..."
              className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-14 pl-10 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-600 focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 focus:ring-sky-500/25"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="清空搜索词"
                className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)] sm:inline">
                /
              </kbd>
            )}
          </div>

          {/* Right: Storage Info, Theme Toggle, Batch Basket */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)] xl:inline-flex"
              title="查看 Cloudflare Workers + R2 加速架构与部署指南"
            >
              <Cloud className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span className="max-w-[180px] truncate">{storage.modeLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Cloudflare 加速与部署说明"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] xl:hidden"
            >
              <Cloud className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "切换到浅色主题" : "切换到深色主题"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)]"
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
              className="relative inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
              aria-label={`打开批量下载篮，当前已选 ${basketItems.length} 份文件`}
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">下载篮</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-bold tabular-nums">
                {basketItems.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workbench */}
      <div className="mx-auto flex max-w-[1600px]">
        <SubjectSidebar
          subjects={subjects}
          activeSubject={subject}
          totalCatalogFiles={initialSummary.totalPapers}
          onSelectSubject={handleSelectSubject}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main id="main-content" className="min-w-0 flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8">
          {/* Active Subject Hero + Exam-Month Quick Tabs */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-[var(--fg-primary)] sm:text-2xl">
                    {activeSubjectMeta ? (
                      <>
                        {activeSubjectMeta.nameZh}{" "}
                        <span className="font-semibold text-[var(--fg-muted)]">
                          {activeSubjectMeta.nameEn}
                        </span>
                      </>
                    ) : (
                      "全部 Edexcel IAL 热门学科真题库"
                    )}
                  </h1>
                  {activeSubjectMeta && (
                    <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--fg-secondary)] ring-1 ring-[var(--border-default)]">
                      {activeSubjectMeta.code}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
                  {activeSubjectMeta
                    ? activeSubjectMeta.descriptionZh
                    : `已收录 ${subjects.length} 门 IAL 热门学科共 ${initialSummary.totalPapers.toLocaleString()} 份官网公开真题、答案与考官报告。`}
                </p>
              </div>

              {/* Live Summary Numbers */}
              <div className="flex shrink-0 items-center gap-3 self-start">
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2 text-center">
                  <div className="text-lg font-bold tabular-nums text-[var(--fg-primary)]">
                    {result.totalBundles}
                  </div>
                  <div className="text-[11px] text-[var(--fg-muted)]">匹配套卷</div>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2 text-center">
                  <div className="text-lg font-bold tabular-nums text-[var(--brand-primary)]">
                    {result.totalFiles}
                  </div>
                  <div className="text-[11px] text-[var(--fg-muted)]">可下载 PDF</div>
                </div>
              </div>
            </div>

            {/* Primary Exam-Month Switcher (按考试月分类核心入口) */}
            <div className="mt-5 border-t border-[var(--border-default)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="按考试月份筛选"
                  className="flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={month === "all"}
                    onClick={() => setMonth("all")}
                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                      month === "all"
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950"
                        : "bg-[var(--bg-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>全部考试月</span>
                    <span className="ml-0.5 opacity-75 tabular-nums">
                      ({result.facets.months.reduce((acc, m) => acc + m.count, 0)})
                    </span>
                  </button>

                  {EXAM_MONTHS.map((m) => {
                    const count =
                      result.facets.months.find((x) => x.month === m.value)?.count ?? 0;
                    const active = month === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMonth(m.value)}
                        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                            : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:border-sky-500 hover:text-[var(--fg-primary)]"
                        }`}
                      >
                        <span>{m.labelZh}</span>
                        <span className="font-normal opacity-80">{m.shortEn}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[var(--bg-subtle)] text-[var(--fg-muted)]"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Group View Mode Toggle: Exam Month vs Unit */}
                <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setGroupBy("session")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      groupBy === "session"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>按考季分组</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupBy("unit")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      groupBy === "unit"
                        ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>按单元分组</span>
                  </button>
                </div>
              </div>

              {/* Secondary Filter Bar: Spec, Year, Unit */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)]">
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>精细筛选:</span>
                </span>

                {/* Specification toggle */}
                <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSpec("current");
                      setUnit("all");
                      setYear("all");
                    }}
                    className={`h-7 cursor-pointer rounded-md px-2.5 font-medium transition-colors ${
                      spec === "current"
                        ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    现行新考纲 ({result.facets.specCounts.current})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpec("all");
                      setUnit("all");
                    }}
                    className={`h-7 cursor-pointer rounded-md px-2.5 font-medium transition-colors ${
                      spec === "all"
                        ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-2xs"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    全部考纲 ({result.facets.specCounts.all})
                  </button>
                  {result.facets.specCounts.legacy > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSpec("legacy");
                        setUnit("all");
                        setYear("all");
                      }}
                      className={`h-7 cursor-pointer rounded-md px-2.5 font-medium transition-colors ${
                        spec === "legacy"
                          ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-2xs"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                      }`}
                    >
                      旧考纲 ({result.facets.specCounts.legacy})
                    </button>
                  )}
                </div>

                {/* Year Select */}
                <label className="inline-flex items-center gap-1.5 text-xs">
                  <span className="sr-only">按年份筛选</span>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="h-8 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--fg-primary)] focus:border-sky-600 focus:outline-none"
                  >
                    <option value="all">全部年份 ({result.facets.years.length} 年)</option>
                    {result.facets.years.map((y) => (
                      <option key={y.year} value={String(y.year)}>
                        {y.year} 年 ({y.count} 套)
                      </option>
                    ))}
                  </select>
                </label>

                {/* Unit Select */}
                <label className="inline-flex items-center gap-1.5 text-xs">
                  <span className="sr-only">按单元代码筛选</span>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="h-8 max-w-[260px] cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--fg-primary)] focus:border-sky-600 focus:outline-none"
                  >
                    <option value="all">全部单元 ({result.facets.units.length} 个)</option>
                    {result.facets.units.map((u) => (
                      <option key={u.unitCode} value={u.unitCode}>
                        {u.unitCode} · {u.unitNameZh} ({u.count})
                      </option>
                    ))}
                  </select>
                </label>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-sky-700 hover:bg-[var(--brand-soft)] dark:text-sky-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>重置筛选</span>
                  </button>
                )}

                {loading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>更新中...</span>
                  </span>
                )}
              </div>

              {/* Quick Unit Chips for current subject (when <= 18 units) */}
              {activeSubjectMeta && result.facets.units.length > 1 && result.facets.units.length <= 18 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUnit("all")}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      unit === "all"
                        ? "bg-sky-700 text-white dark:bg-sky-500 dark:text-slate-950"
                        : "bg-[var(--bg-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    全部单元
                  </button>
                  {result.facets.units.map((u) => {
                    const active = unit === u.unitCode;
                    return (
                      <button
                        key={u.unitCode}
                        type="button"
                        onClick={() => setUnit(active ? "all" : u.unitCode)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                          active
                            ? "bg-sky-700 text-white dark:bg-sky-500 dark:text-slate-950"
                            : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:border-sky-500 hover:text-[var(--fg-primary)]"
                        }`}
                        title={u.unitNameEn}
                      >
                        {u.unitCode}
                        <span className="ml-1 font-sans text-[11px] opacity-75">
                          {u.unitNameZh.replace(/^Unit \d+\s*/, "").slice(0, 10)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Latest Session Live Official Check & Outbound Reference Helper */}
          <div className="mt-4">
            <LatestSessionHelper
              subjectSlug={subject}
              searchQuery={searchInput}
              selectedUnit={unit}
              compact={result.sessions.length > 0}
            />
          </div>

          {/* Results Area */}
          <div className="mt-4 space-y-4">
            {result.sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-16 text-center">
                <BookMarked className="mb-3 h-10 w-10 text-[var(--fg-muted)] opacity-50" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[var(--fg-primary)]">
                  当前筛选条件下未找到匹配真题
                </h2>
                <p className="mt-1 max-w-md text-sm text-[var(--fg-muted)]">
                  部分学科在 10 月或 1 月可能未设特定单元考试，或您可以切换至「全部考纲」查看历史旧考纲试题。
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>重置所有筛选条件</span>
                </button>
              </div>
            ) : groupBy === "session" ? (
              result.sessions.map((session, idx) => (
                <SessionGroupCard
                  key={`${subject}-${session.sessionKey}`}
                  session={session}
                  defaultCollapsed={!hasActiveFilters && idx >= 3}
                  showSubjectBadge={subject === "all"}
                  selectedPaperIds={selectedPaperIds}
                  onTogglePapers={handleTogglePapers}
                  onPreviewBundle={(bundle, tab) => setPreviewState({ bundle, tab })}
                  onDownloadZip={handleDownloadZip}
                  activeSubjectSlug={subject}
                />
              ))
            ) : (
              /* Group By Unit View */
              unitGroups.map((ug) => {
                // Convert each unit group into a synthetic SessionGroup-like card for rapid single-unit drilling
                const syntheticSession: SessionGroup = {
                  sessionKey: ug.unitCode,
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
                    key={`${ug.unitCode}-${ug.bundles[0]?.subjectSlug}`}
                    className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/60 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white dark:bg-slate-200 dark:text-slate-950">
                          {ug.unitCode}
                        </span>
                        <span className="text-sm font-bold text-[var(--fg-primary)]">
                          {ug.unitNameZh}
                        </span>
                        <span className="text-xs text-[var(--fg-muted)]">
                          {ug.bundles.length} 套历年真题 ({syntheticSession.qpCount} QP ·{" "}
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
                            `${ug.unitCode}_PastPapers_Recent`,
                            `${ug.unitCode} 历年专题包`
                          );
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] hover:border-sky-500 hover:text-[var(--brand-primary)]"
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
                              <span className="font-mono text-sm font-bold tabular-nums text-[var(--fg-primary)]">
                                {b.year}
                              </span>
                              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--fg-secondary)]">
                                {mm.labelZh} · {b.month}
                              </span>
                              {b.variant !== "01" && (
                                <span className="rounded bg-violet-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                                  {b.variant}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {b.qp && (
                                <a
                                  href={`/api/papers/${b.qp.id}/file?download=1`}
                                  download={b.qp.filename}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-bg)] px-2.5 text-xs font-semibold text-[var(--qp-fg)] hover:opacity-85"
                                >
                                  QP 试题
                                </a>
                              )}
                              {b.ms && (
                                <a
                                  href={`/api/papers/${b.ms.id}/file?download=1`}
                                  download={b.ms.filename}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-bg)] px-2.5 text-xs font-semibold text-[var(--ms-fg)] hover:opacity-85"
                                >
                                  MS 答案
                                </a>
                              )}
                              {b.er && (
                                <a
                                  href={`/api/papers/${b.er.id}/file?download=1`}
                                  download={b.er.filename}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--er-border)] bg-[var(--er-bg)] px-2 text-xs font-medium text-[var(--er-fg)] hover:opacity-85"
                                >
                                  ER
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewState({ bundle: b, tab: b.qp ? "QP" : "MS" })
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--fg-secondary)] hover:border-sky-500 hover:text-[var(--brand-primary)]"
                              >
                                对照预览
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
        totalPapers={initialSummary.totalPapers}
      />

      {/* Accessible Live Toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-20 right-4 z-50 flex flex-col gap-2"
      >
        {toast && (
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg ${
              toast.type === "success"
                ? "border-emerald-500/40 bg-emerald-950 text-emerald-100"
                : toast.type === "error"
                  ? "border-red-500/40 bg-red-950 text-red-100"
                  : "border-sky-500/40 bg-slate-900 text-slate-100"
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
