import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'
import { bridgeProbe } from '../e2e/fixtures/multiplayer-online-probe/bridgeProbe'
import { probe as bridge, liveChannel } from '../e2e/fixtures/multiplayer-online-probe/probeClient'

/**
 * A sala ONLINE do Turtle (MP-22) com o Python REAL (`playwright.python-turtle-online.config.ts`):
 * duas pessoas da equipe, cada uma na sua janela da bancada do laboratório (o painel de verdade),
 * jogam a mesma sala pela borda e pelo serviço de salas reais. Quem abre guarda o projeto aberto na
 * conta (o salvamento do editor); o servidor compila as regras com o analisador Python confiável; a
 * tela de cada pessoa roda o projeto que o servidor conferiu, na execução Python protegida. A prova
 * é de PIXELS: a tartaruga de cada jogador tem uma cor que só existe no objeto da criança
 * (`multiplayer-python-authoring/program.ts`), e o teclado de uma janela move a tartaruga na outra.
 *
 * O executor antigo (MP-22): com a sonda da ponte online (`e2e/fixtures/multiplayer-online-probe`),
 * a porta e a função da execução de uma rodada ficam guardadas; o Recomeçar troca a execução, e o
 * que sai por elas depois não muda a partida nova no servidor (a tela da outra pessoa é a prova).
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5298'}`
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? '5411'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308')
const COLORS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
/** Cada navegador com a sua dupla (a mesma sala do ensaio serve os três). */
const PAIRS: Record<string, readonly [string, string]> = {
  chromium: ['a', 'b'],
  firefox: ['c', 'd'],
  webkit: ['e', 'f'],
}
let root: string, server: PreviewServer
let configuration: string, distribution: string, skeleton: string

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    fetch(`${probe}/project/classic-turtleDrawing`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, project] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  skeleton = project ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-python-online-'))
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
    basename(root).startsWith('sz-python-online-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Person {
  readonly page: Page
  readonly errors: string[]
  /** As mensagens de movimento (`mp.input`) que a janela mandou pela rede. */
  readonly sent: { inputs: number }
}

/**
 * A janela de uma pessoa da equipe com a bancada. Com `probed`, a sonda da ponte online
 * (`e2e/fixtures/multiplayer-online-probe`) entra antes da página e guarda a porta e a função de
 * cada execução do lado do host.
 */
async function openBench(browser: Browser, person: string, probed = false): Promise<Person> {
  const context = await browser.newContext()
  if (probed) await context.addInitScript(bridgeProbe, { silence: false })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`[${person}] ${String(error)}`))
  const sent = { inputs: 0 }
  page.on('websocket', (socket) =>
    socket.on('framesent', ({ payload }) => {
      if (Buffer.from(payload).includes('mp.input')) sent.inputs++
    }),
  )
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(skeleton)))
  await page.goto(
    `http://127.0.0.1:${benchPort}/?mode=bridge&online=${encodeURIComponent(stack)}&pessoa=${person}`,
  )
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await expect(online(page)).toBeVisible()
  return { page, errors, sent }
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

async function screenOf(person: Person): Promise<Frame> {
  const element = online(person.page).locator('iframe[data-online-screen]')
  await expect(element).toHaveCount(1, { timeout: 60_000 })
  const frame = await (await element.elementHandle())?.contentFrame()
  if (!frame) throw new Error('A tela da sala não abriu.')
  return frame
}

/** Centro dos pixels da cor de um jogador em todos os canvas do quadro (ou null). */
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
          pixels[index] === rgb[0] &&
          pixels[index + 1] === rgb[1] &&
          pixels[index + 2] === rgb[2] &&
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

test('duas pessoas da equipe jogam a sala online do Turtle salvo, com o Python de verdade', async ({
  browser,
}, info) => {
  test.setTimeout(600_000)
  // Cada navegador com a sua dupla: uma pessoa só hospeda uma sala por vez.
  const pair = PAIRS[info.project.name]
  if (!pair) throw new Error(`Sem dupla para ${info.project.name}`)
  const [host, guest] = pair
  const a = await openBench(browser, host)
  const b = await openBench(browser, guest)

  // Quem abre guarda o projeto aberto na conta (o salvamento do editor), e a sala nasce dele.
  const project = await a.page.evaluate(() =>
    (globalThis as unknown as { labBench: { project(): unknown } }).labBench.project(),
  )
  const saved = await fetch(`${stack}/ensaio/guardar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pessoa: host, project }),
  })
  expect(saved.status).toBe(200)

  await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(a, 'lobby', 120_000)
  const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  expect(code).toMatch(/^[0-9a-f-]{36}\.\d+$/)
  await online(b.page).locator('[data-online-code-input]').fill(code)
  await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(b, 'lobby')
  for (const person of [a, b])
    await expect(status(person.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })
  for (const person of [a, b])
    await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
  await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
  for (const person of [a, b]) await expectPhase(person, 'playing', 240_000)

  // As duas tartarugas aparecem nas duas telas: a partida é a mesma.
  const screenA = await screenOf(a)
  const screenB = await screenOf(b)
  for (const frame of [screenA, screenB])
    await expect
      .poll(async () => [Boolean(await centroid(frame, 1)), Boolean(await centroid(frame, 2))], {
        timeout: 120_000,
      })
      .toEqual([true, true])

  // O teclado da janela de quem abriu (Jogador 1) move a tartaruga 1 na tela da outra pessoa.
  const start = (await centroid(screenB, 1))!
  await screenA
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await a.page.keyboard.down('ArrowRight')
  await expect
    .poll(async () => (await centroid(screenB, 1))?.x ?? 0, { timeout: 30_000 })
    .toBeGreaterThan(start.x + 5)
  await a.page.keyboard.up('ArrowRight')

  // Queda no meio da partida (reconexão online, MP-39 a MP-43): a borda sai do ar por 15 s. As
  // duas telas avisam que estão voltando, voltam à MESMA partida com as tartarugas de cada pessoa
  // nas duas telas, e o teclado de quem abriu continua movendo o Jogador 1 na tela da outra.
  const drop = await fetch(`${stack}/ensaio/borda/cair?ms=15000`, { method: 'POST' })
  expect(drop.status).toBe(200)
  for (const person of [a, b])
    await expect(status(person.page)).toHaveText('A conexão caiu. Voltando para a sala…', {
      timeout: 15_000,
    })
  for (const person of [a, b])
    await expect(status(person.page)).toHaveText('Jogando online', { timeout: 120_000 })
  for (const person of [a, b]) await expectPhase(person, 'playing')
  const backA = await screenOf(a)
  const backB = await screenOf(b)
  for (const frame of [backA, backB])
    await expect
      .poll(async () => [Boolean(await centroid(frame, 1)), Boolean(await centroid(frame, 2))], {
        timeout: 120_000,
      })
      .toEqual([true, true])
  const again = (await centroid(backB, 1))!
  await backA
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await a.page.keyboard.down('ArrowRight')
  await expect
    .poll(async () => (await centroid(backB, 1))?.x ?? 0, { timeout: 30_000 })
    .toBeGreaterThan(again.x + 5)
  await a.page.keyboard.up('ArrowRight')
  for (const [name, person] of [
    ['turtle-online-quem-abriu', a],
    ['turtle-online-quem-entrou', b],
  ] as const)
    await info.attach(name, { body: await person.page.screenshot(), contentType: 'image/png' })

  // Quem abriu encerra; a tela da outra pessoa sai com o aviso.
  await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(a, 'closed')
  await expectPhase(b, 'failed', 30_000)
  await expect(status(b.page)).toHaveText('A sala foi encerrada.')
  expect([...a.errors, ...b.errors]).toEqual([])
})

/**
 * MP-22, o executor antigo: as pessoas próprias deste caso (nenhuma letra do caso de cima, que roda
 * na mesma sala do ensaio).
 */
const RESTART_PAIRS: Record<string, readonly [string, string]> = {
  chromium: ['ga', 'gb'],
  firefox: ['gc', 'gd'],
  webkit: ['ge', 'gf'],
}

/** A posição da tartaruga quando ela parou (duas leituras seguidas no mesmo lugar). */
async function restingCentroid(frame: Frame, slot: number): Promise<{ x: number; y: number }> {
  const seen: { last: { x: number; y: number } | null; rest: { x: number; y: number } | null } = {
    last: null,
    rest: null,
  }
  await expect
    .poll(
      async () => {
        const now = await centroid(frame, slot)
        seen.rest = now && seen.last && Math.abs(now.x - seen.last.x) < 0.01 ? now : null
        seen.last = now
        return seen.rest !== null
      },
      { intervals: [300], timeout: 60_000 },
    )
    .toBe(true)
  if (!seen.rest) throw new Error('A tartaruga não parou.')
  return seen.rest
}

/** As duas tartarugas aparecem nas duas telas da rodada (a partida é a mesma). */
async function roundScreens(a: Person, b: Person): Promise<[Frame, Frame]> {
  const screens: [Frame, Frame] = [await screenOf(a), await screenOf(b)]
  for (const frame of screens)
    await expect
      .poll(async () => [Boolean(await centroid(frame, 1)), Boolean(await centroid(frame, 2))], {
        timeout: 120_000,
      })
      .toEqual([true, true])
  return screens
}

async function startRound(a: Person, b: Person) {
  for (const person of [a, b])
    await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
  await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
  for (const person of [a, b]) await expectPhase(person, 'playing', 240_000)
}

/**
 * A forja da sonda pela execução atual de `a` (`hold`) move a tartaruga 1 na tela de `b`: o caminho
 * vale até o servidor. É o controle de que a mesma forja, pela execução antiga, só não anda porque
 * a capacidade foi revogada.
 */
async function walkThroughServer(a: Person, channel: number, other: Frame) {
  const start = await restingCentroid(other, 1)
  const inputs = a.sent.inputs
  expect(await bridge.hold(a.page, channel, 1)).toBe(true)
  try {
    await expect
      .poll(async () => (await centroid(other, 1))?.x ?? 0, { timeout: 30_000 })
      .toBeGreaterThan(start.x + 5)
  } finally {
    await bridge.hold(a.page, channel, null)
  }
  expect(a.sent.inputs).toBeGreaterThan(inputs)
}

test('o executor da rodada antiga do Turtle não muda a partida nova no servidor', async ({
  browser,
}, info) => {
  test.setTimeout(900_000)
  const pair = RESTART_PAIRS[info.project.name]
  if (!pair) throw new Error(`Sem dupla para ${info.project.name}`)
  const [host, guest] = pair
  const a = await openBench(browser, host, true)
  const b = await openBench(browser, guest, true)
  const project = await a.page.evaluate(() =>
    (globalThis as unknown as { labBench: { project(): unknown } }).labBench.project(),
  )
  const saved = await fetch(`${stack}/ensaio/guardar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pessoa: host, project }),
  })
  expect(saved.status).toBe(200)
  await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(a, 'lobby', 120_000)
  const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  await online(b.page).locator('[data-online-code-input]').fill(code)
  await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(b, 'lobby')

  // Rodada 1: a execução de `a` (o executor antigo, daqui a pouco) chega ao servidor.
  await startRound(a, b)
  const [, firstB] = await roundScreens(a, b)
  const old = await liveChannel(a.page)
  await walkThroughServer(a, old, firstB)

  // O programa recomeça: a sala volta ao lobby, as telas da rodada 1 saem e a execução dela é
  // revogada (o host tirou a escuta da porta). A rodada 2 roda uma execução nova.
  await online(a.page).getByRole('button', { name: 'Recomeçar' }).click()
  for (const person of [a, b]) {
    await expectPhase(person, 'lobby', 60_000)
    await expect(person.page.locator('iframe[data-online-screen]')).toHaveCount(0)
  }
  await expect
    .poll(async () => (await bridge.channels(a.page))[old]?.removed, { timeout: 30_000 })
    .toBe(true)
  await startRound(a, b)
  const [, secondB] = await roundScreens(a, b)
  const current = await liveChannel(a.page, old)

  // O executor antigo (a função e a porta da rodada 1, guardadas antes do recomeço) tenta andar:
  // nada sai pela rede e a tartaruga 1 fica parada na tela de `b`, que mostra o que o servidor
  // confirmou.
  const resting = await restingCentroid(secondB, 1)
  let inputs = a.sent.inputs
  await bridge.inject(a.page, old, 'listener')
  expect(await bridge.inject(a.page, old, 'port')).toBe(0)
  for (let sample = 0; sample < 10; sample++) {
    await b.page.waitForTimeout(300)
    expect(Math.abs(((await centroid(secondB, 1))?.x ?? Number.NaN) - resting.x)).toBeLessThan(1)
  }
  expect(a.sent.inputs).toBe(inputs)
  // A mesma forja pela execução nova chega ao servidor e a tartaruga anda na tela de `b`.
  await walkThroughServer(a, current, secondB)

  // Um pacote do executor antigo (o nonce da rodada 1) entregue à execução nova: a ponte de `a`
  // recusa e fecha, e nenhuma mensagem de movimento sai.
  const after = await restingCentroid(secondB, 1)
  inputs = a.sent.inputs
  await bridge.inject(a.page, old, 'listener', current)
  await expectPhase(a, 'failed', 30_000)
  await expect(online(a.page).locator('details pre')).toHaveText('protocol')
  expect(a.sent.inputs).toBe(inputs)
  // Na tela de `b`, a tartaruga 1 não andou para a direita (ou já saiu com a saída de `a`).
  // Com a saída de `a`, a tela da rodada pode trocar no documento de `b`: o quadro que saiu
  // conta como tartaruga ausente, e a fase de `b` logo abaixo confere que ela segue na partida.
  for (let sample = 0; sample < 5; sample++) {
    const seen = await centroid(secondB, 1).catch((erro: unknown) => {
      if (secondB.isDetached()) return null
      throw erro
    })
    if (seen) expect(seen.x).toBeLessThan(after.x + 1)
    await b.page.waitForTimeout(300)
  }
  await expectPhase(b, 'playing', 1_000)
  // Quem ficou assume a sala. Só sair deixava a partida sem anfitrião até expirar e
  // prendia a vaga da dupla nos próximos ensaios.
  await online(b.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(b, 'closed')
})
