"use client";

import React, { useEffect, useState } from "react";
import {
  Columns2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  MessageSquareText,
  Square,
  X,
} from "lucide-react";
import { getMonthMeta } from "@/lib/subjects";
import type { PaperAsset, PaperBundle } from "@/lib/types";

interface PdfPreviewModalProps {
  bundle: PaperBundle | null;
  initialTab: "QP" | "MS" | "ER";
  onClose: () => void;
}

export function PdfPreviewModal({ bundle, initialTab, onClose }: PdfPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<"QP" | "MS" | "ER">(initialTab);
  const [splitMode, setSplitMode] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
    setSplitMode(false);
  }, [bundle, initialTab]);

  useEffect(() => {
    if (!bundle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bundle, onClose]);

  if (!bundle) return null;

  const monthMeta = getMonthMeta(bundle.month);
  const activePaper: PaperAsset | undefined =
    activeTab === "QP" ? bundle.qp : activeTab === "MS" ? bundle.ms : bundle.er;
  const canSplit = Boolean(bundle.qp && bundle.ms);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${bundle.unitCode} ${bundle.year} ${bundle.month} 在线预览`}
    >
      <div className="flex h-[94dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Modal Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
              {bundle.unitCode}
              {bundle.variant !== "01" ? ` (${bundle.variant})` : ""}
            </span>
            <h2 className="truncate text-sm font-semibold text-[var(--fg-primary)]">
              {bundle.unitNameZh} · {bundle.year} {monthMeta.labelZh}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch between QP / MS / ER */}
            {!splitMode && (
              <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5">
                {bundle.qp && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("QP")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                      activeTab === "QP"
                        ? "bg-[var(--bg-surface)] text-[var(--qp-fg)] shadow-2xs"
                        : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>QP 试题</span>
                  </button>
                )}
                {bundle.ms && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("MS")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                      activeTab === "MS"
                        ? "bg-[var(--bg-surface)] text-[var(--ms-fg)] shadow-2xs"
                        : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>MS 答案</span>
                  </button>
                )}
                {bundle.er && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("ER")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                      activeTab === "ER"
                        ? "bg-[var(--bg-surface)] text-[var(--er-fg)] shadow-2xs"
                        : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ER 报告</span>
                  </button>
                )}
              </div>
            )}

            {/* Split-screen QP + MS Toggle (Desktop) */}
            {canSplit && (
              <button
                type="button"
                onClick={() => setSplitMode((v) => !v)}
                className={`hidden h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors md:inline-flex ${
                  splitMode
                    ? "border-sky-600 bg-sky-600 text-white"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--fg-primary)] hover:border-sky-500"
                }`}
              >
                {splitMode ? (
                  <>
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>单栏视图</span>
                  </>
                ) : (
                  <>
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>试题 + 答案左右对照</span>
                  </>
                )}
              </button>
            )}

            {activePaper && !splitMode && (
              <>
                <a
                  href={`/api/papers/${activePaper.id}/file?download=1`}
                  download={activePaper.filename}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>下载 PDF</span>
                </a>
                <a
                  href={`/api/papers/${activePaper.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="在新标签页打开 PDF"
                  title="在新标签页打开"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭预览弹窗"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="flex-1 overflow-hidden bg-slate-100 dark:bg-slate-950">
          {splitMode && bundle.qp && bundle.ms ? (
            <div className="grid h-full grid-cols-2 divide-x divide-[var(--border-strong)]">
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--qp-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--qp-fg)]">
                  <span>Question Paper 试题 · {bundle.qp.filename}</span>
                  <a
                    href={`/api/papers/${bundle.qp.id}/file?download=1`}
                    download={bundle.qp.filename}
                    className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" /> 下载
                  </a>
                </div>
                <iframe
                  src={`/api/papers/${bundle.qp.id}/file`}
                  title={bundle.qp.filename}
                  className="h-full w-full border-0 bg-white"
                />
              </div>

              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--ms-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ms-fg)]">
                  <span>Mark Scheme 官方答案 · {bundle.ms.filename}</span>
                  <a
                    href={`/api/papers/${bundle.ms.id}/file?download=1`}
                    download={bundle.ms.filename}
                    className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" /> 下载
                  </a>
                </div>
                <iframe
                  src={`/api/papers/${bundle.ms.id}/file`}
                  title={bundle.ms.filename}
                  className="h-full w-full border-0 bg-white"
                />
              </div>
            </div>
          ) : activePaper ? (
            <iframe
              key={activePaper.id}
              src={`/api/papers/${activePaper.id}/file`}
              title={activePaper.filename}
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--fg-muted)]">
              未找到对应的 PDF 文档。
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
