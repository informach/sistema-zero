import { defineConfig, devices } from '@playwright/test'

// Harness de adaptadores da MP-33 com o Jogo 2D real, a sala local e o kernel WASM real (precisa
// do artefato em .cache/multiplayer-sim, conferido pelo spec). Firefox e WebKit ficam para a
// integração.
export default defineConfig({
  testDir: '.',
  testMatch: 'multiplayer-adapter-game2d.spec.ts',
  workers: 1,
  outputDir: '../.cache/multiplayer-adapter-game2d-browser',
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
