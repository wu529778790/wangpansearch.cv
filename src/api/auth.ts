/**
 * 匿名票据 SDK 加载（本站不提供登录）
 *
 * 本站只走匿名访问链路：wx-auth-sdk 仅用于预签/获取匿名准入票据（用于搜索与
 * 获取的限流分桶），不展示登录入口，不读取也不发送任何账号凭证。
 *
 * 票据由 SDK 存在当前域名的 localStorage（wxauth-anon），调用方通过
 * getAnonTicketSafe() 取用：
 * - 搜索：放在请求头 X-Anon-Ticket；
 * - 获取（/api/transfer）：放在请求体 at 字段。
 *
 * 启动时会清理历史遗留的本域登录 Cookie/localStorage 项，避免旧登录态残留；
 * 匿名票据与设备标识（wxauth-anon / wxauth-device）不受影响。
 */
import { WX_AUTH_API_BASE, WX_AUTH_SDK_URLS } from "../config";

/** wx-auth-sdk UMD 暴露的全局单例接口（只列本工程用到的匿名票据能力） */
export interface WxAuthSDK {
  init(options?: Record<string, any>): void;
  /**
   * 匿名票据（SDK ≥1.2.44，2026-09-24 访客准入）：
   * init() 时已自动预签一张票存 localStorage（180 天有效），
   * 这里取现成的（签发失败/断网返回 null）。
   * 旧版本 SDK 没有该方法（运行时用可选调用兜底）。
   */
  getOrCreateAnonTicket?: () => Promise<string | null>;
}

declare global {
  interface Window {
    WxAuth?: WxAuthSDK;
  }
}

const SDK_SCRIPT_ID = "wx-auth-sdk-umd";

// ===== 清理历史登录残留 =====

/** 历史登录相关的 Cookie 名（只用于启动时过期清理，不读取内容） */
const LEGACY_LOGIN_COOKIES = ["wxauth-token", "wxauth-openid"];

/** 清理历史遗留的本域登录 Cookie 与 localStorage token；不动匿名票据 */
function clearLegacyLoginState(): void {
  if (typeof document === "undefined") return;
  const expired = "Thu, 01 Jan 1970 00:00:00 GMT";
  const secure = location.protocol === "https:" ? "; secure" : "";
  const host = location.hostname;
  const domains = [""];
  if (host && host.includes(".") && !/^[\d.]+$/.test(host)) {
    domains.push(host, `.${host}`);
    const labels = host.split(".");
    if (labels.length > 2) {
      domains.push(`.${labels.slice(-2).join(".")}`);
    }
  }
  for (const name of LEGACY_LOGIN_COOKIES) {
    for (const domain of new Set(domains)) {
      const domainAttr = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; expires=${expired}; max-age=0; path=/${domainAttr}${secure}`;
    }
  }
  try {
    localStorage.removeItem("wxauth-token");
  } catch {}
}

// ===== SDK 加载 =====

let sdkPromise: Promise<WxAuthSDK> | null = null;

/**
 * 等待 UMD 全局单例就绪；脚本缺失时自行按 CDN 列表补插（1.5s 后仍未挂载，
 * 依次尝试 unpkg → jsdelivr，单个源 6s 无响应切下一个）。
 * 加载失败抛出异常，调用方决定降级行为，下次调用可重试。
 */
export function resolveWxAuth(timeoutMs = 10000): Promise<WxAuthSDK> {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise<WxAuthSDK>((resolve, reject) => {
    const startedAt = Date.now();
    /** CDN 补插进度：index.html 引导脚本加载失败后，这里从下一个源继续 */
    let fallbackIdx = 0;
    const poll = () => {
      if (window.WxAuth) return resolve(window.WxAuth);
      if (Date.now() - startedAt >= timeoutMs) {
        sdkPromise = null;
        return reject(new Error("wx-auth-sdk 加载超时"));
      }
      if (
        Date.now() - startedAt >= 1500 &&
        !document.getElementById(SDK_SCRIPT_ID) &&
        fallbackIdx < WX_AUTH_SDK_URLS.length
      ) {
        const el = document.createElement("script");
        el.id = SDK_SCRIPT_ID;
        el.src = WX_AUTH_SDK_URLS[fallbackIdx++];
        document.head.appendChild(el);
      }
      setTimeout(poll, 50);
    };
    poll();
  });
  return sdkPromise;
}

/**
 * 应用启动时调用一次：清理历史登录残留、初始化 SDK 并预签匿名票据。
 * 只走静默模式，不触发任何登录弹窗；SDK 加载失败不阻塞页面。
 */
export function initAnonSdk(): void {
  if (typeof window === "undefined") return;
  clearLegacyLoginState();
  resolveWxAuth()
    .then((WxAuth) => {
      try {
        WxAuth.init({
          apiBase: WX_AUTH_API_BASE,
          // 静默模式：不做账号校验、不弹登录窗；init 内部会自动预签匿名票据
          silent: true,
        });
      } catch (err) {
        console.warn("[wx-auth] 匿名票据 SDK 初始化失败", err);
      }
    })
    .catch((err) => {
      console.warn("[wx-auth] 匿名票据 SDK 加载失败，搜索与获取暂不可用", err);
    });
}

// ---------------------------------------------------------------------------
// 匿名票据
//
// 搜索与获取都必须带匿名票据（服务端票据准入）。票由 SDK 存在 localStorage，
// 建连/请求前取现成的；流式连接不做反复重试，拿不到票由调用方直接给中性提示。
// ---------------------------------------------------------------------------

const ANON_TICKET_RETRY_MS = 60_000;
let anonTicketPromise: Promise<string | null> | null = null;
let anonTicketFailedAt = 0;

/**
 * 安全获取匿名票据（任何失败返回 null）。
 *
 * timeoutMs 是**整个票据获取流程**（等 SDK + 取票）的上限：SDK 的 CDN 在境内
 * 可能很慢或被墙，不能因为一张还没就绪的票让用户点搜索后无限等待。
 * 超时按无票返回且不记失败缓存（服务端收到无票会回 403 anon ticket required，
 * 调用方补取一次票据再试）；真正的失败（旧版 SDK / 签发异常）才缓存 60s，
 * 防止每次都空撞。
 */
export async function getAnonTicketSafe(timeoutMs = 4000): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (anonTicketPromise) return anonTicketPromise;
  if (Date.now() - anonTicketFailedAt < ANON_TICKET_RETRY_MS) return null;
  anonTicketPromise = (async () => {
    let timedOut = false;
    try {
      const timeoutPromise = new Promise<null>((resolve) => {
        setTimeout(() => {
          timedOut = true;
          resolve(null);
        }, timeoutMs);
      });
      const ticket = await Promise.race([
        (async () => {
          const WxAuth = await resolveWxAuth();
          const fn = WxAuth.getOrCreateAnonTicket;
          if (typeof fn !== "function") {
            // 旧版 SDK（<1.2.44）：无票据能力，按无票处理
            return null;
          }
          return await fn.call(WxAuth);
        })(),
        timeoutPromise,
      ]);
      if (timedOut) return null;
      if (typeof ticket !== "string" || ticket.length === 0) {
        throw new Error("匿名票据签发失败或为空");
      }
      return ticket;
    } catch (e) {
      anonTicketFailedAt = Date.now();
      console.warn("[wx-auth] 匿名票据获取失败（按无票请求发送）", e);
      return null;
    } finally {
      anonTicketPromise = null; // 允许下次调用重试（成功路径读 localStorage，开销极小）
    }
  })();
  return anonTicketPromise;
}
