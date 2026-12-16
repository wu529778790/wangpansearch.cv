import { createApp } from "vue";
import App from "./App.vue";
import "./styles/global.css";
import "./styles/dark-mode.css";
// 品牌覆盖层必须最后引入：用同名 CSS 变量覆盖 global/dark-mode 里的主色
import "./styles/brand.css";
import { initAnonSdk } from "./api/auth";
import { API_BASE } from "./config";
import { SITE } from "./config/site";

// 启动即初始化匿名票据 SDK（只走静默模式预签匿名票，不做登录）
initAnonSdk();

// canonical / JSON-LD / 站点标题全部写在 index.html 里（静态、爬虫可读），
// 运行时不再改动——这里只挂载应用。
createApp(App).mount("#app");

console.info(`[${SITE.name}] 已启动，接口地址：${API_BASE}`);
