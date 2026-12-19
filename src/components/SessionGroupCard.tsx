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
  Columns2,
  Download,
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
import { SUBJECT_ACCENT_STYLES } from "./SubjectSidebar";

interface SessionGroupCardProps {
  session: SessionGroup;
  viewLayout: "grid" | "list";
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
  { pill: string; bar: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  January: {
    pill: "bg-sky-500/12 text-sky-800 ring-sky-500/25 dark:bg-sky-400/15 dark:text-sky-200 dark:ring-sky-400/30",
    bar: "from-sky-500 to-blue-500",
    Icon: Snowflake,
  },
  June: {
    pill: "bg-emerald-500/12 text-emerald-800 ring-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-400/30",
    bar: "from-emerald-500 to-teal-500",
    Icon: Sun,
  },
  October: {
    pill: "bg-amber-500/14 text-amber-900 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-400/30",
    bar: "from-amber-500 to-orange-500",
    Icon: Leaf,
  },
};

export function SessionGroupCard({
  session,
  viewLayout,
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
      className="space-y-3"
    >
      {/* Editorial Section Header Strip */}
      <div className="glass-dock flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex cursor-pointer items-center gap-3 rounded-lg text-left"
          aria-expanded={!collapsed}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--fg-muted)] ring-1 ring-[var(--border-default)]">
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-lg font-black tracking-tight tabular-nums text-[var(--fg-primary)]">
              {session.year}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold ring-1 ${season.pill}`}
            >
              <SeasonIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {monthMeta.labelZh} · {session.month}
              </span>
            </span>
            <span className="text-xs font-medium tabular-nums text-[var(--fg-muted)]">
              {session.bundleCount} 套卷 · {session.qpCount} 试题 · {session.msCount} 答案
              {session.erCount > 0 ? ` · ${session.erCount} 报告` : ""}
            </span>
            {practicedInSession > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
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
            className="btn-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--fg-primary)] shadow-2xs hover:border-blue-500 hover:text-[var(--brand-primary)] disabled:opacity-60"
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

      {/* Content: Spatial Bento Card Grid (Default) OR Compact List */}
      {!collapsed &&
        (viewLayout === "grid" ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {session.bundles.map((bundle) => {
              const pairPapers = [bundle.qp, bundle.ms].filter((x): x is PaperAsset => Boolean(x));
              const allPairSelected =
                pairPapers.length > 0 && pairPapers.every((p) => selectedPaperIds.has(p.id));
              const somePairSelected =
                !allPairSelected && pairPapers.some((p) => selectedPaperIds.has(p.id));
              const subjectMeta = SUBJECT_MAP[bundle.subjectSlug];
              const accent =
                SUBJECT_ACCENT_STYLES[subjectMeta?.accent ?? "sky"] ?? SUBJECT_ACCENT_STYLES.sky;
              const isLegacy = subjectMeta ? bundle.specYear < subjectMeta.currentSpecYear : false;
              const isPracticed = practicedBundleKeys.has(bundle.bundleKey);
              const hasUploaded =
                bundle.qp?.source === "uploaded" ||
                bundle.ms?.source === "uploaded" ||
                bundle.er?.source === "uploaded" ||
                bundle.others.some((o) => o.source === "uploaded");

              return (
                <article
                  key={bundle.bundleKey}
                  className={`bento-paper-card group relative flex flex-col justify-between rounded-[22px] p-4 ${
                    isPracticed
                      ? "ring-1 ring-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/20"
                      : ""
                  }`}
                >
                  {/* Card Top: Unit Pill + Tags + Quick Checkboxes */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-xl px-2.5 py-1 text-xs font-extrabold tracking-wide ring-1 ${accent.unitPill}`}
                        >
                          {bundle.unitDisplay}
                        </span>

                        <span className="inline-flex items-center rounded-lg bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-bold text-[var(--fg-secondary)]">
                          {bundle.level}
                        </span>

                        {bundle.variant && bundle.variant !== "01" && (
                          <span className="inline-flex items-center rounded-lg bg-violet-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:text-violet-300">
                            {bundle.variant === "01A" || bundle.variant === "01R"
                              ? `${bundle.variant} Regional`
                              : `Opt ${bundle.variant}`}
                          </span>
                        )}

                        {hasUploaded && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-500/12 px-2 py-0.5 text-[10px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
                            <CloudUpload className="h-3 w-3" aria-hidden="true" />
                            <span>自传</span>
                          </span>
                        )}

                        {showSubjectBadge && subjectMeta && (
                          <span className="inline-flex items-center rounded-lg bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                            {subjectMeta.nameZh}
                          </span>
                        )}

                        {isLegacy && (
                          <span className="inline-flex items-center rounded-lg bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                            {bundle.specYear} 旧考纲
                          </span>
                        )}
                      </div>

                      {/* Top-Right Controls: Practiced + Basket */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePracticed(bundle.bundleKey)}
                          aria-pressed={isPracticed}
                          aria-label={isPracticed ? `取消标记 ${bundle.unitDisplay} 为已刷` : `标记 ${bundle.unitDisplay} 为已刷`}
                          title={isPracticed ? "已刷完（点击取消）" : "打卡标记为已刷完"}
                          className={`btn-tactile inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                            isPracticed
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "text-[var(--fg-muted)]/60 hover:bg-emerald-500/10 hover:text-emerald-600"
                          }`}
                        >
                          {isPracticed ? (
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Circle className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={allPairSelected ? true : somePairSelected ? "mixed" : false}
                          aria-label={`勾选 ${bundle.unitDisplay} 加入打包下载篮`}
                          title="加入批量 ZIP 下载篮"
                          onClick={() => onTogglePapers(pairPapers)}
                          disabled={pairPapers.length === 0}
                          className={`btn-tactile flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                            allPairSelected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : somePairSelected
                                ? "border-blue-500 bg-blue-100 text-blue-700"
                                : "border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-blue-500"
                          }`}
                        >
                          {allPairSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
                          {somePairSelected && <Plus className="h-3 w-3" aria-hidden="true" />}
                        </button>
                      </div>
                    </div>

                    {/* Title Block */}
                    <div className="mt-3">
                      <h3 className="text-[15px] font-bold leading-snug text-[var(--fg-primary)]">
                        {bundle.unitNameZh}
                      </h3>
                      {bundle.unitLabel !== bundle.unitNameZh && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--fg-muted)]" title={bundle.unitLabel}>
                          {bundle.unitLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Tactile Paired QP + MS + Split-View Actions */}
                  <div className="mt-4 space-y-2 border-t border-[var(--border-default)] pt-3">
                    <div className="grid grid-cols-2 gap-2">
                      {/* QP Action */}
                      {bundle.qp ? (
                        <div className="flex items-center overflow-hidden rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] text-[var(--qp-fg)]">
                          <button
                            type="button"
                            onClick={() => onPreviewBundle(bundle, "QP")}
                            className="btn-tactile flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 px-2 text-xs font-bold hover:bg-blue-600/10"
                            title={`在线预览 ${bundle.qp.filename}`}
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>QP 试题</span>
                          </button>
                          <a
                            href={`/api/papers/${bundle.qp.id}/file?download=1`}
                            download={bundle.qp.filename}
                            aria-label={`下载 ${bundle.unitDisplay} 试题`}
                            title={`下载试题 (${bundle.qp.sizeText || "PDF"})`}
                            className="btn-tactile flex h-9 w-8 shrink-0 items-center justify-center border-l border-[var(--qp-border)] hover:bg-blue-600/15"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ) : (
                        <div className="flex h-9 items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] text-xs text-[var(--fg-muted)]">
                          暂无 QP
                        </div>
                      )}

                      {/* MS Action */}
                      {bundle.ms ? (
                        <div className="flex items-center overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-bg)] text-[var(--ms-fg)]">
                          <button
                            type="button"
                            onClick={() => onPreviewBundle(bundle, "MS")}
                            className="btn-tactile flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 px-2 text-xs font-bold hover:bg-emerald-600/10"
                            title={`在线预览 ${bundle.ms.filename}`}
                          >
                            <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>MS 答案</span>
                          </button>
                          <a
                            href={`/api/papers/${bundle.ms.id}/file?download=1`}
                            download={bundle.ms.filename}
                            aria-label={`下载 ${bundle.unitDisplay} 答案`}
                            title={`下载答案 (${bundle.ms.sizeText || "PDF"})`}
                            className="btn-tactile flex h-9 w-8 shrink-0 items-center justify-center border-l border-[var(--ms-border)] hover:bg-emerald-600/15"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ) : (
                        <div className="flex h-9 items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] text-xs text-[var(--fg-muted)]">
                          暂无 MS
                        </div>
                      )}
                    </div>

                    {/* Subtle Secondary Footer Row: Split Preview + ER + Bundle ZIP */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        {bundle.er && (
                          <button
                            type="button"
                            onClick={() => onPreviewBundle(bundle, "ER")}
                            className="btn-tactile inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--er-border)] bg-[var(--er-bg)] px-2 font-semibold text-[var(--er-fg)] hover:opacity-85"
                          >
                            <MessageSquareText className="h-3 w-3" aria-hidden="true" />
                            <span>考官报告 ER</span>
                          </button>
                        )}
                        {bundle.qp?.sizeText && (
                          <span className="tabular-nums text-[var(--fg-muted)]">
                            {bundle.qp.sizeText}
                          </span>
                        )}
                      </div>

                      {bundle.qp && bundle.ms && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreviewBundle(bundle, "QP")}
                            className="btn-tactile inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 font-semibold text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--brand-primary)]"
                            title="左右同屏对照刷题"
                          >
                            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>对照</span>
                          </button>
                          <button
                            type="button"
                            disabled={packingBundleKey === bundle.bundleKey}
                            onClick={() => handlePackBundle(bundle)}
                            className="btn-tactile inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 font-semibold text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--brand-primary)] disabled:opacity-50"
                            title="打包下载本套 QP + MS"
                          >
                            {packingBundleKey === bundle.bundleKey ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>套包</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Compact List View Option */
          <div className="card-bento overflow-hidden rounded-2xl">
            <ul className="divide-y divide-[var(--border-default)]">
              {session.bundles.map((bundle) => {
                const pairPapers = [bundle.qp, bundle.ms].filter((x): x is PaperAsset => Boolean(x));
                const allPairSelected =
                  pairPapers.length > 0 && pairPapers.every((p) => selectedPaperIds.has(p.id));
                const subjectMeta = SUBJECT_MAP[bundle.subjectSlug];
                const accent =
                  SUBJECT_ACCENT_STYLES[subjectMeta?.accent ?? "sky"] ?? SUBJECT_ACCENT_STYLES.sky;
                const isPracticed = practicedBundleKeys.has(bundle.bundleKey);

                return (
                  <li
                    key={bundle.bundleKey}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-subtle)]/45 sm:px-5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allPairSelected}
                        aria-label={`选择 ${bundle.unitDisplay}`}
                        onClick={() => onTogglePapers(pairPapers)}
                        className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                          allPairSelected
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        {allPairSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePracticed(bundle.bundleKey)}
                        className={`cursor-pointer ${
                          isPracticed ? "text-emerald-600" : "text-[var(--fg-muted)]/50 hover:text-emerald-600"
                        }`}
                        aria-label="标记已刷"
                      >
                        {isPracticed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </button>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-xs font-bold ring-1 ${accent.unitPill}`}
                      >
                        {bundle.unitDisplay}
                      </span>
                      <span className="truncate text-sm font-semibold text-[var(--fg-primary)]">
                        {bundle.unitNameZh}
                      </span>
                      {bundle.variant !== "01" && (
                        <span className="rounded bg-violet-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:text-violet-300">
                          {bundle.variant}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {bundle.qp && (
                        <a
                          href={`/api/papers/${bundle.qp.id}/file?download=1`}
                          download={bundle.qp.filename}
                          className="btn-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-bg)] px-2.5 text-xs font-bold text-[var(--qp-fg)]"
                        >
                          QP 试题
                        </a>
                      )}
                      {bundle.ms && (
                        <a
                          href={`/api/papers/${bundle.ms.id}/file?download=1`}
                          download={bundle.ms.filename}
                          className="btn-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-bg)] px-2.5 text-xs font-bold text-[var(--ms-fg)]"
                        >
                          MS 答案
                        </a>
                      )}
                      {bundle.er && (
                        <a
                          href={`/api/papers/${bundle.er.id}/file?download=1`}
                          download={bundle.er.filename}
                          className="btn-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--er-border)] bg-[var(--er-bg)] px-2 text-xs font-bold text-[var(--er-fg)]"
                        >
                          ER
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onPreviewBundle(bundle, bundle.qp ? "QP" : "MS")}
                        className="btn-tactile inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-semibold text-[var(--fg-secondary)] hover:border-blue-500 hover:text-[var(--brand-primary)]"
                      >
                        <Columns2 className="h-3.5 w-3.5" /> 预览
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </section>
  );
}
