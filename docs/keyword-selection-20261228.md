# 云盘搜选词（按哥飞逻辑）· 2026-12-28

> 依据：GSC 新站 90 天（2026-09-28 ~ 12-26）、GSC 主站 panhub 90 天、Google 自动补全（suggestqueries.google.com，zh-CN，2026-12-28 快照）、Bing SERP 抽查（竞争初判）。
> 哥飞逻辑：**有共识（真实有人搜）的词才做；有搜索量但没竞争的词才赢；页面要对着搜索意图做；新站先 10 页验证再放量。**

## 0. 一句话结论

现有 47 篇里绝大部分选题是「**没有共识的词**」：Google 上几乎没人搜「网盘提取码错误/转存失败/链接失效怎么办」。**停写、停投入**；
把新站改成两个有下拉证据的词族：**① 平台「怎么用 / 怎么下载 / 怎么提速 / 怎么扩容 / 取消续费」操作词；②「什么网盘好用 / 不限速 / 不会和谐 / 免费网盘推荐 / 中转」选择推荐词**，外加已出点击的「**115资源怎么找**」类找资源长尾。先只做 8~10 个页面。

---

## 1. 实测证据

### 1.1 新站 wangpansearch.cv（GSC，90 天）

- 合计 **67 曝光 / 0 点击**；15 个页面有曝光，其余 34 个 URL 0 曝光。
- 抽查 8 个 URL：7 个「已提交，且已编入索引」（首页、`/guide/`、quark-search、baidu-extract-code、xunlei-search-save、quark-transfer-failed、about），`free-ebook-sources` 为「已发现-尚未编入」。
- sitemap：提交 49，报告 indexed 0（与 URL 检查的已收录不一致，属统计口径/滞后，不是被罚）。
- 能看到的 query 只有 2 个：`xunlei wangpan`（2 曝光，pos 5.5）、`云盘搜索`（1 曝光，pos 18）。
- 曝光地域：**USA 26 > CHN 10**，其余零散（CA、JP、HK、IN…）。

| 页面 | 曝光 | 均排名 |
|---|---:|---:|
| /guide/baidu-extract-code/ | 14 | 7.8 |
| /guide/xunlei-search-save/ | 10 | 12.6 |
| /guide/quark-transfer-failed/ | 8 | 7.1 |
| /guide/how-to-save/ | 6 | 8.2 |
| /guide/quark-search/ | 5 | 5.0 |
| /guide/mobile-save-steps/ | 5 | 4.8 |
| /guide/avoid-netdisk-scams/ | 4 | 6.8 |
| /guide/how-to-check-dead-link/ | 4 | 8.8 |
| /guide/baidu-search/ | 3 | 16.3 |
| /guide/archive-password-fix/ | 2 | 30.5 |
| /（首页） | 2 | 13.0 |
| /guide/、/about/、exe-malware-safety、quark-web-save | 各 1 | — |

**解读**：页面已被收录、不少词排在第 5~8 名，但 90 天只有 67 次曝光 → 不是收录问题、不是权重问题，是**词本身没有搜索量**。

### 1.2 主站 panhub（同 90 天，用于对照与验证词族）

- 头部：`网盘搜索` 2,563 点击 / 14,393 曝光（pos 5.4）；`网盘资源` 755 / 3,755；`百度网盘搜索` 526 / 5,001；`百度网盘资源` 479 / 2,772；`夸克网盘资源` 289 / 1,971；`夸克网盘搜索` 139 / 1,362；`云盘搜索` 133 / 1,289…
- **「问题排查指南」词族验证（主站全站查，90 天）**：
  - 含「提取码」：**0 条**；含「如何」：**0 条**；
  - 含「怎么」：只有 3 条——`115资源怎么找`（3 点击/12 曝光/pos 4.3）、`115网盘怎么找资源`（2/6/pos 2.2）、`夸克怎么搜资源`（0/1/pos 1）；
  - 含「打不开/失效/转存/过期/违规/解压/密码/空间不足/限速/网速」：只有 1 条 `失效了`（2 曝光）。
- **英文/拼音词**：`baidu pan search` 2 点击/7 曝光；`baidu wangpan` 1；`baidu wanpan` 2；`115pan` 9；其余是 panhub 品牌词/误拼（`panhud` 5 点击/212 曝光、`panhup` 3/112 等）。
- **主站里曝光大但排名差的词（quick wins，见 §5）**：`115网盘资源` pos 23.3（131 曝光/19 点击）、`移动云盘资源` 23.2（54/8）、`夸克搜索` 27.4（40/10）、`百度网盘电影` 18.8（119/14）、`盘搜搜` 14.6（137/9）等。

### 1.3 Google 自动补全（2026-12-28，zh-CN 快照）

| 种子 | 下拉建议（节选） |
|---|---|
| 夸克网盘 | 夸克网盘下载 / 网页版 / 资源 / 官网 / app / 搜索 / 海外下载 / 解析 |
| 夸克网盘怎么 | 怎么取消自动续费 / 怎么直接下载 / 怎么样 / 怎么用 / 怎么扩容 / 怎么免费扩容 |
| 夸克网盘网页版 | 夸克网盘网页版 / 网页版入口 / 网页版登录 |
| 夸克网盘转存 | 仅自身（无衍生） |
| 百度网盘怎么 | 怎么下载磁力链接 / 取消自动续费 / 加速 / 开发票 / 下载 / 提速 / 分享文件 / 用 / 加好友 / 下载到本地 |
| 百度网盘提取码 | 提取码 / 提取码解析 / 解析在线2026 / 查询 / 查询工具 / 获取 / github（意图偏「解析工具」） |
| 免费网盘 | 免费网盘 / 免费网盘搜索 / 免费网盘资源搜索 / 免费网盘推荐 / 免费网盘下载 / 免费网盘资源 / 免费网盘中转 |
| 什么网盘 | 什么网盘好用 / 什么网盘不会和谐 / 什么网盘不限速 |
| 115资源 | 115资源怎么找 / 115资源 电报 |
| 阿里云盘怎么 / 迅雷网盘怎么 / 网盘资源怎么 / 网盘中转 | 无建议（需求弱） |

### 1.4 Bing SERP 竞争初判（抽查，仅参考）

- `夸克网盘网页版`：官网 pan.quark.cn + 百度知道 + 营销落地页 → 头部硬，做「网页版怎么保存/直接下载」长尾更现实。
- `什么网盘好用`：知乎专栏/问题、CSDN、少数派、头条 → 大词硬，做「不限速/不会和谐/免费网盘中转」等子词差异化。
- `115资源怎么找`：Bing 是 115 官网/百科，但 Google 上 panhub 已排 4.3 并出点击 → Google 竞争比 Bing 松。

---

## 2. 选词结果

### 2.1 保留并重写 / 新增（先做这 8~10 页，一页一个主关键词）

| 优先级 | 主关键词（含变体） | 证据 | 搜索意图 | 页面 | 动作 |
|---|---|---|---|---|---|
| P0 | 夸克网盘网页版 / 网页版入口 / 网页版登录 + 夸克网盘怎么直接下载 | 下拉 2 组 + 新站现有页有曝光 | 找入口/登录/网页怎么用 | `guide/quark-web-save` | **改写**：title/H1 对齐「夸克网盘网页版：入口、登录与网页保存/直接下载」，加步骤+FAQ |
| P0 | 115资源怎么找 / 115网盘怎么找资源 | 主站 GSC 3 点击/12 曝光 pos 4.3；2/6 pos 2.2 | 找资源的方法 | 新增 `guide/115-find-resources` | 新写（关键词教程，导流到搜索框） |
| P0 | 百度网盘提取码在哪看 / 怎么获取（不碰「解析工具」） | 新站该页 14 曝光 pos 7.8（全站最高）；下拉有「提取码/查询/获取」 | 找/查提取码 | `guide/baidu-extract-code` | **改写**：聚焦「在哪看/怎么获取/为什么错误」；不做在线解析 |
| P1 | 夸克网盘怎么用 | 下拉 | 新手入门 | 新增 `guide/quark-how-to-use` | 新写（覆盖怎么直接下载/保存/找资源） |
| P1 | 夸克网盘怎么扩容 / 怎么免费扩容 | 下拉 | 操作教程 | 新增 `guide/quark-expand-storage` | 新写 |
| P1 | 夸克网盘怎么取消自动续费 | 下拉 | 操作教程 | 新增 `guide/quark-cancel-subscription` | 新写（中性步骤） |
| P1 | 百度网盘怎么下载 / 怎么下载到本地 | 下拉 | 操作教程 | 新增或合并进 `pc-save-steps`/`mobile-save-steps` | 做一页 canonical，别多页互抢 |
| P1 | 百度网盘怎么提速 / 怎么加速 | 下拉 | 操作教程 | 改写 `guide/download-slow` | 对齐「提速/加速」措辞 |
| P1 | 百度网盘怎么分享文件 | 下拉 | 操作教程 | 新增 `guide/baidu-share-files` | 新写 |
| P1 | 百度网盘怎么取消自动续费 | 下拉 | 操作教程 | 新增 `guide/baidu-cancel-subscription` | 新写 |
| P2 | 什么网盘不限速 / 什么网盘不会和谐 / 免费网盘推荐 / 免费网盘中转 | 下拉 | 选择/推荐（商业意图） | 新增 1~2 篇对比/推荐页 | 先做子词差异化，不硬刚「什么网盘好用」；可接拉新 |
| P2 | 夸克怎么搜资源 | 主站 GSC 1 曝光 pos 1 | 找资源方法 | 改写 `guide/quark-search` | 标题/正文补「怎么搜资源」原话 |

> 上线前每个词补一次 Keyword Planner / 百度指数月搜索量（本次未接），只保留有量或下拉有强信号的；搜一遍 Google 首页确认没有大站占满 / 没有专站做。

### 2.2 降级保留（有微量曝光或作为支撑页，不单独追词，共 3 页）

`xunlei-search-save`（10 曝光，含 `xunlei wangpan` 2 曝光 pos 5.5）、`quark-transfer-failed`（8 曝光）、`mobile-save-steps`（5 曝光）。保留并修正内链到新页面，不再单独扩写。

> 执行时收敛：最终保留 **15 个指南页**（12 个核心页 + 上述 3 个支撑页）+ `/about/` + `/privacy/`。其余全部下线（见 2.3），不再留薄页稀释质量。

### 2.3 停写 / 合并 / 下线（38 篇已删除，2026-12-28 执行）

`115-search-save`、`123pan-search-save`、`aliyun-search-save`、`android-save-steps`、`archive-password-fix`、`avoid-netdisk-scams`、`baidu-search`、`baidu-transfer-mobile`、`copyright-risk`、`exe-malware-safety`、`extract-code-missing`、`fake-client`、`free-ebook-sources`、`how-to-check-dead-link`、`how-to-save`、`insufficient-space`、`ios-save-steps`、`link-expired-recovery`、`magnet-vs-netdisk`、`mobile-cloud-search-save`、`netdisk-search-keywords`、`netdisk-violation-removed`、`pc-save-steps`、`personal-info-safety`、`phishing-netdisk`、`qr-code-save`、`quark-app-scan-login`、`report-infringement`、`save-not-found`、`search-by-format`、`search-keyword-alias`、`search-no-results`、`search-result-filter`、`share-link-formats`、`tianyi-search-save`、`transfer-failed-general`、`uc-search-save`、`zip-split-fix`。

处理：`content/pages/guide-*.json` 直接删除，不生成页面（旧 URL 返回 404；这些页面 90 天合计只有个位数曝光，无需做 301）；首页与 `/guide/` 索引同步移除入口。

### 2.4 明确不做

| 不做 | 原因 |
|---|---|
| 提取码解析/查询工具 | 下拉需求指向工具，但属灰产/风控高，与合规定位冲突 |
| 英文/拼音网盘词（baidu wangpan、xunlei wangpan） | 90 天曝光个位数，天花板肉眼可见 |
| 「网盘搜索/网盘资源/夸克网盘搜索」等大词 | 主站已占，新站不抢、零互链维持 |
| 电影/资源名类词 | 版权风险 |
| 竞品品牌词/误拼（盘搜搜、盘小站、panhud…） | 归主站，不是新站的活 |

---

## 3. 两周执行计划

1. **D1~D2**：砍页——下线/合并 §2.3 的 ~30 篇；保留 ≤15 页；重写 `index.html` 指南列表与 `/guide/` 入口为「平台 hub + 推荐 + 找资源」结构。
2. **D3~D7**：上线 §2.1 的 8 个页面（改 4 + 新 4），每页要有真实步骤截图、FAQ、更新时间、作者/关于入口、自 canonical；内链互成 hub。
3. **D7**：GSC 重新提交 sitemap；对 8 个新/改 URL 点「请求编入索引」；同步接好百度搜索资源平台（中文主战场，验证百度是否给量）。
4. **D7~D10**：找 20 个相关外链（知乎/CSDN/公众号/小红书/V2EX + blog/navhub 站内自然链接）。
5. **2 周复盘**：GSC 看新页收录与曝光；**6 周无点击的词换掉**，不恋战。
6. **90 天止损线**：≥80% 收录、≥8 页有点击、累计 ≥100 点击；否则整体停更，承认中文网盘指南在 Google 天花板低，转做英文/合规工具站。

---

## 4. 验证口径与局限

- GSC 的 query 维度有隐私阈值（低量 query 不显示），本报告大量使用 **page 曝光** 与 **主站 query 过滤** 作为代理指标；下拉反映「共识存在」但不等于搜索量，量级需 Keyword Planner/Trends 补测。
- 主站与新站历史数据（GSC）均为最后 90 天 final 数据，截止 2026-12-26。

## 5. 附：主站 panhub 顺手可捞的 quick wins（不属于新站）

这些词曝光大、排名在 12~27 名，改内页/标题/内容+外链，比新站新开页确定性高得多：

| query | 曝光 | 点击 | pos |
|---|---:|---:|---:|
| 115网盘资源 | 131 | 19 | 23.3 |
| 移动云盘资源 | 54 | 8 | 23.2 |
| 夸克搜索 | 40 | 10 | 27.4 |
| 百度网盘电影 | 119 | 14 | 18.8 |
| 夸克搜 | 43 | 5 | 17.4 |
| 盘搜搜 | 137 | 9 | 14.6 |
| 夸克网盘资源分享 | 53 | 9 | 14.4 |
| 夸克网盘电影资源 | 41 | 4 | 14.6 |
| 115资源搜索 | 59 | 12 | 12 |
| 夸克资源站 | 31 | 5 | 13 |
| 云搜 | 31 | 4 | 14.9 |
| 夸克网盘搜索 | 1,362 | 139 | 9.2 |
| 百度盘搜索 | 237 | 26 | 8.7 |
| 夸克盘搜 | 287 | 15 | 9.9 |

> 这些资源搜索词按现有定位归主站优化；新站只做 §2 的平台教程/推荐/找资源信息型词，避免两个域名抢同一批词。

---

## 6. 执行记录（2026-12-28）

- 删除 38 个指南 JSON；重写 4 页（`quark-web-save`、`baidu-extract-code`、`download-slow`、`quark-search`）；新增 8 页（`115-find-resources`、`quark-how-to-use`、`quark-expand-storage`、`quark-cancel-subscription`、`baidu-download-to-local`、`baidu-share-files`、`baidu-cancel-subscription`、`netdisk-recommend`）；保留 3 个支撑页（`xunlei-search-save`、`quark-transfer-failed`、`mobile-save-steps`）。
- 指南页加 `group` 字段：夸克网盘 / 百度网盘 / 网盘对比与推荐 / 找资源技巧 / 其他网盘与通用；`scripts/build-seo.mjs` 生成 `/guide/` 时按组渲染。
- 同步更新：`content/site.json`、`index.html`（title/description/keywords/JSON-LD/首屏指南列表/Hero 文案）、`src/views/HomeView.vue` Hero tagline、`about.json`、`privacy.json`（related 指向有效页面）、`public/llms.txt`、`README.md`。
- 构建结果：`npm run build` 生成 17 个内容页（15 指南 + about + privacy）+ `/guide/` + 404 + sitemap 共 19 条 URL；`/guide/` 按 5 组渲染 15 张卡片；旧页已不产出。
- 待办：push → Cloudflare 自动部署；部署后 GSC 重新提交 sitemap、对 8 个新/改 URL 请求编入索引；`/about` 等已索引旧内链由搜索引擎自然更新；补 Keyword Planner 月搜索量复核。
