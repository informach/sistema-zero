import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  type Browser,
  type BrowserContext,
  expect,
  type Frame,
  type Page,
  type TestInfo,
  test,
  type WebSocket,
} from '@playwright/test'
import {
  type BridgeProbeApi,
  bridgeProbe,
  type ProbeChannelSummary,
} from './fixtures/multiplayer-online-probe/bridgeProbe'

/**
 * A ponte da sala ONLINE no editor de verdade (MP-21; `playwright.multiplayer-online.config.ts`):
 * a mesma pilha do ensaio online (borda, serviço de salas e kernel certificado), com a sonda
 * `bridgeProbe` em cada janela. A sonda guarda a porta e a função que o host registrou para cada
 * execução online, forja pacotes como o quadro do jogo mandaria e conta os timers da página.
 *
 * - vinte voltas à sala (sessão e socket novos) e vinte rodadas (execução, quadro, porta e nonce
 *   novos, pelo Recomeçar): a capacidade antiga para de valer, um quadro por execução, nenhum
 *   socket nem timer de volta antiga sobra; o quadro tem a CSP sem `connect-src` e não abre rede;
 * - um quadro irmão com a mesma origem `null` e o nonce certo não recebe a porta;
 * - pacote de outra execução, sequência já usada e mensagem acima do limite fecham a ponte sem
 *   nada chegar à sala.
 *
 * "Recarregar" aqui é sair e voltar à sala e recomeçar a rodada, sem recarregar a página: depois
 * da importação o editor fica em `/editor/<id>` sem os parâmetros do ensaio, e a sessão da sala
 * vive na memória. Recarregar seria abrir o editor e entrar de novo, o mesmo caminho da volta à
 * sala, com o fechamento do socket feito pelo navegador e não pelo editor.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5410}`
const CYCLES = 20
let project = ''

/**
 * Pessoas próprias destes casos (uma pessoa só hospeda uma sala por vez): nenhuma letra dos casos
 * de `multiplayer-editor-online.spec.ts`, que rodam na mesma pilha.
 */
const PEOPLE = {
  cycles: { chromium: ['pa', 'pb'], firefox: ['ra', 'rb'], webkit: ['ta', 'tb'] },
  hostile: {
    chromium: ['pc', 'pd', 'pe'],
    firefox: ['rc', 'rd', 're'],
    webkit: ['tc', 'td', 'te'],
  },
  refused: { chromium: ['pf', 'pg'], firefox: ['rf', 'rg'], webkit: ['tf', 'tg'] },
} as const

function peopleOf<T extends readonly string[]>(
  table: Readonly<Record<string, T>>,
  info: TestInfo,
): T {
  const people = table[info.project.name]
  if (!people) throw new Error(`Sem pessoas para ${info.project.name}`)
  return people
}

test.beforeAll(() => {
  project = execFileSync(
    'bun',
    ['--no-env-file', 'packages/studio/e2e/fixtures/multiplayer-editor-lab/project.ts'],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
})

const opened: BrowserContext[] = []
test.afterEach(async () => {
  for (const context of opened.splice(0)) await context.close()
})

interface Person {
  readonly name: string
  readonly page: Page
  readonly errors: string[]
  /** Os sockets que a janela abriu (o da sala, um por entrada). */
  readonly sockets: WebSocket[]
  /** O que saiu pelos sockets: mensagens de movimento e o maior quadro. */
  readonly sent: { inputs: number; largest: number }
  /** Os endereços que a janela pediu (o quadro do jogo não pode pedir nenhum). */
  readonly requests: string[]
}

async function openEditor(
  browser: Browser,
  name: string,
  options: { silence: boolean } = { silence: false },
): Promise<Person> {
  const context = await browser.newContext()
  opened.push(context)
  await context.addInitScript(bridgeProbe, options)
  const page = await context.newPage()
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[${name}] ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`[${name}] ${error.message}`))
  const sockets: WebSocket[] = []
  const sent = { inputs: 0, largest: 0 }
  page.on('websocket', (socket) => {
    sockets.push(socket)
    socket.on('framesent', ({ payload }) => {
      const bytes = Buffer.from(payload)
      sent.largest = Math.max(sent.largest, bytes.byteLength)
      if (bytes.includes('mp.input')) sent.inputs++
    })
  })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto(
    `/?multiplayer-lab=1&multiplayer-online=${encodeURIComponent(stack)}&pessoa=${name}`,
  )
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(project),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await expect(online(page)).toBeVisible()
  return { name, page, errors, sockets, sent, requests }
}

const online = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const status = (page: Page) => online(page).locator('[data-online-status]')
const openSockets = (person: Person) => person.sockets.filter((socket) => !socket.isClosed()).length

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
      `${String(error)}\nTela de ${person.name}: ${shown ?? '(sem texto)'}\nDetalhe: ${detail ?? '(nenhum)'}\n${person.errors.slice(-12).join('\n')}`,
    )
  }
}

/** O problema mostrado na sala: o motivo técnico fica no detalhe recolhido. */
const detailOf = (person: Person) => online(person.page).locator('details pre')

async function openRoom(host: Person): Promise<string> {
  await online(host.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(host, 'lobby', 90_000)
  const code = (await online(host.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  expect(code).toMatch(/^[0-9a-f-]{36}\.\d+$/)
  return code
}

async function join(person: Person, code: string) {
  await online(person.page).locator('[data-online-code-input]').fill(code)
  await online(person.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(person, 'lobby')
}

/** Todos dizem que estão prontos e quem abriu começa; `playing` só para quem tem a tela. */
async function startRound(host: Person, everyone: readonly Person[], playing = everyone) {
  for (const person of everyone)
    await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(host.page)).toContainText(`Prontos: ${everyone.length}`, { timeout: 30_000 })
  await online(host.page).getByRole('button', { name: 'Começar a partida' }).click()
  for (const person of playing) await expectPhase(person, 'playing', 90_000)
}

/** Recomeçar: a sala volta ao lobby e a tela da rodada que acabou sai de todas as janelas. */
async function restart(host: Person, everyone: readonly Person[]) {
  await online(host.page).getByRole('button', { name: 'Recomeçar' }).click()
  for (const person of everyone) {
    await expectPhase(person, 'lobby', 30_000)
    await expect(person.page.locator('iframe[data-online-screen]')).toHaveCount(0)
  }
}

/** A tela do jogo da sala, com a partida pronta. */
async function screenOf(person: Person): Promise<Frame> {
  const frame = online(person.page).locator('iframe[data-online-screen]')
  await expect(frame).toHaveCount(1, { timeout: 30_000 })
  await expect(
    person.page.frameLocator('iframe[data-online-screen]').locator('body'),
  ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
  const content = await (await frame.elementHandle())?.contentFrame()
  if (!content) throw new Error('A tela da sala não abriu.')
  return content
}

const heroX = async (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { fatosDoAutor(): { x: number } }).fatosDoAutor().x)

/** A posição do personagem quando ele parou (duas leituras iguais seguidas). */
async function restingX(frame: Frame): Promise<number> {
  let last = Number.NaN
  await expect
    .poll(
      async () => {
        const x = await heroX(frame)
        const same = x === last
        last = x
        return same
      },
      { intervals: [300], timeout: 15_000 },
    )
    .toBe(true)
  return last
}

// A sonda (`window.__ensaioPonte`), pela página de cima.
type ProbeWindow = { readonly __ensaioPonte: BridgeProbeApi }
const probe = {
  channels: (page: Page): Promise<ProbeChannelSummary[]> =>
    page.evaluate(() => (window as unknown as ProbeWindow).__ensaioPonte.channels()),
  cycle: (page: Page, cycle: number) =>
    page.evaluate((value) => {
      ;(window as unknown as ProbeWindow).__ensaioPonte.cycle = value
    }, cycle),
  hold: (page: Page, id: number, x: number | null) =>
    page.evaluate(
      ([channel, direction]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.hold(channel, direction),
      [id, x] as const,
    ),
  inject: (page: Page, id: number, via: 'listener' | 'port', into = id) =>
    page.evaluate(
      ([channel, route, target]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.inject(channel, 1, route, target),
      [id, via, into] as const,
    ),
  replay: (page: Page, id: number) =>
    page.evaluate(
      (channel) => (window as unknown as ProbeWindow).__ensaioPonte.replay(channel),
      id,
    ),
  big: (page: Page, id: number) =>
    page.evaluate((channel) => (window as unknown as ProbeWindow).__ensaioPonte.big(channel), id),
  pendingTimers: (page: Page, from: number, to: number) =>
    page.evaluate(
      ([first, last]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.pendingTimers(first, last),
      [from, to] as const,
    ),
  hostile: (page: Page) =>
    page.evaluate(() => (window as unknown as ProbeWindow).__ensaioPonte.hostile()),
}

/** O canal da execução atual: o único com a escuta do host, mais novo que `after`. */
async function liveChannel(page: Page, after = -1): Promise<number> {
  let found = -1
  await expect
    .poll(
      async () => {
        const live = (await probe.channels(page)).filter(
          (channel) => !channel.removed && channel.packets > 0,
        )
        found = live.length === 1 && live[0] && live[0].id > after ? live[0].id : -1
        return live.length === 1 && found > after
      },
      { timeout: 30_000 },
    )
    .toBe(true)
  return found
}

/** A forja da sonda move o personagem pela execução atual: o caminho vale (controle positivo). */
async function walkByProbe(person: Person, frame: Frame, channel: number) {
  const before = await restingX(frame)
  const inputs = person.sent.inputs
  expect(await probe.hold(person.page, channel, 1)).toBe(true)
  try {
    await expect.poll(() => heroX(frame), { timeout: 20_000 }).toBeGreaterThan(before + 2)
  } finally {
    await probe.hold(person.page, channel, null)
  }
  expect(person.sent.inputs).toBeGreaterThan(inputs)
  return restingX(frame)
}

test('vinte voltas à sala e vinte rodadas: a capacidade antiga para de valer e nada sobra', async ({
  browser,
}, info) => {
  test.setTimeout(600_000)
  const [hostName, guestName] = peopleOf(PEOPLE.cycles, info)
  const a = await openEditor(browser, hostName)
  const b = await openEditor(browser, guestName)
  const code = await openRoom(a)
  await join(b, code)
  await expect(status(a.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })

  const screens: Frame[] = []
  let last = { a: -1, b: -1 }
  for (let cycle = 1; cycle <= CYCLES; cycle++) {
    for (const person of [a, b]) await probe.cycle(person.page, cycle)
    // A pessoa que entrou sai e volta pelo código: sessão e socket novos. Ninguém sobra na sala.
    await online(b.page).getByRole('button', { name: 'Sair da sala' }).click()
    await expectPhase(b, 'closed')
    await join(b, code)
    await expect(status(a.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })
    // A rodada nova: execução, quadro, porta e nonce novos nas duas janelas.
    await startRound(a, [a, b])
    const current = [await screenOf(a), await screenOf(b)]
    for (const person of [a, b])
      await expect(person.page.locator('iframe[data-online-screen]')).toHaveCount(1)
    await expect.poll(() => screens.every((frame) => frame.isDetached())).toBe(true)
    screens.push(...current)
    last = { a: await liveChannel(a.page, last.a), b: await liveChannel(b.page, last.b) }
    await restart(a, [a, b])
    // A execução da rodada que acabou foi revogada: o host tirou a escuta da porta dela.
    for (const [person, id] of [
      [a, last.a],
      [b, last.b],
    ] as const)
      await expect
        .poll(async () => (await probe.channels(person.page))[id]?.removed, { timeout: 15_000 })
        .toBe(true)
  }
  for (const person of [a, b]) await probe.cycle(person.page, 0)

  // Um socket por entrada, e só o da entrada atual aberto.
  expect(a.sockets).toHaveLength(1)
  expect(b.sockets).toHaveLength(CYCLES + 1)
  for (const person of [a, b]) await expect.poll(() => openSockets(person)).toBe(1)
  // Uma porta por execução, todas revogadas.
  for (const person of [a, b]) {
    const seen = await probe.channels(person.page)
    expect(seen).toHaveLength(CYCLES)
    expect(seen.filter((channel) => !channel.removed)).toEqual([])
  }
  // Nenhum timer das voltas e rodadas antigas fica pendente (o maior prazo da ponte é de 10 s).
  for (const person of [a, b])
    await expect
      .poll(() => probe.pendingTimers(person.page, 1, CYCLES), { timeout: 15_000 })
      .toBe(0)
  await expect.poll(() => screens.every((frame) => frame.isDetached())).toBe(true)

  // A rodada seguinte: o quadro online é só `allow-scripts`, a CSP dele fecha a rede e o jogo não
  // consegue abrir conexão nenhuma.
  await startRound(a, [a, b])
  const screenA = await screenOf(a)
  await screenOf(b)
  const frameFacts = await a.page.evaluate(() => {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[data-online-screen]')
    const parsed = new DOMParser().parseFromString(frame?.srcdoc ?? '', 'text/html')
    return {
      sandbox: frame?.getAttribute('sandbox') ?? null,
      policies: [...parsed.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]')].map(
        (meta) => meta.getAttribute('content') ?? '',
      ),
    }
  })
  expect(frameFacts.sandbox).toBe('allow-scripts')
  expect(frameFacts.policies.length).toBeGreaterThan(0)
  for (const policy of frameFacts.policies) {
    const connect = policy
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.startsWith('connect-src'))
    expect(connect).toEqual(["connect-src 'none'"])
  }
  const tried = await screenA.evaluate(async (target) => {
    const result = { fetch: '', socket: '' }
    try {
      result.fetch = await Promise.race([
        fetch(target).then(() => 'ok'),
        new Promise<string>((resolve) => setTimeout(() => resolve('sem resposta'), 3_000)),
      ])
    } catch (error) {
      result.fetch = error instanceof Error ? error.name : String(error)
    }
    try {
      const socket = new WebSocket(target.replace(/^http/, 'ws'))
      result.socket = await new Promise<string>((resolve) => {
        socket.onopen = () => resolve('open')
        socket.onerror = () => resolve('error')
        setTimeout(() => resolve('sem resposta'), 3_000)
      })
    } catch (error) {
      result.socket = error instanceof Error ? error.name : String(error)
    }
    return result
  }, `${stack}/healthz`)
  expect(tried.fetch).not.toBe('ok')
  expect(tried.socket).not.toBe('open')
  expect(a.sockets).toHaveLength(1)
  expect(a.requests.filter((url) => url.includes('/healthz'))).toEqual([])

  // A porta e a função da execução da rodada anterior, guardadas pela sonda, não levam nada à
  // sala: nenhuma mensagem de movimento sai e o personagem não anda.
  const live = await liveChannel(a.page, last.a)
  const resting = await restingX(screenA)
  const inputs = a.sent.inputs
  await probe.inject(a.page, last.a, 'listener')
  // Pela porta antiga não há mais escuta nenhuma (a sonda não vê o pacote passar).
  expect(await probe.inject(a.page, last.a, 'port')).toBe(0)
  await a.page.waitForTimeout(2_000)
  expect(a.sent.inputs).toBe(inputs)
  expect(await heroX(screenA)).toBe(resting)
  // A mesma forja pela execução atual chega à sala e o servidor move o personagem.
  await walkByProbe(a, screenA, live)

  await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(a, 'closed')
  await expectPhase(b, 'failed', 30_000)
  for (const person of [a, b]) await expect.poll(() => openSockets(person)).toBe(0)
})

test('um quadro irmão com a mesma origem null e o nonce certo não recebe a porta da sala', async ({
  browser,
}, info) => {
  test.setTimeout(300_000)
  const [hostName, guestName, hostileName] = peopleOf(PEOPLE.hostile, info)
  const a = await openEditor(browser, hostName)
  const b = await openEditor(browser, guestName)
  // Na janela hostil, o jogo engole o `hello` da ponte (nunca responde) e um quadro irmão, com a
  // mesma origem `null` e o nonce desse `hello`, manda o `ready` e o `bound` no lugar dele.
  const h = await openEditor(browser, hostileName, { silence: true })
  const code = await openRoom(a)
  await join(b, code)
  await join(h, code)
  await expect(status(a.page)).toContainText('Na sala: 3 de 4', { timeout: 30_000 })
  await startRound(a, [a, b, h], [a, b])

  // O irmão atacou enquanto o host esperava a resposta do jogo.
  await expect.poll(async () => (await probe.hostile(h.page)).hellos, { timeout: 60_000 }).toBe(1)
  await expect
    .poll(async () => (await probe.hostile(h.page)).shots, { timeout: 30_000 })
    .toBeGreaterThanOrEqual(200)
  // O host nunca ofereceu a porta (nem ao jogo, nem ao irmão): sem resposta do próprio quadro, a
  // ponte desiste no prazo e a sala sai da tela dessa janela.
  await expectPhase(h, 'failed', 30_000)
  expect(await probe.hostile(h.page)).toMatchObject({ hellos: 1, offers: 0, stolen: 0 })
  await expect(h.page.locator('iframe[data-online-screen]')).toHaveCount(0)
  expect(await probe.channels(h.page)).toEqual([])
  await expect.poll(() => openSockets(h)).toBe(0)

  // A sala das outras duas pessoas segue: a execução de quem abriu ainda move o personagem.
  for (const person of [a, b]) await expectPhase(person, 'playing', 1_000)
  const screenA = await screenOf(a)
  await walkByProbe(a, screenA, await liveChannel(a.page))

  await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(a, 'closed')
  await expectPhase(b, 'failed', 30_000)
})

test('pacote de outra execução, sequência já usada e mensagem grande fecham a ponte sem chegar à sala', async ({
  browser,
}, info) => {
  test.setTimeout(420_000)
  const [hostName, guestName] = peopleOf(PEOPLE.refused, info)
  const a = await openEditor(browser, hostName)
  const b = await openEditor(browser, guestName)
  const code = await openRoom(a)
  await join(b, code)
  await expect(status(a.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })

  /** A ponte de `b` recusou o pacote: a tela sai com o motivo e nada saiu pela rede. */
  async function refused(inputs: number) {
    await expectPhase(b, 'failed', 30_000)
    await expect(detailOf(b)).toHaveText('protocol')
    await expect(status(b.page)).toHaveText(
      'A tela do jogo parou de responder e saiu da partida. Seu projeto foi preservado. Entre de novo com o código.',
    )
    expect(b.sent.inputs).toBe(inputs)
    await expect.poll(() => openSockets(b)).toBe(0)
    // A sala de quem abriu segue na partida.
    await expectPhase(a, 'playing', 1_000)
  }
  async function round(after: number) {
    await startRound(a, [a, b])
    const screen = await screenOf(b)
    await screenOf(a)
    return { screen, channel: await liveChannel(b.page, after) }
  }

  // Rodada 1: a forja pela execução atual move o personagem de `b` (controle positivo). Depois, o
  // último pacote já entregue, de novo: a sequência já foi usada.
  const first = await round(-1)
  await walkByProbe(b, first.screen, first.channel)
  let inputs = b.sent.inputs
  expect(await probe.replay(b.page, first.channel)).toBe(true)
  await refused(inputs)

  // Rodada 2: um pacote com o nonce da execução da rodada 1, na sequência certa da execução nova.
  await restart(a, [a])
  await join(b, code)
  const second = await round(first.channel)
  inputs = b.sent.inputs
  await probe.inject(b.page, first.channel, 'listener', second.channel)
  await refused(inputs)

  // Rodada 3: uma mensagem de 3 MiB (acima do limite do estado), recusada pelo tamanho.
  await restart(a, [a])
  await join(b, code)
  const third = await round(second.channel)
  inputs = b.sent.inputs
  expect(await probe.big(b.page, third.channel)).toBe(true)
  await refused(inputs)
  // Nenhum quadro grande saiu pelos sockets de `b` (o maior é o de controle da sala).
  expect(b.sent.largest).toBeLessThan(64 * 1024)

  await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(a, 'closed')
})
