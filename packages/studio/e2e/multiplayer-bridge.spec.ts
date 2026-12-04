import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import {
  buildClassicShellPage,
  CLASSIC_SHELL_PATH,
  classicShellHeaders,
} from '@sistemazero/core/studio/classic-shell'
import { build, type PreviewServer, preview } from 'vite'

const repository = fileURLToPath(new URL('../../../', import.meta.url))
const fixture = fileURLToPath(new URL('./fixtures/multiplayer-bridge', import.meta.url))
let root: string, server: PreviewServer, url: string
let shellServer: Server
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
  shellServer = createServer((request, response) => {
    if (request.url !== CLASSIC_SHELL_PATH) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, classicShellHeaders([url])).end(buildClassicShellPage([url]))
  })
  await new Promise<void>((resolve, reject) => {
    shellServer.once('error', reject)
    shellServer.listen(0, 'localhost', () => resolve())
  })
  const shellAddress = shellServer.address()
  if (!shellAddress || typeof shellAddress === 'string') throw new Error('Casca não abriu')
  await writeFile(
    join(root, 'shell.json'),
    JSON.stringify({ url: `http://localhost:${shellAddress.port}${CLASSIC_SHELL_PATH}` }),
  )
})
test.afterAll(async () => {
  try {
    if (shellServer)
      await new Promise<void>((resolve, reject) =>
        shellServer.close((error) => (error ? reject(error) : resolve())),
      )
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
    shell?: boolean
    preparedSdk?: boolean
    poisonPortMethods?: boolean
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

/** Juggler reports empty nested frames with Firefox site isolation enabled. Observe the real
 * composited pixels and the actual port's host counters, including in the other browsers. */
async function executionPixels(page: Page, shell: boolean, columns = 3): Promise<number[][]> {
  const box = await page
    .locator(shell ? 'iframe[title="Casca da prévia"]' : 'iframe[title="Jogador 1"]')
    .boundingBox()
  if (!box) return []
  const width = columns * 32
  const png = await page.screenshot({ clip: { x: box.x, y: box.y + 16, width, height: 1 } })
  return page.evaluate(
    async ({ data, columns, width }) => {
      const image = new Image()
      image.src = data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Sem leitor dos pixels')
      context.drawImage(image, 0, 0)
      const ratio = image.width / width
      return Array.from({ length: columns }, (_, i) => 16 + i * 32).map((x) =>
        Array.from(context.getImageData(Math.floor(x * ratio), 0, 1, 1).data).slice(0, 3),
      )
    },
    { data: `data:image/png;base64,${png.toString('base64')}`, columns, width },
  )
}
const shellPixels = (page: Page) => executionPixels(page, true)
const CONFIRMED_PIXELS = [
  [0, 128, 0],
  [0, 116, 253],
  [138, 90, 225],
]

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus && !page.isClosed())
    console.info('Multiplayer bridge diagnostic:', JSON.stringify(await proof(page)))
})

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

test('a casca canônica de outro site entrega a porta só ao quadro opaco interno', async ({
  page,
}) => {
  await start(page)
  expect(await open(page, { shell: true })).toBe(true)
  await expect.poll(() => shellPixels(page)).toEqual(CONFIRMED_PIXELS)
  await expect.poll(() => proof(page)).toMatchObject({ state: 'ready', inputs: 1, actions: 1 })
  await close(page)
  await expect
    .poll(() => proof(page))
    .toMatchObject({ state: 'closed', leaves: 1, closed: 1, frames: 0 })
})

test('cem trocas pela casca revogam cada porta antiga sem manter quadros', async ({ page }) => {
  test.setTimeout(180_000)
  await start(page)
  for (let cycle = 0; cycle < 100; cycle++) {
    expect(await open(page, { shell: true })).toBe(true)
    await expect.poll(() => proof(page)).toMatchObject({ inputs: cycle + 1, actions: cycle + 1 })
    await expect.poll(() => shellPixels(page)).toEqual(CONFIRMED_PIXELS)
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

test('navegar o quadro interno encerra a capacidade antes de outro jogo', async ({ page }) => {
  await start(page)
  expect(await open(page, { shell: true })).toBe(true)
  await page.evaluate(() => window.__mp21Probe?.navigateChild())
  await expect.poll(() => proof(page)).toMatchObject({ state: 'failed', leaves: 1, closed: 1 })
  await close(page)
})

test('casca antiga sem a versão do canal é recusada sem fallback', async ({ page }) => {
  await page.route(`**${CLASSIC_SHELL_PATH}`, async (route) => {
    const response = await route.fetch()
    const original = await response.text()
    const body = original.replace('multiplayer: { version: 1 }', 'legacy: true')
    expect(body).not.toBe(original)
    await route.fulfill({ response, body })
  })
  await start(page)
  expect(await open(page, { shell: true })).toBe(false)
  expect(await proof(page)).toMatchObject({ state: 'failed', inputs: 0, actions: 0, leaves: 0 })
  await close(page)
  expect(await proof(page)).toMatchObject({ state: 'closed', frames: 0 })
})

test('um irmão com nonce e sequência conhecidos não atravessa a casca', async ({ page }) => {
  await start(page)
  const waiting = open(page, { shell: true, wrongParent: true })
  await expect.poll(async () => (await proof(page))?.trace).toContain('probe:hello')
  await page.evaluate(() => window.__mp21Probe?.attack())
  expect(await proof(page)).toMatchObject({ state: 'opening', inputs: 0, actions: 0, attacks: 1 })
  await expect.poll(async () => (await shellPixels(page))[1]).toEqual([0, 116, 253])
  await close(page)
  expect(await waiting).toBe(false)
})

test('pela casca, o código não captura a porta com objetos globais ou eventos fabricados', async ({
  page,
}) => {
  await start(page)
  expect(await open(page, { shell: true, poisonGlobals: true, spoofEvents: true })).toBe(true)
  await expect.poll(() => shellPixels(page)).toEqual(CONFIRMED_PIXELS)
  expect(await proof(page)).toMatchObject({ inputs: 1, actions: 1 })
  await close(page)
})

for (const shell of [false, true]) {
  test(`SDK preparado antes do próximo script autoral, ${shell ? 'pela casca' : 'no quadro direto'}`, async ({
    page,
  }) => {
    await start(page)
    expect(await open(page, { shell, preparedSdk: true })).toBe(true)
    // Native pixels also cover Firefox's isolated cross-site child, which its DOM inspector
    // cannot read reliably. The three additional pixels are drawn only by actual SDK queries,
    // a refused early request and the author start callback, never by a parent-provided result.
    await expect
      .poll(() => executionPixels(page, shell, 6))
      .toEqual([...CONFIRMED_PIXELS, [0, 128, 0], [0, 128, 0], [0, 128, 0]])
    // Only the actual fixture action sent after connection reached the host.
    await expect.poll(() => proof(page)).toMatchObject({ inputs: 1, actions: 1 })
    await close(page)
    expect(await proof(page)).toMatchObject({ frames: 0, closed: 1 })
  })
}

for (const shell of [false, true]) {
  test(`protótipos alterados depois do bootstrap não capturam a capacidade, ${shell ? 'pela casca' : 'no quadro direto'}`, async ({
    page,
  }) => {
    await start(page)
    expect(await open(page, { shell, preparedSdk: true, poisonPortMethods: true })).toBe(true)
    await expect
      .poll(() => executionPixels(page, shell, 6))
      .toEqual([...CONFIRMED_PIXELS, [0, 128, 0], [0, 128, 0], [0, 128, 0]])
    await expect.poll(() => proof(page)).toMatchObject({ inputs: 1, actions: 1 })
    await close(page)
  })
}
