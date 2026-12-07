import { defineConfig, devices } from '@playwright/test'
import lab from './playwright.python-multiplayer-lab.config'

const viewport = { width: 1280, height: 1800 }
export default defineConfig({
  ...lab,
  testMatch: 'qa-python-control.spec.ts',
  outputDir: '../../.cache/python-multiplayer-lab-browser',
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium', viewport } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport, launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } } } },
  ],
})
