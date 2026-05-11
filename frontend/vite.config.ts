import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return

          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'react'
          }

          if (
            id.includes('/react-router/') ||
            id.includes('/@reduxjs/') ||
            id.includes('/redux/') ||
            id.includes('/react-redux/') ||
            id.includes('/immer/') ||
            id.includes('/reselect/')
          ) {
            return 'framework'
          }

          if (id.includes('/axios/')) {
            return 'api'
          }

          return 'vendor'
        },
      },
    },
  },
})