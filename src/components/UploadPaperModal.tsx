"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildCleanUploadedFilename,
  formatBytesText,
  parsePaperFilename,
  type ParsedPaperMeta,
} from "@/lib/paper-parser";
import { EXAM_MONTHS, getUnitDisplayLabel, SUBJECT_MAP, SUBJECTS } from "@/lib/subjects";
import type { DocType, ExamMonth, PaperAsset } from "@/lib/types";

interface UploadPaperModalProps {
  open: boolean;
  onClose: () => void;
  defaultSubjectSlug: string;
  onUploadSuccess: (uploadedPapers: PaperAsset[]) => void;
  onDeleteSuccess: (deletedId: string) => void;
}

interface QueuedFile {
  localId: string;
  file: File;
  subjectSlug: string;
  year: number;
  month: ExamMonth;
  unitCode: string;
  variant: string;
  docType: DocType;
  confidence: ParsedPaperMeta["confidence"];
  detectedSignals: string[];
  status: "pending" | "uploading" | "done" | "error";
  errorMsg?: string;
}

const TOKEN_STORAGE_KEY = "ial-upload-admin-token";
const MAX_SINGLE_BYTES = 20 * 1024 * 1024; // 20 MB

export function UploadPaperModal({
  open,
  onClose,
  defaultSubjectSlug,
  onUploadSuccess,
  onDeleteSuccess,
}: UploadPaperModalProps) {
  const [tab, setTab] = useState<"upload" | "manage">("upload");
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [adminToken, setAdminToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [authRequired, setAuthRequired] = useState(true);
  const [uploadedList, setUploadedList] = useState<PaperAsset[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshUploadedList = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/papers/upload");
      if (res.ok) {
        const data = (await res.json()) as {
          authRequired: boolean;
          papers: PaperAsset[];
        };
        setAuthRequired(Boolean(data.authRequired));
        setUploadedList(Array.isArray(data.papers) ? data.papers : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    try {
      const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (saved) setAdminToken(saved);
    } catch {
      // ignore
    }
    refreshUploadedList();
  }, [open, refreshUploadedList]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !uploading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, uploading, onClose]);

  const addFilesToQueue = useCallback(
    (files: FileList | File[]) => {
      setBannerError(null);
      const arr = Array.from(files);
      const nextItems: QueuedFile[] = [];

      for (const f of arr) {
        if (!f.name.toLowerCase().endsWith(".pdf")) {
          setBannerError(`已跳过非 PDF 文件：${f.name}`);
          continue;
        }
        if (f.size > MAX_SINGLE_BYTES) {
          setBannerError(`文件 ${f.name} 超过 20 MB 单文件安全上限，已跳过。`);
          continue;
        }
        const parsed = parsePaperFilename(f.name);
        // If filename didn't give a clear subject, prefer user's currently active subject
        const fallbackSubject =
          parsed.confidence === "low" && defaultSubjectSlug !== "all" && SUBJECT_MAP[defaultSubjectSlug]
            ? defaultSubjectSlug
            : parsed.subjectSlug;

        nextItems.push({
          localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          subjectSlug: fallbackSubject,
          year: parsed.year,
          month: parsed.month,
          unitCode: parsed.unitCode,
          variant: parsed.variant,
          docType: parsed.docType,
          confidence: parsed.confidence,
          detectedSignals: parsed.detectedSignals,
          status: "pending",
        });
      }

      if (nextItems.length > 0) {
        setQueue((prev) => [...prev, ...nextItems].slice(0, 20));
      }
    },
    [defaultSubjectSlug]
  );

  const updateQueuedItem = (localId: string, patch: Partial<QueuedFile>) => {
    setQueue((prev) => prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item)));
  };

  const removeQueuedItem = (localId: string) => {
    setQueue((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleUploadAll = async () => {
    const pending = queue.filter((q) => q.status === "pending" || q.status === "error");
    if (pending.length === 0) return;

    if (authRequired && !adminToken.trim()) {
      setBannerError("请输入管理上传口令（UPLOAD_ADMIN_TOKEN），防止他人占用您的 R2 免费额度。");
      return;
    }

    if (adminToken.trim()) {
      try {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, adminToken.trim());
      } catch {
        // ignore
      }
    }

    setBannerError(null);
    setUploading(true);
    const newlyUploaded: PaperAsset[] = [];

    for (const item of pending) {
      updateQueuedItem(item.localId, { status: "uploading", errorMsg: undefined });
      const fd = new FormData();
      fd.append("file", item.file);
      fd.append("subjectSlug", item.subjectSlug);
      fd.append("year", String(item.year));
      fd.append("month", item.month);
      fd.append("unitCode", item.unitCode);
      fd.append("variant", item.variant);
      fd.append("docType", item.docType);

      try {
        const res = await fetch("/api/papers/upload", {
          method: "POST",
          headers: adminToken.trim() ? { "X-Upload-Token": adminToken.trim() } : {},
          body: fd,
        });
        const data = (await res.json()) as { ok?: boolean; paper?: PaperAsset; error?: string };
        if (!res.ok || !data.ok || !data.paper) {
          updateQueuedItem(item.localId, {
            status: "error",
            errorMsg: data.error || `上传失败 (HTTP ${res.status})`,
          });
          if (res.status === 401) {
            setBannerError(data.error || "管理口令验证失败，请检查口令。");
            break;
          }
        } else {
          newlyUploaded.push(data.paper);
          updateQueuedItem(item.localId, { status: "done" });
        }
      } catch {
        updateQueuedItem(item.localId, { status: "error", errorMsg: "网络异常，请重试" });
      }
    }

    setUploading(false);
    if (newlyUploaded.length > 0) {
      await refreshUploadedList();
      onUploadSuccess(newlyUploaded);
    }
  };

  const handleDeleteUploaded = async (id: string) => {
    if (authRequired && !adminToken.trim()) {
      setBannerError("删除自传试卷前请先在上方输入管理口令。");
      return;
    }
    setBannerError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/papers/upload?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: adminToken.trim() ? { "X-Upload-Token": adminToken.trim() } : {},
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setBannerError(data.error || "删除失败");
      } else {
        setUploadedList((prev) => prev.filter((p) => p.id !== id));
        onDeleteSuccess(id);
      }
    } catch {
      setBannerError("删除请求失败，请稍后重试。");
    } finally {
      setDeletingId(null);
    }
  };

  if (!open) return null;

  const pendingCount = queue.filter((q) => q.status === "pending" || q.status === "error").length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="智能上传试卷并自动归类入库"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-sm">
              <CloudUpload className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[var(--fg-primary)]">
                上传个人试卷 · 智能解析与自动归类
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                拖入 PDF 自动识别学科、单元代码、年份、考试月（Jan/Jun/Oct）与 QP/MS 类型并存入您的 Cloudflare R2
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="关闭上传弹窗"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher + Admin Passcode Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-canvas)] px-5 py-3 sm:px-6">
          <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setTab("upload")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all ${
                tab === "upload"
                  ? "bg-slate-900 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950"
                  : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>智能上传 ({queue.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("manage");
                refreshUploadedList();
              }}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all ${
                tab === "manage"
                  ? "bg-slate-900 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950"
                  : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>已入库试卷 ({uploadedList.length})</span>
            </button>
          </div>

          {/* Admin Passcode Input */}
          <div className="flex items-center gap-2">
            <label htmlFor="upload-admin-token" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-secondary)]">
              <KeyRound className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>管理口令{authRequired ? " (必填)" : " (本地免密)"}:</span>
            </label>
            <div className="relative">
              <input
                id="upload-admin-token"
                type={showToken ? "text" : "password"}
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                placeholder={authRequired ? "输入 UPLOAD_ADMIN_TOKEN" : "本地开发无需口令"}
                className="h-8 w-44 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-8 pl-2.5 font-mono text-xs text-[var(--fg-primary)] focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? "隐藏口令" : "显示口令"}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              >
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {bannerError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{bannerError}</span>
            </div>
          )}

          {tab === "upload" ? (
            <div className="space-y-5">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.length) addFilesToQueue(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
                  dragOver
                    ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30"
                    : "border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-blue-500/70 hover:bg-blue-50/30 dark:hover:bg-blue-950/20"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) addFilesToQueue(e.target.files);
                    e.target.value = "";
                  }}
                />
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-primary)] transition-transform duration-150 group-hover:scale-105">
                  <CloudUpload className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[var(--fg-primary)]">
                  拖拽一个或多个 PDF 试卷到这里，或点击选择文件
                </p>
                <p className="mt-1 max-w-lg text-xs text-[var(--fg-muted)]">
                  支持识别如 <code className="font-mono">wma11-01-que-20260115.pdf</code>、
                  <code className="font-mono">WPH12_Jan2026_MS.pdf</code>、
                  <code className="font-mono">P4 2026年1月 试题.pdf</code> 等常见命名（单文件 ≤ 20 MB，一次最多 20 份）
                </p>
              </div>

              {/* Parsed Editable Queue */}
              {queue.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-primary)]">
                      <Sparkles className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                      <span>智能解析结果（可微调确认后一键入库）</span>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setQueue([])}
                      className="cursor-pointer text-xs font-medium text-[var(--fg-muted)] hover:text-red-600 disabled:opacity-50"
                    >
                      清空列表
                    </button>
                  </div>

                  <ul className="space-y-3">
                    {queue.map((item) => {
                      const cleanName = buildCleanUploadedFilename(
                        item.unitCode,
                        item.variant,
                        item.year,
                        item.month,
                        item.docType
                      );
                      return (
                        <li
                          key={item.localId}
                          className={`rounded-2xl border p-4 transition-colors ${
                            item.status === "done"
                              ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/70 dark:bg-emerald-950/20"
                              : item.status === "error"
                                ? "border-red-300 bg-red-50/40 dark:border-red-800/70 dark:bg-red-950/20"
                                : "border-[var(--border-default)] bg-[var(--bg-canvas)]"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <FileText className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                                <span className="truncate text-xs font-semibold text-[var(--fg-primary)]">
                                  {item.file.name}
                                </span>
                                <span className="text-[11px] tabular-nums text-[var(--fg-muted)]">
                                  {formatBytesText(item.file.size)}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    item.confidence === "high"
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : item.confidence === "medium"
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  }`}
                                >
                                  {item.confidence === "high"
                                    ? "自动识别准确"
                                    : item.confidence === "medium"
                                      ? "部分识别 · 请核对"
                                      : "请手动选择分类"}
                                </span>
                              </div>
                              <div className="mt-1 font-mono text-[11px] text-[var(--fg-muted)]">
                                归档路径：ial/{item.subjectSlug}/{item.year}/{item.month.toLowerCase()}/{cleanName}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.status === "uploading" && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-sky-400">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> 上传中
                                </span>
                              )}
                              {item.status === "done" && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> 已入库
                                </span>
                              )}
                              {item.status !== "uploading" && (
                                <button
                                  type="button"
                                  onClick={() => removeQueuedItem(item.localId)}
                                  aria-label={`移出 ${item.file.name}`}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Editable Classification Row */}
                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-6">
                            <label className="col-span-2 flex flex-col gap-1 text-[11px] text-[var(--fg-muted)]">
                              <span>学科</span>
                              <select
                                disabled={item.status === "done" || uploading}
                                value={item.subjectSlug}
                                onChange={(e) =>
                                  updateQueuedItem(item.localId, { subjectSlug: e.target.value })
                                }
                                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--fg-primary)]"
                              >
                                {SUBJECTS.map((s) => (
                                  <option key={s.slug} value={s.slug}>
                                    {s.nameZh} ({s.pearsonSubject})
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1 text-[11px] text-[var(--fg-muted)]">
                              <span>年份</span>
                              <input
                                type="number"
                                min={2010}
                                max={2035}
                                disabled={item.status === "done" || uploading}
                                value={item.year}
                                onChange={(e) =>
                                  updateQueuedItem(item.localId, {
                                    year: Number(e.target.value) || new Date().getUTCFullYear(),
                                  })
                                }
                                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 font-mono text-xs font-semibold text-[var(--fg-primary)]"
                              />
                            </label>

                            <label className="flex flex-col gap-1 text-[11px] text-[var(--fg-muted)]">
                              <span>考试月</span>
                              <select
                                disabled={item.status === "done" || uploading}
                                value={item.month}
                                onChange={(e) =>
                                  updateQueuedItem(item.localId, {
                                    month: e.target.value as ExamMonth,
                                  })
                                }
                                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--fg-primary)]"
                              >
                                {EXAM_MONTHS.map((m) => (
                                  <option key={m.value} value={m.value}>
                                    {m.labelZh} ({m.shortEn})
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1 text-[11px] text-[var(--fg-muted)]">
                              <span>考试单元</span>
                              <select
                                disabled={item.status === "done" || uploading}
                                value={item.unitCode}
                                onChange={(e) =>
                                  updateQueuedItem(item.localId, {
                                    unitCode: e.target.value,
                                  })
                                }
                                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold text-[var(--fg-primary)]"
                              >
                                {(() => {
                                  const subMeta = SUBJECT_MAP[item.subjectSlug];
                                  const entries = Object.entries(subMeta?.units ?? {}).filter(
                                    ([code]) => !/^W[A-Z]{2}0\d$/.test(code) || subMeta?.currentSpecYear !== 2018
                                  );
                                  const hasCurrent = entries.some(([c]) => c === item.unitCode);
                                  return (
                                    <>
                                      {!hasCurrent && (
                                        <option value={item.unitCode}>
                                          {getUnitDisplayLabel(item.subjectSlug, item.unitCode)}
                                        </option>
                                      )}
                                      {entries.map(([code, u]) => (
                                        <option key={code} value={code}>
                                          {u.unitDisplay} · {u.nameZh}
                                        </option>
                                      ))}
                                    </>
                                  );
                                })()}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1 text-[11px] text-[var(--fg-muted)]">
                              <span>类型</span>
                              <select
                                disabled={item.status === "done" || uploading}
                                value={item.docType}
                                onChange={(e) =>
                                  updateQueuedItem(item.localId, {
                                    docType: e.target.value as DocType,
                                  })
                                }
                                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold text-[var(--fg-primary)]"
                              >
                                <option value="QP">QP 试题</option>
                                <option value="MS">MS 答案</option>
                                <option value="ER">ER 报告</option>
                                <option value="OTHER">其他资料</option>
                              </select>
                            </label>
                          </div>

                          {item.errorMsg && (
                            <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                              {item.errorMsg}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            /* Manage Uploaded Papers Tab */
            <div>
              {loadingList ? (
                <div className="flex items-center justify-center py-12 text-xs text-[var(--fg-muted)]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 正在读取已入库试卷...
                </div>
              ) : uploadedList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] py-14 text-center text-sm text-[var(--fg-muted)]">
                  <CloudUpload className="mb-2.5 h-9 w-9 opacity-40" aria-hidden="true" />
                  <p className="font-medium text-[var(--fg-secondary)]">暂无自主上传的试卷</p>
                  <p className="mt-1 text-xs">切回「智能上传」标签页拖入 PDF，系统会自动解析并归类至 R2。</p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {uploadedList.map((p) => {
                    const sub = SUBJECT_MAP[p.subjectSlug];
                    const unitDisp = getUnitDisplayLabel(p.subjectSlug, p.unitCode, p.title);
                    return (
                      <li
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-slate-200 dark:text-slate-950">
                              {unitDisp}
                            </span>
                            <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                              {p.year} {p.month}
                            </span>
                            <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)]">
                              {sub?.nameZh || p.subjectSlug}
                            </span>
                            <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-[var(--bg-subtle)] text-[var(--fg-secondary)]">
                              {p.docType}
                            </span>
                            <span className="text-[11px] tabular-nums text-[var(--fg-muted)]">
                              {p.sizeText}
                            </span>
                          </div>
                          <div className="mt-1 truncate font-mono text-xs text-[var(--fg-secondary)]">
                            {p.filename}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`/api/papers/${p.id}/file?download=1`}
                            download={p.filename}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--fg-primary)] hover:border-blue-500"
                          >
                            <Download className="h-3.5 w-3.5" /> 下载
                          </a>
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => handleDeleteUploaded(p.id)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                          >
                            {deletingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span>删除</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {tab === "upload" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--bg-canvas)] px-5 py-3.5 sm:px-6">
            <p className="text-xs text-[var(--fg-muted)]">
              上传后即时合并进主列表并受 <strong>8.5 GB R2 免费熔断</strong>保护。
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={uploading}
                className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                关闭
              </button>
              <button
                type="button"
                disabled={uploading || pendingCount === 0}
                onClick={handleUploadAll}
                className="btn-tactile inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 px-5 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {uploading
                    ? "正在智能归类并上传..."
                    : `一键归类并上传至 R2 (${pendingCount})`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
