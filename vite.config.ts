import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/**
 * 静态前台构建配置
 *
 * 与上游版本的关键差异：`base` 从 "./" 改为 "/"。
 * 原因：构建期会生成多层静态页（/guide/xxx/index.html），相对路径的资源在
 * 子目录下会解析成 /guide/xxx/assets/app.js → 404。本站固定部署在域名根目录，
 * 用绝对路径更稳（代价是不支持 GitHub Pages 那种 /repo/ 子路径部署）。
 *
 * 产物仍保持「固定文件名 + 单包」，便于直接覆盖发布与 CDN 缓存。
 */
export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // site-navbar 是外部脚本注册的原生 Web Component
          // （含站点导航与头像登录），提示 Vue 按自定义元素处理，
          // 否则会被当成未解析组件、渲染不出来
          isCustomElement: (tag: string) => tag === "site-navbar",
        },
      },
    }),
  ],
  base: "/",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    target: "es2020",
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
        // 静态托管没有路由 rewrite，禁止代码分割成多入口
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 4001,
  },
});
