"use client";

import React from "react";
import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
  CloudUpload,
  Cpu,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Layers,
  Receipt,
  TrendingUp,
  X,
} from "lucide-react";
import type { SubjectCategory, SubjectMeta, SubjectStats } from "@/lib/types";

export interface SubjectWithStats extends SubjectMeta {
  stats: SubjectStats;
}

interface SubjectSidebarProps {
  subjects: SubjectWithStats[];
  activeSubject: string;
  onlyUploaded: boolean;
  totalCatalogFiles: number;
  uploadedCount: number;
  onSelectSubject: (slug: string) => void;
  onToggleOnlyUploaded: () => void;
  onOpenUpload: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SUBJECT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  mathematics: Calculator,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  economics: TrendingUp,
  business: Briefcase,
  accounting: Receipt,
  psychology: Brain,
  "information-technology": Cpu,
  history: Landmark,
  geography: Globe2,
};

export const SUBJECT_ACCENT_STYLES: Record<
  string,
  { badge: string; gradient: string; dot: string }
> = {
  sky: {
    badge: "bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    gradient: "from-blue-600 to-sky-500",
    dot: "bg-sky-500",
  },
  indigo: {
    badge: "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300",
    gradient: "from-indigo-600 to-blue-500",
    dot: "bg-indigo-500",
  },
  emerald: {
    badge: "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    gradient: "from-emerald-600 to-teal-500",
    dot: "bg-emerald-500",
  },
  teal: {
    badge: "bg-teal-500/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300",
    gradient: "from-teal-600 to-cyan-500",
    dot: "bg-teal-500",
  },
  amber: {
    badge: "bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
    gradient: "from-amber-600 to-orange-500",
    dot: "bg-amber-500",
  },
  orange: {
    badge: "bg-orange-500/12 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300",
    gradient: "from-orange-600 to-amber-500",
    dot: "bg-orange-500",
  },
  cyan: {
    badge: "bg-cyan-500/12 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300",
    gradient: "from-cyan-600 to-sky-500",
    dot: "bg-cyan-500",
  },
  violet: {
    badge: "bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
    gradient: "from-violet-600 to-purple-500",
    dot: "bg-violet-500",
  },
  blue: {
    badge: "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
    gradient: "from-blue-600 to-indigo-500",
    dot: "bg-blue-500",
  },
  rose: {
    badge: "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
    gradient: "from-rose-600 to-pink-500",
    dot: "bg-rose-500",
  },
  lime: {
    badge: "bg-lime-500/14 text-lime-800 dark:bg-lime-400/15 dark:text-lime-300",
    gradient: "from-lime-600 to-emerald-500",
    dot: "bg-lime-600",
  },
};

const CATEGORY_ORDER: { key: SubjectCategory; labelZh: string }[] = [
  { key: "STEM", labelZh: "STEM 理工学科" },
  { key: "Business & Economics", labelZh: "商科与经济" },
  { key: "Humanities & Social", labelZh: "人文与社科" },
];

export function SubjectSidebar({
  subjects,
  activeSubject,
  onlyUploaded,
  totalCatalogFiles,
  uploadedCount,
  onSelectSubject,
  onToggleOnlyUploaded,
  onOpenUpload,
  mobileOpen,
  onCloseMobile,
}: SubjectSidebarProps) {
  const handlePick = (slug: string) => {
    onSelectSubject(slug);
    onCloseMobile();
  };

  const renderContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3.5 lg:hidden">
        <span className="text-sm font-bold text-[var(--fg-primary)]">选择 IAL 学科</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="关闭学科侧边栏"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="IAL 学科导航" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Quick Global Views */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handlePick("all")}
            className={`btn-tactile group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              activeSubject === "all" && !onlyUploaded
                ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] font-semibold ring-1 ring-blue-500/30 shadow-2xs"
                : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--brand-primary)]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-sm">全部热门学科</span>
            </span>
            <span className="ml-2 shrink-0 rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--fg-muted)] ring-1 ring-[var(--border-default)]">
              {totalCatalogFiles.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (uploadedCount === 0) {
                onCloseMobile();
                onOpenUpload();
              } else {
                onToggleOnlyUploaded();
                onCloseMobile();
              }
            }}
            className={`btn-tactile group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
              onlyUploaded
                ? "bg-violet-500/12 text-violet-700 font-semibold ring-1 ring-violet-500/35 dark:text-violet-300"
                : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400">
                <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-sm">
                {uploadedCount > 0 ? "我的自传卷库" : "上传个人试卷"}
              </span>
            </span>
            <span className="ml-2 shrink-0 rounded-full bg-violet-500/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-violet-700 dark:text-violet-300">
              {uploadedCount}
            </span>
          </button>
        </div>

        {/* Categorized Subjects */}
        {CATEGORY_ORDER.map((cat) => {
          const items = subjects.filter((s) => s.category === cat.key);
          if (items.length === 0) return null;
          return (
            <div key={cat.key}>
              <div className="mb-2 flex items-center justify-between px-3 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <span>{cat.labelZh}</span>
                <span className="font-mono text-[10px] opacity-60">{items.length}</span>
              </div>
              <ul className="space-y-1">
                {items.map((subject) => {
                  const Icon = SUBJECT_ICONS[subject.slug] ?? BookOpen;
                  const accent = SUBJECT_ACCENT_STYLES[subject.accent] ?? SUBJECT_ACCENT_STYLES.sky;
                  const isActive = activeSubject === subject.slug && !onlyUploaded;

                  return (
                    <li key={subject.slug}>
                      <button
                        type="button"
                        onClick={() => handlePick(subject.slug)}
                        aria-current={isActive ? "page" : undefined}
                        className={`btn-tactile relative group flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                          isActive
                            ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] ring-1 ring-blue-500/30 shadow-2xs"
                            : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className={`absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-gradient-to-b ${accent.gradient}`}
                          />
                        )}
                        <div className="flex items-center gap-2.5 min-w-0 pl-1">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 ${accent.badge}`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-semibold leading-tight">
                              {subject.nameZh}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                              {subject.nameEn}
                            </div>
                          </div>
                        </div>
                        <div className="ml-2 flex shrink-0 flex-col items-end gap-0.5">
                          <span className="text-xs font-semibold tabular-nums text-[var(--fg-secondary)]">
                            {subject.stats.totalFiles}
                          </span>
                          {subject.stats.latestYear && (
                            <span className="text-[10px] tabular-nums text-[var(--fg-muted)]">
                              {subject.stats.latestYear} {subject.stats.latestMonth?.slice(0, 3)}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[var(--border-default)] p-3.5 text-[11px] text-[var(--fg-muted)]">
        <p className="leading-relaxed">
          支持官方公开真题与个人自传 PDF 融合归档，自动按{" "}
          <strong className="text-[var(--fg-secondary)]">Jan / Jun / Oct</strong> 配对试题与答案。
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-72 lg:shrink-0">
        <div className="sticky top-[65px] h-[calc(100dvh-65px)] border-r border-[var(--border-default)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
          {renderContent()}
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="选择学科"
        >
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[var(--bg-surface)] shadow-2xl">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
}
