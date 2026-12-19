"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { SUBJECT_MAP } from "@/lib/subjects";

interface OfficialSeriesItem {
  label: string;
  year: number;
  publicUnlockedCount: number;
  lockedCount: number;
  samplePublicPapers: {
    title: string;
    unitCode: string;
    examSeries: string;
    docType: string;
    sizeText: string;
    sourceUrl: string;
  }[];
}

interface OfficialCheckResponse {
  ok: boolean;
  checkedAt?: string;
  localLatest?: string | null;
  officialSeries?: OfficialSeriesItem[];
  error?: string;
}

interface LatestSessionHelperProps {
  subjectSlug: string;
  searchQuery: string;
  selectedUnit: string;
  compact?: boolean;
}

const PAPERLORDS_LINKS: Record<string, string> = {
  mathematics: "https://www.paperlords.org/ial-recent-papers/ial-maths",
  physics: "https://www.paperlords.org/ial-recent-papers/ial-physics",
  chemistry: "https://www.paperlords.org/ial-recent-papers/ial-chemistry",
  biology: "https://www.paperlords.org/ial-recent-papers/ial-biology",
  economics: "https://www.paperlords.org/ial-recent-papers/ial-economics",
  business: "https://www.paperlords.org/ial-recent-papers/ial-business",
  accounting: "https://www.paperlords.org/ial-recent-papers/ial-accounting",
  psychology: "https://www.paperlords.org/ial-recent-papers/ial-psychology",
  "information-technology": "https://www.paperlords.org/ial-recent-papers/ial-it",
  history: "https://www.paperlords.org/ial-recent-papers",
  geography: "https://www.paperlords.org/ial-recent-papers",
};

export function LatestSessionHelper({
  subjectSlug,
  searchQuery,
  selectedUnit,
  compact = false,
}: LatestSessionHelperProps) {
  const [checking, setChecking] = useState(false);
  const [checkData, setCheckData] = useState<OfficialCheckResponse | null>(null);
  const [expanded, setExpanded] = useState(!compact);

  const subjectMeta =
    subjectSlug !== "all" ? SUBJECT_MAP[subjectSlug] ?? SUBJECT_MAP.mathematics : null;
  const effectiveSlug = subjectMeta?.slug ?? "mathematics";

  const keywordParts = [
    "Pearson Edexcel IAL",
    subjectMeta?.nameEn || "",
    selectedUnit !== "all" ? selectedUnit : "",
    searchQuery.trim() || "2026",
    "past paper mark scheme pdf",
  ].filter(Boolean);
  const searchTerm = encodeURIComponent(keywordParts.join(" "));

  const paperlordsUrl = PAPERLORDS_LINKS[effectiveSlug] || "https://www.paperlords.org/";
  const pearsonUrl =
    "https://qualifications.pearson.com/en/qualifications/edexcel-international-advanced-levels.html";
  const pmtUrl = "https://www.physicsandmathstutor.com/past-papers/";
  const bingSearchUrl = `https://cn.bing.com/search?q=${searchTerm}`;
  const googleSearchUrl = `https://www.google.com/search?q=${searchTerm}`;

  const runOfficialCheck = async () => {
    setChecking(true);
    setExpanded(true);
    try {
      const res = await fetch(`/api/official-check?subject=${encodeURIComponent(effectiveSlug)}`);
      const data = (await res.json()) as OfficialCheckResponse;
      setCheckData(data);
    } catch {
      setCheckData({ ok: false, error: "网络请求失败，请稍后重试。" });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--fg-primary)]">
              查找最新考季（如 2026 Jan / Jun）与官网解禁检测
            </h3>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              培生官网近 9–12 个月新卷处于教师保护期（带锁），本站仅索引官网公开 PDF；可实时检测官网是否已解禁，或使用下方站外快捷入口自行检索。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={runOfficialCheck}
            disabled={checking}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/40 bg-[var(--brand-soft)] px-3 text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:bg-sky-100 disabled:opacity-60 dark:hover:bg-sky-950/80"
          >
            {checking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{checking ? "正在查询官网..." : "实时检测官网最新公开状态"}</span>
          </button>

          {compact && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {expanded ? "收起" : "站外直达"}
            </button>
          )}
        </div>
      </div>

      {/* Live Official Pearson Check Results */}
      {checkData && (
        <div className="mt-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5">
          {!checkData.ok ? (
            <p className="text-xs text-red-600 dark:text-red-400">{checkData.error}</p>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--fg-primary)]">
                  培生官网实时状态 · {subjectMeta?.nameZh || "数学与进阶数学"}
                </span>
                <span className="text-[var(--fg-muted)]">
                  本站当前最新索引：{checkData.localLatest || "-"}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(checkData.officialSeries || []).map((s) => {
                  const unlocked = s.publicUnlockedCount > 0;
                  return (
                    <div
                      key={s.label}
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <div className="font-semibold text-[var(--fg-primary)]">{s.label}</div>
                      <div className="mt-1 flex items-center gap-1.5">
                        {unlocked ? (
                          <>
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                            <span className="text-emerald-700 dark:text-emerald-300">
                              官网已公开 {s.publicUnlockedCount} 份
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock
                              className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                              aria-hidden="true"
                            />
                            <span className="text-amber-700 dark:text-amber-300">
                              官网保护期锁闭 ({s.lockedCount} 份)
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Compliant Outbound Reference Search Links */}
      {expanded && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-default)] pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)]">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>站外参考检索直达：</span>
          </span>

          <a
            href={paperlordsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)]"
          >
            <span>PaperLords (新考季参考)</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          <a
            href={pmtUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)]"
          >
            <span>Physics &amp; Maths Tutor</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          <a
            href={pearsonUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)]"
          >
            <span>培生官网 IAL 资料页</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          <a
            href={bingSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)]"
          >
            <Search className="h-3 w-3 opacity-70" aria-hidden="true" />
            <span>Bing 国内全网搜</span>
          </a>

          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--fg-primary)] transition-colors hover:border-sky-500 hover:text-[var(--brand-primary)]"
          >
            <Search className="h-3 w-3 opacity-70" aria-hidden="true" />
            <span>Google 检索</span>
          </a>
        </div>
      )}
    </div>
  );
}
