/**
 * 站点配置（品牌、域名、文案的唯一事实源）
 *
 * 数据本体在 content/site.json —— 这里只做类型化后再导出。为什么不直接写 TS：
 * 构建期的 scripts/build-seo.mjs 是纯 Node 脚本，读不了 TS；把文案放在 JSON
 * 里两头共用一份，避免「HTML 一份、脚本一份」的漂移（这正是上游版本的问题：
 * 品牌名散落在 index.html / router.ts / seo.ts / App.vue 四个地方）。
 *
 * 硬约束（SEO 相关）：
 * - `url` 必须与最终部署的域名一致，canonical / sitemap / JSON-LD 全由它派生，
 *   写错等于把权重送给别人；
 * - 文案必须与 PanHub（panhub.shenzjd.com）明显不同——两个域名跑同一套标题
 *   描述会被判重复内容，新域名几乎没有排名机会。
 */
import siteJson from "../../content/site.json";

export interface SiteConfig {
  name: string;
  nameWithCategory: string;
  domain: string;
  url: string;
  lang: string;
  title: string;
  description: string;
  keywords: string;
  tagline: string;
  themeColor: string;
  disclaimer: string;
  /** 自建 Umami 统计；缺省则页面不埋点 */
  analytics?: {
    scriptUrl: string;
    websiteId: string;
    /** 只在这些域名下上报，避免本地调试/预览污染数据 */
    domains: string;
  };
}

export const SITE = siteJson as SiteConfig;

/** 品牌名简写（老代码里习惯直接引 SITE_NAME） */
export const SITE_NAME = SITE.name;

/** 拼接站内绝对路径（用于 canonical、内链、sitemap） */
export function sitePath(path = ""): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `${SITE.url}/${clean}` : `${SITE.url}/`;
}
