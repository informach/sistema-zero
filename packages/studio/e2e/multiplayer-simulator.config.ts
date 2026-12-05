import { defineConfig, devices } from '@playwright/test'

// Painel do simulador local da MP-32, com o kernel WASM real (precisa do artefato em
// .cache/multiplayer-sim, conferido pelo spec).
export default defineConfig({
  testDir: '.',
  testMatch: 'multiplayer-simulator.spec.ts',
  workers: 1,
  outputDir: '../.cache/multiplayer-simulator-browser',
  reporter: 'list',
  use: {
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
