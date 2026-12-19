"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

export interface MultiSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  count?: number;
}

interface MultiSelectDropdownProps {
  label: string;
  placeholder: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  icon?: React.ReactNode;
  maxWidthClass?: string;
}

export function MultiSelectDropdown({
  label,
  placeholder,
  options,
  selected,
  onChange,
  icon,
  maxWidthClass = "min-w-[150px]",
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const selectedSet = new Set(selected);

  const toggleValue = (val: string) => {
    if (selectedSet.has(val)) {
      onChange(selected.filter((x) => x !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const selectAll = () => {
    onChange(options.map((o) => o.value));
  };

  const clearAll = () => {
    onChange([]);
  };

  const summaryText =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label ?? selected[0]
        : `${label} (${selected.length})`;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}多选筛选`}
        className={`btn-tactile inline-flex h-9 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${maxWidthClass} ${
          selected.length > 0
            ? "border-blue-500/60 bg-[var(--brand-soft)] text-[var(--brand-primary)] shadow-2xs"
            : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--fg-primary)] hover:border-blue-500/60"
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          {icon}
          <span className="truncate">{summaryText}</span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {selected.length > 0 && (
            <span
              role="button"
              tabIndex={-1}
              aria-label={`清空${label}筛选`}
              onClick={(e) => {
                e.stopPropagation();
                clearAll();
              }}
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600/15 text-[var(--brand-primary)] hover:bg-blue-600/25"
            >
              <X className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 opacity-70 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={`${label}选项列表`}
          className="absolute left-0 z-40 mt-1.5 w-64 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl"
        >
          {/* Header with Select All / Clear */}
          <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]">
            <span className="font-bold text-[var(--fg-secondary)]">
              {label}（可多选）
            </span>
            <div className="flex items-center gap-2">
              {options.length > 0 && selected.length < options.length && (
                <button
                  type="button"
                  onClick={selectAll}
                  className="cursor-pointer font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  全选
                </button>
              )}
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="cursor-pointer font-semibold text-[var(--fg-muted)] hover:text-red-600"
                >
                  清空
                </button>
              )}
            </div>
          </div>

          {/* Options list */}
          <ul className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            {options.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[var(--fg-muted)]">
                暂无可选项
              </li>
            ) : (
              options.map((opt) => {
                const isSelected = selectedSet.has(opt.value);
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => toggleValue(opt.value)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] font-semibold"
                          : "text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            isSelected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate">{opt.label}</span>
                          {opt.sublabel && (
                            <span className="block truncate text-[10px] font-normal text-[var(--fg-muted)]">
                              {opt.sublabel}
                            </span>
                          )}
                        </span>
                      </span>
                      {typeof opt.count === "number" && (
                        <span className="shrink-0 rounded-full bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[var(--fg-muted)]">
                          {opt.count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
