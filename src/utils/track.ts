/**
 * Umami 自定义事件（最小埋点）
 *
 * 站点只挂了两件事：搜索提交、点「获取」。用来回答页面浏览回答不了的问题——
 * 有没有人真的搜、搜索结果有没有被点。脚本在 index.html 里异步加载，未加载
 * 或本地 dev 没挂统计时 window.umami 不存在，静默跳过。
 *
 * 不重复上报搜索词本身：同步到 URL 的 ?q= 已经进了 pageview 的 url_query。
 */

type TrackData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: TrackData) => void };
  }
}

export function track(event: string, data?: TrackData): void {
  try {
    window.umami?.track(event, data);
  } catch {
    // 统计失败不能影响主流程
  }
}
