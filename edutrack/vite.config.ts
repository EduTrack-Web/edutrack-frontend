import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

/** Ghi commit đang phục vụ vào /version.json để kiểm tra sau khi triển khai hoặc rollback. */
const versionFile = (): Plugin => ({
  name: 'edutrack-version-file',
  apply: 'build',
  generateBundle() {
    const commitSha = process.env.RENDER_GIT_COMMIT || process.env.GITHUB_SHA || null
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commitSha }) })
  },
})

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    versionFile(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('@tiptap')) return 'vendor-tiptap'
          if (id.includes('socket.io-client') || id.includes('engine.io-client')) return 'vendor-socket'
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/react-router')) return 'vendor-react'
        },
      },
    },
  },
})
