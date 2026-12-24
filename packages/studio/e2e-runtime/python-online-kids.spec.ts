import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'
import { enterSchoolTablet, type SchoolTabletPupil } from '../e2e/fixtures/school-tablet-entry'
import { PYTHON_PGZERO_AUTHORING_COLORS } from './fixtures/multiplayer-python-authoring/program'

/**
 * O jogo Python da sala na página de quem entra (MP-45; `playwright.python-online-kids.config.ts`):
 * a pessoa da equipe abre a sala na bancada do laboratório (o painel de verdade) com o Turtle e com
 * o Pygame Zero; a criança (e, no Turtle, o convidado) entra pela página REAL do app Kids, com as
 * sessões emitidas pelo Auth, e joga o jogo Python DA SALA: o BFF lê o jogo pela borda, o Members
 * decide o ambiente `multiplayer-room` com a release de QA e o quadro Python roda no executor do
 * ensaio. A prova é de PIXELS: a peça de cada jogador tem a cor dele (`multiplayer-python-
 * authoring/program.ts`); a tela da criança mostra a peça dela e a de quem abriu, e o teclado da
 * criança move a peça dela na tela de quem abriu.
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5298'}`
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? '5413'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308')
const COLORS = PYTHON_PGZERO_AUTHORING_COLORS
let root: string, server: PreviewServer
let configuration: string, distribution: string
const skeletons = new Map<string, string>()
/** O console de cada tela, mostrado quando o caso falha. */
const logs: string[] = []

test.afterEach(({ browserName }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus)
    console.log(`[${browserName}] console das telas:\n${logs.slice(-80).join('\n')}`)
})

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    fetch(`${probe}/project/classic-turtleDrawing`),
    fetch(`${probe}/project/classic-pgzeroGame`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, turtle, pgzero] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  skeletons.set('turtle', turtle ?? '')
  skeletons.set('pgzero', pgzero ?? '')
  root = await mkdtemp(join(tmpdir(), 'sz-python-kids-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-lab', import.meta.url))
  await build({
    configFile,
    root: fixture,
    logLevel: 'warn',
    build: { outDir: root, emptyOutDir: true, target: 'esnext' },
  })
  // Os cabeçalhos do editor clássico, como na bancada do laboratório (`python-multiplayer-lab`).
  server = await preview({
    configFile,
    root: fixture,
    build: { outDir: root },
    preview: {
      host: '127.0.0.1',
      port: benchPort,
      strictPort: true,
      headers: { 'Cross-Origin-Embedder-Policy': 'unsafe-none' },
    },
  })
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-python-kids-')
  )
    await rm(root, { recursive: true, force: true })
})

function watch(page: Page, who: string): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return
    logs.push(`[${who}] ${message.text()}`)
  })
  page.on('pageerror', (error) => {
    errors.push(`[${who}] ${String(error)}`)
    logs.push(`[${who}] erro da página: ${String(error)}`)
  })
  // A recusa do ambiente Python da sala, com o código que o BFF devolveu.
  page.on('response', (response) => {
    if (!response.url().endsWith('/ambiente-python') || response.ok()) return
    void response
      .text()
      .then((body) => logs.push(`[${who}] ambiente-python ${response.status()}: ${body}`))
      .catch(() => undefined)
  })
  return errors
}

interface Person {
  readonly page: Page
  readonly errors: string[]
}

/**
 * A janela de quem entra pelo app Kids (HTTPS com o certificado de teste do ensaio). O Chromium
 * confia só nesse certificado, pela chave pública (`playwright.python-online-kids.config.ts`); o
 * WebKit não tem essa confiança e aceita o certificado de teste nesta janela.
 */
const kidsWindow = async (browser: Browser) =>
  (
    await browser.newContext(
      browser.browserType().name() === 'webkit' ? { ignoreHTTPSErrors: true } : {},
    )
  ).newPage()

/** A bancada do laboratório como a pessoa da equipe (uma conta do Auth no ensaio). */
async function openBench(browser: Browser, person: string, engine: Engine): Promise<Person> {
  const page = await (await browser.newContext()).newPage()
  const errors = watch(page, person)
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) =>
    route.fulfill(json(skeletons.get(engine.skeleton) ?? '')),
  )
  await page.goto(
    `http://127.0.0.1:${benchPort}/?mode=bridge${engine.query}&online=${encodeURIComponent(stack)}&pessoa=${person}`,
  )
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await expect(online(page)).toBeVisible()
  return { page, errors }
}

const online = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const status = (page: Page) => online(page).locator('[data-online-status]')

async function expectPhase(person: Person, phase: string, timeout = 60_000) {
  try {
    await expect(online(person.page)).toHaveAttribute('data-phase', phase, { timeout })
  } catch (error) {
    const shown = await status(person.page)
      .textContent()
      .catch(() => null)
    const detail = await online(person.page)
      .locator('details pre')
      .textContent({ timeout: 1_000 })
      .catch(() => null)
    throw new Error(
      `${String(error)}\nTela: ${shown ?? '(sem texto)'}\nDetalhe: ${detail ?? '(nenhum)'}\n${person.errors.slice(-12).join('\n')}`,
    )
  }
}

/** Uma rota do ensaio (a família de outra conta, emitida pelo Auth). */
async function ensaio<T>(path: string): Promise<T> {
  const response = await fetch(`${stack}${path}`, { method: 'POST' })
  const body = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${body}`)
  return JSON.parse(body) as T
}

async function guardianApproves(who: 'crianca' | 'convidado') {
  const { approved } = await ensaio<{ approved: number }>(
    `/ensaio/kids/responsavel/aprovar?quem=${who}`,
  )
  expect(approved).toBe(1)
}

async function hostApproves(host: Person, nickname: string) {
  const requests = online(host.page).locator('[data-online-requests]')
  await expect(requests).toContainText(nickname, { timeout: 30_000 })
  await expect(requests.getByRole('button', { name: 'Aprovar' })).toHaveCount(1)
  await requests.getByRole('button', { name: 'Aprovar' }).click()
  await expect(requests).not.toContainText(nickname, { timeout: 30_000 })
}

/**
 * A criança abre o convite sem estar na conta e entra pela entrada do app Kids, com o código de
 * acesso que o responsável gerou no Auth; pede, o responsável e quem abriu aprovam.
 */
async function childJoins(browser: Browser, host: Person, code: string) {
  const child = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca',
  )
  const page = await kidsWindow(browser)
  const errors = watch(page, 'criança')
  await page.goto(`${child.origin}/sala#${code}`)
  const invited = page.getByRole('heading', { name: 'Você recebeu um convite para jogar' })
  await expect(invited).toBeVisible({ timeout: 30_000 })
  await page.getByRole('link', { name: 'Entrar com a minha conta' }).click()
  await page.getByRole('link', { name: /Eu sou criador\(a\)/ }).click()
  await page.getByLabel('Código de acesso').fill(child.code)
  const enter = page.getByRole('button', { name: 'Entrar para criar' })
  await expect(enter).toBeEnabled({ timeout: 30_000 })
  await enter.click()
  await page.waitForURL(`${child.origin}/sala`, { timeout: 30_000 })
  const ask = page.getByRole('button', { name: 'Pedir para entrar' })
  await expect(ask).toBeEnabled({ timeout: 30_000 })
  await ask.click()
  await expect(page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await guardianApproves('crianca')
  await hostApproves(host, child.nickname)
  await page.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  return { page, errors, nickname: child.nickname }
}

/** O convidado entra com o código de entrada que o responsável gerou no Auth. */
async function guestJoins(browser: Browser, host: Person, code: string) {
  const guest = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/convidado',
  )
  const page = await kidsWindow(browser)
  const errors = watch(page, 'convidado')
  await page.goto(`${guest.origin}/convidado#${guest.code}`)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('heading', { name: `Oi, ${guest.nickname}!` })).toBeVisible({
    timeout: 30_000,
  })
  await page.getByLabel('Convite').fill(`${guest.origin}/sala#${code}`)
  await page.getByRole('button', { name: 'Pedir para entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await guardianApproves('convidado')
  await hostApproves(host, guest.nickname)
  await page.waitForURL(/\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  return { page, errors }
}

/** A tela Python do jogo da sala na página do app Kids. */
async function kidsScreen(page: Page): Promise<Frame> {
  const element = page.getByRole('region', { name: 'Jogo' }).locator('iframe[data-online-screen]')
  await expect(element).toHaveCount(1, { timeout: 120_000 })
  const frame = await (await element.elementHandle())?.contentFrame()
  if (!frame) throw new Error('A tela da sala não abriu.')
  return frame
}

/** O lugar de quem está na página da sala ("Você · Jogador N"). */
async function ownSlot(page: Page): Promise<number> {
  const label = page
    .getByRole('complementary', { name: 'Partida' })
    .locator('section', { has: page.getByRole('heading', { name: 'Você', exact: true }) })
    .locator('strong')
  await expect(label).toHaveText(/^Jogador \d$/, { timeout: 30_000 })
  return Number(((await label.textContent()) ?? '').replace('Jogador ', ''))
}

/**
 * Centro dos pixels da cor de um jogador em todos os canvas do quadro (a tela do Turtle e a camada
 * da partida do Pygame Zero), ou null. Uma pequena folga por canal cobre a conversão de cor do
 * navegador, nunca outra cor da tela.
 */
function centroid(frame: Frame, slot: number) {
  return frame.evaluate((rgb) => {
    let x = 0,
      y = 0,
      count = 0
    for (const canvas of document.querySelectorAll('canvas')) {
      const context = canvas.getContext('2d')
      if (!context || !canvas.width || !canvas.height) continue
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
      for (let index = 0; index < pixels.length; index += 4)
        if (
          Math.abs((pixels[index] ?? 0) - rgb[0]) <= 3 &&
          Math.abs((pixels[index + 1] ?? 0) - rgb[1]) <= 3 &&
          Math.abs((pixels[index + 2] ?? 0) - rgb[2]) <= 3 &&
          pixels[index + 3] === 255
        ) {
          const pixel = index / 4
          x += pixel % canvas.width
          y += Math.floor(pixel / canvas.width)
          count++
        }
    }
    return count > 8 ? { x: x / count, y: y / count } : null
  }, COLORS[slot]!)
}

interface Engine {
  readonly name: string
  readonly skeleton: string
  readonly query: string
  readonly host: string
  readonly guest: boolean
}
const ENGINES: readonly Engine[] = [
  { name: 'Turtle', skeleton: 'turtle', query: '', host: 'a', guest: true },
  { name: 'Pygame Zero', skeleton: 'pgzero', query: '&engine=pgzero', host: 'e', guest: false },
]

for (const engine of ENGINES)
  test(`a criança joga pelo app Kids a sala online do ${engine.name} aberta na bancada`, async ({
    browser,
  }, info) => {
    test.setTimeout(600_000)
    const host = await openBench(browser, engine.host, engine)
    // Quem abre guarda o projeto aberto na conta (o salvamento do editor), e a sala nasce dele.
    const project = await host.page.evaluate(() =>
      (globalThis as unknown as { labBench: { project(): unknown } }).labBench.project(),
    )
    const saved = await fetch(`${stack}/ensaio/guardar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pessoa: engine.host, project }),
    })
    expect(saved.status).toBe(200)
    await online(host.page).getByRole('button', { name: 'Abrir a sala online' }).click()
    await expectPhase(host, 'lobby', 120_000)
    await online(host.page).getByRole('button', { name: 'Gerar o convite' }).click()
    const invitation = online(host.page).locator('[data-online-invitation-code]')
    await expect(invitation).toHaveText(/^[A-Za-z0-9_-]{43}$/, { timeout: 30_000 })
    const code = ((await invitation.textContent()) ?? '').trim()

    const child = await childJoins(browser, host, code)
    const visitor = engine.guest ? await guestJoins(browser, host, code) : null
    const players = visitor ? 3 : 2
    await expect(status(host.page)).toContainText(`Na sala: ${players} de 4`, { timeout: 30_000 })

    for (const page of [child.page, ...(visitor ? [visitor.page] : [])]) {
      await expect(page.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
        `Na sala: ${players} de 4.`,
        { timeout: 30_000 },
      )
      await page.getByRole('button', { name: 'Estou pronto' }).click()
    }
    await online(host.page).getByRole('button', { name: 'Estou pronto' }).click()
    await expect(status(host.page)).toContainText(`Prontos: ${players}`, { timeout: 30_000 })
    await online(host.page).getByRole('button', { name: 'Começar a partida' }).click()
    await expectPhase(host, 'playing', 240_000)

    // A tela Python da criança é o jogo DA SALA: a peça de quem abriu e a dela aparecem.
    const slot = await ownSlot(child.page)
    const screen = await kidsScreen(child.page)
    await expect
      .poll(
        async () => [Boolean(await centroid(screen, 1)), Boolean(await centroid(screen, slot))],
        {
          timeout: 180_000,
        },
      )
      .toEqual([true, true])
    if (visitor) {
      const guestSlot = await ownSlot(visitor.page)
      const guestScreen = await kidsScreen(visitor.page)
      await expect
        .poll(async () => Boolean(await centroid(guestScreen, guestSlot)), { timeout: 180_000 })
        .toBe(true)
    }

    // O teclado da criança move a peça dela: o kernel do servidor confirma e a tela de QUEM ABRIU
    // mostra (no Turtle, a câmera de cada tela segue a própria tartaruga, como na bancada).
    const hostElement = online(host.page).locator('iframe[data-online-screen]')
    await expect(hostElement).toHaveCount(1, { timeout: 60_000 })
    const hostScreen = await (await hostElement.elementHandle())?.contentFrame()
    if (!hostScreen) throw new Error('A tela de quem abriu não abriu.')
    await expect
      .poll(async () => Boolean(await centroid(hostScreen, slot)), { timeout: 120_000 })
      .toBe(true)
    const start = (await centroid(hostScreen, slot))!
    await screen
      .locator('canvas')
      .first()
      .click({ position: { x: 5, y: 5 } })
    await child.page.keyboard.down('ArrowRight')
    try {
      await expect
        .poll(async () => (await centroid(hostScreen, slot))?.x ?? 0, { timeout: 30_000 })
        .toBeGreaterThan(start.x + 5)
    } finally {
      await child.page.keyboard.up('ArrowRight')
    }
    await info.attach(`${engine.skeleton}-kids-crianca`, {
      body: await child.page.screenshot(),
      contentType: 'image/png',
    })

    // Quem abriu encerra: a sala fecha na página do app Kids.
    await online(host.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(host, 'closed')
    for (const page of [child.page, ...(visitor ? [visitor.page] : [])])
      await expect(page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
        timeout: 30_000,
      })
    expect([...host.errors, ...child.errors, ...(visitor?.errors ?? [])]).toEqual([])
  })

/**
 * Multiplayer na escola com o Python de verdade: a autora (aluna do crachá) abre a sala da turma na
 * aba "Jogar com a turma" com o Turtle (a cópia selada do rascunho do bloco da aula, guardado pela
 * bancada como o Estúdio da aula guarda), e o colega da turma entra e joga pela página REAL do
 * tablet no app Kids. O ambiente Python da página do colega sai da rota da ESCOLA
 * (`/api/escola/salas/:id/ambiente-python`): o jogo lido pela borda com o crachá e o Members com a
 * release de QA. A prova é de pixels, como a da criança.
 */
test('o colega da turma joga pelo tablet a sala do Turtle aberta na aba "Jogar com a turma"', async ({
  browser,
}) => {
  test.setTimeout(600_000)
  const engine = ENGINES[0]!
  const autora = await ensaio<{ lessonId: string; blockId: string; nickname: string }>(
    '/ensaio/escola/autora',
  )
  const page = await (await browser.newContext()).newPage()
  const errors = watch(page, 'autora')
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) =>
    route.fulfill(json(skeletons.get(engine.skeleton) ?? '')),
  )
  await page.goto(
    `http://127.0.0.1:${benchPort}/?mode=bridge&online=${encodeURIComponent(stack)}&pessoa=s&escola=${autora.lessonId}.${autora.blockId}`,
  )
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  const room = page.getByRole('region', { name: 'Jogar com a turma' })
  await expect(room).toBeVisible()
  // O rascunho do bloco da aula é o projeto aberto (o Estúdio da aula guarda a revisão confirmada).
  const project = await page.evaluate(() =>
    (globalThis as unknown as { labBench: { project(): unknown } }).labBench.project(),
  )
  const saved = await fetch(`${stack}/ensaio/escola/guardar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ project }),
  })
  expect(saved.status).toBe(200)
  await room.getByRole('button', { name: 'Abrir a sala online' }).click()
  await expect(room).toHaveAttribute('data-phase', 'lobby', { timeout: 120_000 })

  // O colega da turma: entra pela entrada real do tablet (o Auth emite a sessão do crachá).
  const pupil = await ensaio<SchoolTabletPupil>('/ensaio/escola/aluno?quem=colega')
  const colega = await (await browser.newContext()).newPage()
  const colegaErrors = watch(colega, 'colega')
  await enterSchoolTablet(colega, pupil)
  await colega.goto(`${pupil.origin}/escola/salas`)
  const card = colega.getByRole('listitem').filter({ hasText: `Sala de ${autora.nickname}` })
  await expect(card).toBeVisible({ timeout: 30_000 })
  await card.getByRole('button', { name: 'Pedir para entrar' }).click()
  const requests = room.locator('[data-online-requests]')
  await expect(requests).toContainText(pupil.nickname, { timeout: 30_000 })
  await requests.getByRole('button', { name: 'Aprovar' }).click()
  await colega.waitForURL(/\/escola\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(colega.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(colega.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
    'Na sala: 2 de 4.',
    { timeout: 30_000 },
  )
  // O ambiente Python da página do colega sai da rota da escola (esperado desde já: a página pode
  // pedi-lo assim que o jogo da sala chega).
  const environment = colega.waitForResponse(
    (response) =>
      /\/api\/escola\/salas\/[0-9a-f-]{36}\/ambiente-python$/.test(response.url()) &&
      response.request().method() === 'POST' &&
      response.ok(),
    { timeout: 300_000 },
  )
  await colega.getByRole('button', { name: 'Estou pronto' }).click()
  await room.getByRole('button', { name: 'Estou pronto' }).click()
  await expect(room.locator('[data-online-status]')).toContainText('Prontos: 2', {
    timeout: 30_000,
  })
  await room.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(room).toHaveAttribute('data-phase', 'playing', { timeout: 240_000 })

  // A tela Python do colega é o jogo DA SALA, pelo ambiente da rota da escola.
  const slot = await ownSlot(colega)
  const screen = await kidsScreen(colega)
  expect((await environment).status()).toBe(200)
  await expect
    .poll(async () => [Boolean(await centroid(screen, 1)), Boolean(await centroid(screen, slot))], {
      timeout: 180_000,
    })
    .toEqual([true, true])

  // A autora encerra: a sala fecha na página do tablet.
  await room.getByRole('button', { name: 'Encerrar a sala' }).click()
  await expect(room).toHaveAttribute('data-phase', 'closed', { timeout: 60_000 })
  await expect(colega.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
    timeout: 30_000,
  })
  expect([...errors, ...colegaErrors]).toEqual([])
})
