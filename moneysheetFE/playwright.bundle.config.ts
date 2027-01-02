import { defineConfig, devices } from '@playwright/test'

// Run against production assets so assertions cover real dynamic chunks, not Vite source modules.
export default defineConfig({
 testDir:'./tests/bundle', timeout:30000, workers:1,
 use:{baseURL:'http://127.0.0.1:18447',serviceWorkers:'block'},
 projects:[
  {name:'desktop-chromium',use:{viewport:{width:1440,height:1000},browserName:'chromium'}},
  {name:'mobile-chromium',use:{...devices['Pixel 7'],browserName:'chromium'}},
 ],
 webServer:{command:'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 18447 --strictPort',url:'http://127.0.0.1:18447',reuseExistingServer:false},
})
