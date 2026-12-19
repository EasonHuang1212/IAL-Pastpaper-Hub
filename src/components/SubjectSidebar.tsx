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
  {
    badge: string;
    gradient: string;
    heroBg: string;
    ringStroke: string;
    unitPill: string;
  }
> = {
  sky: {
    badge: "bg-blue-500/12 text-blue-700 dark:bg-sky-400/15 dark:text-sky-300",
    gradient: "from-blue-600 via-indigo-600 to-sky-500",
    heroBg:
      "from-blue-600/[0.09] via-indigo-500/[0.06] to-sky-400/[0.09] dark:from-blue-600/20 dark:via-indigo-600/15 dark:to-sky-500/15",
    ringStroke: "#2563eb",
    unitPill:
      "bg-blue-600/10 text-blue-800 ring-blue-600/20 dark:bg-sky-400/15 dark:text-sky-200 dark:ring-sky-400/30",
  },
  indigo: {
    badge: "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300",
    gradient: "from-indigo-600 via-violet-600 to-blue-500",
    heroBg:
      "from-indigo-600/[0.10] via-violet-500/[0.06] to-blue-400/[0.08] dark:from-indigo-600/22 dark:via-violet-600/15 dark:to-blue-500/15",
    ringStroke: "#4f46e5",
    unitPill:
      "bg-indigo-600/10 text-indigo-800 ring-indigo-600/20 dark:bg-indigo-400/15 dark:text-indigo-200 dark:ring-indigo-400/30",
  },
  emerald: {
    badge: "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    gradient: "from-emerald-600 via-teal-600 to-cyan-500",
    heroBg:
      "from-emerald-600/[0.10] via-teal-500/[0.06] to-cyan-400/[0.08] dark:from-emerald-600/20 dark:via-teal-600/15 dark:to-cyan-500/15",
    ringStroke: "#059669",
    unitPill:
      "bg-emerald-600/10 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-400/30",
  },
  teal: {
    badge: "bg-teal-500/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300",
    gradient: "from-teal-600 via-emerald-600 to-sky-500",
    heroBg:
      "from-teal-600/[0.10] via-emerald-500/[0.06] to-sky-400/[0.08] dark:from-teal-600/20 dark:via-emerald-600/15 dark:to-sky-500/15",
    ringStroke: "#0d9488",
    unitPill:
      "bg-teal-600/10 text-teal-800 ring-teal-600/20 dark:bg-teal-400/15 dark:text-teal-200 dark:ring-teal-400/30",
  },
  amber: {
    badge: "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
    gradient: "from-amber-600 via-orange-500 to-yellow-500",
    heroBg:
      "from-amber-500/[0.12] via-orange-400/[0.07] to-yellow-400/[0.08] dark:from-amber-500/20 dark:via-orange-500/15 dark:to-yellow-500/12",
    ringStroke: "#d97706",
    unitPill:
      "bg-amber-600/12 text-amber-900 ring-amber-600/25 dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-400/30",
  },
  orange: {
    badge: "bg-orange-500/12 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300",
    gradient: "from-orange-600 via-rose-500 to-amber-500",
    heroBg:
      "from-orange-500/[0.11] via-rose-400/[0.06] to-amber-400/[0.08] dark:from-orange-500/20 dark:via-rose-500/15 dark:to-amber-500/12",
    ringStroke: "#ea580c",
    unitPill:
      "bg-orange-600/10 text-orange-800 ring-orange-600/20 dark:bg-orange-400/15 dark:text-orange-200 dark:ring-orange-400/30",
  },
  cyan: {
    badge: "bg-cyan-500/12 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300",
    gradient: "from-cyan-600 via-sky-600 to-blue-500",
    heroBg:
      "from-cyan-500/[0.10] via-sky-400/[0.06] to-blue-400/[0.08] dark:from-cyan-500/20 dark:via-sky-500/15 dark:to-blue-500/15",
    ringStroke: "#0891b2",
    unitPill:
      "bg-cyan-600/10 text-cyan-800 ring-cyan-600/20 dark:bg-cyan-400/15 dark:text-cyan-200 dark:ring-cyan-400/30",
  },
  violet: {
    badge: "bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
    gradient: "from-violet-600 via-purple-600 to-fuchsia-500",
    heroBg:
      "from-violet-600/[0.10] via-purple-500/[0.06] to-fuchsia-400/[0.08] dark:from-violet-600/22 dark:via-purple-600/15 dark:to-fuchsia-500/15",
    ringStroke: "#7c3aed",
    unitPill:
      "bg-violet-600/10 text-violet-800 ring-violet-600/20 dark:bg-violet-400/15 dark:text-violet-200 dark:ring-violet-400/30",
  },
  blue: {
    badge: "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
    gradient: "from-blue-600 via-indigo-600 to-cyan-500",
    heroBg:
      "from-blue-600/[0.10] via-indigo-500/[0.06] to-cyan-400/[0.08] dark:from-blue-600/22 dark:via-indigo-600/15 dark:to-cyan-500/15",
    ringStroke: "#2563eb",
    unitPill:
      "bg-blue-600/10 text-blue-800 ring-blue-600/20 dark:bg-blue-400/15 dark:text-blue-200 dark:ring-blue-400/30",
  },
  rose: {
    badge: "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
    gradient: "from-rose-600 via-pink-600 to-orange-500",
    heroBg:
      "from-rose-500/[0.10] via-pink-400/[0.06] to-orange-400/[0.07] dark:from-rose-600/20 dark:via-pink-600/15 dark:to-orange-500/12",
    ringStroke: "#e11d48",
    unitPill:
      "bg-rose-600/10 text-rose-800 ring-rose-600/20 dark:bg-rose-400/15 dark:text-rose-200 dark:ring-rose-400/30",
  },
  lime: {
    badge: "bg-lime-500/15 text-lime-800 dark:bg-lime-400/15 dark:text-lime-300",
    gradient: "from-lime-600 via-emerald-600 to-teal-500",
    heroBg:
      "from-lime-500/[0.11] via-emerald-400/[0.06] to-teal-400/[0.08] dark:from-lime-500/18 dark:via-emerald-600/15 dark:to-teal-500/12",
    ringStroke: "#65a30d",
    unitPill:
      "bg-lime-600/12 text-lime-900 ring-lime-600/25 dark:bg-lime-400/15 dark:text-lime-200 dark:ring-lime-400/30",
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

      <nav aria-label="IAL 学科导航" className="flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
        {/* Top Quick Pills */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handlePick("all")}
            className={`btn-tactile group flex w-full cursor-pointer items-center justify-between rounded-2xl px-3 py-2.5 text-left transition-all ${
              activeSubject === "all" && !onlyUploaded
                ? "bg-slate-900 text-white shadow-md dark:bg-white dark:text-slate-950"
                : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]/80"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                  activeSubject === "all" && !onlyUploaded
                    ? "bg-white/15 text-white dark:bg-slate-900/12 dark:text-slate-950"
                    : "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-[13px] font-bold">全部热门学科</span>
            </span>
            <span
              className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                activeSubject === "all" && !onlyUploaded
                  ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950"
                  : "bg-[var(--bg-surface)] text-[var(--fg-muted)] ring-1 ring-[var(--border-default)]"
              }`}
            >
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
            className={`btn-tactile group flex w-full cursor-pointer items-center justify-between rounded-2xl px-3 py-2.5 text-left transition-all ${
              onlyUploaded
                ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md"
                : "text-[var(--fg-primary)] hover:bg-violet-500/8"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                  onlyUploaded
                    ? "bg-white/20 text-white"
                    : "bg-violet-500/12 text-violet-600 dark:text-violet-400"
                }`}
              >
                <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-[13px] font-bold">
                {uploadedCount > 0 ? "我的自传卷库" : "上传个人试卷"}
              </span>
            </span>
            <span
              className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                onlyUploaded
                  ? "bg-white/20 text-white"
                  : "bg-violet-500/12 text-violet-700 dark:text-violet-300"
              }`}
            >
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
              <div className="mb-1.5 flex items-center justify-between px-3 text-[10px] font-extrabold uppercase tracking-widest text-[var(--fg-muted)]">
                <span>{cat.labelZh}</span>
                <span className="font-mono opacity-60">{items.length}</span>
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
                        className={`btn-tactile group flex w-full cursor-pointer items-center justify-between rounded-2xl px-2.5 py-2 text-left transition-all ${
                          isActive
                            ? "bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm ring-1 ring-[var(--border-strong)]"
                            : "text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]/75 hover:text-[var(--fg-primary)]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${
                              isActive
                                ? `bg-gradient-to-br ${accent.gradient} text-white shadow-sm`
                                : accent.badge
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`truncate text-[13px] leading-tight ${
                                isActive ? "font-bold text-[var(--fg-primary)]" : "font-semibold"
                              }`}
                            >
                              {subject.nameZh}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                              {subject.nameEn}
                            </div>
                          </div>
                        </div>
                        <div className="ml-2 flex shrink-0 flex-col items-end">
                          <span
                            className={`text-xs tabular-nums ${
                              isActive
                                ? "font-bold text-[var(--brand-primary)]"
                                : "font-semibold text-[var(--fg-secondary)]"
                            }`}
                          >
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
    </div>
  );

  return (
    <>
      {/* Desktop Floating Rounded Frosted Glass Dock */}
      <aside className="hidden lg:block lg:w-[292px] lg:shrink-0 lg:py-5 lg:pl-5">
        <div className="glass-dock sticky top-[84px] h-[calc(100dvh-104px)] overflow-hidden rounded-[26px]">
          {renderContent()}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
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
