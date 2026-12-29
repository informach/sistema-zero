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
 * A sala ONLINE do Jogo 2D no editor de verdade (`playwright.multiplayer-online.config.ts`): duas
 * pessoas da equipe, cada uma na sua janela do editor, jogam a mesma sala pela borda e pelo serviço
 * de salas reais. `a` guarda o projeto na conta e abre a sala; `b` entra com o código. O jogo de
 * cada tela é o que o servidor conferiu e compilou, e o kernel do servidor decide o movimento.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5410}`
let project = ''

test.beforeAll(() => {
  project = execFileSync(
    'bun',
    ['--no-env-file', 'packages/studio/e2e/fixtures/multiplayer-editor-lab/project.ts'],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
})

/**
 * As janelas de cada caso fecham no fim dele: senão os editores dos casos anteriores continuam
 * abertos (com os jogos deles) e o caso seguinte divide o computador com eles.
 */
const opened: BrowserContext[] = []
test.afterEach(async () => {
  for (const context of opened.splice(0)) await context.close()
})

interface Person {
  readonly page: Page
  readonly errors: string[]
  /** As mensagens de movimento (`mp.input`) que a janela mandou pela rede, para o diagnóstico. */
  readonly socket: { inputs: number }
}

/** Uma pessoa da equipe com o editor aberto no projeto Jogo 2D e a aba do laboratório. */
async function openEditor(browser: Browser, person: string, source = project): Promise<Person> {
  const context = await browser.newContext()
  opened.push(context)
  const page = await context.newPage()
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      errors.push(`[${person}] ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`[${person}] ${error.message}`))
  const socket = { inputs: 0 }
  page.on('websocket', (ws) =>
    ws.on('framesent', ({ payload }) => {
      if (Buffer.from(payload).includes('mp.input')) socket.inputs++
    }),
  )
  await page.goto(
    `/?multiplayer-lab=1&multiplayer-online=${encodeURIComponent(stack)}&pessoa=${person}`,
  )
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(source),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await expect(online(page)).toBeVisible()
  return { page, errors, socket }
}

const online = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const status = (page: Page) => online(page).locator('[data-online-status]')

/** A fase da sala online; fora do esperado, a falha leva o texto da tela e os erros. */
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

/** A tela do jogo da sala (o quadro protegido que a execução online liga). */
async function screenOf(person: Person): Promise<Frame> {
  const frame = online(person.page).locator('iframe[data-online-screen]')
  await expect(frame).toHaveCount(1, { timeout: 30_000 })
  await expect(
    person.page.frameLocator('iframe[data-online-screen]').locator('body'),
  ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
  const handle = await frame.elementHandle()
  const content = await handle?.contentFrame()
  if (!content) throw new Error('A tela da sala não abriu.')
  return content
}

interface Facts {
  readonly slot: number
  readonly players: number
  readonly x: number
}
const facts = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { fatosDoAutor(): Facts }).fatosDoAutor() as Facts)
const connected = (frame: Frame, slot: number) =>
  frame.evaluate(
    (player) =>
      (window as unknown as { mp: { isConnected(p: number): boolean } }).mp.isConnected(player),
    slot,
  )

/** Segura a seta para a direita na tela da pessoa até o kernel do servidor mover o personagem. */
async function walkRight(person: Person, frame: Frame) {
  const before = (await facts(frame)).x
  await online(person.page).locator('iframe[data-online-screen]').click()
  await person.page.keyboard.down('ArrowRight')
  try {
    await expect
      .poll(async () => (await facts(frame)).x, { timeout: 20_000 })
      .toBeGreaterThan(before + 2)
  } finally {
    await person.page.keyboard.up('ArrowRight')
  }
}

test('duas pessoas da equipe jogam a mesma sala online do Jogo 2D pelo editor', async ({
  browser,
}, testInfo) => {
  test.setTimeout(300_000)
  // Cada navegador com a sua dupla: uma pessoa só hospeda uma sala por vez (o BFF do ensaio).
  const pairs: Record<string, readonly [string, string]> = {
    chromium: ['a', 'b'],
    firefox: ['c', 'd'],
    webkit: ['o', 'p'],
  }
  const pair = pairs[testInfo.project.name]
  if (!pair) throw new Error(`Sem dupla para ${testInfo.project.name}`)
  const [host, guest] = pair
  const a = await openEditor(browser, host)
  const b = await openEditor(browser, guest)

  // `a` abre a sala do projeto guardado na conta e recebe o código.
  await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(a, 'lobby', 90_000)
  const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  expect(code).toMatch(/^[0-9a-f-]{36}\.\d+$/)

  // `b` entra com o código, na outra janela.
  await online(b.page).locator('[data-online-code-input]').fill(code)
  await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(b, 'lobby', 60_000)
  for (const person of [a, b])
    await expect(status(person.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })

  // As duas dizem que estão prontas; só quem abriu começa a partida.
  for (const person of [a, b])
    await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
  await expect(online(b.page).getByRole('button', { name: 'Começar a partida' })).toHaveCount(0)
  await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
  for (const person of [a, b]) await expectPhase(person, 'playing')

  // Cada tela é um jogador diferente da MESMA partida.
  const screenA = await screenOf(a)
  const screenB = await screenOf(b)
  const [factsA, factsB] = [await facts(screenA), await facts(screenB)]
  expect(new Set([factsA.slot, factsB.slot]).size).toBe(2)
  expect(factsA.players).toBe(2)
  expect(factsB.players).toBe(2)
  expect(await connected(screenA, factsB.slot)).toBe(true)
  expect(await connected(screenB, factsA.slot)).toBe(true)

  // O teclado de cada janela vira entrada da partida; o servidor move e a tela confirma.
  await walkRight(a, screenA)
  await walkRight(b, screenB)

  // Queda no meio da partida: a borda sai do ar por 15 s (antes o navegador desistia em 7,75 s).
  // As duas telas avisam que estão voltando, voltam aos MESMOS lugares e seguem jogando.
  const drop = await fetch(`${stack}/ensaio/borda/cair?ms=15000`, { method: 'POST' })
  expect(drop.status).toBe(200)
  for (const person of [a, b])
    await expect(status(person.page)).toHaveText('A conexão caiu. Voltando para a sala…', {
      timeout: 15_000,
    })
  for (const person of [a, b])
    await expect(status(person.page)).toHaveText('Jogando online', { timeout: 60_000 })
  for (const person of [a, b]) await expectPhase(person, 'playing')
  expect((await facts(screenA)).slot).toBe(factsA.slot)
  expect((await facts(screenB)).slot).toBe(factsB.slot)
  expect(await connected(screenA, factsB.slot)).toBe(true)
  await walkRight(a, screenA)
  await walkRight(b, screenB)

  // A lista de participantes é atualizada em paralelo. A saída não pode deslocar o
  // botão entre pressionar e soltar, mesmo se o painel precisar de rolagem.
  const seats = online(a.page).locator('[data-online-seat]')
  const end = online(a.page).getByRole('button', { name: 'Encerrar a sala' })
  const endPosition = () =>
    end.evaluate((button) => {
      const panel = button.closest('[data-multiplayer-online]')
      if (!panel) throw new Error('Painel da sala ausente')
      return button.getBoundingClientRect().top - panel.getBoundingClientRect().top
    })
  await expect(seats).toHaveCount(2, { timeout: 15_000 })
  const beforeLeave = await endPosition()

  // `b` sai pela tela: a partida de `a` vê o lugar de `b` vago.
  await online(b.page).getByRole('button', { name: 'Sair da sala' }).click()
  await expectPhase(b, 'closed')
  await expect.poll(() => connected(screenA, factsB.slot), { timeout: 20_000 }).toBe(false)

  // Quem só joga não encerra a sala; quem abriu encerra para todos e o lugar de anfitriã fica
  // livre na hora (sem esperar os 2 min da sala vazia).
  await expect(online(b.page).getByRole('button', { name: 'Encerrar a sala' })).toHaveCount(0)
  await expect(seats).toHaveCount(1, { timeout: 15_000 })
  expect(await endPosition()).toBeCloseTo(beforeLeave, 0)
  await end.click()
  await expectPhase(a, 'closed')
  await expect(status(a.page)).toHaveText('Você encerrou a sala. Já pode abrir outra.')
  await expect(online(a.page).locator('iframe[data-online-screen]')).toHaveCount(0)

  await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(a, 'lobby', 90_000)
  const second = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
  expect(second).not.toBe(code)
  await online(b.page).locator('[data-online-code-input]').fill(second)
  await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
  await expectPhase(b, 'lobby', 60_000)
  await expect(status(a.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })

  // Encerrada pela anfitriã, a sala sai da tela de quem estava junto, com o aviso.
  await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(a, 'closed')
  await expectPhase(b, 'failed', 30_000)
  await expect(status(b.page)).toHaveText('A sala foi encerrada.')
})

/**
 * Conta o que chega à tela do jogo (para o diagnóstico de `sample`): teclas, foco, as marcas que
 * o projeto escreve no corpo (o vínculo é escrito de novo a cada entrada em "jogando") e se o
 * personagem ainda é o mesmo objeto.
 */
const watchScreen = (frame: Frame) =>
  frame.evaluate(() => {
    const scope = window as unknown as {
      __diagnostico?: Record<string, number>
      __heroiAntes?: unknown
      heroi?: unknown
    }
    const counts: Record<string, number> = {}
    scope.__diagnostico = counts
    scope.__heroiAntes = scope.heroi
    const count = (name: string) => {
      counts[name] = (counts[name] ?? 0) + 1
    }
    for (const type of ['keydown', 'keyup', 'blur', 'focus', 'visibilitychange'])
      window.addEventListener(type, () => count(type), true)
    new MutationObserver((records) => {
      for (const record of records) count(record.attributeName ?? 'atributo')
    }).observe(document.body, { attributes: true })
  })

/**
 * O que a tela do jogo vê agora: quadros desenhados em 500 ms (o `requestAnimationFrame`, com
 * corte em 2 s se a página não desenha), foco, teclas recebidas e as marcas do corpo.
 */
const sample = (frame: Frame) =>
  frame
    .evaluate(
      () =>
        new Promise<Record<string, unknown>>((resolve) => {
          const start = performance.now()
          let frames = 0
          const finish = () =>
            resolve({
              frames,
              frameMs: Math.round(performance.now() - start),
              focus: document.hasFocus(),
              active: document.activeElement?.tagName ?? null,
              events: (window as unknown as { __diagnostico?: unknown }).__diagnostico ?? null,
              engine: (() => {
                const scope = window as unknown as Record<
                  string,
                  { state?: () => unknown; isPaused?: () => unknown } | undefined
                >
                for (const name of ['SZGameKit3D', 'SZGame3D', 'SZWorld3D']) {
                  const api = scope[name]
                  if (!api) continue
                  const read = (get?: () => unknown) => {
                    try {
                      return get ? get() : null
                    } catch (error) {
                      return String(error).slice(0, 60)
                    }
                  }
                  return { name, state: read(api.state), paused: read(api.isPaused) }
                }
                return null
              })(),
              session: (() => {
                // A sessão da criança na tela: depois de revogada, a API do `mp` recusa.
                try {
                  return (window as unknown as { mp: { playerCount(): number } }).mp.playerCount()
                } catch (error) {
                  return String(error).slice(0, 80)
                }
              })(),
              sameHero:
                (window as unknown as { heroi?: unknown; __heroiAntes?: unknown }).heroi ===
                (window as unknown as { __heroiAntes?: unknown }).__heroiAntes,
              visibility: document.visibilityState,
              body: { ...document.body.dataset },
            })
          const cut = setTimeout(finish, 2_000)
          const tick = () => {
            frames++
            if (performance.now() - start < 500) requestAnimationFrame(tick)
            else {
              clearTimeout(cut)
              finish()
            }
          }
          requestAnimationFrame(tick)
        }),
    )
    .catch((error: unknown) => ({ sampleError: String(error).slice(0, 200) }))

/** Os outros motores JavaScript do laboratório, pelo mesmo caminho online (passo 3). */
const ENGINES = [
  {
    name: '2D Avançado',
    fixture: 'multiplayer-editor-lab-advanced',
    people: { chromium: ['e', 'f'], firefox: ['k', 'l'], webkit: ['q', 'r'] },
    webgl: false,
    heroX: () => (window as unknown as { heroi: { x: number } }).heroi.x,
  },
  {
    name: '3D',
    fixture: 'multiplayer-editor-lab-3d',
    people: { chromium: ['g', 'h'], firefox: ['fa', 'fb'], webkit: ['s', 't'] },
    webgl: true,
    heroX: () => (window as unknown as { heroi: { position: { x: number } } }).heroi.position.x,
  },
  {
    name: '3D Avançado',
    fixture: 'multiplayer-editor-lab-3d-advanced',
    people: { chromium: ['i', 'j'], firefox: ['fc', 'fd'], webkit: ['u', 'v'] },
    webgl: true,
    heroX: () =>
      (window as unknown as { heroi: { mesh: { position: { x: number } } } }).heroi.mesh.position.x,
  },
  // O mapa do mundo é montado no studio-runtime (aqui, o driver real da foto com a assinatura do
  // ensaio): o servidor das partidas nunca roda o código da criança. A primeira criação espera a
  // preparação do mapa ("Preparando o mundo da partida…") e repete a mesma criação.
  {
    name: 'Mundo 3D',
    fixture: 'multiplayer-editor-lab-world-3d',
    people: { chromium: ['m', 'n'], firefox: ['fe', 'ff'], webkit: ['w', 'x'] },
    webgl: true,
    heroX: () =>
      (window as unknown as { SZWorld3D: { playerPos(axis: 'x'): number } }).SZWorld3D.playerPos(
        'x',
      ),
  },
] as const

for (const engine of ENGINES)
  test(`duas pessoas jogam a sala online do ${engine.name} pelo editor`, async ({
    browser,
    browserName,
  }, testInfo) => {
    // O WebGL do Firefox sem janela não abre no runner sem placa de vídeo. O CI roda o Firefox com
    // janela (`PLAYWRIGHT_WEBGL_WINDOW=1`, sob o xvfb), e o 3D roda nele também.
    test.skip(
      engine.webgl && browserName === 'firefox' && process.env.PLAYWRIGHT_WEBGL_WINDOW !== '1',
      'WebGL do Firefox sem janela: rode com PLAYWRIGHT_WEBGL_WINDOW=1 sob o xvfb',
    )
    test.setTimeout(300_000)
    const source = execFileSync(
      'bun',
      ['--no-env-file', `packages/studio/e2e/fixtures/${engine.fixture}/project.ts`],
      { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
    )
    const pair = (engine.people as Record<string, readonly string[]>)[testInfo.project.name]
    if (!pair) throw new Error(`Sem dupla para ${testInfo.project.name}`)
    const [host, guest] = pair as [string, string]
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
    await expectPhase(a, 'lobby', 90_000)
    const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
    await online(b.page).locator('[data-online-code-input]').fill(code)
    await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
    await expectPhase(b, 'lobby', 60_000)
    for (const person of [a, b])
      await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
    await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
    await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
    for (const person of [a, b]) await expectPhase(person, 'playing', 90_000)

    // As duas telas abrem o jogo que o servidor conferiu; o teclado de quem abriu move o personagem.
    const screenA = await screenOf(a)
    await screenOf(b)
    const before = await screenA.evaluate(engine.heroX)
    await watchScreen(screenA)
    // Se a tela sair da partida antes do clique, a falha diz o que a sala mostrou.
    await online(a.page)
      .locator('iframe[data-online-screen]')
      .click({ timeout: 30_000 })
      .catch(async (error: unknown) => {
        await expectPhase(a, 'playing', 1_000)
        throw error
      })
    await a.page.keyboard.down('ArrowRight')
    // Uma amostra da tela a cada leitura, ANTES do prazo: a falha diz o que a tela via.
    const samples: string[] = []
    const pressed = Date.now()
    const sentBefore = a.socket.inputs
    try {
      await expect
        .poll(
          async () => {
            const x = await screenA.evaluate(engine.heroX)
            samples.push(
              JSON.stringify({
                ms: Date.now() - pressed,
                x,
                sentInputs: a.socket.inputs - sentBefore,
                ...(await sample(screenA)),
              }),
            )
            return x
          },
          { timeout: 20_000 },
        )
        .toBeGreaterThan(before)
    } catch (error) {
      const shown = await status(a.page)
        .textContent()
        .catch(() => null)
      // Só diagnóstico, depois da falha: soltar e apertar de novo diz se a entrada se perdeu (a
      // partida volta a andar) ou se a partida não anda de jeito nenhum.
      await a.page.keyboard.up('ArrowRight')
      await a.page.keyboard.down('ArrowRight')
      await a.page.waitForTimeout(5_000)
      const again = await screenA.evaluate(engine.heroX).catch((reason: unknown) => String(reason))
      throw new Error(
        `${String(error)}\nTela: ${shown ?? '(sem texto)'}\nAntes: ${before}\nApertando de novo, 5 s depois: ${again}\nJanelas abertas no navegador: ${browser.contexts().length}\nAmostras:\n${samples.join('\n')}\n${a.errors
          .filter((line) => !line.includes('404'))
          .slice(-12)
          .join('\n')}`,
      )
    } finally {
      await a.page.keyboard.up('ArrowRight')
    }
    console.log(`[${testInfo.project.name}] ${engine.name}: ${samples.at(-1)}`)

    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
    await expectPhase(b, 'failed', 30_000)
  })
