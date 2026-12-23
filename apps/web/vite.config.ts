import { defineConfig } from 'vite'
const proxy = { '/api': 'http://127.0.0.1:3001' }
export default defineConfig({
  server: { host: '127.0.0.1', strictPort: true, proxy },
  preview: { proxy },
})
