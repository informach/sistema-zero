import { defineConfig, devices } from '@playwright/test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import canonical from '../../playwright.config'

const directory = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  ...canonical,
  testDir: resolve(directory, '..'),
  testMatch: 'multiplayer-editor-four.spec.ts',
  retries: 0,
  workers: 1,
  outputDir: resolve(directory, '../../../../.cache/multiplayer-webkit-restart-profile'),
  projects: [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }],
  webServer: undefined,
  use: { ...canonical.use, trace: 'retain-on-failure' },
})
