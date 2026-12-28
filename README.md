# 云盘搜 · 网盘使用指南

> 先看指南再搜索：夸克/百度网盘操作、提速与推荐，都讲清楚

**线上地址**：<https://wangpansearch.cv>

云盘搜是**中文网盘使用指南 + 搜索入口**，不是资源站：主体是构建期生成的静态指南页，说明网盘使用中最常卡住的问题；首页保留搜索框，可查询夸克、百度、迅雷、UC、移动等网盘的公开分享链接。不存储、不上传、不分发任何文件。

## 与 PanHub 主站的差异化定位

PanHub 主站（`panhub.shenzjd.com`）继续承接「网盘搜索 / 云盘搜索」等类目大词与搜索工具主入口，本站**不再争同一批大词**：

- 首页与站点元信息定位为「夸克/百度网盘使用指南与网盘推荐」（平台操作、下载提速、扩容与续费、找资源技巧等），搜索框留在首屏承接转化；
- 流量主要靠 `content/pages/*.json` 的原创长尾指南页，持续补真正能解决问题的内容，不写模板化短文；
- 首页 title / description / H1 / JSON-LD 与主站保持明显差异，避免两个域名互相抢同一批词；
- 指南页各自 self-canonical，不与主站做跨域 canonical。

## 这个仓库是什么

纯静态前台（Vite + Vue 3），**没有服务端代码**：搜索、转存、匿名票据全部复用
PanHub 主站的 API（`src/config.ts` 的 `API_BASE`）。代价是主站不可用时本站搜索
同样失效，这是「只做前端」的既定取舍。

本站不提供登录，所有请求只走匿名访问链路：`wx-auth-sdk` 仅用于获取匿名票据
（搜索放请求头 `X-Anon-Ticket`、转存放在请求体 `at` 字段），不读取也不发送
任何账号凭证，所有请求 `credentials: "omit"`。

代码最初从 PanHub 开源的静态版复制而来，与上游有两处结构性差异：

1. **去掉了 hash 路由**（`#/about` → `/about/`）。hash 页面在搜索引擎眼里不是
   独立 URL，做 SEO 流量站等于只有首页能被收录。
2. **内页改为构建期生成的静态 HTML**（不加载 Vue）。爬虫拿到的首屏就是完整
   正文，百度这类不执行 JS 的引擎也能抓；首屏 0 JS，也比客户端渲染快。

## 目录

```
content/
  site.json          # 品牌名、域名、标题、描述、Umami 统计（唯一事实源）
  page.css           # 内容页样式（构建期内联）
  pages/*.json       # 每个静态页一份，slug 决定 URL
scripts/
  build-seo.mjs      # 内容页 + /guide/ + 404 + sitemap 生成器
  gen-icons.py       # 品牌图标与 og.png（一次性工具，产物已入库）
src/
  config/site.ts     # 读取 content/site.json 并做类型导出
  config.ts          # API 地址、SDK 地址
  styles/brand.css   # 品牌配色覆盖层（覆盖 global/dark-mode 的 CSS 变量）
  views/HomeView.vue # 搜索页（唯一的 Vue 视图）
index.html           # 应用入口，含首屏静态文案与 JSON-LD
docker/nginx.conf    # 自托管时的 nginx 配置（真 404 + no-cache）
worker/index.ts      # Worker 入口：www → apex 301，其余原样交给静态资产
wrangler.jsonc       # Cloudflare Workers 配置（自定义域、静态资产、路由行为）
```

## 开发与构建

```bash
npm install
npm run dev        # 本地调试搜索页（内容页要看构建产物）
npm run build      # vite build + 生成静态页与 sitemap
npm run preview    # 预览 dist/
npm run typecheck
```

`npm run dev` 只跑搜索页。要看 `/guide/`、`/about/` 这些静态页，先 `npm run
build` 再 `npm run preview`，或者 `cd dist && python3 -m http.server`。

## 新增一篇内容页

1. 在 `content/pages/` 新建一个 JSON（字段参考现有文件）：

```json
{
  "slug": "guide/xxx",
  "section": "guide",
  "sectionName": "使用指南",
  "title": "页面标题（带品牌尾巴）",
  "description": "120 字以内的描述",
  "h1": "页面上的一级标题",
  "updated": "2026-12-14",
  "intro": "导语",
  "sections": [
    {
      "h2": "小节标题",
      "paragraphs": ["…"],
      "bullets": ["…"],
      "note": "列表之后补的一段话"
    }
  ],
  "faq": [{ "q": "问题", "a": "回答" }],
  "related": ["guide/quark-how-to-use"]
}
```

2. `npm run build`。`/guide/` 索引与 `sitemap.xml` 会自动带上它。

注意事项：

- `slug` 就是 URL，发布后改动等于换地址，需要自己做 301；
- 同一个对象里不要重复写 `paragraphs`——JSON 会静默覆盖丢失内容（构建脚本已加
  重复键检查，遇到会直接报错）；列表后面补话请用 `note`；
- 内容要真能解决问题。批量生成的模板化短文会被当成 doorway page，新域名尤其
  容易被判低质。

## 部署

**Cloudflare Workers（当前线上用法）**

```bash
npm run deploy          # 等价于 wrangler deploy，会先跑构建
npm run deploy:dry      # 只校验配置与打包，不上传
```

Worker 名 `wangpansearch`，自定义域 `wangpansearch.cv` 与 `www.wangpansearch.cv`
都绑在它上面（wrangler 自动建 DNS 记录与证书）：

- `www` 由 `worker/index.ts` **301** 到 apex，避免两个地址同时 200 变成重复内容；
- 不带斜杠的内页（`/about`）同样在 Worker 里 301 到 `/about/`——静态资产的
  `force-trailing-slash` 只发 307，搜索引擎不会合并两个地址；
- 未知路径返回真 404 + `404.html`（`not_found_handling: "404-page"`），
  **不要**改成 `single-page-application`（那会让所有瞎写的 URL 都 200）；
- `run_worker_first: true` 是必须的：静态资产默认优先命中，`/` 这种真实存在的
  资源不会进 Worker，上面两个重定向就都失效了。

首次给一个已有站点换绑时要注意：hostname 上如果已经有 A / CNAME 记录，
绑定会报 `already has externally managed DNS records`，需要先删掉旧记录再
`npm run deploy`。

**Docker / 自托管**（备用，不用于线上）

```bash
docker build -t wangpansearch .
docker run -d --name wangpansearch -p 8080:80 wangpansearch
```

nginx 配置见 `docker/nginx.conf`，同样是真 404 + `no-cache` 协商缓存（产物文件
名固定不打 hash，不能上 immutable 长缓存）。

## 上线检查清单

- [x] apex 与 www：`www` 301 到 apex（Worker 实现，已验证）
- [x] `robots.txt` 的 `Disallow: /*?q=` 生效（搜索态不进索引）
- [x] canonical / sitemap 全部指向 `https://wangpansearch.cv/...`
- [ ] Google Search Console、Bing、百度站长各提交一次 `sitemap.xml`
- [ ] 与 `panhub.shenzjd.com` 之间保持零互链（代码里已无互链，发文时也别加）

## 边界

- 版权投诉与成人内容在服务端拦截，不出现在结果里；
- 不提供任何客户端、安装包、代找代下服务；
- 不提供登录功能，也不收集账号信息；匿名票据仅用于频率限制与防滥用。
