<template>
  <!-- 「获取」等待/复制弹窗：原 floating-unlock 外部 WC 收编为
       本项目组件，样式跟全站 token（亮/暗色自动跟随）。状态与动作全部来自
       useTransfer 模块级单例（useTransferDialog），组件本身无自有业务状态 -->
  <Teleport to="body">
    <div v-if="dialogOpen" class="tsd-mask" @click.self="closeTransferDialog">
      <div
        class="tsd-modal"
        :class="{
          'tsd-modal--res': showResourcePanel,
          'tsd-modal--desk': showResourcePanel && isDesktop && !!qrUrlText,
        }"
        role="dialog"
        aria-modal="true"
        aria-label="获取资源">
        <button class="tsd-close" type="button" aria-label="关闭" title="关闭" @click="closeTransferDialog">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        <!-- 标题：给用户的第一个动作指令（随视图切换——二维码视图直接说用哪个 APP 扫码，
             其余状态说当前进展，不出现「微信扫码」这种没有码的承诺） -->
        <h3 class="tsd-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
            <line x1="12" y1="18" x2="12.01" y2="18"></line>
          </svg>
          {{ dialogTitle }}
        </h3>

        <!-- 资源面板（2026-09-21 上线，PC → 移动端；2026-12-15 移动端主按钮化；
             2026-12-18 桌面端体验收紧）：
             获取成功后不再给「复制」主按钮，直接把资源本身摊开——
             桌面端主视觉是**资源二维码**（PC 上复制口令后大概率在电脑上打开保存，
             按 PC 端结算；扫码转到手机端保存才走移动端结算，夸克已实测可扫），
             地址只做复制、不给外链（点开就落到 PC 网页版，与目的相反）；
             手机端主视觉是**「在 X 中打开」主按钮**（同一次手势内直接跳我们的分享
             链接，universal link 唤起 APP，省掉"复制→切 APP→粘贴"三步），下方仍留
             地址与提取码的复制按钮兜底。
             2026-12-18：桌面端口令折叠为次级入口（防止桌面上复制口令后在电脑打开），
             并给「没装 APP」的用户补一条相机/浏览器扫码 → 按提示安装 App 的路；
             所有用户都保留一句「保存到我的网盘」轻提醒（不再只依赖 first_use）。 -->
        <div
          v-if="showResourcePanel"
          class="tsd-status tsd-status--res"
          :class="{ 'tsd-status--desk': isDesktop && !!qrUrlText }">
          <!-- 每日代存额度打满时**不出任何说明**（2026-11-18 用户拍板）：
               该规则只在内部（服务端日志 / 埋点 kind=daily_budget）可见，
               前端与正常交付同态，用户拿到的就是一份可用链接。
               此前这里挂「今日额度已用完」的琥珀条，等于把内部成本规则写在页面上 -->

          <!-- 桌面端左栏：扫码主路径（2026-12-18 改两栏布局）。此前标题 + 首存
               教程 + 240 码 + 三行副文案 + 口令块全竖排，在屏幕高度不高的电脑上
               超过 88vh 会出纵向滚动条，二维码和保存提示都被截掉。改成左右两栏后
               默认状态整卡约 420px 高，常规桌面屏幕无需滚动；窄/矮屏仍保留
               overflow-y:auto 兜底。 -->
          <div v-if="isDesktop && qrUrlText" class="tsd-res-left">
            <p class="tsd-sub">打开{{ pasteApp }} → 找到「扫一扫」→ 扫码</p>

            <button v-if="qrImage" class="tsd-qr-btn" type="button" title="点击放大" @click="zoomQr">
              <img :src="qrImage" :alt="`${qrAppName}资源二维码`" />
            </button>
            <!-- 出码中 / 出不来：都不阻断，下方口令始终可用 -->
            <div v-else class="tsd-qr-box">
              <svg v-if="!qrFailed" class="tsd-spin" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
              </svg>
              <span>{{ qrFailed ? "二维码暂时生成不了，直接点击下方「复制口令」" : "正在生成二维码…" }}</span>
            </div>

            <!-- 没装网盘 APP 的新用户也要有路：只说「打开夸克 APP 扫码」等于把这部分
                 人挡在门外，而拉新佣金恰恰来自还没装 App 的新用户。这里明确引导用
                 手机相机/浏览器扫码，再按页面提示安装并打开 App 保存（不鼓励落网页版
                 直接保存）。 -->
            <p v-if="qrImage" class="tsd-sub tsd-sub--noapp">
              还没装{{ pasteApp }}？用手机相机或浏览器扫上面的二维码，按提示安装并打开{{ pasteApp }}保存
            </p>
          </div>

          <!-- 右栏（桌面）/ 主内容（手机）：首存引导、主按钮、保存提醒、名称与口令 -->
          <div class="tsd-res-main">
            <!-- 首存引导（2026-10-26 上线，2026-12-18 改时效紧迫话术）：后端
                 first_use=true 表示这是该用户第一次在这个盘型上拿到我们的分享。
                 CPS 收益几乎全由「新用户第一次保存到自己的网盘」贡献（面板实测
                 单次有效 0.12~6.20 元，差 50 倍），而老用户重复转存只值几毛——
                 所以这一刻值得单独说清"要保存"。2026-12-18 去掉「第一次用
                 夸克？」这种没意义的开场，直接讲资源有时效、尽快用 APP 保存。
                 老用户（first_use=false）不展示完整引导，但仍显示一句轻提醒（见
                 下方 saveHint）。 -->
            <div v-if="isFirstUse" class="tsd-newbie">
              <p class="tsd-newbie-head">资源有时效，请尽快用{{ pasteApp }}保存</p>
              <p class="tsd-newbie-step">
                <span class="tsd-newbie-n">1</span>
                <span>{{ newbieStepOne }}</span>
              </p>
              <p class="tsd-newbie-step">
                <span class="tsd-newbie-n">2</span>
                <span>打开分享页后立刻点<b>「保存到我的网盘」</b>——存进自己的网盘才永久有效，晚了可能失效</span>
              </p>
            </div>

            <!-- 移动端主按钮（2026-12-15）：此前手机用户只看到一行蓝色小字链接，
                 要自己意识到"这行字能点"才会跳，跳转率没有抓手。这里升级成主按钮——
                 点击是用户手势，同一次手势内 location.href 直接跳我们的分享链接
                 （夸克/百度等的 universal link 会唤起 APP），不会被浏览器当弹窗拦。
                 跳转先埋点 open_app：能算出「拿到资源 → 真的去 APP 打开」的转化率。
                 桌面端刻意不给外链（点开落到 PC 网页版，与"把人往手机端引"相反）。 -->
            <button
              v-if="!isDesktop && qrUrlText"
              class="tsd-open-app"
              type="button"
              @click="openInApp">
              在{{ qrAppLabel }}中打开
            </button>

            <!-- 保存轻提醒（2026-12-18）：所有非首存用户都显示——避免上次没保存成功
                 的人因为 first_use 已变 false 而再也看不到任何「要保存」的提示 -->
            <p v-if="!isFirstUse && saveHint" class="tsd-save-hint">{{ saveHint }}</p>

            <div class="tsd-meta">
              <p v-if="qrName" class="tsd-meta-name">名称：{{ qrName }}</p>

              <!-- 口令交付（2026-12-17 夸克先行，2026-12-18 全盘型统一）：复制只给
                   官方整段口令（含链接与提取码），不再展示/复制裸链接与单独提取码。
                   桌面端折叠为次级入口：「复制口令」在电脑上极易被直接粘进 PC 客户端/
                   浏览器打开（落 PC 结算），所以桌面主路径只留上面的扫码；手机端
                   仍是主按钮与口令并重。 -->
              <details v-if="isDesktop" class="tsd-kouling tsd-kouling--folded">
                <summary class="tsd-kouling-summary">手机不在身边？复制口令到手机{{ pasteApp }}打开</summary>
                <div class="tsd-kouling-head">
                  <span class="tsd-kouling-label">{{ koulingLabel }}</span>
                  <button class="tsd-kouling-copy" type="button" @click="copyKouling">
                    {{ copiedKouling ? "已复制口令" : "复制口令" }}
                  </button>
                </div>
                <p class="tsd-kouling-text">{{ shareText }}</p>
              </details>
              <div v-else class="tsd-kouling">
                <div class="tsd-kouling-head">
                  <span class="tsd-kouling-label">{{ koulingLabel }}</span>
                  <button class="tsd-kouling-copy" type="button" @click="copyKouling">
                    {{ copiedKouling ? "已复制口令" : "复制口令" }}
                  </button>
                </div>
                <p class="tsd-kouling-text">{{ shareText }}</p>
              </div>
            </div>

            <p v-if="!isDesktop && qrUrlText" class="tsd-sub">
              按钮打不开就点「复制口令」，打开{{ pasteApp }}粘贴
            </p>
          </div>
        </div>

        <!-- 其余状态：正在获取 / 每日限流 / 失效失败（获取成功的资源面板见上） -->
        <template v-else>
          <!-- 正在获取 -->
          <div v-if="dialogStatus === 'loading'" class="tsd-status">
            <svg class="tsd-spin" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
            </svg>
            <p class="tsd-status-title">正在努力获取</p>
            <p class="tsd-sub">当前资源较大，获取需要一些时间，请稍候片刻…</p>
          </div>

          <!-- 每日限流：当日该盘型达上限，只停该盘型，其他网盘照常可用 -->
          <div v-else-if="dialogStatus === 'limited'" class="tsd-status">
            <p class="tsd-status-title tsd-status-title--fail">{{ dialogMsg }}</p>
            <p class="tsd-sub">每个网盘每天都有一定的获取上限，换个网盘试试吧</p>
          </div>

          <!-- 失效 / 失败 / 链接协议下线：给出原因 -->
          <div v-else class="tsd-status">
            <p class="tsd-status-title tsd-status-title--fail">{{ dialogMsg || "获取失败，请稍后再试" }}</p>
            <p class="tsd-sub" v-if="dialogStatus === 'dead'">该资源已失效</p>
            <p class="tsd-sub" v-if="dialogStatus === 'blocked'">本站不再提供该类链接的获取</p>
          </div>
        </template>

      </div>

      <!-- 全屏放大：PC 上用户拿手机扫屏幕上的码，码越大越容易识别
           （屏幕缩放、距离都会影响）；点空白处关闭。
           2026-12-18：扫码后用户视线转到手机上，最关键的第 2 步（点保存）必须
           在放大层里直接写出来，不能只留在被遮罩盖住的弹窗里。 -->
      <div v-if="qrZoomed && qrImage" class="tsd-zoom" @click="qrZoomed = false">
        <img :src="qrImage" :alt="`${qrAppName}资源二维码`" />
        <p class="tsd-zoom-tip">用{{ pasteApp }}扫一扫</p>
        <p class="tsd-zoom-sub">资源有时效，打开分享页后立刻点「保存到我的网盘」</p>
        <p class="tsd-zoom-sub">还没装{{ pasteApp }}？用手机相机扫，按提示安装后保存</p>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { API_BASE } from "../config";
import { appNameOf, buildShareQrUrl, buildShareText } from "../utils/shareText";
import { renderQrDataUrl } from "../utils/qrcodeImage";
import { getTransferSearchTerm, useTransferDialog } from "../composables/useTransfer";

const {
  dialogOpen,
  dialogStatus,
  dialogDelivery,
  dialogMsg,
  dialogKey,
  closeTransferDialog,
} = useTransferDialog();

/**
 * 交付动作埋点（2026-10-26）。
 *
 * 为什么需要：CPS 收益几乎全由「新用户第一次保存到自己网盘」贡献，而漏斗在
 * 「拿到口令」之后就断了——一天 974 次获取点击 vs 面板 14 次有效，中间 96%
 * 丢在哪一步无法回答（见主站 server/api/track.post.ts 头注释）。
 *
 * 用 fetch + keepalive 而不是 sendBeacon：需要自定义 JSON，同时保证用户点完
 * 就切 APP / 关页面时请求仍发出。埋点失败一律静默。
 * 本站不提供登录：credentials: "omit"，与其余接口一致。
 */
function trackStage(stage: string): void {
  if (typeof window === "undefined") return;
  try {
    void fetch(`${API_BASE}/track`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        stage,
        tid: dialogKey.value,
        driver: dialogDelivery.value?.driver || "",
        term: getTransferSearchTerm(),
        firstUse: dialogDelivery.value?.firstUse === true,
        // 交付来源（2026-12-18）：search=搜索结果经 /api/transfer；daily=首页
        // 今日更新/精选直接复用弹窗。落库后在后台可按来源拆分观察
        source: dialogDelivery.value?.source || "search",
      }),
      keepalive: true,
      credentials: "omit",
    }).catch(() => {});
  } catch {
    /* 埋点永不打扰用户 */
  }
}

// —— 资源二维码（2026-09-21）——
// 只在桌面端展示：手机用户自己扫自己屏幕没有意义，走原来的「复制口令 → 打开
// APP 自动识别」。用 pointer/hover 能力判断而非 UA 或屏宽——触屏笔记本会被
// 正确判成桌面端（用户手边也有手机），手机/平板一律走复制视图。
const isDesktop = ref(false);
onMounted(() => {
  isDesktop.value = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
});

/** 二维码内容：裸分享链接（整段中文口令做出来是一张密到扫不动的码） */
const qrUrlText = computed(() => {
  const d = dialogDelivery.value;
  return d ? buildShareQrUrl(d.url, d.passcode) : "";
});

/** 交付成功（含转存失败退原链接的兜底态）→ 摊开资源本身，不再给「复制」主按钮。
 *  **不限盘型**（阿里云盘这类未接入转存的同样摊开，行为一致），
 *  两端主视觉不同——桌面端是二维码（手机扫），手机端是可直接点开的资源地址
 *  （手机上点开就是移动端流量，省掉"复制→切 APP→粘贴"三步）。 */
const showResourcePanel = computed(
  () =>
    (dialogStatus.value === "ready" || dialogStatus.value === "fallback") &&
    !!dialogDelivery.value?.url
);

/** APP 名（二维码标题用）：按链接域名认，认不出退「对应网盘」→ 标题换通用话术 */
const qrAppName = computed(() => appNameOf(dialogDelivery.value?.url));
/** 正文话术里的称呼：认不出盘型时说「网盘 APP」比「对应网盘」顺口 */
const qrAppLabel = computed(() =>
  qrAppName.value === "对应网盘" ? "网盘 APP" : qrAppName.value
);
const qrName = computed(() => dialogDelivery.value?.name || "");
/** 口令块标题：按链接域名认盘型（夸克口令 / 百度网盘口令 / …），认不出用「资源口令」 */
const koulingLabel = computed(() =>
  qrAppName.value === "对应网盘" ? "资源口令" : `${qrAppName.value}口令`
);
/** 话术里的 APP 称呼（带 APP 后缀）：夸克 APP / 百度网盘 APP / 网盘 APP */
const pasteApp = computed(() =>
  qrAppName.value === "对应网盘" ? "网盘 APP" : `${qrAppName.value} APP`
);
/** 官方整段口令（2026-12-17 夸克先行，2026-12-18 全盘型统一）：按盘型拼各 APP
 *  剪贴板可识别格式（buildShareText），含资源名 + 链接 + 提取码 */
const shareText = computed(() => {
  const d = dialogDelivery.value;
  if (!d) return "";
  return buildShareText({ share_url: d.url, passcode: d.passcode, name: d.name });
});
/** 新用户首存引导（2026-10-26）：只对「该盘型首次拿到我们的分享」的用户展示 */
const isFirstUse = computed(
  () => dialogStatus.value === "ready" && dialogDelivery.value?.firstUse === true
);

/** 首存引导第一步的话术（2026-12-15）：跟着端型走——桌面端是扫码，手机端是主按钮；
 *  磁力这类没有可跳转链接（qrUrlText 为空）时退回「复制口令」。
 *  2026-12-17 夸克先行、2026-12-18 全盘型统一「APP 扫码 / 复制口令」；同日改成
 *  紧迫语气（"马上"），配合资源有时效的提醒催用户尽快保存。 */
const newbieStepOne = computed(() => {
  if (isDesktop.value && qrUrlText.value) return `马上用${pasteApp.value}扫上面的二维码打开分享`;
  if (!qrUrlText.value) return `马上复制下面的口令，打开${pasteApp.value}粘贴打开`;
  return `马上点下面的「在${qrAppLabel.value}中打开」按钮（或复制口令，打开${pasteApp.value}粘贴）`;
});

/** 保存轻提醒（2026-12-18）：非首存用户也显示一句——扫码/跳转之后用户注意力
 *  在手机 App 里，最容易漏掉的就是「保存到我的网盘」这一步；first_use 一旦变
 *  false 就再也不露引导，上次没保存成功的人反而最需要被提醒。
 *  统一带上「资源有时效」，与首存引导同一催促口径。 */
const saveHint = computed(() => {
  if (isDesktop.value && qrUrlText.value) return "资源有时效，扫码打开后尽快在手机上点「保存到我的网盘」";
  return "资源有时效，打开分享页后尽快点「保存到我的网盘」";
});

/** 交付面板展示：每个条目只报一次（重开弹窗不重复计，否则漏斗分母虚高） */
let lastShownKey = "";
watch(
  () => (showResourcePanel.value ? dialogKey.value : ""),
  (key) => {
    if (!key || key === lastShownKey) return;
    lastShownKey = key;
    trackStage("delivery_shown");
  }
);
/** 新用户首存引导曝光：CPS 最相关的一段曝光，单独计数才能算「引导 → 有效」 */
watch(
  isFirstUse,
  (v) => {
    if (v) trackStage("newbie_shown");
  },
  { immediate: true }
);

const qrImage = ref("");
const qrFailed = ref(false);
const qrZoomed = ref(false);
/** 出码代际：弹窗换条目/关闭时旧结果直接丢弃 */
let qrGen = 0;
watch(
  // 只有桌面端才出码（手机端扫自己屏幕没意义），因此也只在桌面端触发生成
  () => (isDesktop.value && showResourcePanel.value ? qrUrlText.value : ""),
  async (text) => {
    const gen = ++qrGen;
    qrZoomed.value = false;
    qrFailed.value = false;
    qrImage.value = "";
    if (!text) return;
    const dataUrl = await renderQrDataUrl(text);
    if (gen !== qrGen) return;
    qrImage.value = dataUrl;
    qrFailed.value = !dataUrl;
  },
  { immediate: true }
);

/** 复制口令只做复制、不做跳转：项目里所有外链直跳路径早已收敛到
 *  「获取」，这里若把地址做成 <a href> 等于给 PC 用户开一条直跳
 *  PC 网页版的旁路，与「把人往手机端引」的目的正好相反。
 *  2026-12-15 起手机端的跳转收敛到**主按钮** openInApp（同一次手势内跳转）。
 *  2026-12-18：全盘型统一为口令块，唯一复制动作就是 copyKouling。 */
const copiedKouling = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | null = null;
/** 写剪贴板：优先异步 API，非安全上下文/被拒时回退 execCommand */
async function writeClipboardText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
/** 复制口令（2026-12-17 夸克先行，2026-12-18 全盘型统一）：唯一复制动作，
 *  复制整段官方口令（含链接与提取码），不再复制裸链接；埋点统一走 copy_kouling。 */
async function copyKouling() {
  const text = shareText.value;
  if (!text) return;
  const ok = await writeClipboardText(text);
  if (!ok) {
    copiedKouling.value = false;
    return;
  }
  copiedKouling.value = true;
  trackStage("copy_kouling");
  if (copiedTimer) clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copiedKouling.value = false), 2000);
}

/** 桌面端放大二维码（扫码成功率的代理指标） */
function zoomQr(): void {
  qrZoomed.value = true;
  trackStage("qr_zoom");
}

/**
 * 移动端「在 X 中打开」主按钮（2026-12-15）。
 *
 * 为什么不做成「点击 → 等转存 → 自动跳」：跳转目标必须是**我们账号新建的分享**
 * （原链接转存不计佣），而它要等转存跑完才有（p50 6s / p90 20s）；异步再
 * window.open 会被浏览器按弹窗拦截，还会在失败时留下空白页。所以顺序只能是
 * 先等结果、再由用户手势一跳。
 *
 * 跳转前先埋点（keepalive fetch，页面被切走也会发出），这样「拿到资源 → 去 APP
 * 打开」这一段转化率可算；埋点失败不影响跳转。
 */
function openInApp(): void {
  const url = qrUrlText.value;
  if (!url) return;
  trackStage("open_app");
  window.location.href = url;
}

/** 标题 = 当前该做的动作（桌面端出码时直接给扫码指令，不再出现「微信扫码」
 *  这种没有码可扫的承诺） */
const dialogTitle = computed(() => {
  if (showResourcePanel.value) {
    // 桌面端出码时给扫码指令；手机端（或磁力这类不可出码的）就是拿到资源了
    if (isDesktop.value && qrUrlText.value) {
      return qrAppName.value === "对应网盘"
        ? "用手机扫码获取"
        : `请使用 ${qrAppName.value}APP 扫码获取`;
    }
    return dialogStatus.value === "fallback" ? "为你准备了原始链接" : "获取成功";
  }
  if (dialogStatus.value === "loading") return "正在努力获取";
  // 兜底：拿到交付数据但没走到资源面板（理论不可达）
  if (dialogStatus.value === "ready") return "获取成功";
  if (dialogStatus.value === "fallback") return "为你准备了原始链接";
  if (dialogStatus.value === "limited") return "该网盘今日已达上限";
  if (dialogStatus.value === "dead") return "该资源已失效";
  if (dialogStatus.value === "blocked") return "该类链接已下线";
  return "获取失败";
});

// Esc：先收起放大层，再关弹窗
function onKeydown(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  if (qrZoomed.value) {
    qrZoomed.value = false;
    return;
  }
  if (dialogOpen.value) closeTransferDialog();
}

// 弹窗打开期间锁定页面滚动（与原 WC 行为一致）；关弹窗时收起放大层
watch(dialogOpen, (open) => {
  if (typeof document === "undefined") return;
  document.body.style.overflow = open ? "hidden" : "";
  if (!open) qrZoomed.value = false;
});

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  if (copiedTimer) clearTimeout(copiedTimer);
  if (typeof document !== "undefined") document.body.style.overflow = "";
});
</script>

<style scoped>
/* 遮罩：全屏居中，点空白关闭 */
.tsd-mask {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
  animation: tsd-fade 0.18s ease;
}

/* 弹窗卡片：跟全站主题 token，亮/暗色自动适配 */
.tsd-modal {
  position: relative;
  width: 360px;
  max-width: 92vw;
  max-height: 88vh;
  overflow-y: auto;
  background: var(--bg-primary, #fff);
  border: 1px solid var(--border-light, rgba(17, 24, 39, 0.08));
  border-radius: 16px;
  box-shadow: 0 24px 48px rgba(17, 24, 39, 0.18);
  padding: 24px 24px 20px;
  text-align: center;
  animation: tsd-rise 0.22s ease;
}

/* 右上角关闭 */
.tsd-close {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text-tertiary, #9ca3af);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.tsd-close:hover {
  background: var(--bg-hover, rgba(17, 24, 39, 0.06));
  color: var(--text-primary, #111827);
}
.tsd-close svg {
  stroke: currentColor;
}

/* 标题：弹窗第一视觉焦点 */
.tsd-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin: 0 0 14px;
  font-size: 17px;
  font-weight: 700;
  color: var(--text-primary, #111827);
  line-height: 1.3;
}
.tsd-title svg {
  color: var(--primary, #4f46e5);
  flex-shrink: 0;
}

/* 状态区 */
.tsd-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-height: 96px;
  justify-content: center;
  margin-bottom: 12px;
}

.tsd-status-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--text-primary, #111827);
  line-height: 1.4;
}
.tsd-status-title--ok {
  color: var(--success, #10b981);
}
.tsd-status-title--fail {
  font-size: 15px;
  color: var(--text-secondary, #4b5563);
  font-weight: 600;
}
.tsd-status-title svg {
  stroke: currentColor;
}

.tsd-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-tertiary, #6b7280);
  line-height: 1.5;
}
/* 桌面端未安装 App 的兜底指引（2026-12-18）：不能比主指令更抢眼，但要能被看到 */
.tsd-sub--noapp {
  font-size: 12px;
  line-height: 1.55;
  max-width: 280px;
}
/* 保存轻提醒（2026-12-18）：非首存用户的常驻一句，琥珀色与首存教程同一语义 */
.tsd-save-hint {
  width: 100%;
  margin: 0;
  padding: 7px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.1);
  color: var(--warning-ink, #b45309);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
}

/* 转圈 */
.tsd-spin {
  color: var(--primary, #4f46e5);
  animation: tsd-spin 0.8s linear infinite;
}
@keyframes tsd-spin {
  to {
    transform: rotate(360deg);
  }
}

/* —— 资源面板 —— */
/* 桌面端码是主 CTA，卡片给宽一点让码尽量大；手机端只有地址行，宽度无影响 */
.tsd-modal--res {
  width: 400px;
}
/* 桌面端出码：左右两栏（左二维码 / 右引导与口令），需要更宽的卡片承载（2026-12-18） */
.tsd-modal--desk {
  width: 600px;
}
.tsd-status--res {
  justify-content: flex-start;
  min-height: 0;
  gap: 10px;
}
/* 桌面端两栏布局（2026-12-18）：默认内容竖排时总高超过 88vh 会出纵向滚动条，
   改成左码右文后整卡约 420px 高，二维码与保存引导同时可见、不用滚 */
.tsd-status--desk {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 14px 20px;
  text-align: left;
}
.tsd-res-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}
.tsd-res-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
}
.tsd-status--desk .tsd-res-main {
  align-items: stretch;
}
/* 新用户首存引导：琥珀色（正向、非警告），信息密度高于普通副文案——
   这是新用户唯一一次会认真读的地方 */
.tsd-newbie {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  background: linear-gradient(
    180deg,
    rgba(245, 158, 11, 0.12),
    rgba(245, 158, 11, 0.05)
  );
  border: 1px solid rgba(245, 158, 11, 0.3);
  text-align: left;
}
.tsd-newbie-head {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--warning-ink, #b45309);
}
.tsd-newbie-step {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin: 0 0 6px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--text-secondary, #4b5563);
}
.tsd-newbie-step:last-child {
  margin-bottom: 0;
}
.tsd-newbie-step b {
  color: var(--text-primary, #111827);
}
.tsd-newbie-n {
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  margin-top: 1px;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.9);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}
.tsd-qr-btn {
  display: block;
  padding: 0;
  border: none;
  background: none;
  line-height: 0;
  cursor: zoom-in;
}
.tsd-qr-btn img {
  width: 240px;
  height: 240px;
  /* 二维码必须白底黑块：暗色模式下也不能跟着反色，反色扫不出来 */
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--border-light, rgba(17, 24, 39, 0.08));
}
/* 出码中 / 出不来：占位与码同尺寸，避免出码完成时弹窗跳一下 */
.tsd-qr-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 240px;
  height: 240px;
  padding: 12px;
  text-align: center;
  border: 1px dashed var(--border-light, rgba(17, 24, 39, 0.16));
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-tertiary, #9ca3af);
}

/* 移动端主按钮（2026-12-15）：整宽大点击区，主色底白字——手机端唯一的主视觉动作 */
.tsd-open-app {
  display: block;
  width: 100%;
  padding: 12px 16px;
  border: none;
  border-radius: 10px;
  background: var(--primary-solid, #4f46e5);
  color: #fff;
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}
.tsd-open-app:active {
  opacity: 0.85;
}

/* 名称 + 口令块（2026-12-18：全盘型统一口令交付，不再展示裸链接与单独提取码） */
.tsd-meta {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 2px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-light, rgba(17, 24, 39, 0.12));
  text-align: left;
}
.tsd-meta-name {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, #111827);
  line-height: 1.5;
  word-break: break-word;
}

/* 口令块（2026-12-17 夸克先行，2026-12-18 全盘型统一）：整段官方口令复制给对应 APP 剪贴板识别 */
.tsd-kouling {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-light, rgba(17, 24, 39, 0.08));
  border-radius: 8px;
  background: var(--bg-hover, rgba(17, 24, 39, 0.03));
  text-align: left;
}
.tsd-kouling-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.tsd-kouling-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary, #4b5563);
}
.tsd-kouling-copy {
  flex-shrink: 0;
  padding: 3px 10px;
  border: none;
  border-radius: 6px;
  background: var(--primary-solid, #4f46e5);
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}
.tsd-kouling-copy:active {
  opacity: 0.85;
}
.tsd-kouling-text {
  margin: 0;
  max-height: 96px;
  overflow-y: auto;
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-tertiary, #6b7280);
  white-space: pre-wrap;
  word-break: break-all;
  user-select: text;
}
/* 桌面端口令折叠（2026-12-18）：默认只露一行次级标题，点击才展开口令文本与复制
   按钮——桌面端的第一动作应该是手机扫码，而不是复制口令粘进电脑客户端 */
.tsd-kouling--folded {
  display: block;
  padding: 0;
}
.tsd-kouling-summary {
  padding: 8px 10px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-tertiary, #6b7280);
  cursor: pointer;
  list-style: none;
  user-select: none;
}
.tsd-kouling-summary::-webkit-details-marker {
  display: none;
}
.tsd-kouling-summary::before {
  content: "▸ ";
  color: var(--text-tertiary, #9ca3af);
}
.tsd-kouling--folded[open] .tsd-kouling-summary::before {
  content: "▾ ";
}
.tsd-kouling--folded[open] .tsd-kouling-summary {
  border-bottom: 1px dashed var(--border-light, rgba(17, 24, 39, 0.12));
  color: var(--text-secondary, #4b5563);
}
.tsd-kouling--folded .tsd-kouling-head {
  padding: 8px 10px 0;
}
.tsd-kouling--folded .tsd-kouling-text {
  padding: 6px 10px 8px;
}

/* 全屏放大：PC 上用户拿手机扫屏幕，码越大越好识别 */
.tsd-zoom {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px;
  background: rgba(15, 23, 42, 0.92);
  cursor: zoom-out;
  animation: tsd-fade 0.16s ease;
}
.tsd-zoom img {
  width: min(78vw, 78vh);
  height: min(78vw, 78vh);
  background: #fff;
  border-radius: 12px;
}
.tsd-zoom-tip {
  margin: 0;
  font-size: 14px;
  color: #e5e7eb;
}
.tsd-zoom-sub {
  margin: 0;
  max-width: 320px;
  font-size: 13px;
  line-height: 1.6;
  color: #cbd5e1;
  text-align: center;
}

@keyframes tsd-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes tsd-rise {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .tsd-mask,
  .tsd-modal,
  .tsd-spin {
    animation: none;
  }
}
</style>
