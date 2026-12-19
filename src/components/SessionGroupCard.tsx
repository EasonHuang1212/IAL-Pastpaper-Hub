"use client";

import React, { useState } from "react";
import {
  Archive,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Loader2,
  MessageSquareText,
  Plus,
} from "lucide-react";
import type { SessionGroup } from "@/lib/catalog";
import { getMonthMeta, SUBJECT_MAP } from "@/lib/subjects";
import type { PaperAsset, PaperBundle } from "@/lib/types";

interface SessionGroupCardProps {
  session: SessionGroup;
  defaultCollapsed?: boolean;
  showSubjectBadge: boolean;
  selectedPaperIds: Set<string>;
  onTogglePapers: (papers: PaperAsset[]) => void;
  onPreviewBundle: (bundle: PaperBundle, initialTab: "QP" | "MS" | "ER") => void;
  onDownloadZip: (papers: PaperAsset[], zipName: string, label: string) => Promise<void>;
  activeSubjectSlug: string;
}

const MONTH_ACCENT: Record<string, string> = {
  January:
    "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70",
  June:
    "bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/70",
  October:
    "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70",
};

export function SessionGroupCard({
  session,
  defaultCollapsed = false,
  showSubjectBadge,
  selectedPaperIds,
  onTogglePapers,
  onPreviewBundle,
  onDownloadZip,
  activeSubjectSlug,
}: SessionGroupCardProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [packingSession, setPackingSession] = useState(false);
  const [packingBundleKey, setPackingBundleKey] = useState<string | null>(null);

  React.useEffect(() => {
    setCollapsed(defaultCollapsed);
  }, [defaultCollapsed]);

  const monthMeta = getMonthMeta(session.month);

  // Collect all QP + MS papers in this exam month for 1-click session ZIP
  const sessionCorePapers: PaperAsset[] = [];
  for (const b of session.bundles) {
    if (b.qp) sessionCorePapers.push(b.qp);
    if (b.ms) sessionCorePapers.push(b.ms);
  }

  const handlePackSession = async () => {
    if (sessionCorePapers.length === 0) return;
    setPackingSession(true);
    try {
      const subName =
        activeSubjectSlug === "all"
          ? "IAL_All"
          : SUBJECT_MAP[activeSubjectSlug]?.pearsonSubject || activeSubjectSlug;
      const toPack = sessionCorePapers.slice(0, 30);
      await onDownloadZip(
        toPack,
        `${subName}_${session.year}_${session.month}_QP_MS`,
        `${session.year}年 ${monthMeta.labelZh}`
      );
    } finally {
      setPackingSession(false);
    }
  };

  const handlePackBundle = async (bundle: PaperBundle) => {
    const items = [bundle.qp, bundle.ms].filter((x): x is PaperAsset => Boolean(x));
    if (items.length === 0) return;
    setPackingBundleKey(bundle.bundleKey);
    try {
      const variantSuffix = bundle.variant !== "01" ? `_${bundle.variant}` : "";
      await onDownloadZip(
        items,
        `${bundle.unitCode}${variantSuffix}_${bundle.year}_${bundle.month}_QP_MS`,
        `${bundle.unitCode} (${bundle.year} ${monthMeta.shortEn})`
      );
    } finally {
      setPackingBundleKey(null);
    }
  };

  return (
    <section
      aria-label={`${session.year}年 ${monthMeta.labelZh}`}
      className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs"
    >
      {/* Exam Month Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/60 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded-lg"
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4 text-[var(--fg-muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--fg-muted)]" aria-hidden="true" />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold tracking-tight tabular-nums text-[var(--fg-primary)]">
              {session.year}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                MONTH_ACCENT[session.month] ?? ""
              }`}
            >
              {monthMeta.labelZh} · {session.month}
            </span>
            <span className="text-xs tabular-nums text-[var(--fg-muted)]">
              {session.bundleCount} 套卷 · {session.qpCount} 试题 · {session.msCount} 答案
              {session.erCount > 0 ? ` · ${session.erCount} 报告` : ""}
            </span>
          </div>
        </button>

        {sessionCorePapers.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={packingSession}
              onClick={handlePackSession}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] shadow-2xs transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              title={
                sessionCorePapers.length > 30
                  ? "单次 ZIP 最多打包前 30 份文件，也可勾选指定单元加入下载篮"
                  : `打包下载 ${session.year} ${session.month} 的全部试题与答案`
              }
            >
              {packingSession ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {packingSession
                  ? "正在打包..."
                  : `打包本考季 ZIP (${Math.min(sessionCorePapers.length, 30)})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Paired Paper Rows */}
      {!collapsed && (
        <ul className="divide-y divide-[var(--border-default)]">
          {session.bundles.map((bundle) => {
            const pairPapers = [bundle.qp, bundle.ms].filter((x): x is PaperAsset => Boolean(x));
            const allPairSelected =
              pairPapers.length > 0 && pairPapers.every((p) => selectedPaperIds.has(p.id));
            const somePairSelected =
              !allPairSelected && pairPapers.some((p) => selectedPaperIds.has(p.id));
            const subjectMeta = SUBJECT_MAP[bundle.subjectSlug];
            const isLegacy = subjectMeta ? bundle.specYear < subjectMeta.currentSpecYear : false;

            return (
              <li
                key={bundle.bundleKey}
                className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/40 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
              >
                {/* Left: Checkbox + Unit Identity */}
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={allPairSelected ? true : somePairSelected ? "mixed" : false}
                    aria-label={`选择 ${bundle.unitCode} ${bundle.year} ${bundle.month} 的试题与答案`}
                    onClick={() => onTogglePapers(pairPapers)}
                    disabled={pairPapers.length === 0}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      allPairSelected
                        ? "border-sky-600 bg-sky-600 text-white"
                        : somePairSelected
                          ? "border-sky-500 bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-200"
                          : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-sky-500"
                    }`}
                  >
                    {allPairSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
                    {somePairSelected && <Plus className="h-3 w-3" aria-hidden="true" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold tracking-wide text-white dark:bg-slate-200 dark:text-slate-950">
                        {bundle.unitCode}
                      </span>

                      {bundle.variant && bundle.variant !== "01" && (
                        <span className="inline-flex items-center rounded-md bg-violet-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800">
                          {bundle.variant === "01A" || bundle.variant === "01R"
                            ? `${bundle.variant} Regional`
                            : `Opt ${bundle.variant}`}
                        </span>
                      )}

                      <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]">
                        {bundle.level}
                      </span>

                      {showSubjectBadge && subjectMeta && (
                        <span className="inline-flex items-center rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand-primary)]">
                          {subjectMeta.nameZh}
                        </span>
                      )}

                      {isLegacy && (
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {bundle.specYear} 旧考纲
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-medium text-[var(--fg-primary)]">
                        {bundle.unitNameZh}
                      </span>
                      {bundle.unitLabel !== bundle.unitNameZh && (
                        <span className="text-xs text-[var(--fg-muted)]">{bundle.unitLabel}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Paired QP + MS + ER Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 pl-8 lg:pl-0 lg:shrink-0">
                  {/* Question Paper (QP) */}
                  {bundle.qp ? (
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--qp-border)] bg-[var(--qp-bg)] text-[var(--qp-fg)]">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "QP")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-600"
                        title={`在线预览试题: ${bundle.qp.filename}`}
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>QP 试题</span>
                        {bundle.qp.sizeText && (
                          <span className="hidden text-[10px] font-normal opacity-75 sm:inline tabular-nums">
                            {bundle.qp.sizeText}
                          </span>
                        )}
                      </button>
                      <a
                        href={`/api/papers/${bundle.qp.id}/file?download=1`}
                        download={bundle.qp.filename}
                        aria-label={`下载 ${bundle.unitCode} ${bundle.year} ${bundle.month} 试题 PDF`}
                        title={`直接下载 ${bundle.qp.filename}`}
                        className="inline-flex h-9 w-8 items-center justify-center border-l border-[var(--qp-border)] transition-colors hover:bg-blue-600/15 focus-visible:outline-2 focus-visible:outline-sky-600"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="inline-flex h-9 items-center rounded-lg border border-dashed border-[var(--border-default)] px-2.5 text-xs text-[var(--fg-muted)]">
                      暂无 QP
                    </span>
                  )}

                  {/* Mark Scheme (MS) */}
                  {bundle.ms ? (
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--ms-border)] bg-[var(--ms-bg)] text-[var(--ms-fg)]">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "MS")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600"
                        title={`在线预览答案: ${bundle.ms.filename}`}
                      >
                        <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>MS 答案</span>
                        {bundle.ms.sizeText && (
                          <span className="hidden text-[10px] font-normal opacity-75 sm:inline tabular-nums">
                            {bundle.ms.sizeText}
                          </span>
                        )}
                      </button>
                      <a
                        href={`/api/papers/${bundle.ms.id}/file?download=1`}
                        download={bundle.ms.filename}
                        aria-label={`下载 ${bundle.unitCode} ${bundle.year} ${bundle.month} 答案 PDF`}
                        title={`直接下载 ${bundle.ms.filename}`}
                        className="inline-flex h-9 w-8 items-center justify-center border-l border-[var(--ms-border)] transition-colors hover:bg-emerald-600/15 focus-visible:outline-2 focus-visible:outline-emerald-600"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="inline-flex h-9 items-center rounded-lg border border-dashed border-[var(--border-default)] px-2.5 text-xs text-[var(--fg-muted)]">
                      暂无 MS
                    </span>
                  )}

                  {/* Examiner Report (ER) */}
                  {bundle.er && (
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--er-border)] bg-[var(--er-bg)] text-[var(--er-fg)]">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "ER")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1 px-2 text-xs font-medium transition-opacity hover:opacity-80"
                        title={`查看考官报告: ${bundle.er.filename}`}
                      >
                        <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>ER</span>
                      </button>
                      <a
                        href={`/api/papers/${bundle.er.id}/file?download=1`}
                        download={bundle.er.filename}
                        aria-label={`下载 ${bundle.unitCode} 考官报告`}
                        title={`下载 ${bundle.er.filename}`}
                        className="inline-flex h-9 w-7 items-center justify-center border-l border-[var(--er-border)] transition-colors hover:bg-amber-600/15"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {/* Quick Pair Action: Split-Preview OR Bundle QP+MS ZIP */}
                  {bundle.qp && bundle.ms && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "QP")}
                        aria-label={`对照预览 ${bundle.unitCode} 试题与答案`}
                        title="在线预览 / 左右对照刷题"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-sky-600"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={packingBundleKey === bundle.bundleKey}
                        onClick={() => handlePackBundle(bundle)}
                        aria-label={`一键打包下载 ${bundle.unitCode} 试题与答案`}
                        title="一键打包本套 QP + MS (ZIP)"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-sky-600"
                      >
                        {packingBundleKey === bundle.bundleKey ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Archive className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
