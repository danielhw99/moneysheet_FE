import { defineConfig, devices } from '@playwright/test'
const browserEndpoint=process.env.MONEYSHEET_PLAYWRIGHT_WS_ENDPOINT
export default defineConfig({
 testDir: './tests/browser', testMatch: '**/*.spec.ts', fullyParallel: true,
 forbidOnly: !!process.env.CI, retries: process.env.CI ? 1 : 0, workers: browserEndpoint ? 1 : 2,
 timeout: browserEndpoint ? 120000 : 20000, globalTimeout: browserEndpoint ? 900000 : process.env.CI ? 600000 : 180000,
 reporter: [['list'], ['html', { open: 'never' }]],
 use: { baseURL: 'http://127.0.0.1:18444', trace: 'retain-on-failure', screenshot: 'only-on-failure', serviceWorkers: 'block', ...(browserEndpoint?{connectOptions:{wsEndpoint:browserEndpoint,exposeNetwork:'<loopback>'}}:{}) },
 projects: [
  { name: 'mobile-webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  { name: 'mobile-chromium', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
 ],
 webServer: {
  command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 18444 --strictPort',
  url: 'http://127.0.0.1:18444', reuseExistingServer: false, timeout: 60000,
 },
})
