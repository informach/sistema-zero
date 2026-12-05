import { defineConfig, devices } from '@playwright/test'

// Ponte e adaptador do Jogo 2D Avançado (MP-35) com o runtime real, a sala local e o kernel WASM
// real (precisa do artefato em .cache/multiplayer-sim, conferido pelo spec), nos três navegadores.
export default defineConfig({
  testDir: '.',
  testMatch: 'multiplayer-adapter-game2d-advanced.spec.ts',
  workers: 1,
  outputDir: '../.cache/multiplayer-adapter-game2d-advanced-browser',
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
