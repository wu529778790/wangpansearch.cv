# 云盘搜 SEO 内容增长计划（90 天 + 50 篇选题库）

> 适用站点：`wangpansearch.cv`（云盘搜，静态指南站）
> 定位：中文网盘使用指南与问题排查 + 搜索入口。不写影视线索/盗版资源目录页，不碰版权敏感长尾。
> 相关代码：`scripts/build-seo.mjs`（静态页/Schema/sitemap 生成器）、`content/pages/*.json`（内容唯一事实源）。
> 2026-12-28 更新：原 50 篇选题建立在需求假设上，GSC 90 天实测显示报错排查/通用指南词几乎没有搜索量；新选词与砍页方案见 [keyword-selection-20261228.md](keyword-selection-20261228.md)。

## 一、基线（GSC 实测，2026-09-22 ~ 2026-12-20）

| 指标 | panhub.shenzjd.com（主站） | wangpansearch.cv（本站） |
| --- | --- | --- |
| 90 天点击 | 11,432 | 0 |
| 90 天曝光 | 78,313 | 19 |
| CTR | 14.6% | 0% |
| 平均排名 | 7.6 | — |
| 日均点击 | ≈ 127 | ≈ 0 |
| 有曝光页面 | 首页 + 少量 guide | 10 个 /guide/* |
| sitemap 收录 | — | 17 提交 / 0 收录 |

结论：
- 主站流量高度集中于首页，承接的是「网盘搜索 / 百度网盘搜索 / 夸克网盘资源」等泛词，靠排名优化最多 2~4x。
- 本站是新域名，尚处信任建立期。短期目标不是 100x，而是**先让 30~50 篇长尾指南被收录并产生稳定自然点击**，跑通「选题 → 收录 → 排名 → 点击」闭环后再扩量。
- Google 中文网盘搜索的流量池 ≈ 海外华人 + 跨境/VPN 用户，天花板明确；100x/10000x 需要另开市场或品类，不把本站当唯一增长曲线。

## 二、页面模板与规则

### URL 与渲染
- 固定形态：`/guide/<slug>/`，slug 为小写英文 kebab-case，发布后不改（改动等于换 URL）。
- 构建期静态 HTML，首屏 0 JS，内联 CSS；每页 self-canonical。
- 自动生成 Schema：`Article` + `BreadcrumbList` + `FAQPage`（有 `faq` 字段时）；`/guide/` 生成 `ItemList`。
- `og:image` 必须是不带尾部斜杠的绝对资源地址（由 `build-seo.mjs` 的 `asset()` 生成）。

### JSON 字段（`content/pages/*.json`）
| 字段 | 要求 |
| --- | --- |
| `slug` | `guide/<英文短横线>` |
| `section` / `sectionName` | 固定 `guide` / `使用指南` |
| `title` | 独立长尾标题 + ` · 云盘搜`，不堆关键词 |
| `description` | ≤ 120 字，说清能解决什么问题 |
| `h1` | 与 title 不同，给用户看的问题式标题 |
| `updated` | `YYYY-MM-DD`，只在内容有实质更新时改 |
| `intro` | 2~3 句，说明适用场景与文章结构 |
| `sections[]` | 4~7 节；`h2` + `paragraphs` / `bullets` / `steps` / `note` 任选，同一对象内不要重复写 `paragraphs`（构建脚本会报重复键） |
| `faq[]` | 3~4 个真实长尾问句 + 直接回答，回答需能独立成立 |
| `related[]` | 3~4 个站内相关 slug，形成内链闭环，禁止孤立页 |

### 内链规则
1. 每篇新指南在 `related` 里至少连 1 篇「平台操作」+ 1 篇「问题排查」+ 1 篇「搜索技巧/合法来源」。
2. 至少回链 1 篇已有指南（把新页加进旧页的 `related`），并在首页 `index.html` 的指南列表追加条目。
3. `/guide/` 索引由构建脚本自动生成，不需要手工维护。
4. 与 `panhub.shenzjd.com` 保持零互链，避免两个域名争同一批词。

### 质量红线（避免 doorway / scaled content abuse）
- 每篇必须能独立解决一个具体问题：有步骤、有边界条件、有失败排查；不写模板化短文。
- 不编造具体存储额度、会员价格、按钮文案等易失效细节，不确定时写「以官方页面当前说明为准」。
- 不写「电影名 + 网盘」类版权敏感页；资源类只写合法来源（公版书、开源软件、公开课、开放数据等）。
- 收藏/更新时间不造假；同一意图只保留一篇，发现蚕食就合并。

## 三、50 篇选题库

图例：✅ 已完成（45）｜📋 待写（5）

### A. 平台与设备操作（18）
| # | 状态 | slug | 主关键词 / 解决的问题 |
| --- | --- | --- | --- |
| 1 | ✅ | `guide/quark-search` | 夸克网盘资源怎么搜 |
| 2 | ✅ | `guide/baidu-search` | 百度网盘搜索技巧 |
| 3 | ✅ | `guide/xunlei-search-save` | 迅雷云盘资源怎么搜、怎么保存 |
| 4 | ✅ | `guide/mobile-save-steps` | 手机端怎么保存网盘资源 |
| 5 | ✅ | `guide/115-search-save` | 115 网盘资源怎么搜、怎么保存 |
| 6 | ✅ | `guide/uc-search-save` | UC 网盘资源怎么搜、怎么保存 |
| 7 | ✅ | `guide/quark-web-save` | 夸克网盘网页版怎么保存分享文件 |
| 8 | ✅ | `guide/mobile-cloud-search-save` | 移动云盘资源怎么搜、怎么保存 |
| 9 | ✅ | `guide/tianyi-search-save` | 天翼云盘资源怎么搜、怎么保存 |
| 10 | ✅ | `guide/aliyun-search-save` | 阿里云盘资源怎么搜、怎么保存 |
| 11 | ✅ | `guide/123pan-search-save` | 123 网盘资源怎么搜、怎么保存 |
| 12 | ✅ | `guide/ios-save-steps` | iPhone 怎么保存网盘分享 |
| 13 | ✅ | `guide/android-save-steps` | 安卓手机保存网盘资源通用步骤 |
| 14 | ✅ | `guide/qr-code-save` | 网盘分享二维码怎么扫、扫不开怎么办 |
| 15 | ✅ | `guide/pc-save-steps` | 电脑端保存网盘资源的通用流程 |
| 16 | ✅ | `guide/share-link-formats` | 常见网盘分享链接格式怎么认（夸克/百度/迅雷/UC/115） |
| 17 | ✅ | `guide/baidu-transfer-mobile` | 百度网盘 App 怎么转存别人的分享 |
| 18 | ✅ | `guide/quark-app-scan-login` | 夸克网盘扫码登录失败怎么排查 |

### B. 失效、提取码与转存排查（13）
| # | 状态 | slug | 主关键词 / 解决的问题 |
| --- | --- | --- | --- |
| 19 | ✅ | `guide/how-to-save` | 分享链接打不开、失效了怎么办 |
| 20 | ✅ | `guide/how-to-check-dead-link` | 怎么判断网盘分享链接是不是失效了 |
| 21 | ✅ | `guide/baidu-extract-code` | 百度网盘提取码错误、没有提取码怎么办 |
| 22 | ✅ | `guide/quark-transfer-failed` | 夸克网盘转存失败怎么排查 |
| 23 | ✅ | `guide/archive-password-fix` | 网盘压缩包密码、损坏与分卷问题 |
| 24 | ✅ | `guide/link-expired-recovery` | 网盘链接提示「分享已过期」还能恢复吗 |
| 25 | ✅ | `guide/netdisk-violation-removed` | 网盘分享被提示违规/侵权下架怎么办 |
| 26 | ✅ | `guide/transfer-failed-general` | 网盘转存失败通用排查（多平台） |
| 27 | ✅ | `guide/insufficient-space` | 网盘提示空间不足怎么清理 |
| 28 | ✅ | `guide/download-slow` | 网盘下载慢的原因和排查思路 |
| 29 | ✅ | `guide/extract-code-missing` | 只有链接没有提取码怎么办 |
| 30 | ✅ | `guide/zip-split-fix` | 分卷压缩包（part1/part2）怎么解压 |
| 31 | ✅ | `guide/save-not-found` | 保存成功但找不到文件怎么办 |

### C. 搜索技巧与结果筛选（5）
| # | 状态 | slug | 主关键词 / 解决的问题 |
| --- | --- | --- | --- |
| 32 | ✅ | `guide/netdisk-search-keywords` | 网盘搜索关键词怎么写、搜不到怎么排查 |
| 33 | ✅ | `guide/search-no-results` | 网盘搜索没有结果怎么办 |
| 34 | ✅ | `guide/search-keyword-alias` | 搜不到资源时怎么换别名/译名/原名 |
| 35 | ✅ | `guide/search-by-format` | 按文件格式搜索（pdf/epub/mp4/mkv） |
| 36 | ✅ | `guide/search-result-filter` | 搜索结果怎么筛：时间、盘型、失效标记 |

### D. 安全、防骗与合规（5）
| # | 状态 | slug | 主关键词 / 解决的问题 |
| --- | --- | --- | --- |
| 37 | ✅ | `guide/avoid-netdisk-scams` | 网盘代找资源、付费进群有哪些套路 |
| 38 | ✅ | `guide/exe-malware-safety` | 网盘资源里的 exe、bat 能不能点 |
| 39 | ✅ | `guide/magnet-vs-netdisk` | 磁力链接和网盘分享有什么区别 |
| 40 | ✅ | `guide/phishing-netdisk` | 假冒网盘登录页怎么识别 |
| 41 | ✅ | `guide/copyright-risk` | 网盘资源版权风险与合规使用 |
| 42 | ✅ | `guide/fake-client` | 网盘破解版/加速器/下载器的风险 |
| 43 | ✅ | `guide/report-infringement` | 发现侵权分享怎么投诉 |
| 44 | ✅ | `guide/personal-info-safety` | 用网盘分享时怎么保护个人信息 |

### E. 合法免费来源（9）
| # | 状态 | slug | 主关键词 / 解决的问题 |
| --- | --- | --- | --- |
| 45 | ✅ | `guide/free-ebook-sources` | 免费又合法的电子书来源有哪些 |
| 46 | 📋 | `guide/open-source-software` | 免费开源软件去哪下载（官网/GitHub Releases/包管理器） |
| 47 | 📋 | `guide/free-courses` | 免费公开课与学习平台 |
| 48 | 📋 | `guide/public-domain-books` | 中文公版古籍/经典去哪看 |
| 49 | 📋 | `guide/free-wallpaper-fonts` | 免费可商用字体与壁纸来源 |
| 50 | 📋 | `guide/academic-papers` | 开放获取论文与学术资料 |

> 备选池（50 篇写完后继续扩）：开放数据/政务数据、免费简历/PPT/表格模板、免费 AI 工具额度说明、网盘会员权益对比、网盘搜索工具对比、二维码/口令分享安全。

## 四、90 天执行排期

| 阶段 | 时间 | 动作 | 交付 / 验收 |
| --- | --- | --- | --- |
| P0 技术基线 | 第 1 周 | 修复 `og:image` 尾部斜杠；sitemap 首页/索引补 `lastmod`；GSC/Bing/百度站长各提交一次 sitemap；`npm run build` 验证 | 构建通过；dist 内 `og:image` 为 `/og.png`；GSC 抓取正常 |
| P1 本批 5 篇 + 收录验证 | 第 1~3 周 | 发布 A 组 5 篇（本批），补齐首页/旧文内链；在 GSC 对 5 篇新 URL 请求编入索引；观察是否 7~14 天内收录 | 5 篇全部提交；≥ 3 篇收录；开始出现长尾曝光 |
| P2 问题排查簇（8 篇） | 第 4~7 周 | 写 B 组 24~31 + C 组 33~35；每篇含步骤/排查表/FAQ；旧文回链 | 累计 26 篇；GSC 收录率 ≥ 60%；月曝光 ≥ 1,000 |
| P3 合法来源 + 安全簇（8 篇） | 第 8~11 周 | 写 D 组 40~44、E 组 46~50（先写 6 篇）；补平台簇 9~11 | 累计 35+ 篇；长尾页曝光占本站 ≥ 30% |
| P4 复盘与扩量 | 第 12 周 | 按 GSC 数据留下有曝光/点击的选题模板；淘汰 60 天零曝光选题；决定是否启动英文站/第二品类 | 90 天复盘报告 + 下季度 50 篇清单 |
| 站外与 AI 可见性 | 持续 | 在 GitHub/知乎/小红书/海外华人社区做真实分享（不刷链接）；检查 llms.txt 与结构化数据；用 AI 搜索测试被引用情况 | 每月 2~4 个真实外链/提及；AI 搜索可检出品牌 |

## 五、KPI（以 GSC 为准，站内 Umami 辅助）

| 时间点 | 收录页数 | 月曝光 | 月点击 | 说明 |
| --- | --- | --- | --- | --- |
| 第 30 天 | ≥ 15 | ≥ 300 | ≥ 10 | 新域名信任期，先看收录 |
| 第 60 天 | ≥ 45 | ≥ 1,500 | ≥ 80 | 长尾词开始有排名 |
| 第 90 天 | ≥ 80 | ≥ 5,000 | ≥ 250 | 验证内容模型；再评估扩量 |
| 6~12 个月 | — | — | 1,000+/月 | 10x 台阶；之后看是否迁移/叠加新市场 |

> 主站 `panhub.shenzjd.com` 的 CTR 优化（百度网盘搜索 pos 6.6 / CTR 10.5%、网盘资源搜索 pos 6.9 / CTR 11.8%）为并行小项，不与本站混做同一批词。

## 六、每日/每篇发布检查清单

- [ ] 标题、description、h1 三者不重复堆词，能直接回答一个问题
- [ ] 至少 4 节正文 + 3 个 FAQ，含可操作步骤和失败排查
- [ ] 不确定的平台规则已用「以官方当前说明为准」兜底
- [ ] `related` 3~4 个且双向可达；首页列表已追加
- [ ] 无版权敏感/盗版资源引导；无付费代找类话术
- [ ] `npm run build` 通过；dist 对应页面 title/canonical/JSON-LD 正常
- [ ] 提交后到 GSC 请求编入索引；14 天后复核是否收录
- [ ] 本地 git commit（不主动 push）
