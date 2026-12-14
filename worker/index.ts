/**
 * Workers 入口（在静态资产前面加一层极薄的逻辑）
 *
 * 为什么需要它：静态资产托管本身处理不了「www 规范化」。apex 与 www 都绑到
 * 同一个 Worker 时，两个地址都会 200 返回同一份页面 —— 对搜索引擎是重复内容，
 * 对分享链接是权重分散。这里把 www 301 到 apex，其余请求原样交给静态资产。
 *
 * 注意 wrangler.jsonc 里必须开 `run_worker_first: true`：否则静态资产优先命中，
 * `/` 这类存在的资源根本不会进到这里，重定向就失效了。
 *
 * 以后如果要给搜索接口加同源反代（/api/* → 主站），也挂在这个入口里更合适；
 * 现在没做，因为搜索是 SSE 流式返回，反代要额外处理流式透传，不急。
 */

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** 规范域名：其余 hostname（www）一律 301 过来 */
const CANONICAL_HOST = "wangpansearch.cv";

/** 带扩展名的路径视为静态文件，不参与「补结尾斜杠」 */
const FILE_LIKE = /\.[a-z0-9]+$/i;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === `www.${CANONICAL_HOST}`) {
      url.hostname = CANONICAL_HOST;
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }

    // 补结尾斜杠，并**用 301**。
    // 静态资产自带的 force-trailing-slash 行为发的是 307（临时重定向），
    // 搜索引擎不会把两个地址合并；canonical 虽然指带斜杠的版本，但能少一个
    // 博弈就少一个。这里先探一下「带斜杠的地址是否真的存在」，存在才 301，
    // 否则原样放行让 404 正常返回（不给垃圾路径也发一轮重定向）。
    if (!url.pathname.endsWith("/") && !FILE_LIKE.test(url.pathname)) {
      const slashed = new URL(url);
      slashed.pathname = `${url.pathname}/`;
      const probe = await env.ASSETS.fetch(slashed);
      if (probe.ok) return Response.redirect(slashed.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
