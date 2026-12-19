"use client";

import React, { useEffect } from "react";
import { Cloud, Database, HardDriveDownload, ShieldCheck, X, Zap } from "lucide-react";
import type { StorageRuntimeInfo } from "@/lib/storage";

interface CloudflareGuideModalProps {
  open: boolean;
  onClose: () => void;
  storage: StorageRuntimeInfo;
  totalPapers: number;
}

export function CloudflareGuideModal({
  open,
  onClose,
  storage,
  totalPapers,
}: CloudflareGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cloudflare 免费部署与国内加速架构说明"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--fg-primary)]">
              Cloudflare 免费部署与高速缓存架构
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭说明弹窗"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5 text-sm text-[var(--fg-secondary)]">
          {/* Live Runtime Status */}
          <div className="rounded-xl border border-sky-500/30 bg-[var(--brand-soft)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-primary)]">
                当前运行模式
              </span>
              <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--fg-primary)]">
                {storage.runtime}
              </span>
            </div>
            <p className="mt-1.5 font-medium text-[var(--fg-primary)]">{storage.modeLabel}</p>
            <p className="mt-1 text-xs text-[var(--fg-secondary)]">
              当前索引已内置 {totalPapers.toLocaleString()} 份官网公开无锁真题（约 254 KB Gzip），并已开启免费额度自动熔断保护。
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-surface)]/80 p-2 text-center text-[11px] tabular-nums">
              <div>
                <div className="text-[var(--fg-muted)]">R2 存储安全上限</div>
                <div className="mt-0.5 font-mono font-semibold text-[var(--fg-primary)]">
                  {storage.quotaGuard.estimatedStoredMb} / {storage.quotaGuard.maxStorageMb} MB
                </div>
              </div>
              <div>
                <div className="text-[var(--fg-muted)]">月写入熔断</div>
                <div className="mt-0.5 font-mono font-semibold text-[var(--fg-primary)]">
                  {storage.quotaGuard.estimatedWrites.toLocaleString()} /{" "}
                  {storage.quotaGuard.maxMonthlyWrites.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[var(--fg-muted)]">月读取熔断</div>
                <div className="mt-0.5 font-mono font-semibold text-[var(--fg-primary)]">
                  {storage.quotaGuard.estimatedReads.toLocaleString()} /{" "}
                  {storage.quotaGuard.maxMonthlyReads.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-default)] p-3.5">
              <div className="flex items-center gap-2 font-semibold text-[var(--fg-primary)]">
                <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>Cache-Aside 自动预热</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed">
                即使刚部署时 R2 存储桶为空，首位考生下载某份试卷时后端会自动回源拉取并写入 Cloudflare R2（永久免流量费），后续所有考生直接命中边缘高速下载。
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-default)] p-3.5">
              <div className="flex items-center gap-2 font-semibold text-[var(--fg-primary)]">
                <Database className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>10 GB 免费 R2 零流量费</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed">
                Cloudflare R2 免费套餐包含 10 GB 存储且完全免收下载流量费（Zero Egress）；也支持通过 S3 协议同步至阿里云 OSS / 腾讯云 COS。
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--fg-primary)]">
              <HardDriveDownload className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>3 步部署到 Cloudflare 免费公网</span>
            </h3>
            <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-200">
{`# 1. 登录 Cloudflare 并创建免费 R2 存储桶
npx wrangler login
npx wrangler r2 bucket create ial-pastpapers

# 2. 一键构建并发布到 Cloudflare Workers (获得公网 URL)
npm run cf:deploy

# 3. (可选) 提前批量同步全部或近几年真题到 R2 / 阿里云 OSS / 腾讯云 COS
npm run sync:r2 -- --spec=current --types=QP,MS`}
            </pre>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3 text-xs">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>合规与国内访问建议：</strong>GitHub 仓库仅保存代码与轻量目录索引（已自动忽略{" "}
              <code className="font-mono">downloads/</code> 与 <code className="font-mono">.cache/</code>
              ），避免仓库体积超限。在 Cloudflare 控制台为 Worker 绑定一个自定义域名可显著提升中国大陆地区的直连稳定性与速度。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
