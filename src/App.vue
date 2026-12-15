<template>
  <div class="layout">
    <!-- 背景装饰光斑（纯径向渐变，滚动零重绘） -->
    <div class="bg-decoration" aria-hidden="true">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
    </div>

    <!--
      顶栏整体去掉：未登录时页面顶部不再有任何按钮，避免一个孤零零的「登录」
      贴在右上角显得突兀。登录不是入口级功能——点「获取」转存时才需要，
      useTransfer 会直接吊起 wx-auth 弹窗，登录成功后自动重试本次获取。
      只有已经登录的用户才在右上角看到一个浮动头像（可进设置/退出），
      fixed 定位不占布局高度，所以未登录时页面顶部是干净的。
    -->
    <user-avatar
      v-if="isVerified"
      offset="0.9rem 1rem"
      size="2.2rem"></user-avatar>

    <!-- 公告条 -->
    <div
      v-if="announcementVisible"
      class="announce-bar"
      :class="{ 'announce-bar--auth': isVerified }"
      role="status">
      <span class="announce-bar__icon" aria-hidden="true">📢</span>
      <div
        ref="viewportEl"
        class="announce-bar__viewport"
        :class="{ 'announce-bar__viewport--scrolling': scrollDistance > 0 }">
        <span :key="announcementIndex" class="announce-bar__slide">
          <span
            ref="textEl"
            class="announce-bar__text"
            :class="{ 'announce-bar__text--scrolling': scrollDistance > 0 }"
            :style="scrollStyle">
            <a
              v-if="currentAnnouncement?.link"
              :href="currentAnnouncement.link"
              target="_blank"
              rel="noopener">{{ currentAnnouncement.text }}</a>
            <template v-else>{{ currentAnnouncement?.text }}</template>
          </span>
        </span>
      </div>
      <button class="announce-bar__close" type="button" aria-label="关闭公告" title="关闭" @click="dismissAnnouncement">✕</button>
    </div>

    <!-- 主内容区：只有搜索首页（/about 与 /privacy 是构建期生成的静态页，
         不经过 Vue，见 content/pages 与 scripts/build-seo.mjs） -->
    <main class="main">
      <KeepAlive include="HomeView">
        <HomeView />
      </KeepAlive>
    </main>

    <!-- 页脚：链接指向构建期生成的静态页（真实路径，可被搜索引擎收录），
         不使用 hash——hash 页面在搜索引擎眼里不是独立 URL。 -->
    <footer class="site-footer">
      <nav class="site-footer__row">
        <a href="/guide/" class="footer-link">使用指南</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="/about/" class="footer-link">关于</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="/privacy/" class="footer-link">隐私政策</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <span class="footer-copy">© {{ year }} {{ SITE_NAME }}</span>
      </nav>
      <p class="site-footer__note">
        本站只做指南与搜索，不存储、不上传任何文件；所有链接均来自网盘的公开分享。
      </p>
    </footer>

    <!-- 「获取」等待/复制弹窗（含积分不足看广告、限流、回退等全部状态） -->
    <TransferStatusDialog />
    <!--
      弹窗公告（/api/notice-popup）暂时不启用：该接口返回的是主站配置的弹窗
      （QQ 群 / 公众号引导），在新品牌上会直接暴露与主站的关系，用户也会困惑
      「为什么这个站让我加那个群」。等本站有自己的运营位再开。
      顶部滚动公告保留：那是「高峰期取链偏慢」这类服务状态提示，与品牌无关。
    -->
    <!-- <NoticeModal /> -->
  </div>

  <!-- 全站 Toast -->
  <div v-if="toast.show" class="toast" :class="toast.type" role="status" aria-live="polite">
    {{ toast.message }}
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from "vue";
import TransferStatusDialog from "./components/TransferStatusDialog.vue";
import HomeView from "./views/HomeView.vue";
import { useAnnouncement } from "./composables/useAnnouncement";
import { useToast } from "./composables/useToast";
import { useDarkMode } from "./composables/useDarkMode";
import { SITE_NAME } from "./config/site";
import { isVerified } from "./api/auth";

const year = new Date().getFullYear();

// （原 hash 路由的视图切换已移除：about / privacy 改为构建期静态页，
//  首页之外没有需要客户端切换的视图，路由模块随之删除。）

// ===== 公告 =====
const {
  items: announcementItems,
  visible: announcementVisible,
  load: loadAnnouncement,
  dismiss: dismissAnnouncement,
} = useAnnouncement();
const { toast } = useToast();
const { init: initDarkMode } = useDarkMode();

const announcementIndex = ref(0);
let rotateTimer: ReturnType<typeof setInterval> | null = null;

const currentAnnouncement = computed(
  () => announcementItems.value[announcementIndex.value] ?? null
);

// 公告跑马灯：单条一行放不下时左右来回滚动（hover 暂停），能放下就静止居中。
// 是否滚动由实测宽度决定——不能只看字数，等宽字体与标点都会影响实际宽度。
const viewportEl = ref<HTMLElement | null>(null);
const textEl = ref<HTMLElement | null>(null);
const scrollDistance = ref(0); // >0 表示当前条目超宽，需要来回滚动

const scrollStyle = computed(() => {
  if (scrollDistance.value <= 0) return {};
  const duration = Math.max(6, Math.round(scrollDistance.value / 30));
  return {
    "--announce-scroll-distance": `-${scrollDistance.value}px`,
    "--announce-scroll-duration": `${duration}s`,
  };
});

/** 超宽判定：文本实际宽度超出视口可视宽度才启用左右滚动动画 */
function measureScroll() {
  const vp = viewportEl.value;
  const tx = textEl.value;
  if (!vp || !tx) {
    scrollDistance.value = 0;
    return;
  }
  const dist = Math.ceil(tx.scrollWidth - vp.clientWidth);
  scrollDistance.value = dist > 4 ? dist : 0;
}

watch(announcementIndex, () => {
  nextTick(measureScroll);
});

function onResize() {
  if (announcementVisible.value) measureScroll();
}

// ===== 生命周期 =====

onMounted(async () => {
  // 暗色模式：跟随系统主题实时变化（首屏由 index.html 阻塞脚本即时应用）
  initDarkMode();
  // 窗口尺寸变化时重新判定公告是否需要滚动
  window.addEventListener("resize", onResize);

  loadAnnouncement().then(async () => {
    if (announcementItems.value.length > 1) {
      rotateTimer = setInterval(() => {
        announcementIndex.value =
          (announcementIndex.value + 1) % announcementItems.value.length;
      }, 6000);
    }
    // 首条公告渲染完量一次宽度，决定是否需要来回滚动
    await nextTick();
    measureScroll();
  });
});

onBeforeUnmount(() => {
  if (rotateTimer) clearInterval(rotateTimer);
  window.removeEventListener("resize", onResize);
});
</script>

<style scoped>
/* ===== 布局骨架 ===== */
.layout {
  /* 用文档级滚动（不设 height + overflow-y）：
     内层 100vh 滚动容器会让移动端的原生惯性滚动、回弹、地址栏自动收起
     全部失效，滚动发涩。由 body 承担滚动才符合移动端预期 */
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow-x: hidden;
}

/* 背景装饰光斑：径向渐变（不用 filter: blur，滚动零重绘开销） */
.bg-decoration {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  overflow: hidden;
}
.blob {
  position: absolute;
  border-radius: 50%;
  opacity: 0.28;
  animation: blobFloat 8s ease-in-out infinite;
}
.blob-1 {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle at 40% 40%, #818cf8 0%, #4f46e5 45%, transparent 72%);
  top: -100px;
  left: -100px;
}
.blob-2 {
  width: 300px;
  height: 300px;
  background: radial-gradient(circle at 40% 40%, #c4b5fd 0%, #7c3aed 45%, transparent 72%);
  bottom: -50px;
  right: -50px;
  animation-delay: 2s;
}
.blob-3 {
  width: 250px;
  height: 250px;
  background: radial-gradient(circle at 40% 40%, #38bdf8 0%, #0ea5e9 45%, transparent 72%);
  top: 50%;
  left: 70%;
  animation-delay: 4s;
}
@keyframes blobFloat {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(30px, -50px) scale(1.1);
  }
  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }
}

/* ===== 公告条 ===== */
.announce-bar {
  /* 一条居中的胶囊提示，不做整行色带：
     整行渐变会让页面顶部像被切了一刀，和下面的卡片式内容也不搭。
     宽度只让出左右各 16px——原先固定留 120px 给右上角头像，可未登录时
     根本没有头像，390px 视口下可视区被压到 171px，公告只能看到半句话。 */
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: fit-content;
  max-width: min(calc(100vw - 32px), 720px);
  margin: 14px auto 0;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid var(--border-light);
  background: var(--bg-surface);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
}
/* 已登录时右上角才有浮动头像（fixed，约 2.2rem 宽 + 1rem 边距），这一档才需要让位 */
.announce-bar--auth {
  max-width: min(calc(100vw - 104px), 720px);
}
.announce-bar__viewport {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-align: center;
}
/* 需要来回滚动时两端渐隐：否则超长文案会被容器齐边切断，看着像渲染坏了。
   左侧只收 6px——起点是 translateX(0)，渐隐太宽会让第一个字始终发虚。 */
.announce-bar__viewport--scrolling {
  -webkit-mask-image: linear-gradient(
    90deg,
    transparent 0,
    #000 6px,
    #000 calc(100% - 12px),
    transparent 100%
  );
  mask-image: linear-gradient(
    90deg,
    transparent 0,
    #000 6px,
    #000 calc(100% - 12px),
    transparent 100%
  );
}
.announce-bar__slide {
  display: inline-block;
  max-width: 100%;
}
.announce-bar__slide a {
  color: var(--primary);
  text-decoration: underline;
}
.announce-bar__text {
  display: inline-block;
  white-space: nowrap;
}
.announce-bar__text a {
  color: var(--primary);
  text-decoration: underline;
}
/* 超宽来回滚动（alternate 往返）；hover 暂停方便阅读/点链接 */
.announce-bar__text--scrolling {
  animation: announceBounce var(--announce-scroll-duration, 12s) ease-in-out infinite alternate;
  will-change: transform;
}
.announce-bar__viewport:hover .announce-bar__text--scrolling {
  animation-play-state: paused;
}
@keyframes announceBounce {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(var(--announce-scroll-distance, -100px));
  }
}
.announce-bar__close {
  flex-shrink: 0;
  background: none;
  border: none;
  font-size: 14px;
  color: var(--text-tertiary);
  cursor: pointer;
  padding: 0 4px;
  line-height: 1;
}
.announce-bar__close:hover {
  color: var(--text-secondary);
}

/* ===== 主内容 ===== */
.main {
  flex: 1;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
}

/* ===== 页脚 ===== */
.site-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 18px 16px 28px;
  font-size: 13px;
  color: var(--text-tertiary);
}
.site-footer__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.site-footer__note {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
  opacity: 0.85;
}
.footer-link {
  color: var(--text-secondary);
  text-decoration: none;
}
.footer-link:hover {
  color: var(--primary);
}
.footer-sep {
  opacity: 0.5;
}

/* ===== Toast ===== */
.toast {
  position: fixed;
  top: 80px;
  right: 24px;
  padding: 12px 20px;
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  box-shadow: var(--shadow-xl);
  border: 1px solid var(--border-light);
  font-weight: 500;
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: 8px;
}
.toast.info {
  color: var(--primary);
  border-left: 4px solid var(--primary);
}
.toast.success {
  color: var(--success);
  border-left: 4px solid var(--success);
}
.toast.error {
  color: var(--error);
  border-left: 4px solid var(--error);
}

@media (max-width: 900px) {
  .main {
    padding: 16px;
  }
  .toast {
    right: 16px;
    left: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .blob {
    animation: none;
  }
}
</style>
