/**
 * 「获取」交互（转存链路的前端一半，与官方站同一套协议）
 *
 * 前端只持有一个轻量状态：key → idle | loading | done | dead。
 * 真正的转存编排全在服务端 POST /api/transfer（鉴权/限频/缓存/回退），
 * 前端不做任何链接解析——没有 tid 的链接不出现「获取」按钮。
 *
 * 为什么第三方站点也必须走这个接口：
 * 服务端对已接入转存的盘型会剥离真实直链、只下发 tid，
 * 因此只有调 /api/transfer 才能换回可用的分享链接。
 *
 * 响应分支（服务端 2026-09 起的完整协议，缺一不可）：
 * - code 1 + dead            → 确定性失效，禁用该条目
 * - code 0 + limited         → 当日该盘型获取达上限
 * - code 0 + fallback        → 未拿到新链接，中性原因 + 原链接仍可复制
 * - code 0 + share_url       → 成功
 * - 无 tid                   → 把 url 交给后端，由服务端统一交付原链接
 */
import { computed, ref } from "vue";
import { ApiError, apiPost } from "../api/client";
import { getAnonTicketSafe } from "../api/auth";
import { buildShareText, driverOf } from "../utils/shareText";

export type TransferStatus = "idle" | "loading" | "done" | "dead" | "blocked";

/** 模块级单例：跨 ResultGroup 实例共享状态与弹窗 */
const statusMap = ref<Record<string, TransferStatus>>({});
/** key → 已生成的口令文本（done 后再点不再请求后端） */
const shareTextCache = ref<Record<string, string>>({});

/**
 * 交付的结构化信息（2026-09-21）：弹窗要现场出「资源二维码」，需要裸
 * share_url + passcode + 盘型，而 shareTextCache 里存的是整段中文口令
 * （做出来是一张密到扫不动的码），故单独缓存一份原始字段。
 */
type ShareDelivery = {
  url: string;
  passcode: string;
  name: string;
  driver: string;
  /**
   * 该用户在这个盘型上的**首次**真实转存（后端 first_use）。
   * 2026-10-26 起用于新用户首存引导：CPS 收益几乎只由「新用户完成首次保存」
   * 贡献（面板实测单次有效 0.12~6.20 元，差 50 倍），而新用户最容易卡在
   * 「口令拿到了、但没点保存到我的网盘」这一步。
   */
  firstUse?: boolean;
  /** 交付入口来源（2026-12-18）：search=搜索结果经 /api/transfer；daily=首页
   *  今日更新/精选（我们自己的分享链接，直接复用弹窗）。埋点按它区分两块流量 */
  source?: string;
};
const shareDeliveryCache = ref<Record<string, ShareDelivery>>({});

/** 记录一次交付（url 为空则不记，调用方按「没有码」处理） */
function rememberDelivery(key: string, data: any, url: string, source?: string): void {
  const link = String(url || "").trim();
  if (!link) return;
  shareDeliveryCache.value[key] = {
    url: link,
    passcode: String(data?.passcode || ""),
    name: String(data?.name || ""),
    // 后端下发的 driver 是权威值（"other" 表示未接入转存的盘型）；
    // 早期路径没有该字段时按链接域名兜底
    driver: String(data?.driver || driverOf(link) || ""),
    // 拉新分层信号：true = 该用户首次在这个盘型上拿到我们的分享
    firstUse: data?.first_use === true,
    source: String(source || "search"),
  };
}

/**
 * 每日预算闸（服务端 transferBudgetStore）在前端**完全无感**
 * （2026-11-18 官方站拍板）：额度用完后静默回退原始链接，前端与正常交付同态——
 * 弹窗不提示、标题不提、按钮文案不改，规则只留在服务端日志与埋点
 * （kind=daily_budget / ip_budget / rate_limited）里给内部看。
 *
 * 因此这里不保留任何 budget 状态记忆：早前那版会把按钮文案改成「获取原链接」、
 * 弹窗顶部挂一条「今日额度已用完」的琥珀提示，等于把内部成本规则直接写在了
 * 用户界面上，已整体移除。
 */

/** key → 失效原因（dead 后再点直接展示） */
const deadMsgCache = ref<Record<string, string>>({});
/** 底部 toast（限流/忙等轻提示） */
const toast = ref("");
let toastTimer: ReturnType<typeof setTimeout> | null = null;

/** 全局在跑的「获取」动作数：>0 时禁止再发起新的获取 */
const busyCount = ref(0);
const anyBusy = computed(() => busyCount.value > 0);

/**
 * 当前搜索词上下文（2026-09-24 漏斗闭环）：页面发起搜索时设置一次，
 * 之后所有「获取」请求与交付埋点都带上 term——后端据此把点击/交付归因到搜索词。
 * 模块级单例与状态共享同一考虑。
 */
let currentSearchTerm = "";

export function setTransferSearchTerm(term: string): void {
  currentSearchTerm = String(term || "").trim().slice(0, 100);
}

/** 只读取当前搜索词（2026-10-26：交付动作埋点带上词，便于按词看转化） */
export function getTransferSearchTerm(): string {
  return currentSearchTerm;
}

// —— 内置等待/资源弹窗（components/TransferStatusDialog.vue）——
// 交互（2026-09-21 改版，PC 转移动端）：点击「获取」即弹「正在获取」；
// 拿到资源后不再给「复制」主按钮，改为直接摊开资源本身——桌面端出**资源二维码**
// （扫码用对应网盘 APP 打开，走移动端保存），手机端给**可直接点开的资源地址** +
// 行内复制按钮。成功后不自动关，由用户手动关闭。
type TransferDialogStatus =
  | "loading"
  | "ready"
  | "dead"
  | "blocked"
  | "fallback"
  | "limited"
  | "error";

const dialogOpen = ref(false);
const dialogStatus = ref<TransferDialogStatus>("loading");
const dialogMsg = ref("");
const dialogKey = ref("");

/** 打开弹窗：ready=false → 「正在获取」；ready=true → 直接资源态 */
function openTransferDialog(key: string, ready = false): void {
  dialogKey.value = key;
  dialogStatus.value = ready ? "ready" : "loading";
  dialogMsg.value = "";
  dialogOpen.value = true;
}

function closeTransferDialog(): void {
  dialogOpen.value = false;
}

/** 弹窗内失败/失效态：展示原因，弹窗仍由用户手动关闭 */
function failTransferDialog(msg: string, status: TransferDialogStatus = "error"): void {
  dialogStatus.value = status;
  dialogMsg.value = msg;
}

/** 当前弹窗条目的结构化交付信息（二维码视图用）；没有交付过则为 null */
const dialogDelivery = computed<ShareDelivery | null>(
  () => shareDeliveryCache.value[dialogKey.value] || null
);

/** 弹窗视图层绑定：components/TransferStatusDialog.vue 使用 */
export function useTransferDialog() {
  return {
    dialogOpen,
    dialogStatus,
    dialogDelivery,
    dialogMsg,
    /** 当前弹窗条目的 key（= tid）：交付动作埋点用它关联「交付完成」日志 */
    dialogKey,
    closeTransferDialog,
  };
}

/**
 * 直接展示一份已经拿到的交付（2026-12-18）。
 *
 * 场景：首页「今日更新」/精选条目本身就是我们自己账号的分享链接（自动采集
 * 流水线转存产出），不需要、也不应该再请求 /api/transfer 去重复转存。但它们
 * 与搜索交付面对的是同一批用户和同一个目标（把用户带到手机端网盘 App 保存）：
 * 桌面端需要二维码/相机扫码引导，手机端需要「在 X 中打开」主按钮，复制需要
 * 官方整段口令（裸链接/自定义格式 App 不识别），保存引导与埋点也要完整。
 *
 * 所以这里把调用方给的原始字段塞进与搜索交付完全相同的缓存，弹窗原样复用。
 */
export function presentDelivery(input: {
  key: string;
  url: string;
  passcode?: string;
  name?: string;
  driver?: string;
  source?: "daily" | "search";
}): void {
  const key = String(input.key || "").trim();
  const link = String(input.url || "").trim();
  if (!key || !link) return;
  const source = input.source || "daily";
  const data = {
    share_url: link,
    passcode: String(input.passcode || ""),
    name: String(input.name || ""),
    driver: String(input.driver || ""),
    source,
  };
  shareTextCache.value[key] = buildShareText(data);
  rememberDelivery(key, data, link, source);
  statusMap.value[key] = "done";
  openTransferDialog(key, true);
}

/**
 * 「获取」动作（匿名访问）：本站不提供登录，所有请求只带匿名票据；
 * 401 时刷新匿名票据重试一次，仍失败给中性提示。
 */
export function useTransfer() {

  function showToast(msg: string) {
    toast.value = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.value = "";
    }, 4000);
  }

  function statusOf(key?: string): TransferStatus {
    return (key && statusMap.value[key]) || "idle";
  }

  /**
   * 点击「获取」——所有条目统一入口：前端不区分哪些盘型接了转存。
   * 有 tid → 真实转存（后端按链接分派）；没有 tid → 传 url，后端交付原链接。
   * 两者都**必须**经过 /api/transfer：前端没有任何「本地直接给链接」的快捷路径。
   * 「复制」按钮已下线，「获取」是唯一动作。
   */
  async function requestTransfer(item: {
    tid?: string;
    url: string;
    name?: string;
    /** 盘型（列表层的分组 key，如 quark/baidu）：直链已被后端全量剥离，
     *  前端拿不到 url，只能由调用方带下来——现在只用于兜底归因，
     *  不再参与任何额度提示（额度打满对前端不可见） */
    driver?: string;
  }): Promise<void> {
    const key = item.tid || item.url;
    if (!key) return;
    const current = statusOf(key);

    // 已成功过（done）：不再请求后端，弹窗直接进资源态
    if (current === "done" && shareTextCache.value[key]) {
      openTransferDialog(key, true);
      return;
    }
    if (current === "dead") {
      showToast(deadMsgCache.value[key] || "该资源已失效，无法获取");
      return;
    }
    // 链接协议下线（2026-12-11）：磁力/电驴/迅雷专用链命中，不交付
    if (current === "blocked") {
      showToast(deadMsgCache.value[key] || "该类链接已下线");
      return;
    }
    if (current === "loading") return;
    // 全局单点：同一时刻页面只允许一个「获取」在跑
    if (busyCount.value > 0) {
      showToast("正在获取其他资源，请稍候");
      return;
    }

    busyCount.value++;
    statusMap.value[key] = "loading";
    openTransferDialog(key);
    const finish = () => {
      busyCount.value = Math.max(0, busyCount.value - 1);
    };

    try {
      // 一律走后端换链接：有 tid → 服务端按注册表换回原链接再转存；
      // 没有 tid（正版合规源 / 旧缓存数据）→ 把 url 一并交给服务端，
      // 由它统一交付原链接。前端没有任何本地旁路。
      // 匿名票据（本站只走匿名链路）：服务端验签后按匿名身份计数，
      // 拿不到票直接给中性提示，不发起无票请求。
      const doFetchTransfer = async (): Promise<{ code: number; data: any } | null> => {
        const payload: Record<string, unknown> = item.tid
          ? { id: item.tid }
          : { url: item.url, name: item.name };
        // 搜索词归因（2026-09-24 漏斗闭环）：有词就带，后端落 funnel_clicks /
        // transfer_deliveries 用于漏斗分析与 CPS 对账
        if (currentSearchTerm) payload.term = currentSearchTerm;
        const anonTicket = await getAnonTicketSafe().catch(() => null);
        if (!anonTicket) return null;
        payload.at = anonTicket;
        return apiPost<{ code: number; data: any }>("/transfer", payload);
      };
      let shareText = item.url;
      // 401：刷新匿名票据后重试一次，仍失败给中性提示；拿不到匿名票同样中性提示
      let resp: { code: number; data: any } | null = null;
      for (let attempt = 0; attempt <= 1; attempt++) {
        try {
          const result = await doFetchTransfer();
          if (!result) {
            statusMap.value[key] = "idle";
            failTransferDialog("服务暂时不可用，请稍后重试", "error");
            return;
          }
          resp = result;
          break;
        } catch (e) {
          const unauthorized =
            e instanceof ApiError &&
            (e.statusCode === 401 || e.data?.code === "UNAUTHORIZED");
          if (unauthorized) {
            if (attempt === 0) continue;
            statusMap.value[key] = "idle";
            failTransferDialog("服务暂时不可用，请稍后重试", "error");
            return;
          }
          throw e;
        }
      }
      if (!resp) {
        statusMap.value[key] = "idle";
        failTransferDialog("服务暂时不可用，请稍后重试", "error");
        return;
      }
      // 响应处理（与请求分离：401 重试只重发请求，处理逻辑只跑一次）
      try {
        // 链接协议下线（2026-12-11）：磁力/电驴/迅雷专用链，后端明确不交付
        // （code=1 + blocked）。与 dead 一样禁用重试，但文案说清楚是「已屏蔽」
        // 而不是「链接失效」。
        if (resp.code === 1 && resp.data?.blocked) {
          const msg =
            typeof resp.data.message === "string" && resp.data.message
              ? resp.data.message
              : "该类链接已下线";
          deadMsgCache.value[key] = msg;
          statusMap.value[key] = "blocked";
          failTransferDialog(msg, "blocked");
          return;
        }

        // ① 确定性失效：链接不可用，弹窗内给原因
        if (resp.code === 1 && resp.data?.dead) {
          const msg =
            typeof resp.data.message === "string" && resp.data.message
              ? resp.data.message
              : "该资源暂无法获取";
          deadMsgCache.value[key] = msg;
          statusMap.value[key] = "dead";
          failTransferDialog(msg, "dead");
          return;
        }

        // ② 每日限流（按盘型）：当天只停该盘型，提示换网盘或明天再来。
        //    不缓存失败提示（次日重试就有意义，与 dead 不同）
        if (resp.code === 0 && resp.data?.limited) {
          const msg =
            typeof resp.data.message === "string" && resp.data.message
              ? resp.data.message
              : "你今天获取这个网盘的次数已经很多了，换个网盘试试或者明天再来吧。";
          statusMap.value[key] = "idle";
          failTransferDialog(msg, "limited");
          return;
        }

        // ③ 未获取到新链接（风控/容量等）：中性原因 + 保留原链接复制入口；
        //    状态回 idle，稍后可重试
        if (resp.code === 0 && resp.data?.fallback) {
          const origin = resp.data.share_url || item.url;
          // 额度/频控类回退（2026-11-18 官方站拍板）：与正常交付**完全同态**——
          // 不弹提示条、不改标题、不改按钮文案，用户看到的就是一次成功获取。
          // - daily_budget：每日代存预算打满
          // - ip_budget：匿名双维度额度（设备 cookie / IP 网段）
          // - rate_limited：交付频率闸（点太快了）
          // 这几档用户拿到的都是**可用链接**，把内部风控规则透给用户没有意义，
          // 还会让人以为自己点失败而反复重点。
          if (
            (resp.data.kind === "daily_budget" ||
              resp.data.kind === "ip_budget" ||
              resp.data.kind === "rate_limited") &&
            origin
          ) {
            shareTextCache.value[key] = buildShareText({ ...resp.data, share_url: origin });
            rememberDelivery(key, resp.data, origin);
            statusMap.value[key] = "done";
            openTransferDialog(key, true);
            return;
          }
          // 其余回退（risk/capacity/vip/cookie/copyright/adult）：保持中性提示，
          // 用户手里仍是一份可用的链接
          const msg =
            typeof resp.data.message === "string" && resp.data.message
              ? resp.data.message
              : "未能获取到新链接，已为你准备原始链接";
          if (origin) {
            // 兜底也是交付（2026-09-21 用户反馈）：复制给用户的必须是**口令文本**，
            // 裸 URL 粘进各盘 APP 没反应（APP 靠剪贴板识别口令）——同时留一份结构化
            // 数据，桌面端 fallback 也照常出资源二维码
            shareTextCache.value[key] = buildShareText({ ...resp.data, share_url: origin });
            rememberDelivery(key, resp.data, origin);
          }
          statusMap.value[key] = "idle";
          failTransferDialog(msg, origin ? "fallback" : "error");
          return;
        }

        // ④ 成功：拼官方口令 + 结构化字段单独留一份给二维码
        if (resp.code === 0 && resp.data?.share_url) {
          shareText = buildShareText(resp.data);
          rememberDelivery(key, resp.data, resp.data.share_url);
        }
      } catch (e) {
        // 401 已在上面的匿名票重试循环里处理，走到这里的是其他 HTTP 错误
        //（配额/tid 过期等）：后端响应里带原链接则兜底。
        // 两道过滤：必须是 http(s)、且不含 /api/（接口路径不会是资源链接）。
        const raw = e instanceof ApiError ? String(e.data?.url || "") : "";
        const candidate = /^https?:\/\//i.test(raw) && !raw.includes("/api/") ? raw : "";
        shareText = shareText || candidate;
        // 兜底交付的同样是「能打开的链接」，也要留结构化数据——否则资源面板拿不到
        // 链接，获取成功了却渲染成空视图（不论盘型、不论走哪条交付路径，
        // 只要有链接就摊开地址/二维码）
        if (shareText) rememberDelivery(key, e instanceof ApiError ? e.data || {} : {}, shareText);
      }

      // 兜底也没拿到链接（tid 过期/接口异常，且直链已被剥离）：不能假装获取成功
      if (!shareText) {
        statusMap.value[key] = "idle";
        failTransferDialog("内容已过期，请重新搜索后再获取");
        return;
      }
      shareTextCache.value[key] = shareText;
      statusMap.value[key] = "done";
      openTransferDialog(key, true);
    } finally {
      finish();
    }
  }

  return {
    statusMap,
    toast,
    statusOf,
    requestTransfer,
    anyBusy,
  };
}
