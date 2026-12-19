"use client";

import React, { useEffect } from "react";
import { Sparkles, X } from "lucide-react";
import { LatestSessionHelper } from "./LatestSessionHelper";

interface LatestSessionModalProps {
  open: boolean;
  onClose: () => void;
  subjectSlug: string;
  searchQuery: string;
  selectedUnits: string[];
}

export function LatestSessionModal({
  open,
  onClose,
  subjectSlug,
  searchQuery,
  selectedUnits,
}: LatestSessionModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="最新考季官网检测与站外检索直达"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[var(--fg-primary)]">
              最新考季动态 &amp; 站外参考直达
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">
          <LatestSessionHelper
            subjectSlug={subjectSlug}
            searchQuery={searchQuery}
            selectedUnits={selectedUnits}
            compact={false}
          />
        </div>
      </div>
    </div>
  );
}
