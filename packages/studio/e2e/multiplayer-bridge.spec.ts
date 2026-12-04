import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

const repository = fileURLToPath(new URL('../../../', import.meta.url))
const fixture = fileURLToPath(new URL('./fixtures/multiplayer-bridge', import.meta.url))
let root: string, server: PreviewServer, url: string
test.beforeAll(async () => {
  test.setTimeout(180_000)
  const data = execFileSync('bun', ['--no-env-file', resolve(fixture, 'prepare.ts')], {
    cwd: repository,
    encoding: 'utf8',
    windowsHide: true,
  })
  root = await mkdtemp(join(tmpdir(), 'sz-mp-bridge-'))
  await build({
    configFile: false,
    root: fixture,
    logLevel: 'warn',
    build: { outDir: root, target: 'esnext', emptyOutDir: true },
  })
  await build({
    configFile: false,
    logLevel: 'warn',
    build: {
      outDir: join(root, 'child'),
      emptyOutDir: true,
      target: 'esnext',
      minify: false,
      lib: {
        entry: join(fixture, 'bootstrap.ts'),
        formats: ['iife'],
        name: 'MP21Probe',
        fileName: () => 'bootstrap.js',
      },
    },
  })
  await writeFile(join(root, 'bootstrap.js'), await readFile(join(root, 'child/bootstrap.js')))
  await writeFile(join(root, 'data.json'), data)
  server = await preview({
    configFile: false,
    root: fixture,
    build: { outDir: root },
    preview: { host: '127.0.0.1', port: 0, strictPort: false },
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Servidor da prova não abriu')
  url = `http://127.0.0.1:${address.port}`
})
test.afterAll(async () => {
  try {
    if (server)
      await new Promise<void>((resolve, reject) =>
        server.httpServer.close((error) => (error ? reject(error) : resolve())),
      )
  } finally {
    if (
      root &&
      dirname(resolve(root)) === resolve(tmpdir()) &&
      basename(root).startsWith('sz-mp-bridge-')
    )
      await rm(root, { recursive: true })
  }
})
async function start(page: Page) {
  await page.goto(url)
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
}
async function open(
  page: Page,
  options: {
    wrongNonce?: boolean
    wrongParent?: boolean
    poisonGlobals?: boolean
    spoofEvents?: boolean
  } = {},
) {
  return page.evaluate((input) => {
    if (!window.__mp21Probe) throw new Error('Prova não iniciou')
    return window.__mp21Probe.open(input)
  }, options)
}
async function proof(page: Page) {
  return page.evaluate(() => window.__mp21Probe?.proof())
}
async function close(page: Page) {
  await page.evaluate(() => window.__mp21Probe?.close())
}

test('a janela opaca recebe só a própria projeção e o programa não captura a porta', async ({
  page,
}) => {
  await start(page)
  expect(await open(page)).toBe(true)
  const frame = page.frameLocator('iframe[title="Jogador 1"]')
  await expect(frame.locator('body')).toHaveAttribute('data-forwarded', 'true')
  await expect(frame.locator('#state')).toContainText('"owners":[1]')
  await expect(frame.locator('#stolen')).toHaveText('0')
  await expect
    .poll(() => proof(page))
    .toMatchObject({ state: 'ready', inputs: 1, actions: 1, leaves: 0 })
  await close(page)
  await expect
    .poll(() => proof(page))
    .toMatchObject({ state: 'closed', leaves: 1, closed: 1, frames: 0 })
})

test('mesma origem null e nonce conhecido de um iframe irmão não bastam', async ({ page }) => {
  await start(page)
  const waiting = open(page, { wrongParent: true })
  const frame = page.frameLocator('iframe[title="Jogador 1"]')
  await expect(frame.locator('body')).toHaveAttribute('data-hello', 'true')
  await page.evaluate(() => window.__mp21Probe?.attack())
  await expect(frame.locator('#stolen')).toHaveText('0')
  expect(await proof(page)).toMatchObject({ state: 'opening', inputs: 0, actions: 0, attacks: 1 })
  await close(page)
  expect(await waiting).toBe(false)
})

test('nonce de outra execução não abre a porta e o cancelamento libera o handshake', async ({
  page,
}) => {
  await start(page)
  const waiting = open(page, { wrongNonce: true })
  const frame = page.frameLocator('iframe[title="Jogador 1"]')
  await expect(frame.locator('body')).toHaveAttribute('data-hello', 'true')
  await expect(frame.locator('#stolen')).toHaveText('0')
  await close(page)
  expect(await waiting).toBe(false)
  expect(await proof(page)).toMatchObject({ state: 'closed', inputs: 0, actions: 0, frames: 0 })
})

test('cem trocas encerram as capacidades antigas e mantêm uma tela por execução', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await start(page)
  for (let cycle = 0; cycle < 100; cycle++) {
    expect(await open(page)).toBe(true)
    await expect(page.frameLocator('iframe[title="Jogador 1"]').locator('body')).toHaveAttribute(
      'data-forwarded',
      'true',
    )
    expect((await proof(page))?.frames).toBe(1)
  }
  await close(page)
  expect(await page.evaluate(() => window.__mp21Probe?.tryOldState())).toBe(false)
  expect(await proof(page)).toMatchObject({
    state: 'closed',
    inputs: 100,
    actions: 100,
    leaves: 100,
    closed: 100,
    frames: 0,
  })
})

test('nomes globais do programa não substituem os objetos nativos capturados', async ({ page }) => {
  await start(page)
  expect(await open(page, { poisonGlobals: true })).toBe(true)
  const frame = page.frameLocator('iframe[title="Jogador 1"]')
  await expect(frame.locator('body')).toHaveAttribute('data-forwarded', 'true')
  await expect(frame.locator('#stolen')).toHaveText('0')
  expect(await proof(page)).toMatchObject({ inputs: 1, actions: 1 })
  await close(page)
})

test('eventos sintéticos com source e origem fabricados não entregam uma porta', async ({
  page,
}) => {
  await start(page)
  expect(await open(page, { spoofEvents: true })).toBe(true)
  const frame = page.frameLocator('iframe[title="Jogador 1"]')
  await expect(frame.locator('body')).toHaveAttribute('data-forwarded', 'true')
  await expect(frame.locator('#stolen')).toHaveText('0')
  expect(await proof(page)).toMatchObject({ inputs: 1, actions: 1 })
  await close(page)
})
