import { expect, type Frame, test } from '@playwright/test'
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
  // Only the hostile script calls this binding. Keep the signal in the test
  // process so the blocked renderer need not flush its console or heartbeat.
  const events = new Map<Frame, string[]>()
  await page.exposeBinding('__szStartup', ({ frame }, event: string) => {
    const seen = events.get(frame) ?? []
    seen.push(event)
    events.set(frame, seen)
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Servidor indisponível')
  await page.goto(`http://127.0.0.1:${address.port}/?startup=1&noTutor=1`, {
    waitUntil: 'domcontentloaded',
  })
  await expect(page.getByText('O jogo parece travado', { exact: true })).toBeVisible({
    timeout: 15_000,
  })
  const blockedFrame = await page.locator('iframe[title="Pré-visualização"]').elementHandle()
  const child = await blockedFrame.contentFrame()
  if (!child) throw new Error('Prévia sem documento')
  expect(events.get(child)).toEqual(['startup-first-run'])
  await parar(page).click()
  await expect.poll(() => blockedFrame.evaluate((node) => node.isConnected)).toBe(false)
  const buffers = await inspectWorkspaceBuffers(page)
  expect(buffers).toContain('startup-first-run')
  expect(buffers).toContain('function gastar')
  await replaceBridgeScript(page, CONSERTADO)
  await rodar(page).click()
  await expect.poll(() => previewPixel(page), { timeout: 15000 }).toEqual([0, 128, 0])
})
