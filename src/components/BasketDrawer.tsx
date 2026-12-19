"use client";

import React, { useEffect, useState } from "react";
import { Archive, Loader2, Trash2, X } from "lucide-react";
import { getUnitDisplayLabel, SUBJECT_MAP } from "@/lib/subjects";
import type { PaperAsset } from "@/lib/types";

interface BasketDrawerProps {
  items: PaperAsset[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onDownloadZip: (papers: PaperAsset[], zipName: string, label: string) => Promise<void>;
}

const MAX_ZIP = 30;

export function BasketDrawer({
  items,
  open,
  onOpenChange,
  onRemoveItem,
  onClearAll,
  onDownloadZip,
}: BasketDrawerProps) {
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const handleDownload = async () => {
    if (items.length === 0) return;
    setDownloading(true);
    try {
      const toPack = items.slice(0, MAX_ZIP);
      await onDownloadZip(
        toPack,
        `Edexcel_IAL_Revision_Bundle_${toPack.length}files`,
        `复习打包篮 (${toPack.length} 份文件)`
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      {/* Floating bottom action bar when items selected */}
      {items.length > 0 && !open && (
        <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-sky-500/40 bg-slate-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md dark:bg-slate-800/95 sm:left-auto sm:w-auto sm:min-w-[360px]">
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-sky-500 px-2 text-xs font-bold tabular-nums text-slate-950">
              {items.length}
            </span>
            <div>
              <div className="text-sm font-semibold">已选待打包文件</div>
              <div className="text-[11px] text-slate-300">点击查看清单，或直接生成分类 ZIP</div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Archive className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{downloading ? "打包中..." : "打包 ZIP"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Slide-over Basket Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="批量打包下载篮"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[var(--fg-primary)]">
                  批量打包下载篮
                  <span className="ml-2 rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--brand-primary)]">
                    {items.length} / {MAX_ZIP}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  ZIP 内将自动按「学科 / 年份-考季」文件夹归档整理
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="关闭下载篮"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-sm text-[var(--fg-muted)]">
                  <Archive className="mb-3 h-10 w-10 opacity-40" aria-hidden="true" />
                  <p className="font-medium text-[var(--fg-secondary)]">下载篮还是空的</p>
                  <p className="mt-1 max-w-xs text-xs">
                    勾选真题列表左侧复选框，即可一键把多份试题（QP）与官方答案（MS）打包下载。
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {items.map((item) => {
                    const sub = SUBJECT_MAP[item.subjectSlug];
                    const unitDisp = getUnitDisplayLabel(item.subjectSlug, item.unitCode, item.title);
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[var(--fg-primary)]">
                              {unitDisp}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                item.docType === "QP"
                                  ? "bg-[var(--qp-bg)] text-[var(--qp-fg)]"
                                  : item.docType === "MS"
                                    ? "bg-[var(--ms-bg)] text-[var(--ms-fg)]"
                                    : "bg-[var(--er-bg)] text-[var(--er-fg)]"
                              }`}
                            >
                              {item.docType}
                            </span>
                            <span className="text-[11px] text-[var(--fg-muted)]">
                              {item.year} {item.month}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[var(--fg-secondary)]">
                            {sub?.nameZh} · {item.filename}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`移出 ${item.filename}`}
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {items.length > MAX_ZIP && (
                <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                  单次 ZIP 打包上限为 {MAX_ZIP} 份文件（适配 Cloudflare Workers 免费额度），将优先打包前 {MAX_ZIP} 份。
                </p>
              )}
            </div>

            {items.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-[var(--border-default)] p-4">
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-medium text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>清空</span>
                </button>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {downloading
                      ? "正在打包生成 ZIP..."
                      : `立即下载 ZIP (${Math.min(items.length, MAX_ZIP)} 份)`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
