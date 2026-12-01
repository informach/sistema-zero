import { defineConfig } from '@playwright/test'
import runtime from './playwright.python-runtime.config'

const server = runtime.webServer
if (!server || Array.isArray(server)) throw Error('A prova precisa de um servidor isolado.')

export default defineConfig({
  ...runtime,
  testMatch: [
    'pinta-project-regional-js.spec.ts',
    'python-pinta-regional.spec.ts',
    'python-pinta-2d-browser.spec.ts',
  ],
  timeout: 60_000,
  retries: 0,
  projects: [{ name: 'chromium', use: { channel: 'chromium' } }],
  webServer: {
    ...server,
    env: {
      ...server.env,
      PYTHON_PROBE_EDITOR: '1',
      PYTHON_PROBE_PINTA_SCENES: '1',
      PYTHON_PROBE_PINTA_MATERIALS: '1',
    },
  },
})
