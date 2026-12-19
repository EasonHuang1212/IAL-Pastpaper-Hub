<div align="center">

# IAL PaperHub · 培生爱德思 A-Level 真题与答案速查下载站

**专为 Pearson Edexcel International A-Level (IAL) 考生打造的高效历年真题检索、在线对照刷题与高速下载平台**

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20R2-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Built with Gemini Neon](https://img.shields.io/badge/Built%20with-Gemini%20Neon-4285F4?logo=google&logoColor=white)](#致谢与制作说明)

> ✨ **本项目配合 Gemini Neon 制作（Built with Gemini Neon）**

</div>

---

## 为什么做这个工具？

在复习 **Pearson Edexcel IAL** 时，考生经常会遇到几个痛点：
- 培生官网筛选层级繁琐，试题（Question Paper）与答案（Mark Scheme）混杂在一起，需要反复翻找；
- 国内直连海外真题站速度慢、下载容易断连；
- 考前按考季或按单元成套刷题时，一份一份点击下载太耗时。

**IAL PaperHub** 采用 **Next.js App Router + Cloudflare Workers (`@opennextjs/cloudflare`) + Cloudflare R2** 全栈架构：
- **零成本公网部署**：完美契合 Cloudflare Workers 免费额度（核心 Worker 压缩包仅约 **1.15 MB Gzip**，远低于 3 MB 免费上限）与 Cloudflare R2 免费套餐（**10 GB 存储 / 月 + 永久免出口流量费**）。
- **国内高速访问**：通过 Cloudflare R2 自动回源缓存（Cache-Aside）+ 绑定自定义域名，或一键同步至阿里云 OSS / 腾讯云 COS，让国内考生享受稳定高速下载。

---

## 核心功能亮点

- **11 门热门 IAL 学科一站整合**：内置 **7,039 份**培生官网公开无锁 PDF 真题目录索引（最新涵盖至 **2025 年 10 月考季**），覆盖：
  - **STEM 理工科**：Mathematics & Further Maths（P1–P4 / S1–S3 / M1–M3 / FP1–FP3 / D1）、Physics、Chemistry、Biology、Information Technology (IT)
  - **商科与经济**：Economics、Business、Accounting
  - **人文与社科**：Psychology、History、Geography
- **按考试月分类 + QP / MS / ER 自动配对**：按 IAL 官方三大考季 **1月 (January)**、**5/6月 (June)**、**10月 (October)** 归档，同一单元与区域变体（如 `01` / `01A` / `1A`）的 **试题 (QP)、答案 (MS)、考官报告 (ER)** 自动配对成套。
- **双视图复习工作台**：支持「**按考季分组**」与「**按单元分组**」一键切换，内置 `/` 与 `Ctrl+K` 快捷键全局秒搜（支持搜单元代码如 `WMA11`、`WPH12`、年份、考试月或中英文学科名）与现行/旧考纲筛选。
- **网页端智能上传与自动归类**：内置拖拽上传工作台，拖入本地 PDF 自动识别**学科、单元代码、变体、年份、考试月（Jan / Jun / Oct）与 QP / MS / ER 类型**，带管理口令保护（`UPLOAD_ADMIN_TOKEN`）直接写入 Cloudflare R2 并即时合并展示在主列表中。
- **UI/UX Pro Max 视觉体系与刷题进度追踪**：基于 Swiss Academic Editorial + Bento 卡片层级设计，支持每学科专属主题色、亮/暗双模式与本地「已刷套卷」打卡进度条。
- **同屏左右对照预览**：内置 PDF 预览弹窗，桌面端支持 **左试题 QP / 右答案 MS 同屏对照刷题**，无需反复切窗口。
- **整考季 / 跨考季批量 ZIP 打包**：支持整考季一键打包或自由勾选加入「下载篮」，压缩包内自动按 `学科/年份-考季/单元_年份_考季_QP.pdf` 目录整洁归档。
- **官网最新公开考季实时检测 + 站外检索直达**：支持一键检测培生官网最新考季解禁状态；针对官网仍处于教师保护期（带锁）的近 9–12 个月新考季，提供 PaperLords、Physics & Maths Tutor、培生官网及 Bing/Google 的站外快捷检索直达入口。
- **多云同步与自有资料工具链**：内置 `crawl`（增量抓取官网公开索引）、`sync:local`（本地分类归档下载）、`sync:r2`（断点续传同步至 Cloudflare R2 / 阿里云 OSS / 腾讯云 COS）以及 `sync:custom`（安全上传自有 PDF 讲义/资料到 R2）。

---

## 系统架构与缓存加速原理

```mermaid
flowchart LR
    Student["考生浏览器 (国内/海外)"] --> CF["Cloudflare Workers (Next.js App Router)"]
    CF -->|"1. 优先命中 (零流量费)"| R2["Cloudflare R2 / 自定义 OSS·COS CDN"]
    CF -->|"2. 本地开发命中"| Local[".cache/papers 本地磁盘缓存"]
    CF -->|"3. 首次未命中回源公开 PDF"| Origin["Pearson 官网 (/content/dam/pdf/...)"]
    Origin -.->|"ctx.waitUntil 异步永久写入缓存"| R2
```

> **Cache-Aside 自动预热机制**：即使刚部署时 R2 存储桶为空，第一位考生下载某份公开真题时，Worker 会透明回源拉取并在后台自动写入 R2；此后所有考生均直接命中边缘缓存与 R2 满速下载。

---

## 快速开始（本地运行）

> 环境要求：Node.js 20+（推荐 Node.js 22 / 24）

```bash
# 1. 克隆仓库并安装依赖
git clone https://github.com/<你的用户名>/<你的仓库名>.git
cd <你的仓库名>
npm install

# 2. 启动本地开发服务器
npm run dev
```

打开浏览器访问 `http://localhost:3000` 即可体验（若已运行 `npm run sync:local`，本地请求会直接命中 `.cache/papers/` 缓存）。

---

## Cloudflare 免费部署指南

完整图文级配置说明请查看 **[DEPLOY_CLOUDFLARE.md](./DEPLOY_CLOUDFLARE.md)**：

```bash
# 1. 登录 Cloudflare（需先在 Cloudflare Dashboard 开通 R2 免费套餐）
npx wrangler login

# 2. 创建免费 R2 存储桶（与 wrangler.jsonc 中 bucket_name 一致）
npx wrangler r2 bucket create ial-pastpapers

# 3. 一键构建并发布到 Cloudflare Workers
npm run cf:deploy
```

- **公网访问**：部署后即获免费 `https://ial-pastpaper-hub.<你的子域名>.workers.dev` 地址。
- **中国大陆提速建议**：在 Cloudflare Dashboard → Workers & Pages → Settings → Domains & Routes 绑定一个自己的自定义域名，国内直连访问速度与稳定性大幅提升。
- **免费额度参考**：
  - Cloudflare Workers Free：100,000 次请求 / 天；
  - Cloudflare R2 Free：10 GB 存储 / 月、100 万次 Class A 写入、1,000 万次 Class B 读取、**永久 $0 出口流量费**（本项目全部 11 门现行考纲 QP+MS 约 2–3 GB，远低于 10 GB 上限）。

---

## 数据抓取与批量云同步 CLI

> `.gitignore` 已默认排除 `downloads/` 与 `.cache/` 目录，保证 GitHub 代码仓库轻量且不托管大体积二进制 PDF。

```bash
# 1. 更新最新培生官网公开无锁真题目录索引 (src/data/catalog.json)
npm run crawl

# 2. 本地批量下载并按「学科 / 年份 / 考试月」自动归档到 downloads/IAL/
npm run sync:local -- --years=2025 --types=QP,MS --spec=current

# 3. 批量同步上传至 Cloudflare R2 / 阿里云 OSS / 腾讯云 COS（先复制 .env.example 为 .env.local 并填写 S3 密钥）
npm run sync:r2 -- --spec=current --types=QP,MS

# 4. 上传您自己整理或合法持有的 PDF 复习资料到 R2（自动校验 %PDF 头与 25 MB 单文件上限）
npm run sync:custom -- --dir=./my-notes --prefix=custom/notes
```

---

## 项目目录结构

```text
├── src/
│   ├── app/
│   │   ├── page.tsx                       # 首页 SSR 入口
│   │   ├── layout.tsx                     # 全局布局与亮/暗主题脚本
│   │   └── api/
│   │       ├── catalog/route.ts           # 学科/考季/单元/搜索查询接口
│   │       ├── papers/[id]/file/route.ts  # R2 / CDN / 本地缓存多级 PDF 代理
│   │       ├── download-batch/route.ts    # 批量 ZIP 打包接口 (fflate)
│   │       ├── official-check/route.ts    # 培生官网最新公开考季实时检测接口
│   │       └── health/route.ts            # 服务健康与存储运行态检查
│   ├── components/                        # 学科导航、考季卡片、左右对照预览、下载篮、站外检索助手
│   ├── data/catalog.json                  # 轻量化 IAL 官方公开真题目录索引 (~254 KB Gzip)
│   └── lib/                               # 学科单元字典、配对查询引擎、多级存储适配器
├── scripts/
│   ├── crawl-ial.ts                       # 培生官网公开索引采集器
│   ├── sync-papers.ts                     # 本地归档下载 & S3/R2/OSS/COS 批量同步 CLI
│   └── sync-custom.ts                     # 自有 PDF 资料安全上传 CLI
├── wrangler.jsonc                         # Cloudflare Workers + R2 + Traces 配置
├── open-next.config.ts                    # @opennextjs/cloudflare 适配器配置
└── DEPLOY_CLOUDFLARE.md                   # Cloudflare 免费公网部署与提速指南
```

---

## 致谢与制作说明

- 本项目**配合 Gemini Neon 制作（Built with Gemini Neon）**，完成了从官方公开数据结构调研、全栈 Next.js + Cloudflare Workers/R2 架构设计、UI/UX 交互实现到自动化采集与多云同步脚本的完整开发。
- **版权与合规声明**：所有考试试卷、评分标准及考官报告的版权均归 **Pearson Education Ltd.** 所有。本程序仅索引并缓存培生官网向公众免费开放的无锁路径（`/content/dam/pdf/`），严格跳过需要考点/教师账号登录的受限资源，严禁用于任何商业用途。
