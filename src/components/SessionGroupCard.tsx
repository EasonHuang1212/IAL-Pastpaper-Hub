"use client";

import React, { useState } from "react";
import {
  Archive,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  CloudUpload,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Leaf,
  Loader2,
  MessageSquareText,
  Plus,
  Snowflake,
  Sun,
} from "lucide-react";
import type { SessionGroup } from "@/lib/catalog";
import { getMonthMeta, SUBJECT_MAP } from "@/lib/subjects";
import type { ExamMonth, PaperAsset, PaperBundle } from "@/lib/types";

interface SessionGroupCardProps {
  session: SessionGroup;
  defaultCollapsed?: boolean;
  showSubjectBadge: boolean;
  selectedPaperIds: Set<string>;
  practicedBundleKeys: Set<string>;
  onTogglePapers: (papers: PaperAsset[]) => void;
  onTogglePracticed: (bundleKey: string) => void;
  onPreviewBundle: (bundle: PaperBundle, initialTab: "QP" | "MS" | "ER") => void;
  onDownloadZip: (papers: PaperAsset[], zipName: string, label: string) => Promise<void>;
  activeSubjectSlug: string;
}

const MONTH_STYLE: Record<
  ExamMonth,
  { pill: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  January: {
    pill: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70",
    Icon: Snowflake,
  },
  June: {
    pill: "bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/70",
    Icon: Sun,
  },
  October: {
    pill: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70",
    Icon: Leaf,
  },
};

export function SessionGroupCard({
  session,
  defaultCollapsed = false,
  showSubjectBadge,
  selectedPaperIds,
  practicedBundleKeys,
  onTogglePapers,
  onTogglePracticed,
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
  const season = MONTH_STYLE[session.month];
  const SeasonIcon = season.Icon;

  const sessionCorePapers: PaperAsset[] = [];
  let practicedInSession = 0;
  for (const b of session.bundles) {
    if (b.qp) sessionCorePapers.push(b.qp);
    if (b.ms) sessionCorePapers.push(b.ms);
    if (practicedBundleKeys.has(b.bundleKey)) practicedInSession++;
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
        `${bundle.unitDisplay.replace(/\s+/g, "_")}${variantSuffix}_${bundle.year}_${bundle.month}_QP_MS`,
        `${bundle.unitDisplay} (${bundle.year} ${monthMeta.shortEn})`
      );
    } finally {
      setPackingBundleKey(null);
    }
  };

  return (
    <section
      aria-label={`${session.year}年 ${monthMeta.labelZh}`}
      className="card-bento overflow-hidden rounded-2xl"
    >
      {/* Exam Month Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/55 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          aria-expanded={!collapsed}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--fg-muted)] ring-1 ring-[var(--border-default)]">
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-extrabold tracking-tight tabular-nums text-[var(--fg-primary)]">
              {session.year}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${season.pill}`}
            >
              <SeasonIcon className="h-3 w-3" aria-hidden="true" />
              <span>
                {monthMeta.labelZh} · {session.month}
              </span>
            </span>
            <span className="text-xs tabular-nums text-[var(--fg-muted)]">
              {session.bundleCount} 套卷 · {session.qpCount} 试题 · {session.msCount} 答案
              {session.erCount > 0 ? ` · ${session.erCount} 报告` : ""}
            </span>
            {practicedInSession > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>已刷 {practicedInSession}/{session.bundleCount}</span>
              </span>
            )}
          </div>
        </button>

        {sessionCorePapers.length > 0 && (
          <button
            type="button"
            disabled={packingSession}
            onClick={handlePackSession}
            className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--fg-primary)] shadow-2xs hover:border-blue-500 hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
            const isPracticed = practicedBundleKeys.has(bundle.bundleKey);
            const hasUploaded =
              bundle.qp?.source === "uploaded" ||
              bundle.ms?.source === "uploaded" ||
              bundle.er?.source === "uploaded" ||
              bundle.others.some((o) => o.source === "uploaded");

            return (
              <li
                key={bundle.bundleKey}
                className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:px-5 lg:flex-row lg:items-center lg:justify-between ${
                  isPracticed
                    ? "bg-emerald-50/35 hover:bg-emerald-50/55 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/25"
                    : "hover:bg-[var(--bg-subtle)]/45"
                }`}
              >
                {/* Left: Basket Checkbox + Practiced Mark + Unit Identity */}
                <div className="flex items-start gap-2.5 min-w-0">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={allPairSelected ? true : somePairSelected ? "mixed" : false}
                    aria-label={`勾选 ${bundle.unitDisplay} ${bundle.year} ${bundle.month} 加入批量下载篮`}
                    onClick={() => onTogglePapers(pairPapers)}
                    disabled={pairPapers.length === 0}
                    className={`btn-tactile mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      allPairSelected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : somePairSelected
                          ? "border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                          : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-blue-500"
                    }`}
                  >
                    {allPairSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
                    {somePairSelected && <Plus className="h-3 w-3" aria-hidden="true" />}
                  </button>

                  {/* Practiced Progress Toggle */}
                  <button
                    type="button"
                    onClick={() => onTogglePracticed(bundle.bundleKey)}
                    aria-pressed={isPracticed}
                    aria-label={isPracticed ? `取消标记 ${bundle.unitDisplay} 为已刷` : `标记 ${bundle.unitDisplay} 为已刷`}
                    title={isPracticed ? "已刷完（点击取消）" : "标记为已刷完"}
                    className={`btn-tactile mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
                      isPracticed
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-[var(--fg-muted)]/55 hover:text-emerald-600 dark:hover:text-emerald-400"
                    }`}
                  >
                    {isPracticed ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white dark:bg-slate-100 dark:text-slate-950">
                        {bundle.unitDisplay}
                      </span>

                      {bundle.variant && bundle.variant !== "01" && (
                        <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800">
                          {bundle.variant === "01A" || bundle.variant === "01R"
                            ? `${bundle.variant} Regional`
                            : `Opt ${bundle.variant}`}
                        </span>
                      )}

                      <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--fg-secondary)]">
                        {bundle.level}
                      </span>

                      {hasUploaded && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/12 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-500/25 dark:text-violet-300">
                          <CloudUpload className="h-3 w-3" aria-hidden="true" />
                          <span>自传</span>
                        </span>
                      )}

                      {showSubjectBadge && subjectMeta && (
                        <span className="inline-flex items-center rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)]">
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
                      <span
                        className={`text-sm font-semibold ${
                          isPracticed
                            ? "text-emerald-800 dark:text-emerald-200"
                            : "text-[var(--fg-primary)]"
                        }`}
                      >
                        {bundle.unitNameZh}
                      </span>
                      {bundle.unitLabel !== bundle.unitNameZh && (
                        <span className="text-xs text-[var(--fg-muted)]">{bundle.unitLabel}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Tactile QP + MS + ER Split Action Pills */}
                <div className="flex flex-wrap items-center gap-2 pl-12 lg:pl-0 lg:shrink-0">
                  {bundle.qp ? (
                    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] text-[var(--qp-fg)] shadow-2xs">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "QP")}
                        className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold hover:bg-blue-600/10"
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
                        className="btn-tactile inline-flex h-9 w-8 items-center justify-center border-l border-[var(--qp-border)] hover:bg-blue-600/15"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="inline-flex h-9 items-center rounded-xl border border-dashed border-[var(--border-default)] px-2.5 text-xs text-[var(--fg-muted)]">
                      暂无 QP
                    </span>
                  )}

                  {bundle.ms ? (
                    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-bg)] text-[var(--ms-fg)] shadow-2xs">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "MS")}
                        className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold hover:bg-emerald-600/10"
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
                        className="btn-tactile inline-flex h-9 w-8 items-center justify-center border-l border-[var(--ms-border)] hover:bg-emerald-600/15"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="inline-flex h-9 items-center rounded-xl border border-dashed border-[var(--border-default)] px-2.5 text-xs text-[var(--fg-muted)]">
                      暂无 MS
                    </span>
                  )}

                  {bundle.er && (
                    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--er-border)] bg-[var(--er-bg)] text-[var(--er-fg)]">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "ER")}
                        className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1 px-2 text-xs font-semibold hover:bg-amber-600/10"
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
                        className="btn-tactile inline-flex h-9 w-7 items-center justify-center border-l border-[var(--er-border)] hover:bg-amber-600/15"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {bundle.qp && bundle.ms && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, "QP")}
                        aria-label={`对照预览 ${bundle.unitCode} 试题与答案`}
                        title="在线预览 / 左右对照刷题"
                        className="btn-tactile inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:border-blue-500 hover:text-[var(--brand-primary)]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={packingBundleKey === bundle.bundleKey}
                        onClick={() => handlePackBundle(bundle)}
                        aria-label={`一键打包下载 ${bundle.unitCode} 试题与答案`}
                        title="一键打包本套 QP + MS (ZIP)"
                        className="btn-tactile inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:border-blue-500 hover:text-[var(--brand-primary)] disabled:opacity-50"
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
