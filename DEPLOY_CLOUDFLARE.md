# Cloudflare 免费部署与国内高速访问指南

本项目已完整集成 **`@opennextjs/cloudflare` + Cloudflare R2**，可以免费运行在 Cloudflare Workers 全球边缘网络上，获得类公网域名与 HTTPS 访问能力，同时利用 R2（**每月 10 GB 免费存储 + 零下载流量费**）彻底解决国内直连培生官网慢的问题。

---

## 第一步：准备 Cloudflare 免费账号

1. 注册并登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2. 在左侧菜单进入 **R2 Object Storage** 并开通 R2（免费额度包含 10 GB 存储、1000 万次/月免费读取，个人及校内考生使用完全足够；注：开通 R2 时 Cloudflare 可能要求绑定一张外币卡或 PayPal 用于身份验证，在免费额度内不会扣费）。

---

## 第二步：创建 R2 存储桶并一键部署 Worker

在项目根目录打开终端，执行：

```bash
# 1. 授权登录 Wrangler CLI
npx wrangler login

# 2. 创建 R2 存储桶（名称与 wrangler.jsonc 中的 ial-pastpapers 一致）
npx wrangler r2 bucket create ial-pastpapers

# 3. 本地构建 Cloudflare Workers 产物并发布上线
npm run cf:deploy
```

部署完成后，终端会输出类似以下的公网访问地址：
```text
https://ial-pastpaper-hub.<your-subdomain>.workers.dev
```

---

## 第三步：无需手动上传也能“越用越快”（Cache-Aside 自动缓存）

在 `wrangler.jsonc` 中已默认开启：
```jsonc
"vars": {
  "STORAGE_MODE": "r2",
  "AUTO_CACHE_TO_R2": "true"
}
```
这意味着：
- 即使刚部署完 R2 桶里是空的，只要**第一位考生**点击预览或下载某份试卷，Worker 会自动从培生官网抓取该公开 PDF，流式返回给考生，同时在后台异步写入你的 `ial-pastpapers` R2 存储桶；
- 从**第二位考生**开始，将 100% 命中你的 Cloudflare R2 + 边缘缓存，无需再访问培生源站！

---

## 第四步（推荐）：提前批量同步全量真题到 R2

如果你想在上线前就把数学、物理、化学、生物、经济等热门科目的历年真题全部预热进 R2（避免首位考生等待回源）：

1. 在 Cloudflare Dashboard -> **R2** -> **Manage R2 API Tokens** 创建一个具备 `Object Read & Write` 权限的 Token，记下：
   - `Account ID`
   - `Access Key ID`
   - `Secret Access Key`
2. 复制 `.env.example` 为 `.env.local`，填入：
   ```env
   S3_ENDPOINT=https://<你的AccountID>.r2.cloudflarestorage.com
   S3_REGION=auto
   S3_BUCKET=ial-pastpapers
   S3_ACCESS_KEY_ID=<你的AccessKey>
   S3_SECRET_ACCESS_KEY=<你的SecretKey>
   ```
3. 运行批量同步脚本（支持断点续传，自动跳过已上传文件）：
   ```bash
   # 先同步全部 11 门热门学科的「现行新考纲」QP + MS（最常用，约 2-3 GB，远低于 10 GB 免费额度）
   npm run sync:r2 -- --spec=current --types=QP,MS

   # 如需同时同步考官报告 (ER) 或旧考纲，去掉筛选参数即可：
   npm run sync:r2
   ```

> **也支持国内对象存储**：若你已有**阿里云 OSS** 或 **腾讯云 COS**，只需把 `S3_ENDPOINT` 改为对应地域的 S3 兼容地址（如 `https://oss-cn-hangzhou.aliyuncs.com`）运行 `npm run sync:r2`，并在 Cloudflare Worker 环境变量中配置 `R2_PUBLIC_BASE_URL=https://你的国内CDN域名`，即可实现国内满速下载！

---

## 第五步：提升中国大陆直连速度（绑定自定义域名）

默认的 `*.workers.dev` 域名在中国大陆部分网络环境下可能访问不稳定或较慢。强烈推荐：
1. 将一个自定义域名（如几美元/年的 `.top` / `.xyz` / `.org`）托管到 Cloudflare DNS；
2. 在 Cloudflare Dashboard -> **Workers & Pages** -> 选择 `ial-pastpaper-hub` -> **Settings** -> **Domains & Routes** -> 添加自定义域名（例如 `ial.yourdomain.com`）；
3. 添加后 Cloudflare 会自动签发免费 SSL 证书，国内绝大多数地区均可直接稳定秒开！

---

## 免费额度自检清单

- **Cloudflare Workers Free**：每天 100,000 次请求，足够支持数百名考生日常刷题；
- **Worker 压缩包大小**：本项目内置的 7,039 份真题目录索引 Gzip 后仅 ~254 KB，加上 Next.js 服务端运行时总计严格符合免费版压缩体积上限；
- **Cloudflare R2 Free**：10 GB 存储/月 + **零出口流量费（$0 Egress）**，不用担心考生下载 PDF 产生天价流量账单；
- **批量 ZIP 限制**：单次 ZIP 打包限制 30 份文件且采用无损零压缩打包（`level: 0`），避免超出 Cloudflare Workers 免费版单次 CPU 时间与内存限制。
