import { defineConfig, devices } from '@playwright/test'
import { resolve } from 'node:path'
import canonical from '../../playwright.config'

export default defineConfig({
  ...canonical,
  testDir: resolve(import.meta.dir, '..'),
  testMatch: 'multiplayer-editor-four.spec.ts',
  retries: 0,
  workers: 1,
  outputDir: resolve(import.meta.dir, '../../../../.cache/multiplayer-webkit-restart-profile'),
  projects: [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }],
  webServer: undefined,
  use: { ...canonical.use, trace: 'retain-on-failure' },
})
