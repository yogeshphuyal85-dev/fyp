import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  use: { channel: process.env.BROWSER_CHANNEL || 'msedge', baseURL: 'http://localhost:5194' },
  webServer: {
    command: 'npm run dev -- --port 5194 --bypass-lock',
    url: 'http://localhost:5194',
    env: { VITE_API_URL: 'http://localhost:5195/api' },
  },
})
