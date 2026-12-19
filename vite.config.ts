import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 相对路径让同一份 dist 可以部署在 GitHub Pages 的任意仓库子路径下。
  base: './',
  // 不额外引入 @vitejs/plugin-react：esbuild 使用自动 JSX 运行时即可完成构建。
  esbuild: {
    jsx: 'automatic',
  },
  server: {
    watch: {
      // 本地验收脚本、npm 缓存与调研目录不参与热更新，避免浏览器临时文件触发 EBUSY。
      ignored: ['**/.tmp/**', '**/.npm-cache/**', '**/.research/**'],
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
