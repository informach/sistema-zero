import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import { createEmptyProject } from '../src/core/project'
import { buildClassicFileMap, type ExportFileMap } from '../src/export/fileMap'
import { defaultMinifiers } from '../src/export/minify'
import { multiplayerExportFor } from '../src/export/multiplayerExportFiles'

/**
 * MP-50 no navegador de verdade: a cópia exportada (minificada) de um jogo com Multiplayer, aberta
 * numa origem HTTPS de outra pessoa, num arquivo local e num quadro sem permissão de pop-up. Ela
 * não abre rede nenhuma fora da própria origem, nem socket; o aviso fica fora do jogo; o botão abre
 * só o player oficial, e a janela aberta não alcança a cópia.
 */
test.use({ serviceWorkers: 'block' })

const PLAY_ID = '0b9a2f4e-1c3d-4e5f-8a7b-6c5d4e3f2a1b'
const OFFICIAL = 'https://kids.sistemazero.com.br'
const PLAYER = `${OFFICIAL}/jogar/${PLAY_ID}`
const COPY = 'https://jogo-de-alguem.test'

async function exportedFiles(): Promise<ExportFileMap> {
  const project = {
    ...createEmptyProject('export-multiplayer', 'Corrida dos criadores'),
    files: {
      'index.html':
        '<!doctype html><html><head><title>Corrida</title></head><body><canvas></canvas><script src="script.js"></script></body></html>',
      'style.css': '',
      'script.js': "mp.rules.configure({ mode: 'cooperative' });\nwindow.__depois = true;\n",
    },
    installedExtensions: [
      { id: 'game-2d', version: '2.1.0', installedAt: 0 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ],
  }
  const multiplayer = await multiplayerExportFor(project as never, {
    platformOrigin: OFFICIAL,
    playId: PLAY_ID,
  })
  const { files } = await buildClassicFileMap(
    project,
    await defaultMinifiers(),
    multiplayer ? { multiplayer } : {},
  )
  return files
}

const TYPES: Record<string, string> = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml',
  txt: 'text/plain',
}

function watch(page: Page, origin: string) {
  const foreign: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith(origin) && !url.startsWith('data:')) foreign.push(url)
  })
  page.on('websocket', (socket) => foreign.push(`websocket ${socket.url()}`))
  return foreign
}

test('origem HTTPS de outra pessoa: sem rede, aviso fora do jogo e só o player oficial', async ({
  context,
  page,
}) => {
  const files = await exportedFiles()
  // Os erros que a própria página viu (o `pageerror` do WebKit chega depois do aviso).
  await page.addInitScript(() => {
    const seen: string[] = []
    Object.defineProperty(window, '__erros', { value: seen })
    window.addEventListener('error', (event) => seen.push(String(event.error?.name)))
  })
  await context.route(`${COPY}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    const body = files[`public/${path}`]
    if (body === undefined) return route.fulfill({ status: 404, body: path })
    await route.fulfill({
      contentType: TYPES[path.split('.').pop() ?? ''] ?? 'application/octet-stream',
      body: typeof body === 'string' ? body : Buffer.from(body),
    })
  })
  // O player oficial do outro lado, com a COOP dos apps da plataforma.
  await context.route(`${OFFICIAL}/**`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: { 'Cross-Origin-Opener-Policy': 'same-origin' },
      body: '<!doctype html><title>Player oficial</title><p>player</p>',
    }),
  )
  const foreign = watch(page, COPY)
  await page.goto(`${COPY}/index.html`)
  const notice = page.getByRole('region', { name: 'Jogo para jogar junto' })
  await expect(notice).toBeVisible()
  // O código do aluno parou na primeira chamada mp.* com o aviso.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __erros: string[] }).__erros))
    .toContain('MultiplayerUnavailable')
  expect(await page.evaluate(() => (window as { __depois?: boolean }).__depois)).toBeUndefined()
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    notice.getByRole('button', { name: 'Abrir no Sistema Zero' }).click(),
  ])
  await popup.waitForLoadState()
  expect(popup.url()).toBe(PLAYER)
  expect(await popup.evaluate(() => window.opener === null)).toBe(true)
  await notice.getByRole('button', { name: 'Fechar aviso' }).click()
  await expect(notice).toBeHidden()
  expect(foreign).toEqual([])
})

test('quadro sem pop-up: o endereço aparece para abrir à mão, sem rede', async ({
  context,
  page,
}) => {
  const files = await exportedFiles()
  // A página de quem embute a cópia num quadro sem `allow-popups` (na mesma origem: o Firefox do
  // ensaio isola quadros de outro site num processo que o `route` não alcança).
  const portal = `<!doctype html><title>Portal</title><iframe sandbox="allow-scripts allow-same-origin" src="${COPY}/index.html" style="width:800px;height:600px"></iframe>`
  await context.route(`${COPY}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    if (path === 'portal.html') return route.fulfill({ contentType: 'text/html', body: portal })
    const body = files[`public/${path}`]
    if (body === undefined) return route.fulfill({ status: 404, body: path })
    await route.fulfill({
      contentType: TYPES[path.split('.').pop() ?? ''] ?? 'application/octet-stream',
      body: typeof body === 'string' ? body : Buffer.from(body),
    })
  })
  const foreign = watch(page, COPY)
  await page.goto(`${COPY}/portal.html`)
  const frame = page.frameLocator('iframe')
  const notice = frame.getByRole('region', { name: 'Jogo para jogar junto' })
  await expect(notice).toBeVisible()
  await notice.getByRole('button', { name: 'Abrir no Sistema Zero' }).click()
  const link = notice.getByRole('link', { name: PLAYER })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', PLAYER)
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  expect(context.pages()).toHaveLength(1)
  expect(foreign).toEqual([])
})

test('arquivo local: o aviso aparece e nada sai da máquina', async ({ page }) => {
  const files = await exportedFiles()
  const folder = await mkdtemp(join(tmpdir(), 'sz-copia-multiplayer-'))
  try {
    for (const [path, body] of Object.entries(files)) {
      if (!path.startsWith('public/')) continue
      const target = join(folder, path.slice('public/'.length))
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, typeof body === 'string' ? body : Buffer.from(body))
    }
    const foreign: string[] = []
    page.on('request', (request) => {
      if (!request.url().startsWith('file:') && !request.url().startsWith('data:'))
        foreign.push(request.url())
    })
    page.on('websocket', (socket) => foreign.push(socket.url()))
    await page.goto(pathToFileURL(join(folder, 'index.html')).href)
    await expect(page.getByRole('region', { name: 'Jogo para jogar junto' })).toBeVisible()
    expect(foreign).toEqual([])
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
