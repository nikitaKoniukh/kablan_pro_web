import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const previewUi = process.env.UI_PREVIEW === '1'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: previewUi
      ? [
          {
            find: /^(?:\.\.?\/)+state\/store(?:\.tsx)?$/,
            replacement: fileURLToPath(new URL('./src/preview/store.tsx', import.meta.url)),
          },
          {
            find: /^(?:\.\.?\/)+data\/repo(?:\.ts)?$/,
            replacement: fileURLToPath(new URL('./src/preview/repo.ts', import.meta.url)),
          },
        ]
      : [],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
