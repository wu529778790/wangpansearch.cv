/**
 * 接口地址（硬编码，指向 PanHub 官方服务）
 *
 * 本工程是 PanHub 开源的**纯静态前台**，只做两件事：
 *   1. 调 API 搜索
 *   2. 调 API「获取」（转存归因）
 * 本站不提供登录：所有请求只带匿名票据，数据由官方 API 提供。
 *
 * 为什么写死地址：搜索与「获取」是受控接口，身份/限流由官方服务统一校验，
 * 换地址并不能绕过校验；写死可避免部署方误配导致页面白屏。
 *
 * 云盘搜（本仓库）与主站共用同一套后端：搜索、转存、匿名票据全部由主站服务
 * 提供，本仓库只有前端、没有服务端代码。代价是主站不可用时本站搜索同样失效
 * ——这是「只做前端」的既定取舍。
 */
export const API_BASE = "https://panhub.shenzjd.com/api";

/** wx-auth 公共匿名票据服务（本前端只用来获取匿名票，不做登录） */
export const WX_AUTH_API_BASE = "https://wx-auth.shenzjd.com";

/**
 * wx-auth-sdk UMD 包（全局单例 window.WxAuth）的 CDN 候选列表。
 *
 * 容灾（对齐官方站 2026-09-20）：unpkg 主源、jsdelivr 备源——服务器在海外，
 * 约七成用户在中国，unpkg 一旦不可达（TCP 黑洞时 onerror/onload 都不触发），
 * 匿名票据这条硬门槛会直接不可用。按列表顺序尝试，单个失败/超时立即切下一个。
 *
 * 版本下限（对齐官方站 2026-09-24）：匿名票据 getOrCreateAnonTicket 需
 * SDK ≥1.2.44——unpkg 锁 ^1.2.44（minor 自动跟进），jsdelivr 锁 @1（major
 * 锁定）。major breaking 不会静默上线。
 */
export const WX_AUTH_SDK_URLS: readonly string[] = [
  "https://unpkg.com/wx-auth-sdk@^1.2.44/dist/wx-auth.umd.js",
  "https://cdn.jsdelivr.net/npm/wx-auth-sdk@1/dist/wx-auth.umd.js",
];

/** 主源（旧配置名保留：app 内动态补插兜底仍先试主源） */
export const WX_AUTH_SDK_URL = WX_AUTH_SDK_URLS[0];

/** 品牌名（唯一事实源在 src/config/site.ts） */
export { SITE_NAME } from "./config/site";

/** 每轮搜索的累计结果上限（与后端默认一致：达到后出现「继续」） */
export const MAX_RESULTS_PER_ROUND = 90;
