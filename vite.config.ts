import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    // 允许局域网 / 自定义域名访问
    host: '0.0.0.0',

    // 前端开发端口
    port: 5175,//5174,

    // 启动时如果端口被占用，不自动换端口，直接报错，方便排查
    strictPort: true,

    // 允许访问的主机
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'www.jiuzhoubiaoxun.com',
      'jiuzhoubiaoxun.com',
      'www.jiuzhoubiaoxun.com',
      'ng1287zb47192.vicp.fun',
      'mabintfcom.gnway.cc',
    ],

    // 代理后端接口到 Node 服务
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      // 代理上传文件（广告图片等）到 Node 服务，保证 <img src="/uploads/xxx"> 正常显示
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },

  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'www.jiuzhoubiaoxun.com',
      'jiuzhoubiaoxun.com',
      'www.duijie.com',
      'duijie.com',
      'ng1287zb47192.vicp.fun',
      'mabintfcom.gnway.cc',
    ],
    // 生产预览同样反代后端，保证公网穿透时 API 可用
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})