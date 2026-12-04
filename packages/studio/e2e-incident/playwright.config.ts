import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch:'incident.spec.ts', workers:1, retries:0, timeout:90000, reporter:'list', outputDir:'../.cache/incident-results', use:{baseURL:'http://127.0.0.1:5299',trace:'retain-on-failure',viewport:{width:1400,height:1000}},webServer:{command:'bun serve.ts',url:'http://127.0.0.1:5299',timeout:180000,reuseExistingServer:false} })

