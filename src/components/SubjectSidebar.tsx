"use client";

import React from "react";
import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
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
  totalCatalogFiles: number;
  onSelectSubject: (slug: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SUBJECT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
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

const CATEGORY_ORDER: { key: SubjectCategory; labelZh: string }[] = [
  { key: "STEM", labelZh: "STEM 理工学科" },
  { key: "Business & Economics", labelZh: "商科与经济" },
  { key: "Humanities & Social", labelZh: "人文与社科" },
];

export function SubjectSidebar({
  subjects,
  activeSubject,
  totalCatalogFiles,
  onSelectSubject,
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
        <span className="text-sm font-semibold text-[var(--fg-primary)]">选择 IAL 学科</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="关闭学科侧边栏"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="IAL 学科导航" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <button
            type="button"
            onClick={() => handlePick("all")}
            className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              activeSubject === "all"
                ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] font-semibold ring-1 ring-sky-500/30"
                : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate text-sm">全部热门学科</span>
            </span>
            <span className="ml-2 shrink-0 rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--fg-muted)] ring-1 ring-[var(--border-default)]">
              {totalCatalogFiles.toLocaleString()}
            </span>
          </button>
        </div>

        {CATEGORY_ORDER.map((cat) => {
          const items = subjects.filter((s) => s.category === cat.key);
          if (items.length === 0) return null;
          return (
            <div key={cat.key}>
              <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                {cat.labelZh}
              </div>
              <ul className="space-y-1">
                {items.map((subject) => {
                  const Icon = SUBJECT_ICONS[subject.slug] ?? BookOpen;
                  const isActive = activeSubject === subject.slug;
                  return (
                    <li key={subject.slug}>
                      <button
                        type="button"
                        onClick={() => handlePick(subject.slug)}
                        aria-current={isActive ? "page" : undefined}
                        className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                          isActive
                            ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] ring-1 ring-sky-500/30"
                            : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive
                                ? "text-[var(--brand-primary)]"
                                : "text-[var(--fg-muted)] group-hover:text-[var(--fg-primary)]"
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium leading-tight">
                              {subject.nameZh}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                              <span className="truncate">{subject.nameEn}</span>
                            </div>
                          </div>
                        </div>
                        <div className="ml-2 flex shrink-0 flex-col items-end gap-0.5">
                          <span className="text-xs font-medium tabular-nums text-[var(--fg-secondary)]">
                            {subject.stats.totalFiles}
                          </span>
                          {subject.stats.latestYear && (
                            <span className="text-[10px] tabular-nums text-[var(--fg-muted)]">
                              {subject.stats.latestYear}{" "}
                              {subject.stats.latestMonth?.slice(0, 3)}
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

      <div className="border-t border-[var(--border-default)] p-3.5 text-xs text-[var(--fg-muted)]">
        <p className="leading-relaxed">
          仅索引培生官网公开无锁真题（<span className="font-mono">/content/dam/pdf/</span>
          ），按 <strong>Jan / Jun / Oct</strong> 自动配对试卷与官方答案。
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0">
        <div className="sticky top-[65px] h-[calc(100dvh-65px)] border-r border-[var(--border-default)] bg-[var(--bg-surface)]">
          {renderContent()}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="选择学科">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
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
