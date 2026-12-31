import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  type Browser,
  type BrowserContext,
  expect,
  type Frame,
  type Page,
  test,
} from '@playwright/test'

/**
 * A sala ONLINE dos cinco motores JavaScript em turnos e em ação (MP-34 a MP-38,
 * `playwright.multiplayer-online-modes.config.ts`): duas pessoas da equipe, cada uma na sua janela
 * do editor, jogam a mesma sala pela borda e pelo serviço de salas reais, com o kernel certificado.
 *
 * - Em ação (`competitive-action`): as duas pessoas movem os próprios personagens na mesma partida;
 *   a borda cai por 15 s no meio da partida e as duas voltam aos mesmos lugares e seguem jogando; com
 *   a tela da outra pessoa aberta, quem abriu a tira da sala: a partida dela acaba na hora, com o
 *   aviso de que ela não pode mais jogar ali, e a vaga fica vazia na tela de quem ficou.
 * - Em turnos (`turn-based`): o servidor passa a vez (90 ticks por vez); quem segura a seta só anda
 *   na própria vez e fica parado na vez da outra pessoa, também quando a vez passa com a seta
 *   apertada e o personagem andando, e as duas telas mostram a mesma vez.
 * - A aventura do Jogo 2D Avançado (MP-35, peças da campanha): a cabeçada no bloco de prêmio, a
 *   escada e a água, com as teclas da campanha, contam as moedas nas duas telas.
 * - A aventura com inimigos (MP-35, fim): o guardião e o terrestre nas duas telas, a saída que pede
 *   o guardião, a estrela que o derrota, a pisada no terrestre, e os avisos da campanha ao projeto
 *   (`onCampaignEvent`) chegando às duas telas.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5412}`

interface Engine {
  readonly name: string
  readonly fixture: string
  readonly webgl: boolean
  /** A posição x do personagem desta tela, lida no jogo da criança. */
  readonly heroX: () => number
}

const ENGINES: readonly Engine[] = [
  {
    name: 'Jogo 2D',
    fixture: 'multiplayer-editor-lab',
    webgl: false,
    heroX: () => (window as unknown as { heroi: { x: number } }).heroi.x,
  },
  {
    name: '2D Avançado',
    fixture: 'multiplayer-editor-lab-advanced',
    webgl: false,
    heroX: () => (window as unknown as { heroi: { x: number } }).heroi.x,
  },
  {
    name: '3D',
    fixture: 'multiplayer-editor-lab-3d',
    webgl: true,
    heroX: () => (window as unknown as { heroi: { position: { x: number } } }).heroi.position.x,
  },
  {
    name: '3D Avançado',
    fixture: 'multiplayer-editor-lab-3d-advanced',
    webgl: true,
    heroX: () =>
      (window as unknown as { heroi: { mesh: { position: { x: number } } } }).heroi.mesh.position.x,
  },
  // O mapa do mundo é montado no studio-runtime (o driver real da foto com a assinatura do ensaio):
  // a primeira criação espera a preparação do mapa e repete a mesma criação.
  {
    name: 'Mundo 3D',
    fixture: 'multiplayer-editor-lab-world-3d',
    webgl: true,
    heroX: () =>
      (window as unknown as { SZWorld3D: { playerPos(axis: 'x'): number } }).SZWorld3D.playerPos(
        'x',
      ),
  },
]
const MODES = ['competitive-action', 'turn-based'] as const
const BROWSERS = ['chromium', 'firefox', 'webkit'] as const

/** Cada caso com a sua dupla (duas letras): uma pessoa só hospeda uma sala por vez. */
function pairOf(engine: number, mode: number, browserName: string): [string, string] {
  const browserIndex = BROWSERS.indexOf(browserName as (typeof BROWSERS)[number])
  if (browserIndex < 0) throw new Error(`Sem dupla para ${browserName}`)
  const name = (index: number) =>
    String.fromCharCode(97 + Math.floor(index / 26)) + String.fromCharCode(97 + (index % 26))
  const base = ((engine * MODES.length + mode) * BROWSERS.length + browserIndex) * 2
  return [name(base), name(base + 1)]
}

/** As janelas de cada caso fecham no fim dele. */
const opened: BrowserContext[] = []
test.afterEach(async () => {
  for (const context of opened.splice(0)) await context.close()
})

interface Person {
  readonly name: string
  readonly page: Page
  readonly errors: string[]
}

async function openEditor(browser: Browser, name: string, source: string): Promise<Person> {
  const context = await browser.newContext()
  opened.push(context)
  const page = await context.newPage()
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      errors.push(`[${name}] ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`[${name}] ${error.message}`))
  await page.goto(
    `/?multiplayer-lab=1&multiplayer-online=${encodeURIComponent(stack)}&pessoa=${name}`,
  )
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(source),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await expect(online(page)).toBeVisible()
  return { name, page, errors }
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

/** A tela do jogo da sala, com a partida pronta (o jogo da criança marca o corpo). */
async function screenOf(person: Person): Promise<Frame> {
  const frame = online(person.page).locator('iframe[data-online-screen]')
  await expect(frame).toHaveCount(1, { timeout: 30_000 })
  await expect(
    person.page.frameLocator('iframe[data-online-screen]').locator('body'),
  ).toHaveAttribute('data-partida', 'pronta', { timeout: 60_000 })
  const content = await (await frame.elementHandle())?.contentFrame()
  if (!content) throw new Error('A tela da sala não abriu.')
  return content
}

const myPlayer = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { mp: { myPlayer(): number } }).mp.myPlayer())
const currentPlayer = (frame: Frame) =>
  frame.evaluate(() =>
    (window as unknown as { mp: { currentPlayer(): number | null } }).mp.currentPlayer(),
  )
const connected = (frame: Frame, slot: number) =>
  frame.evaluate(
    (player) =>
      (window as unknown as { mp: { isConnected(p: number): boolean } }).mp.isConnected(player),
    slot,
  )

/** Segura a seta para a direita na janela da pessoa até o kernel do servidor mover o personagem. */
async function walkRight(person: Person, frame: Frame, engine: Engine) {
  const before = await frame.evaluate(engine.heroX)
  await online(person.page).locator('iframe[data-online-screen]').click()
  await person.page.keyboard.down('ArrowRight')
  try {
    await expect
      .poll(() => frame.evaluate(engine.heroX), { timeout: 30_000 })
      .toBeGreaterThan(before)
  } finally {
    await person.page.keyboard.up('ArrowRight')
  }
}

/** Abre a sala do projeto no modo pedido e começa a partida com as duas pessoas. */
async function startRoom(browser: Browser, engine: Engine, mode: string, pair: [string, string]) {
  const source = execFileSync(
    'bun',
    ['--no-env-file', `packages/studio/e2e/fixtures/${engine.fixture}/project.ts`, mode],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
  const [host, guest] = pair
  const a = await openEditor(browser, host, source)
  const b = await openEditor(browser, guest, source)
  // Quem abre guarda na conta o projeto que o editor abriu (com o id que o editor deu).
  const id = decodeURIComponent(
    new URL(a.page.url()).pathname.split('/').filter(Boolean).pop() ?? '',
  )
  const saved = await fetch(`${stack}/ensaio/guardar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pessoa: host, project: { ...JSON.parse(source), id } }),
  })
  expect(saved.status).toBe(200)
  await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(a, 'lobby', 180_000)
  const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  await online(b.page).locator('[data-online-code-input]').fill(code)
  await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(b, 'lobby', 60_000)
  for (const person of [a, b])
    await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
  await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
  for (const person of [a, b]) await expectPhase(person, 'playing', 90_000)
  const screenA = await screenOf(a)
  const screenB = await screenOf(b)
  const slots = [await myPlayer(screenA), await myPlayer(screenB)] as const
  expect(new Set(slots).size).toBe(2)
  return { a, b, screenA, screenB, slots }
}

for (const [engineIndex, engine] of ENGINES.entries()) {
  test(`${engine.name}: a sala online em ação volta da queda e acaba para quem perde o lugar com a tela aberta`, async ({
    browser,
    browserName,
  }) => {
    test.skip(
      engine.webgl && browserName === 'firefox' && process.env.PLAYWRIGHT_WEBGL_WINDOW !== '1',
      'WebGL do Firefox sem janela: rode com PLAYWRIGHT_WEBGL_WINDOW=1 sob o xvfb',
    )
    test.setTimeout(480_000)
    const room = await startRoom(
      browser,
      engine,
      'competitive-action',
      pairOf(engineIndex, 0, browserName),
    )
    const { a, b, slots } = room
    let { screenA, screenB } = room

    // Em ação, as duas pessoas movem os próprios personagens na mesma partida.
    await walkRight(a, screenA, engine)
    await walkRight(b, screenB, engine)

    // Queda da borda por 15 s no meio da partida: as duas telas avisam que estão voltando, voltam
    // aos MESMOS lugares, cada uma vê a outra na partida, e as duas seguem jogando.
    const drop = await fetch(`${stack}/ensaio/borda/cair?ms=15000`, { method: 'POST' })
    expect(drop.status).toBe(200)
    for (const person of [a, b])
      await expect(status(person.page)).toHaveText('A conexão caiu. Voltando para a sala…', {
        timeout: 15_000,
      })
    for (const person of [a, b])
      await expect(status(person.page)).toHaveText('Jogando online', { timeout: 60_000 })
    for (const person of [a, b]) await expectPhase(person, 'playing')
    screenA = await screenOf(a)
    screenB = await screenOf(b)
    expect([await myPlayer(screenA), await myPlayer(screenB)]).toEqual([...slots])
    await expect.poll(() => connected(screenA, slots[1]), { timeout: 20_000 }).toBe(true)
    await expect.poll(() => connected(screenB, slots[0]), { timeout: 20_000 }).toBe(true)
    await walkRight(a, screenA, engine)
    await walkRight(b, screenB, engine)

    // Fim do direito com a tela aberta: quem abriu tira a outra pessoa da sala. A partida dela
    // acaba na hora (a tela sai), com o aviso de que ela não pode mais jogar nesta sala; na tela
    // de quem ficou, a vaga dela fica vazia e a partida segue.
    await online(a.page)
      .locator(`[data-online-seat="${slots[1]}"]`)
      .getByRole('button', { name: 'Tirar da sala' })
      .click()
    await expectPhase(b, 'failed', 30_000)
    await expect(status(b.page)).toHaveText('Você não pode mais jogar nesta sala.')
    await expect(online(b.page).locator('iframe[data-online-screen]')).toHaveCount(0)
    await expect.poll(() => connected(screenA, slots[1]), { timeout: 20_000 }).toBe(false)
    await expectPhase(a, 'playing', 1_000)
    await walkRight(a, screenA, engine)

    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
  })

  test(`${engine.name}: a sala online em turnos só deixa andar na própria vez`, async ({
    browser,
    browserName,
  }) => {
    test.skip(
      engine.webgl && browserName === 'firefox' && process.env.PLAYWRIGHT_WEBGL_WINDOW !== '1',
      'WebGL do Firefox sem janela: rode com PLAYWRIGHT_WEBGL_WINDOW=1 sob o xvfb',
    )
    test.setTimeout(480_000)
    const { a, screenA, screenB, slots } = await startRoom(
      browser,
      engine,
      'turn-based',
      pairOf(engineIndex, 1, browserName),
    )

    // A vez é do servidor: ela passa de uma pessoa para a outra e as duas telas mostram a mesma.
    for (const slot of [slots[0], slots[1], slots[0]])
      await expect
        .poll(async () => [await currentPlayer(screenA), await currentPlayer(screenB)], {
          timeout: 30_000,
          intervals: [100],
        })
        .toEqual([slot, slot])

    // Fora da vez, a seta não anda: quem abriu começa a segurar a seta parada, logo que a vez passa
    // para a outra pessoa (o kernel recusa a entrada de quem não tem a vez). Quando a vez volta,
    // o mesmo aperto anda. Depois, ainda na própria vez, quem abriu troca para a seta da esquerda e,
    // com ela apertada e o personagem andando, a vez passa de novo: o personagem para na vez da
    // outra pessoa (o kernel solta o controle de quem perde a vez, lote C2 do passo 3; antes ele
    // seguia andando a vez inteira do outro, como registrado em
    // docs/qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md).
    // A tela grava a vez e a posição a cada 50 ms, e o instante em que a seta foi apertada nela:
    // a leitura fica na própria tela (o teste lê tudo de uma vez no fim), sem depender da demora
    // de cada leitura no navegador.
    const sampler = new Function(
      'slot',
      `const scope = window
      scope.__amostras = []
      scope.__apertou = null
      scope.__volta = null
      addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' && scope.__apertou === null) scope.__apertou = performance.now()
        if (event.key === 'ArrowLeft' && scope.__volta === null) scope.__volta = performance.now()
      }, true)
      const heroX = ${engine.heroX.toString()}
      scope.__amostrador = setInterval(() => {
        scope.__amostras.push({ t: performance.now(), turn: scope.mp.currentPlayer(), x: heroX() })
      }, 50)`,
    ) as (slot: number) => void
    await online(a.page).locator('iframe[data-online-screen]').click()
    await screenA.evaluate(sampler, slots[0])
    // O começo de uma vez da outra pessoa: a vez de quem abriu e, logo depois, a da outra.
    for (const slot of [slots[0], slots[1]])
      await screenA.waitForFunction(
        (expected) =>
          (window as unknown as { mp: { currentPlayer(): number | null } }).mp.currentPlayer() ===
          expected,
        slot,
        { timeout: 30_000, polling: 'raf' },
      )
    // Na volta da vez, o mesmo aperto anda; logo depois quem abriu troca para a seta da esquerda (o
    // personagem volta pelo caminho que andou, sem chegar a uma parede, e sobra tempo da vez para a
    // troca de teclas, que nos motores 3D demora) e, sem soltar, a vez passa para a outra pessoa:
    // a seta continua apertada por um segundo e meio da vez da outra.
    const keys = { right: true, left: false }
    await a.page.keyboard.down('ArrowRight')
    try {
      await screenA.waitForFunction(
        (own) => {
          const scope = window as unknown as {
            __amostras: { t: number; turn: number | null; x: number }[]
            __apertou: number | null
          }
          // Só as amostras desde o aperto (as de antes são da vez anterior de quem abriu).
          const pressed = scope.__apertou
          if (pressed === null) return false
          const first = scope.__amostras.find(
            (sample) => sample.t >= pressed && sample.turn === own,
          )
          const last = scope.__amostras.at(-1)
          // A primeira amostra da vez pode chegar tarde em 3D. Assim que houver avanço
          // e meio segundo de percurso, iniciar a troca sem esperar outro ciclo de sondagem.
          if (!first || !last || last.turn !== own) return false
          return last.x > first.x && performance.now() - first.t >= 500
        },
        slots[0],
        { timeout: 30_000, polling: 'raf' },
      )
      await a.page.keyboard.up('ArrowRight')
      keys.right = false
      await a.page.keyboard.down('ArrowLeft')
      keys.left = true
      await screenA.waitForFunction(
        (other) => {
          const scope = window as unknown as {
            __amostras: { t: number; turn: number | null }[]
            __volta: number | null
            __amostrador: ReturnType<typeof setInterval>
          }
          const back = scope.__volta
          if (back === null) return false
          const passed = scope.__amostras.find(
            (sample) => sample.t >= back && sample.turn === other,
          )
          const last = scope.__amostras.at(-1)
          if (!passed || !last || last.turn !== other || last.t - passed.t <= 1_500) return false
          // Encerre a coleta na tela, com a seta ainda apertada. A ida e volta até o
          // teclado do Playwright pode incluir o próximo turno na amostra do anterior.
          clearInterval(scope.__amostrador)
          return true
        },
        slots[1],
        { timeout: 30_000, polling: 250 },
      )
    } finally {
      if (keys.right) await a.page.keyboard.up('ArrowRight')
      if (keys.left) await a.page.keyboard.up('ArrowLeft')
    }
    const recorded = await screenA.evaluate(() => {
      const scope = window as unknown as {
        __amostras: { t: number; turn: number | null; x: number }[]
        __apertou: number | null
        __volta: number | null
      }
      return { samples: scope.__amostras, pressed: scope.__apertou, back: scope.__volta }
    })
    expect(recorded.pressed).not.toBeNull()
    expect(recorded.back).not.toBeNull()
    const pressed = recorded.pressed ?? 0
    const back = recorded.back ?? 0
    const samples = recorded.samples.filter((sample) => sample.t >= pressed)
    const detail = JSON.stringify({ pressed, back, samples: samples.slice(0, 200) })
    const firstOwn = samples.findIndex((sample) => sample.turn === slots[0])
    // Antes da própria vez: as amostras desde o aperto, todas na vez da outra pessoa, e o
    // personagem no lugar.
    expect(firstOwn, detail).toBeGreaterThan(3)
    const waiting = samples.slice(0, firstOwn)
    expect(
      waiting.every((sample) => sample.turn === slots[1]),
      detail,
    ).toBe(true)
    const still = Math.max(...waiting.map((sample) => Math.abs(sample.x - waiting[0]!.x)))
    // Na própria vez, o mesmo aperto anda.
    const forward = samples.filter((sample, index) => index >= firstOwn && sample.t < back)
    const walked = forward.at(-1)!.x - forward[0]!.x
    expect(walked, detail).toBeGreaterThan(0)
    expect(still, detail).toBeLessThan(walked * 0.05)
    // A seta da esquerda anda de volta na própria vez e ainda anda quando a vez passa.
    const returning = samples.filter((sample) => sample.t >= back)
    const handover = returning.findIndex((sample) => sample.turn !== slots[0])
    expect(handover, detail).toBeGreaterThan(1)
    const own = returning.slice(0, handover)
    expect(
      own.every((sample) => sample.turn === slots[0]),
      detail,
    ).toBe(true)
    // Medir o meio segundo inteiro. No WebKit 3D, a primeira amostra depois do corte
    // pode chegar já no último quadro da vez. Usar a última no corte ou antes dele,
    // sempre depois da troca de seta e ainda na própria vez.
    const last = own.at(-1)!
    const first = own.reduce((prior, sample) => (sample.t <= last.t - 500 ? sample : prior))
    expect(first.x - last.x, detail).toBeGreaterThan(walked * 0.05)
    // A vez passou com a seta apertada: na vez da outra pessoa o personagem para. As amostras do
    // primeiro meio segundo ficam de fora (a tela mostra a vez nova com o atraso da rede).
    const handedOver = returning.slice(handover)
    expect(
      handedOver.every((sample) => sample.turn === slots[1]),
      detail,
    ).toBe(true)
    const settled = handedOver.filter((sample) => sample.t >= handedOver[0]!.t + 500)
    expect(settled.length, detail).toBeGreaterThan(2)
    expect(settled.at(-1)!.t - settled[0]!.t, detail).toBeGreaterThan(800)
    const drift = Math.max(...settled.map((sample) => Math.abs(sample.x - settled[0]!.x)))
    expect(drift, detail).toBeLessThan(walked * 0.05)

    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
  })
}

/**
 * A aventura do Jogo 2D Avançado na sala online (MP-35, peças da campanha): quem abriu joga com as
 * teclas da campanha e o kernel do servidor resolve as peças. A cabeçada no bloco de prêmio, a
 * moeda do topo da escada (só se alcança subindo) e a da superfície da água (só se alcança nadando)
 * contam nas duas telas, que mostram o mesmo número.
 */
test('2D Avançado: a aventura na sala online tem a cabeçada, a escada e a água da campanha', async ({
  browser,
  browserName,
}) => {
  // No WebKit este caso é a 33ª sala da suíte, cada uma com uma origem nova (o teto do serviço é de
  // 32 origens guardadas por vez). A sala do ensaio roda no relógio de verdade
  // (`online-stack.ts`), e a varredura solta as origens das salas já encerradas
  // (docs/qa/multiplayer/WEBKIT-CAPACIDADE-20261228.md).
  test.setTimeout(480_000)
  const adventure: Engine = {
    name: 'Aventura',
    fixture: 'multiplayer-editor-lab-adventure',
    webgl: false,
    heroX: () => 0,
  }
  const { a, screenA, screenB } = await startRoom(
    browser,
    adventure,
    'competitive-action',
    pairOf(ENGINES.length, 0, browserName),
  )
  const coins = (frame: Frame) =>
    frame.evaluate(() =>
      Number(
        (window as unknown as { mp: { sharedValue(field: string): unknown } }).mp.sharedValue(
          'aventura-moedas',
        ),
      ),
    )
  const reached = async (minimum: number) => {
    for (const frame of [screenA, screenB])
      await expect
        .poll(() => coins(frame), { timeout: 30_000, intervals: [200] })
        .toBeGreaterThanOrEqual(minimum)
  }
  const hold = async (key: string, ms: number) => {
    await a.page.keyboard.down(key)
    await a.page.waitForTimeout(ms)
    await a.page.keyboard.up(key)
  }
  // A sala fecha também quando um passo falha: uma sala esquecida ocupa a capacidade do serviço e
  // recusa as salas dos casos seguintes.
  let closed = false
  try {
    await online(a.page).locator('iframe[data-online-screen]').click()
    // A cabeçada: o herói nasce debaixo de um bloco de prêmio e pula no lugar (espaço).
    await hold('Space', 400)
    await reached(1)
    // A escada encostada na parede da esquerda: anda até a parede e sobe (seta de cima).
    await hold('ArrowLeft', 1_500)
    await hold('ArrowUp', 2_500)
    await reached(2)
    // A água à direita: anda até dentro dela e nada para cima até a superfície.
    await hold('ArrowRight', 3_000)
    await hold('ArrowUp', 3_000)
    await reached(3)
    await expect
      .poll(async () => (await coins(screenA)) === (await coins(screenB)), { timeout: 10_000 })
      .toBe(true)
    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
    closed = true
  } finally {
    if (!closed)
      await online(a.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 5_000 })
        .catch(() => {})
  }
})

/**
 * A aventura com inimigos na sala online (MP-35, fim): o kernel do servidor anda o guardião e o
 * terrestre, resolve a saída que pede o guardião, a estrela que derrota quem encosta e a pisada; as
 * duas telas mostram os inimigos e os perdem juntas, e o projeto de cada tela ouve os avisos da
 * campanha (`onCampaignEvent`): a saída bloqueada, a coleta, o ponto de retorno, o guardião, a fase
 * nova, o gatilho e o fim.
 */
test('2D Avançado: a aventura com inimigos na sala online, com os avisos da campanha nas duas telas', async ({
  browser,
  browserName,
}) => {
  test.setTimeout(480_000)
  const adventure: Engine = {
    name: 'Aventura com inimigos',
    fixture: 'multiplayer-editor-lab-adventure-enemies',
    webgl: false,
    heroX: () => 0,
  }
  const { a, b, screenA, screenB } = await startRoom(
    browser,
    adventure,
    'competitive-action',
    pairOf(ENGINES.length, 1, browserName),
  )
  type Aviso = [string, Record<string, unknown>]
  const avisos = (frame: Frame) =>
    frame.evaluate(() => (window as unknown as { __avisos: Aviso[] }).__avisos.slice())
  const both = async (what: string, heard: (list: Aviso[]) => boolean, timeout = 30_000) => {
    for (const [name, frame] of [
      ['quem abriu', screenA],
      ['quem entrou', screenB],
    ] as const)
      await expect
        .poll(async () => heard(await avisos(frame)), {
          timeout,
          intervals: [100],
          message: `${what} (${name})`,
        })
        .toBe(true)
  }
  const has =
    (event: string, data: Record<string, unknown> = {}) =>
    (list: Aviso[]) =>
      list.some(
        ([name, payload]) =>
          name === event && Object.entries(data).every(([key, value]) => payload[key] === value),
      )
  /** Quantos pixels do jogo têm a cor (o desenho das réplicas na tela de cada pessoa). */
  const pixels = (frame: Frame, color: readonly [number, number, number]) =>
    frame.evaluate((rgb) => {
      let count = 0
      for (const canvas of document.querySelectorAll('canvas')) {
        const context = canvas.getContext('2d')
        if (!context || !canvas.width || !canvas.height) continue
        const data = context.getImageData(0, 0, canvas.width, canvas.height).data
        for (let index = 0; index < data.length; index += 4)
          if (data[index] === rgb[0] && data[index + 1] === rgb[1] && data[index + 2] === rgb[2])
            count++
      }
      return count
    }, color)
  /**
   * O que cada pessoa vê na própria tela: a janela dela na frente (o Chromium sem janela para de
   * pintar a janela coberta pela outra) e os pixels do jogo com a cor pedida.
   */
  const shown = async (
    what: string,
    color: readonly [number, number, number],
    present: boolean,
  ) => {
    for (const [person, frame] of [
      [a, screenA],
      [b, screenB],
    ] as const) {
      await person.page.bringToFront()
      await expect
        .poll(async () => (await pixels(frame, color)) > 50, {
          timeout: 30_000,
          message: `${what} (${person.name})`,
        })
        .toBe(present)
    }
  }
  // As cores da campanha (`CAMPAIGN_APPEARANCE`): o guardião e o terrestre.
  const BOSS = [0x8e, 0x3b, 0x9c] as const
  const WALKER = [0x7a, 0x4c, 0x2a] as const
  /** A tela de cada pessoa anota as teclas que o jogo dela recebeu (apertada ou solta). */
  for (const frame of [screenA, screenB])
    await frame.evaluate(() => {
      const scope = window as unknown as { __teclas: Record<string, boolean> }
      scope.__teclas = {}
      window.addEventListener('keydown', (event) => (scope.__teclas[event.key] = true), true)
      window.addEventListener('keyup', (event) => (scope.__teclas[event.key] = false), true)
    })
  /**
   * Cada pessoa toca a própria tela e segura a tecla até a PRÓPRIA tela mostrar o resultado (como
   * quem joga): só depois as duas telas são conferidas. No WebKit, a janela de trás anda mais
   * devagar, e esperar por ela com a tecla apertada deixava o herói da frente andar demais (run
   * 52873072359: quem entrou passou da saída da fase seguinte e a partida acabou). A outra janela
   * também só vem para a frente depois de a tela receber a soltura.
   */
  const pressing = async (
    person: Person,
    frame: Frame,
    key: string,
    what: string,
    heard: (list: Aviso[]) => boolean,
  ) => {
    await person.page.bringToFront()
    await online(person.page).locator('iframe[data-online-screen]').click()
    await person.page.keyboard.down(key)
    try {
      await expect
        .poll(async () => heard(await avisos(frame)), {
          timeout: 30_000,
          intervals: [50],
          message: `${what} (${person.name}, na própria tela)`,
        })
        .toBe(true)
    } finally {
      await person.page.keyboard.up(key)
      await expect
        .poll(
          () =>
            frame.evaluate(
              (name) =>
                (window as unknown as { __teclas: Record<string, boolean> }).__teclas[name] ===
                false,
              key,
            ),
          { timeout: 30_000, message: `a tela de ${person.name} recebeu a soltura de ${key}` },
        )
        .toBe(true)
    }
    await both(what, heard)
  }
  let closed = false
  try {
    await online(a.page).locator('iframe[data-online-screen]').click()
    await online(b.page).locator('iframe[data-online-screen]').click()
    await shown('o guardião nas duas telas', BOSS, true)
    // Quem abriu anda para a esquerda até a saída que pede o guardião: com ele vivo, ela põe o
    // herói antes dela (do lado esquerdo, `hero.x = Math.min(hero.x, saida.x - hero.w)`) e avisa.
    await pressing(
      a,
      screenA,
      'ArrowLeft',
      'a saída bloqueada e o recuo até a parede',
      (list) => has('saida-bloqueada', { boss: true })(list) && has('recuo')(list),
    )
    // A outra pessoa anda para a direita: a moeda, a estrela, o ponto de retorno e, na parede, o
    // guardião que passa (com a estrela, quem encosta o derrota).
    await pressing(
      b,
      screenB,
      'ArrowRight',
      'o guardião derrotado',
      has('guardiao', { id: 'chefe' }),
    )
    for (const frame of [screenA, screenB]) {
      const list = await avisos(frame)
      const at = (event: string, data: Record<string, unknown>) =>
        list.findIndex((entry) => has(event, data)([entry]))
      // Na ordem do caminho, cada um uma vez.
      expect(at('coleta', { kind: 'coin', id: 'moeda' })).toBeGreaterThan(-1)
      expect(at('coleta', { kind: 'powerup', id: 'estrela' })).toBeGreaterThan(
        at('coleta', { kind: 'coin', id: 'moeda' }),
      )
      expect(at('checkpoint', { id: 'bandeira' })).toBeGreaterThan(
        at('coleta', { kind: 'powerup', id: 'estrela' }),
      )
      expect(at('guardiao', { id: 'chefe' })).toBeGreaterThan(at('checkpoint', { id: 'bandeira' }))
      expect(list.filter(([name]) => name === 'checkpoint')).toHaveLength(1)
      expect(list.filter(([name]) => name === 'guardiao')).toHaveLength(1)
    }
    await shown('o guardião sumiu das duas telas', BOSS, false)
    // A outra pessoa volta para a esquerda até a saída: sem o guardião, ela leva as duas pessoas
    // à fase seguinte.
    await pressing(
      b,
      screenB,
      'ArrowLeft',
      'a fase nova',
      has('fase', { stageId: 'pisada', reason: 'next' }),
    )
    await shown('o terrestre nas duas telas', WALKER, true)
    // Para a direita: cai no buraco em cima do terrestre e o pisa; o fundo do buraco fica livre.
    await pressing(a, screenA, 'ArrowRight', 'o fundo do buraco', has('fundo'))
    await shown('o terrestre sumiu das duas telas', WALKER, false)
    // A outra pessoa anda até a última saída: a jornada completa, nas duas telas.
    await pressing(b, screenB, 'ArrowLeft', 'o fim', has('fim', { complete: true, journey: 2 }))
    // As duas telas ouviram os mesmos avisos, na mesma ordem.
    const collapsed = (list: Aviso[]) =>
      list
        .map((entry) => JSON.stringify(entry))
        .filter((entry, index, all) => index === 0 || entry !== all[index - 1])
    expect(collapsed(await avisos(screenB))).toEqual(collapsed(await avisos(screenA)))
    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
    closed = true
  } finally {
    if (!closed)
      await online(a.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 5_000 })
        .catch(() => {})
  }
})
