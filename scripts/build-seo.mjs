#!/usr/bin/env node
/**
 * 构建期静态页生成（SEO 的核心）
 *
 * 为什么需要这一步：本站是纯静态前端，搜索页由客户端渲染，搜索引擎抓到的
 * 首屏只有 index.html 里那段静态文案。要真正吃到自然流量，必须有「真实 URL +
 * 服务端直出的正文 + 独立 title/description/canonical」的内容页。
 * 这里在 `vite build` 之后，把 content/pages/*.json 渲染成
 *   dist/<slug>/index.html
 * 并生成 dist/guide/index.html、dist/sitemap.xml、dist/404.html。
 *
 * 设计取舍：
 * - 内容页不挂 Vue、不加载 app.js：纯 HTML + 内联样式，首屏 0 JS，最适合爬虫，
 *   也避免「JS 没跑起来就是白屏」；
 * - 每页自带搜索表单（GET /?q=），提交后回到站内搜索页，用户路径不断；
 * - slug 直接决定 URL，改了 slug 等于换 URL，旧地址要靠 301——发布后尽量别改。
 *
 * 新增页面：往 content/pages/ 丢一个 JSON 即可（字段见下方 REQUIRED），重跑构建。
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const CONTENT = join(ROOT, "content");
const PAGES_DIR = join(CONTENT, "pages");

/** 必填字段：缺一个就直接让构建失败，不要生成半残页面 */
const REQUIRED = ["slug", "title", "description", "h1", "intro", "updated"];

/**
 * 重复键检查。
 *
 * JSON.parse 遇到同名字段会「后者覆盖前者」且不报错——内容会静默丢失，
 * 直到页面发出去才发现少了一段。这里在解析前扫一遍，发现重复键直接中断构建。
 * 需要「列表后面再补一段话」时用 note 字段，不要重复写 paragraphs。
 */
function findDuplicateKeys(text) {
  const dups = [];
  const scopes = [];
  let i = 0;
  let inString = false;
  let escaped = false;
  let buffer = "";
  let lastString = null;

  while (i < text.length) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
        buffer += ch;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
        lastString = buffer;
        buffer = "";
      } else {
        buffer += ch;
      }
      i += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      buffer = "";
    } else if (ch === "{") {
      scopes.push(new Set());
      lastString = null;
    } else if (ch === "}") {
      scopes.pop();
      lastString = null;
    } else if (ch === ":") {
      if (lastString !== null && scopes.length) {
        const scope = scopes[scopes.length - 1];
        if (scope.has(lastString)) dups.push(lastString);
        scope.add(lastString);
      }
      lastString = null;
    } else if (ch === "," || ch === "[" || ch === "]") {
      lastString = null;
    }
    i += 1;
  }
  return dups;
}

const site = JSON.parse(readFileSync(join(CONTENT, "site.json"), "utf8"));
const css = readFileSync(join(CONTENT, "page.css"), "utf8");

if (!existsSync(DIST)) {
  console.error("[build-seo] 找不到 dist/，请先跑 vite build");
  process.exit(1);
}

// ===== 读取与校验 =====
const pages = readdirSync(PAGES_DIR)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => {
    const raw = readFileSync(join(PAGES_DIR, file), "utf8");
    const dups = findDuplicateKeys(raw);
    if (dups.length) {
      console.error(
        `[build-seo] ${file} 存在重复字段：${[...new Set(dups)].join(", ")}` +
          "（JSON 会静默覆盖，内容会丢失；列表后补一段话请用 note 字段）"
      );
      process.exit(1);
    }
    const data = JSON.parse(raw);
    for (const key of REQUIRED) {
      if (!data[key]) {
        console.error(`[build-seo] ${file} 缺少必填字段：${key}`);
        process.exit(1);
      }
    }
    return { ...data, file };
  });

const bySlug = new Map();
for (const page of pages) {
  if (bySlug.has(page.slug)) {
    console.error(`[build-seo] slug 重复：${page.slug}（${page.file}）`);
    process.exit(1);
  }
  bySlug.set(page.slug, page);
}

// ===== 工具 =====
const esc = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * 站内绝对地址。
 *
 * 统一带结尾斜杠：内容页的物理形态是 `<slug>/index.html`，带斜杠是它的
 * canonical 形态。配合 wrangler 的 `html_handling: "force-trailing-slash"`，
 * `/about` 会 301 到 `/about/`，和这里生成的 canonical / sitemap / 内链一致，
 * 不会出现「收录的是不带斜杠的地址、canonical 却指带斜杠」这种自相矛盾。
 */
const abs = (path = "") => {
  const clean = String(path).replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `${site.url}/${clean}/` : `${site.url}/`;
};

/**
 * 静态资源绝对地址（不加结尾斜杠）。
 *
 * 不能复用 abs()：它会给所有路径补尾部斜杠，og:image 拼成 `/og.png/`
 * 后分享卡片只能看到空白（静态资产不存在 `/og.png/index.html`）。
 */
const asset = (path = "") => `${site.url}/${String(path).replace(/^\/+/, "")}`;

/** 导航：站内路径，不放任何兄弟站/主站链接 */
const NAV = [
  { href: "/", label: "搜索" },
  { href: "/guide/", label: "使用指南" },
  { href: "/about/", label: "关于" },
  { href: "/privacy/", label: "隐私政策" },
];

function layout({ title, description, canonical, body, jsonLd = [], robots = "index, follow" }) {
  // 统计脚本：只在内页也埋上，否则 /guide/ 带来的自然流量在报表里是空的。
  // data-domains 限定只在正式域名上报，本地 dev / 预览部署不会污染数据。
  const analytics = site.analytics
    ? `<script defer src="${esc(site.analytics.scriptUrl)}" data-website-id="${esc(
        site.analytics.websiteId
      )}" data-domains="${esc(site.analytics.domains)}"></script>`
    : "";

  return `<!doctype html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
<meta name="robots" content="${esc(robots)}" />
<meta name="theme-color" content="${site.themeColor}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="${esc(site.name)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(asset("og.png"))}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:type" content="image/png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${esc(asset("og.png"))}" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/svg+xml" href="/icons/logo.svg" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
${analytics}
<style>${css}</style>
${jsonLd
  .map(
    (item) =>
      `<script type="application/ld+json">${JSON.stringify(item, null, 2)}</script>`
  )
  .join("\n")}
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="top">
  <a class="top__brand" href="/">
    <img src="/icons/logo.svg" alt="" width="26" height="26" />
    <span>${esc(site.name)}</span>
  </a>
  <nav class="top__nav">
    ${NAV.map((item) => `<a href="${item.href}">${esc(item.label)}</a>`).join("\n    ")}
  </nav>
  <form class="top__search" action="/" method="get" role="search">
    <input type="search" name="q" placeholder="搜索网盘资源…" aria-label="搜索网盘资源" />
    <button type="submit">搜索</button>
  </form>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="foot">
  <div class="foot__links">
    ${NAV.map((item) => `<a href="${item.href}">${esc(item.label)}</a>`).join(`<span>·</span>`)}
  </div>
  <p>${esc(site.disclaimer)}</p>
  <p class="foot__copy">© ${new Date().getFullYear()} ${esc(site.name)} · ${esc(site.domain)}</p>
</footer>
</body>
</html>
`;
}

function renderSections(sections = []) {
  return sections
    .map((section) => {
      const parts = [`<h2>${esc(section.h2)}</h2>`];
      for (const paragraph of section.paragraphs ?? []) {
        parts.push(`<p>${esc(paragraph)}</p>`);
      }
      if (section.steps?.length) {
        parts.push(
          `<ol>${section.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`
        );
      }
      if (section.bullets?.length) {
        parts.push(
          `<ul>${section.bullets.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
        );
      }
      // note：列表之后补的一段话（放在 bullets/steps 后，别用第二个 paragraphs）
      if (section.note) {
        parts.push(`<p class="note">${esc(section.note)}</p>`);
      }
      return `<section>${parts.join("\n")}</section>`;
    })
    .join("\n");
}

function renderFaq(faq = []) {
  if (!faq.length) return "";
  return `<section class="faq">
<h2>常见问题</h2>
${faq
  .map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`)
  .join("\n")}
</section>`;
}

function renderRelated(page) {
  const related = (page.related ?? []).map((slug) => bySlug.get(slug)).filter(Boolean);
  if (!related.length) return "";
  return `<nav class="related">
<h2>接着看</h2>
<ul>${related
    .map((item) => `<li><a href="/${item.slug}/">${esc(item.h1)}</a></li>`)
    .join("")}</ul>
</nav>`;
}

function pageJsonLd(page) {
  const url = abs(page.slug);
  const graph = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.h1,
      description: page.description,
      inLanguage: site.lang,
      mainEntityOfPage: url,
      datePublished: page.updated,
      dateModified: page.updated,
      author: { "@type": "Organization", name: site.name, url: site.url },
      publisher: { "@type": "Organization", name: site.name, url: site.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${site.url}/` },
        ...(page.section
          ? [{ "@type": "ListItem", position: 2, name: page.sectionName, item: abs(page.section) }]
          : []),
        {
          "@type": "ListItem",
          position: page.section ? 3 : 2,
          name: page.h1,
          item: url,
        },
      ],
    },
  ];
  if (page.faq?.length) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    });
  }
  return graph;
}

function writePage(relPath, html) {
  const dir = join(DIST, relPath);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf8");
}

// ===== 内容页 =====
for (const page of pages) {
  const body = `<article>
<p class="crumb"><a href="/">首页</a>${
    page.section ? ` / <a href="/${page.section}/">${esc(page.sectionName)}</a>` : ""
  }</p>
<h1>${esc(page.h1)}</h1>
<p class="meta">更新于 ${esc(page.updated)}</p>
<p class="lead">${esc(page.intro)}</p>
${renderSections(page.sections)}
${renderFaq(page.faq)}
${renderRelated(page)}
<div class="cta">
  <p>直接搜一下试试：</p>
  <form action="/" method="get" role="search">
    <input type="search" name="q" placeholder="输入关键词，例如：纪录片 4K" aria-label="搜索网盘资源" />
    <button type="submit">去搜索</button>
  </form>
</div>
</article>`;

  writePage(
    page.slug,
    layout({
      title: page.title,
      description: page.description,
      canonical: abs(page.slug),
      body,
      jsonLd: pageJsonLd(page),
    })
  );
}

// ===== 使用指南索引（自动生成，避免和内容页重复维护） =====
const guidePages = pages
  .filter((page) => page.slug.startsWith("guide/"))
  .sort((a, b) => a.slug.localeCompare(b.slug, "zh"));

// 指南按主题分组（content/pages/guide-*.json 的 group 字段），未标组的归入「其他网盘与通用」
const GROUP_ORDER = ["夸克网盘", "百度网盘", "网盘对比与推荐", "找资源技巧", "其他网盘与通用"];
const groupOf = (page) => page.group || "其他网盘与通用";
const guideGroups = [...new Set([...GROUP_ORDER, ...guidePages.map(groupOf)])]
  .map((name) => ({
    name,
    pages: guidePages.filter((page) => groupOf(page) === name),
  }))
  .filter((group) => group.pages.length);

const guideBody = `<h1>网盘使用指南：平台操作、下载提速与网盘推荐</h1>
<p class="lead">整理夸克网盘、百度网盘等常用网盘的新手操作、网页版入口与直接下载、下载提速、扩容与取消自动续费、网盘推荐和找资源技巧。每条都可以直接照做，不需要注册。</p>
${guideGroups
  .map(
    (group) => `<h2>${esc(group.name)}</h2>
<ul class="cards">
${group.pages
  .map(
    (page) => `<li><a href="/${page.slug}/"><strong>${esc(page.h1)}</strong><span>${esc(
      page.description
    )}</span></a></li>`
  )
  .join("\n")}
</ul>`
  )
  .join("\n")}
<p class="lead">还没找到想要的？直接回到<a href="/">搜索页</a>输入关键词。</p>`;

writePage(
  "guide",
  layout({
    title: `网盘使用指南：夸克/百度网盘操作、提速与网盘推荐 · ${site.name}`,
    description:
      "云盘搜使用指南：夸克网盘怎么用、网页版入口与直接下载、扩容与取消自动续费，百度网盘怎么下载到本地、提速与分享文件，以及什么网盘不限速、115资源怎么找等实操说明。",
    canonical: abs("guide"),
    body: guideBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: guidePages.map((page, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: page.h1,
          url: abs(page.slug),
        })),
      },
    ],
  })
);

// ===== 404（配合 wrangler 的 404-page 模式：未知路径返回真 404，不返回首页副本） =====
writeFileSync(
  join(DIST, "404.html"),
  layout({
    title: `页面不存在 · ${site.name}`,
    description: "这个地址没有内容，回到搜索页重新开始。",
    canonical: `${site.url}/404.html`,
    robots: "noindex, follow",
    body: `<h1>这个页面不存在</h1>
<p class="lead">链接可能已经改过，或者拼错了。你可以回到首页搜索，或看看使用指南。</p>
<ul class="cards">
  <li><a href="/"><strong>回到搜索页</strong><span>输入关键词，一次查多个网盘</span></a></li>
  <li><a href="/guide/"><strong>使用指南</strong><span>关键词怎么选、失效链接怎么办</span></a></li>
</ul>`,
  }),
  "utf8"
);

// ===== sitemap =====
// 首页与 /guide/ 没有独立 updated 字段，用全站最新内容日期做 lastmod，
// 让搜索引擎在新增/修改指南后知道这两个入口页也变了。
const latestUpdated = pages.reduce(
  (latest, page) => (page.updated > latest ? page.updated : latest),
  ""
);
const urls = [
  { loc: `${site.url}/`, priority: "1.0", lastmod: latestUpdated },
  { loc: abs("guide"), priority: "0.6", lastmod: latestUpdated },
  ...pages.map((page) => ({
    loc: abs(page.slug),
    priority: page.slug.startsWith("guide/") ? "0.7" : "0.5",
    lastmod: page.updated,
  })),
];

writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${url.loc}</loc>${url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : ""}
    <priority>${url.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`,
  "utf8"
);

console.log(
  `[build-seo] 生成 ${pages.length} 个内容页 + /guide/ + 404 + sitemap（共 ${
    urls.length
  } 条 URL）`
);
