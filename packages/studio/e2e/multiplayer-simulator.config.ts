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
    ...devices['Desktop Chrome'],
    // Chromium completo (headless novo): mede a memória da página e dos Workers.
    channel: 'chromium',
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
  },
})
