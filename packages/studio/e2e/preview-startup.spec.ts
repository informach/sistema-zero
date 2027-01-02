import { expect, test } from '@playwright/test'
import type { PreviewServer } from 'vite'
import { CONSERTADO, parar, previewPixel, replaceBridgeScript, rodar } from './helpers/previewShell'
import { startWorkspaceFixture, stopWorkspaceFixture } from './helpers/workspaceFixture'
import { inspectWorkspaceBuffers } from './proWorkspaceInspection'

// The child deliberately blocks before load. DOM snapshot instrumentation can
// wait behind that work; retain API/source/network tracing for this control.
test.use({
  channel: 'chromium',
  permissions: ['clipboard-read', 'clipboard-write'],
  trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false, sources: true },
})
let server: PreviewServer
test.beforeAll(async () => {
  test.setTimeout(180_000)
  server = await startWorkspaceFixture()
})
test.afterAll(async () => {
  await stopWorkspaceFixture(server)
})

test('stops native work in the first startup before load and preserves the editor source', async ({
  page,
}) => {
  test.setTimeout(90_000)
  // A busy renderer can delay either DevTools console events or postMessage.
  // Require a sign of execution AND the editor's stall warning before load.
  let started = false
  page.on('console', (message) => {
    if (message.text() === 'startup-first-run') started = true
  })
  await page.addInitScript(() => {
    if (window !== window.top) return
    window.addEventListener('message', (event) => {
      if (event.data?.source !== 'sz-preview' || event.data.kind !== 'heartbeat') return
      const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Pré-visualização"]')
      if (!frame || event.source !== frame.contentWindow || frame.dataset.heartbeat) return
      frame.dataset.heartbeat = 'received'
      // Ignore the initial blank document that precedes the game.
      frame.addEventListener('load', () => {
        frame.dataset.heartbeat = 'loaded'
      })
    })
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Servidor indisponível')
  await page.goto(`http://127.0.0.1:${address.port}/?startup=1&noTutor=1`, {
    waitUntil: 'domcontentloaded',
  })
  const blockedFrame = await page.locator('iframe[title="Pré-visualização"]').elementHandle({
    timeout: 15_000,
  })
  await expect(page.getByText('O jogo parece travado', { exact: true })).toBeVisible({
    timeout: 15_000,
  })
  const heartbeat = await blockedFrame.getAttribute('data-heartbeat')
  expect(started || heartbeat === 'received').toBe(true)
  expect(heartbeat).not.toBe('loaded')
  await parar(page).click()
  await expect.poll(() => blockedFrame.evaluate((node) => node.isConnected)).toBe(false)
  const buffers = await inspectWorkspaceBuffers(page)
  expect(buffers).toContain('startup-first-run')
  expect(buffers).toContain('function gastar')
  await replaceBridgeScript(page, CONSERTADO)
  await rodar(page).click()
  await expect.poll(() => previewPixel(page), { timeout: 15000 }).toEqual([0, 128, 0])
})
