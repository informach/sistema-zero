import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import {
  type Browser,
  type BrowserContextOptions,
  type CDPSession,
  devices,
  expect,
  type Frame,
  type Locator,
  type Page,
  test,
} from '@playwright/test'
import { enterKidsCode } from './fixtures/kids-code-entry'
import {
  emularRede,
  type PerfilDeRede,
  REDE_BOA,
  REDE_RUIM,
  type RedeEmulada,
} from './fixtures/multiplayer-dispositivos/rede'

/**
 * MP-57 por emulação (`playwright.multiplayer-online-dispositivos.config.ts`): a sala online de
 * verdade (Auth, borda, serviço de salas com o kernel certificado e o build de produção do app Kids,
 * `multiplayer/tests/e2e/online-stack.ts`) com a criança num tablet e o convidado num celular, os
 * dois com toque, cada um na sua rede: a criança numa Wi-Fi boa e o convidado numa rede móvel fraca
 * (`fixtures/multiplayer-dispositivos/rede.ts`). A pessoa da equipe abre a sala no editor, num
 * computador. No meio da partida a rede da criança cai e volta: a sala segue com os outros e ela
 * volta ao mesmo lugar. O convidado passa por uma piscada da rede (3 s sem nada) sem cair. A aba
 * da criança é suspensa e retomada (os eventos do ciclo de vida da página). O tablet gira. Mede
 * o tempo até cada tela abrir e até a próxima ação, e passa o Axe nas telas da sala no toque.
 *
 * O segundo caso (MP-57, parte 2; o ensaio com `MP_ONLINE_STACK_KIDS_STUDIO=1`): a criança abre a sala
 * pelo app Kids (o Estúdio dela, o projeto com o Multiplayer e a aba "Jogar junto"), quatro pessoas
 * jogam e a quinta ouve que a sala está cheia; com a tela aberta, o responsável de uma criança tira
 * a permissão de entrar em salas de outras pessoas e o tempo do dia de outra acaba.
 *
 * Cada navegador é um projeto, com os aparelhos dele: WebKit (iPad e iPhone), Chromium (tablet e
 * celular Android) e Firefox (tablet e celular só pela tela e pelo toque: o Playwright não emula o
 * Firefox de celular).
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5412}`
let project = ''
const logs: string[] = []

interface Aparelho {
  readonly nome: string
  readonly opcoes: BrowserContextOptions
}

function descritor(nome: string): Aparelho {
  const encontrado = devices[nome]
  if (!encontrado) throw new Error(`Aparelho desconhecido: ${nome}`)
  const { defaultBrowserType: _motor, ...opcoes } = encontrado
  return { nome, opcoes }
}

/** Os aparelhos de cada navegador: o tablet é da criança e o celular, do convidado. */
const APARELHOS: Record<string, { readonly tablet: Aparelho; readonly celular: Aparelho }> = {
  'ios-webkit': { tablet: descritor('iPad (gen 7)'), celular: descritor('iPhone SE (3rd gen)') },
  'android-chromium': { tablet: descritor('Galaxy Tab S4'), celular: descritor('Pixel 5') },
  'toque-firefox': {
    tablet: {
      nome: 'tablet 810×1080 com toque',
      opcoes: { viewport: { width: 810, height: 1080 }, hasTouch: true },
    },
    celular: {
      nome: 'celular 393×727 com toque',
      opcoes: { viewport: { width: 393, height: 727 }, hasTouch: true },
    },
  },
}

/** As medidas deste navegador (ms), impressas no fim e anexadas ao resultado. */
const medidas: Record<string, number | string> = {}
function medir(nome: string, inicio: number): number {
  const ms = Math.round(performance.now() - inicio)
  medidas[nome] = ms
  return ms
}

test.afterEach(({ browserName }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus)
    console.log(`[${browserName}] console das telas:\n${logs.slice(-80).join('\n')}`)
})

test.beforeAll(() => {
  project = execFileSync(
    'bun',
    ['--no-env-file', 'packages/studio/e2e/fixtures/multiplayer-editor-lab/project.ts'],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
})

interface Pessoa {
  readonly page: Page
  readonly errors: string[]
}

interface PessoaNoAparelho extends Pessoa {
  readonly rede: RedeEmulada
  readonly aparelho: Aparelho
}

function watch(page: Page, who: string): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return
    errors.push(`[${who}] ${message.text()}`)
    logs.push(`[${who}] ${message.text()}`)
  })
  page.on('pageerror', (error) => {
    errors.push(`[${who}] ${error.message}`)
    logs.push(`[${who}] erro da página: ${error.message}`)
  })
  return errors
}

/** A pessoa da equipe (uma conta do Auth) com o editor aberto no projeto Jogo 2D, no computador. */
async function openEditor(browser: Browser, person: string): Promise<Pessoa> {
  const page = await (await browser.newContext()).newPage()
  const errors = watch(page, person)
  await page.goto(
    `/?multiplayer-lab=1&multiplayer-online=${encodeURIComponent(stack)}&pessoa=${person}`,
  )
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(project),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await expect(online(page)).toBeVisible()
  return { page, errors }
}

/** Um aparelho com toque e a rede emulada dele (antes da primeira página). */
async function abrirAparelho(
  browser: Browser,
  aparelho: Aparelho,
  perfil: PerfilDeRede,
  quem: string,
  semente: number,
): Promise<PessoaNoAparelho> {
  // O app Kids do ensaio é HTTPS com o certificado do próprio ensaio (`kids-family.ts`).
  const context = await browser.newContext({ ...aparelho.opcoes, ignoreHTTPSErrors: true })
  const rede = await emularRede(context, perfil, semente)
  const page = await context.newPage()
  return { page, errors: watch(page, quem), rede, aparelho }
}

const online = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const status = (page: Page) => online(page).locator('[data-online-status]')

async function expectPhase(person: Pessoa, phase: string, timeout = 60_000) {
  try {
    await expect(online(person.page)).toHaveAttribute('data-phase', phase, { timeout })
  } catch (error) {
    const shown = await status(person.page)
      .textContent()
      .catch(() => null)
    throw new Error(
      `${String(error)}\nTela: ${shown ?? '(sem texto)'}\n${person.errors.slice(-12).join('\n')}`,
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
  await guardianApprovesSomeone(who)
}

/** O responsável de `quem` aprova o pedido que espera por ele (`convidado&id=` para um convidado). */
async function guardianApprovesSomeone(quem: string) {
  const { approved } = await ensaio<{ approved: number }>(
    `/ensaio/kids/responsavel/aprovar?quem=${quem}`,
  )
  expect(approved).toBe(1)
}

/** Quem abriu aprova o pedido; devolve a hora do clique (o começo da espera de quem entra). */
async function hostApproves(host: Pessoa, nickname: string): Promise<number> {
  const requests = online(host.page).locator('[data-online-requests]')
  await expect(requests).toContainText(nickname, { timeout: 30_000 })
  await expect(requests.getByRole('button', { name: 'Aprovar' })).toHaveCount(1)
  const inicio = performance.now()
  await requests.getByRole('button', { name: 'Aprovar' }).click()
  await expect(requests).not.toContainText(nickname, { timeout: 30_000 })
  return inicio
}

const tela = (page: Page) =>
  page.getByRole('region', { name: 'Jogo' }).frameLocator('iframe[data-online-screen]')

/** A tela do jogo da sala no app Kids (o quadro protegido que a sala liga). */
async function screenOf(page: Page, timeout = 30_000): Promise<Frame> {
  const frame = page.getByRole('region', { name: 'Jogo' }).locator('iframe[data-online-screen]')
  await expect(frame).toHaveCount(1, { timeout })
  await expect(tela(page).locator('body')).toHaveAttribute('data-partida', 'pronta', { timeout })
  const content = await (await frame.elementHandle())?.contentFrame()
  if (!content) throw new Error('A tela da sala não abriu.')
  return content
}

/** O Axe nas telas da sala (sérias e críticas barram; o quadro do jogo fica de fora). */
async function semBarreiras(page: Page, scope: string, label: string) {
  const results = await new AxeBuilder({ page })
    .include(scope)
    .exclude('iframe[data-online-screen]')
    .analyze()
  const blocking = results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    )
  expect(blocking, label).toEqual([])
}

/** A tela cabe na largura do aparelho: nada obriga a rolar para o lado. */
async function cabeNaLargura(page: Page, label: string) {
  const { largura, conteudo } = await page.evaluate(() => ({
    largura: document.documentElement.clientWidth,
    conteudo: document.documentElement.scrollWidth,
  }))
  expect(conteudo, `${label}: a página não rola para o lado`).toBeLessThanOrEqual(largura)
}

/** Os botões e links visíveis da tela têm pelo menos 44 px de lado (alvo de toque). */
async function alvosDeToque(page: Page, scope: string, label: string) {
  const pequenos = await page
    .locator(scope)
    .first()
    .evaluate((root) =>
      [...root.querySelectorAll<HTMLElement>('button, a[href], [role="button"]')]
        .map((element) => ({ element, caixa: element.getBoundingClientRect() }))
        .filter(({ caixa }) => caixa.width > 0 && caixa.height > 0)
        .filter(({ caixa }) => caixa.width < 44 || caixa.height < 44)
        .map(
          ({ element, caixa }) =>
            `${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim()} ${Math.round(caixa.width)}×${Math.round(caixa.height)}`,
        ),
    )
  expect(pequenos, `${label}: alvos de toque menores que 44 px`).toEqual([])
}

/** O carregamento da página aberta agora (Navigation Timing do próprio navegador). */
async function carregamento(page: Page, nome: string) {
  const tempos = await page.evaluate(() => {
    const entrada = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    return entrada
      ? {
          resposta: Math.round(entrada.responseEnd),
          pronta: Math.round(entrada.domContentLoadedEventEnd),
        }
      : null
  })
  if (tempos) {
    medidas[`${nome}_resposta_ms`] = tempos.resposta
    medidas[`${nome}_dom_pronto_ms`] = tempos.pronta
  }
}

interface Facts {
  readonly slot: number
  readonly players: number
  readonly x: number
}
const facts = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { fatosDoAutor(): Facts }).fatosDoAutor() as Facts)

/**
 * Segura o direcional de toque do jogo. No Chromium, um dedo de verdade pelo protocolo do
 * navegador (toque mantido); no Firefox e no WebKit o Playwright só tem o toque rápido (`tap`),
 * então o direcional é mantido pelo ponteiro do mouse, como nas provas dos controles (MP-34). Os
 * botões da sala, fora do jogo, são sempre tocados com `tap`.
 */
async function segurar(
  page: Page,
  browserName: string,
  controle: Locator,
  enquanto: () => Promise<void>,
) {
  await expect(controle).toBeVisible({ timeout: 15_000 })
  const caixa = await controle.boundingBox()
  if (!caixa) throw new Error('O direcional não está na tela.')
  const x = caixa.x + caixa.width / 2
  const y = caixa.y + caixa.height / 2
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y, id: 1 }],
    })
    try {
      await enquanto()
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    }
    return
  }
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await enquanto()
  } finally {
    await page.mouse.up()
  }
}

/**
 * Anda para a direita pelo toque e mede o tempo até o servidor mover o personagem na tela. No
 * celular o jogo fica em cima da barra da partida e a página pode estar rolada para baixo (as
 * reações): o jogo volta para a tela pela página (o quadro do jogo fora da tela não desenha no
 * Chromium, e a espera de estabilidade do Playwright dentro dele não acabaria).
 */
async function andar(pessoa: PessoaNoAparelho, browserName: string, nome: string) {
  await pessoa.page.getByRole('region', { name: 'Jogo' }).scrollIntoViewIfNeeded()
  const screen = await screenOf(pessoa.page)
  const antes = await facts(screen)
  const direita = tela(pessoa.page).getByRole('button', { name: 'Mover para a direita' })
  await segurar(pessoa.page, browserName, direita, async () => {
    const inicio = performance.now()
    try {
      await expect
        .poll(async () => (await facts(screen)).x, { timeout: 20_000, intervals: [20] })
        .toBeGreaterThan(antes.x + 2)
    } catch (error) {
      const depois = await facts(screen).catch((falha: unknown) => String(falha))
      const apertado = await direita.getAttribute('aria-pressed').catch(() => null)
      const toque = await tela(pessoa.page)
        .locator('body')
        .getAttribute('data-toque-real')
        .catch(() => null)
      throw new Error(
        `${String(error)}\nantes: ${JSON.stringify(antes)}\ndepois: ${JSON.stringify(depois)}\ndireita apertada: ${apertado}; toque real no jogo: ${toque}\nrede: ${JSON.stringify(pessoa.rede.contagem())}; sockets: ${pessoa.rede.sockets()}; fechamentos: ${JSON.stringify(pessoa.rede.fechamentos())}`,
      )
    }
    medir(nome, inicio)
  })
  return antes
}

test('MP-57: a criança no tablet e o convidado no celular, com toque, em duas redes, com queda e volta', async ({
  browser,
  browserName,
}, testInfo) => {
  test.setTimeout(600_000)
  const aparelhos = APARELHOS[testInfo.project.name]
  if (!aparelhos) throw new Error(`Projeto sem aparelhos: ${testInfo.project.name}`)
  medidas.navegador = testInfo.project.name
  medidas.tablet = aparelhos.tablet.nome
  medidas.celular = aparelhos.celular.nome
  medidas.rede_da_crianca = REDE_BOA.nome
  medidas.rede_do_convidado = REDE_RUIM.nome

  const host = await openEditor(browser, 'a')
  let inicio = performance.now()
  await online(host.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(host, 'lobby', 90_000)
  medir('sala_aberta_no_editor_ms', inicio)
  await online(host.page).getByRole('button', { name: 'Gerar o convite' }).click()
  const invitation = online(host.page).locator('[data-online-invitation-code]')
  await expect(invitation).toHaveText(/^[A-Za-z0-9_-]{43}$/, { timeout: 30_000 })
  const code = ((await invitation.textContent()) ?? '').trim()

  // A criança, no tablet e na Wi-Fi boa, abre o link do convite e entra com o código de acesso.
  const child = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca',
  )
  const kid = await abrirAparelho(browser, aparelhos.tablet, REDE_BOA, 'criança', 57_001)
  const invited = kid.page.getByRole('heading', { name: 'Você recebeu um convite para jogar' })
  inicio = performance.now()
  await kid.page.goto(`${child.origin}/sala#${code}`)
  await expect(invited).toBeVisible({ timeout: 30_000 })
  medir('crianca_convite_visivel_ms', inicio)
  await carregamento(kid.page, 'crianca_convite')
  await expect.poll(() => new URL(kid.page.url()).hash, { timeout: 10_000 }).toBe('')
  await semBarreiras(kid.page, 'body', 'o convite no tablet, sem login')
  await cabeNaLargura(kid.page, 'o convite no tablet')
  await kid.page.getByRole('link', { name: 'Entrar com a minha conta' }).tap()
  await enterKidsCode(kid.page, child.code, 'tap')
  await kid.page.waitForURL(`${child.origin}/sala`, { timeout: 30_000 })
  await expect(invited).toBeVisible({ timeout: 30_000 })
  const ask = kid.page.getByRole('button', { name: 'Pedir para entrar' })
  await expect(ask).toBeEnabled({ timeout: 30_000 })
  await ask.tap()
  await expect(kid.page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await guardianApproves('crianca')
  await expect(kid.page.getByRole('heading', { name: 'Seu responsável deixou' })).toBeVisible({
    timeout: 30_000,
  })
  inicio = await hostApproves(host, child.nickname)
  await kid.page.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(kid.page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  medir('crianca_aprovada_ate_sala_ms', inicio)
  await expect(status(host.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })
  await semBarreiras(kid.page, '[data-sala-de-jogo]', 'a sala de espera no tablet')
  await cabeNaLargura(kid.page, 'a sala de espera no tablet')
  await alvosDeToque(kid.page, '[data-sala-de-jogo]', 'a sala de espera no tablet')

  // O convidado, no celular e na rede móvel fraca. Primeiro as recusas claras: um link que não é
  // de convite e um convite que não vale.
  const guest = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/convidado',
  )
  const visitor = await abrirAparelho(browser, aparelhos.celular, REDE_RUIM, 'convidado', 57_002)
  inicio = performance.now()
  await visitor.page.goto(`${guest.origin}/convidado#${guest.code}`)
  await expect(visitor.page.getByRole('heading', { name: 'Entrar como convidado' })).toBeVisible({
    timeout: 60_000,
  })
  medir('convidado_entrada_visivel_ms', inicio)
  await carregamento(visitor.page, 'convidado_entrada')
  await semBarreiras(visitor.page, 'body', 'a entrada do convidado no celular')
  await cabeNaLargura(visitor.page, 'a entrada do convidado no celular')
  await visitor.page.getByRole('button', { name: 'Entrar', exact: true }).tap()
  await expect(visitor.page.getByRole('heading', { name: `Oi, ${guest.nickname}!` })).toBeVisible({
    timeout: 60_000,
  })
  const convite = visitor.page.getByLabel('Convite')
  const pedir = visitor.page.getByRole('button', { name: 'Pedir para entrar' })
  await convite.fill(`${guest.origin}/estudio`)
  await pedir.tap()
  await expect(
    visitor.page.getByText('Esse link não é de um convite. Confira e cole de novo.'),
  ).toBeVisible({ timeout: 10_000 })
  // Um código bem formado que nenhuma sala emitiu (o servidor recusa).
  await convite.fill(`${guest.origin}/sala#${'Q'.repeat(43)}`)
  await pedir.tap()
  await expect(
    visitor.page.getByRole('heading', { name: 'Este convite não vale mais' }),
  ).toBeVisible({ timeout: 60_000 })
  // O leitor de tela: o foco vai para a janela da recusa, que ele anuncia pelo título.
  await expect(
    visitor.page.getByRole('region', { name: 'Este convite não vale mais' }),
  ).toBeFocused()
  await semBarreiras(visitor.page, 'body', 'o convite que não vale, no celular')
  await cabeNaLargura(visitor.page, 'o convite que não vale, no celular')
  await visitor.page.getByRole('button', { name: 'Voltar' }).tap()
  await convite.fill(`${guest.origin}/sala#${code}`)
  await pedir.tap()
  await expect(visitor.page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 60_000,
  })
  await guardianApproves('convidado')
  await expect(visitor.page.getByRole('heading', { name: 'Seu responsável deixou' })).toBeVisible({
    timeout: 60_000,
  })
  inicio = await hostApproves(host, guest.nickname)
  await visitor.page.waitForURL(/\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
  await expect(visitor.page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 60_000,
  })
  medir('convidado_aprovado_ate_sala_ms', inicio)
  await expect(status(host.page)).toContainText('Na sala: 3 de 4', { timeout: 30_000 })
  await semBarreiras(visitor.page, '[data-sala-de-jogo]', 'a sala de espera no celular')
  await cabeNaLargura(visitor.page, 'a sala de espera no celular')
  await alvosDeToque(visitor.page, '[data-sala-de-jogo]', 'a sala de espera no celular')

  // Todo mundo pronto pelo toque; só quem abriu começa a partida.
  for (const pessoa of [kid, visitor]) {
    await expect(pessoa.page.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
      'Na sala: 3 de 4.',
      { timeout: 60_000 },
    )
    await pessoa.page.getByRole('button', { name: 'Estou pronto' }).tap()
  }
  await online(host.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(host.page)).toContainText('Prontos: 3', { timeout: 60_000 })
  inicio = performance.now()
  await online(host.page).getByRole('button', { name: 'Começar a partida' }).click()
  await expectPhase(host, 'playing')
  const kidScreen = await screenOf(kid.page, 60_000)
  medir('crianca_partida_na_tela_ms', inicio)
  await screenOf(visitor.page, 60_000)
  medir('convidado_partida_na_tela_ms', inicio)
  expect((await facts(kidScreen)).players).toBe(3)
  // O leitor de tela ouve que a partida começou (a região viva da sala).
  await expect(kid.page.locator('[data-sala-anuncio]')).toHaveText('A partida começou.')
  for (const [pessoa, onde] of [
    [kid, 'tablet'],
    [visitor, 'celular'],
  ] as const) {
    // O que a tela do jogo vê do aparelho (o direcional só aparece com toque), para o diagnóstico.
    const toque = await (await screenOf(pessoa.page)).evaluate(() => ({
      maxTouchPoints: navigator.maxTouchPoints,
      grosso: matchMedia('(pointer: coarse)').matches,
    }))
    await expect(
      tela(pessoa.page).getByRole('group', { name: 'Controles do jogador' }),
      `o direcional de toque aparece no ${onde} (${JSON.stringify(toque)})`,
    ).toBeVisible({ timeout: 15_000 })
  }

  // A próxima ação: do toque até o servidor mover o personagem, em cada rede.
  await andar(kid, browserName, 'crianca_toque_ate_mover_ms')
  await andar(visitor, browserName, 'convidado_toque_ate_mover_ms')

  // A reação pelo toque, na rede fraca: o balão chega pelo servidor à criança.
  const visitorMatch = visitor.page.getByRole('complementary', { name: 'Partida' })
  inicio = performance.now()
  await visitorMatch.getByRole('button', { name: 'Valeu!' }).tap()
  await expect(
    kid.page
      .getByRole('complementary', { name: 'Partida' })
      .getByRole('listitem')
      .filter({ hasText: guest.nickname }),
  ).toContainText('Valeu!', { timeout: 10_000 })
  medir('convidado_reacao_ate_crianca_ms', inicio)
  await semBarreiras(visitor.page, '[data-sala-de-jogo]', 'a partida no celular')
  await cabeNaLargura(visitor.page, 'a partida no celular')
  await semBarreiras(kid.page, '[data-sala-de-jogo]', 'a partida no tablet')
  await cabeNaLargura(kid.page, 'a partida no tablet')

  // A reação rolou a página do celular para baixo e o jogo ficou fora da tela: de volta a ele, o
  // personagem anda de novo.
  await andar(visitor, browserName, 'convidado_toque_depois_de_rolar_ms')

  // A piscada da rede do convidado: 3 s sem nada passar, sem o socket cair. Ele continua na mesma
  // conexão (nenhuma volta) e o personagem anda de novo.
  const socketsDoConvidado = visitor.rede.sockets()
  visitor.rede.piscar(3_000)
  await visitor.page.waitForTimeout(3_500)
  await andar(visitor, browserName, 'convidado_toque_depois_da_piscada_ms')
  expect(
    visitor.rede.sockets(),
    `a piscada não derruba o socket (fechamentos: ${JSON.stringify(visitor.rede.fechamentos())})`,
  ).toBe(socketsDoConvidado)

  // A rede da criança cai no meio da partida e fica 10 s fora. A sala segue: quem abriu continua
  // jogando e o convidado anda. Ela volta ao MESMO lugar e joga de novo.
  const vaga = (await facts(kidScreen)).slot
  const socketsDaCrianca = kid.rede.sockets()
  inicio = performance.now()
  await kid.rede.cair()
  const voltando = kid.page.getByRole('alertdialog', { name: 'Voltando para a partida…' })
  await expect(voltando).toBeVisible({ timeout: 15_000 })
  medir('crianca_queda_ate_aviso_ms', inicio)
  await expect(voltando).toContainText('Seu lugar fica guardado por 1 minuto.')
  await semBarreiras(kid.page, 'body', 'o aviso da conexão caída no tablet')
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')
  await andar(visitor, browserName, 'convidado_toque_com_a_crianca_fora_ms')
  const fora = performance.now() - inicio
  if (fora < 10_000) await kid.page.waitForTimeout(10_000 - fora)
  medidas.crianca_tempo_sem_rede_ms = Math.round(performance.now() - inicio)
  inicio = performance.now()
  await kid.rede.voltar()
  // Da rede de volta até o socket novo (a espera da próxima tentativa) e até a partida na tela.
  await expect
    .poll(() => kid.rede.sockets(), {
      timeout: 60_000,
      intervals: [20],
      message: 'a volta abre um socket novo',
    })
    .toBeGreaterThan(socketsDaCrianca)
  medir('crianca_rede_volta_ate_socket_ms', inicio)
  await expect(voltando).toBeHidden({ timeout: 60_000 })
  medir('crianca_rede_volta_ate_partida_ms', inicio)
  // O leitor de tela ouve a volta (a região viva da sala), como ouviu o aviso da queda.
  await expect(kid.page.locator('[data-sala-anuncio]')).toHaveText('Você voltou para a partida.')
  const kidScreenDepois = await screenOf(kid.page, 60_000)
  expect((await facts(kidScreenDepois)).slot, 'a criança volta ao mesmo lugar').toBe(vaga)
  expect((await facts(kidScreenDepois)).players).toBe(3)
  await andar(kid, browserName, 'crianca_toque_depois_da_volta_ms')
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')

  // A aba suspensa e a volta (o tablet apaga a tela ou a criança troca de app). O congelamento
  // pelo protocolo do Chromium sem janela não entrega `freeze` nem `resume` à página (run
  // 51871963957: 0 e 0), e os outros dois motores não têm como suspender. O teste manda à página os
  // mesmos eventos do ciclo de vida que o navegador do aparelho manda (`freeze`, 3 s, `resume`): a
  // sala solta o socket na suspensão, guarda o lugar e entra de novo na volta.
  const socketsAntesDaAba = kid.rede.sockets()
  await kid.page.evaluate(() => document.dispatchEvent(new Event('freeze')))
  await kid.page.waitForTimeout(3_000)
  inicio = performance.now()
  await kid.page.evaluate(() => document.dispatchEvent(new Event('resume')))
  await expect
    .poll(() => kid.rede.sockets(), {
      timeout: 30_000,
      intervals: [20],
      message: `a volta da aba abre um socket novo (fechamentos: ${JSON.stringify(kid.rede.fechamentos())})`,
    })
    .toBeGreaterThan(socketsAntesDaAba)
  medir('crianca_aba_volta_ate_socket_ms', inicio)
  await expect(voltando).toBeHidden({ timeout: 30_000 })
  const depoisDaAba = await screenOf(kid.page, 60_000)
  expect((await facts(depoisDaAba)).slot, 'a aba volta ao mesmo lugar').toBe(vaga)
  await andar(kid, browserName, 'crianca_toque_depois_da_aba_ms')
  medir('crianca_aba_volta_ate_mover_ms', inicio)

  // A tela gira (o tablet deitado): a sala se ajeita na largura nova e o jogo segue no toque.
  const empe = kid.page.viewportSize()
  if (!empe) throw new Error('O tablet não tem tamanho de tela.')
  await kid.page.setViewportSize({ width: empe.height, height: empe.width })
  await cabeNaLargura(kid.page, 'a partida no tablet deitado')
  await andar(kid, browserName, 'crianca_toque_tablet_deitado_ms')
  await kid.page.setViewportSize(empe)

  // A criança sai pelo toque, com a confirmação; a partida continua para os outros.
  await kid.page.getByRole('button', { name: 'Sair da sala' }).first().tap()
  const sair = kid.page.getByRole('dialog', { name: 'Sair da sala?' })
  await expect(sair).toBeVisible()
  await semBarreiras(kid.page, 'body', 'a confirmação de saída no tablet')
  await sair.getByRole('button', { name: 'Sair da sala' }).tap()
  await kid.page.waitForURL(/\/estudio/, { timeout: 30_000 })
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')
  await andar(visitor, browserName, 'convidado_toque_depois_da_saida_ms')

  // Quem abriu encerra: a sala fecha no celular do convidado.
  inicio = performance.now()
  await online(host.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(host, 'closed')
  await expect(visitor.page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
    timeout: 60_000,
  })
  medir('convidado_sala_fechou_ms', inicio)
  await semBarreiras(visitor.page, 'body', 'a sala fechou, no celular')

  const trafego = {
    crianca: { ...kid.rede.contagem(), fechamentos: kid.rede.fechamentos() },
    convidado: { ...visitor.rede.contagem(), fechamentos: visitor.rede.fechamentos() },
  }
  const resultado = { medidas, trafego }
  console.log(`[MP-57 medidas] ${JSON.stringify(resultado)}`)
  writeFileSync(testInfo.outputPath('medidas-mp57.json'), `${JSON.stringify(resultado, null, 2)}\n`)
})

/** O painel "Jogar junto" do editor da criança no app Kids (a sala que ela abre). */
const jogarJunto = (page: Page) => page.locator('[data-multiplayer-online][data-variant="child"]')

/** A criança de outra família abre o link do convite, entra com o código dela e pede para entrar. */
async function criancaPede(pessoa: Pessoa, origem: string, acesso: string, convite: string) {
  const convidada = pessoa.page.getByRole('heading', { name: 'Você recebeu um convite para jogar' })
  await pessoa.page.goto(`${origem}/sala#${convite}`)
  await expect(convidada).toBeVisible({ timeout: 30_000 })
  await pessoa.page.getByRole('link', { name: 'Entrar com a minha conta' }).tap()
  await enterKidsCode(pessoa.page, acesso, 'tap')
  await pessoa.page.waitForURL(`${origem}/sala`, { timeout: 30_000 })
  await expect(convidada).toBeVisible({ timeout: 30_000 })
  const pedir = pessoa.page.getByRole('button', { name: 'Pedir para entrar' })
  await expect(pedir).toBeEnabled({ timeout: 30_000 })
  await pedir.tap()
  await expect(pessoa.page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
}

/** O convidado entra com o código dele, cola o link do convite e pede para entrar. */
async function convidadoPede(
  pessoa: Pessoa,
  convidado: { origin: string; nickname: string; code: string },
  convite: string,
) {
  await pessoa.page.goto(`${convidado.origin}/convidado#${convidado.code}`)
  await expect(pessoa.page.getByRole('heading', { name: 'Entrar como convidado' })).toBeVisible({
    timeout: 60_000,
  })
  await pessoa.page.getByRole('button', { name: 'Entrar', exact: true }).tap()
  await expect(
    pessoa.page.getByRole('heading', { name: `Oi, ${convidado.nickname}!` }),
  ).toBeVisible({ timeout: 60_000 })
  await pessoa.page.getByLabel('Convite').fill(`${convidado.origin}/sala#${convite}`)
  await pessoa.page.getByRole('button', { name: 'Pedir para entrar' }).tap()
  await expect(pessoa.page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 60_000,
  })
}

/** A criança anfitriã aprova o pedido de `apelido` no painel "Jogar junto" do editor dela. */
async function anfitriaAprova(anfitria: Pessoa, apelido: string) {
  const pedidos = jogarJunto(anfitria.page).locator('[data-online-requests]')
  await expect(pedidos).toContainText(apelido, { timeout: 30_000 })
  const linha = pedidos.locator('div').filter({ hasText: apelido }).last()
  await linha.getByRole('button', { name: 'Aprovar' }).click()
  await expect(pedidos).not.toContainText(apelido, { timeout: 30_000 })
}

/** O pedido aprovado leva à sala: "Você está na sala" e "Estou pronto" pelo toque. */
async function naSala(pessoa: Pessoa, caminho: RegExp) {
  await pessoa.page.waitForURL(caminho, { timeout: 60_000 })
  await expect(pessoa.page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 60_000,
  })
}

test('MP-57: a criança abre a sala pelo app Kids; quatro jogam, a quinta ouve que a sala está cheia; a permissão tirada e o tempo do dia com a tela aberta', async ({
  browser,
  browserName,
}, testInfo) => {
  test.setTimeout(600_000)
  const aparelhos = APARELHOS[testInfo.project.name]
  if (!aparelhos) throw new Error(`Projeto sem aparelhos: ${testInfo.project.name}`)
  const medidasDaSala: Record<string, number | string> = { navegador: testInfo.project.name }
  const medirAqui = (nome: string, inicio: number) => {
    medidasDaSala[nome] = Math.round(performance.now() - inicio)
  }

  // A anfitriã: a criança no tablet deitado (o editor), na sessão de estudo dela no app Kids.
  const lia = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca?quem=lia',
  )
  const tabletDeitado: Aparelho = {
    nome: `${aparelhos.tablet.nome}, deitado`,
    opcoes: {
      ...aparelhos.tablet.opcoes,
      viewport: {
        width: aparelhos.tablet.opcoes.viewport?.height ?? 1080,
        height: aparelhos.tablet.opcoes.viewport?.width ?? 810,
      },
    },
  }
  const anfitria = await abrirAparelho(browser, tabletDeitado, REDE_BOA, 'anfitriã', 57_101)
  await anfitria.page.goto(`${lia.origin}/login?next=%2Festudio`)
  await enterKidsCode(anfitria.page, lia.code, 'tap')
  await anfitria.page.waitForURL(`${lia.origin}/estudio`, { timeout: 60_000 })
  // O projeto da criança com o Multiplayer: "Trazer um jogo" da galeria do Estúdio dela.
  let inicio = performance.now()
  await anfitria.page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(project),
  })
  await anfitria.page.getByRole('tab', { name: 'Jogar junto' }).click({ timeout: 60_000 })
  medirAqui('anfitria_projeto_ate_jogar_junto_ms', inicio)
  const painel = jogarJunto(anfitria.page)
  await expect(painel).toBeVisible({ timeout: 30_000 })
  inicio = performance.now()
  await painel.getByRole('button', { name: 'Abrir a sala online' }).click()
  await expect(painel).toHaveAttribute('data-phase', 'lobby', { timeout: 90_000 })
  medirAqui('anfitria_sala_aberta_no_kids_ms', inicio)
  const link = painel.locator('[data-online-invitation-link]')
  await expect(link).toHaveAttribute('data-online-invitation-link', /\/sala#[A-Za-z0-9_-]{43}$/, {
    timeout: 30_000,
  })
  const convite = ((await link.getAttribute('data-online-invitation-link')) ?? '').split('#')[1]
  if (!convite) throw new Error('O convite da sala da criança não apareceu.')
  await semBarreiras(anfitria.page, '[data-multiplayer-online]', 'o Jogar junto no tablet')

  // Segunda pessoa: o convidado da família da anfitriã, no celular.
  const g1 = await ensaio<{ origin: string; nickname: string; code: string; id: string }>(
    '/ensaio/kids/convidado?numero=21',
  )
  const convidado1 = await abrirAparelho(
    browser,
    aparelhos.celular,
    REDE_BOA,
    'convidado 1',
    57_102,
  )
  await convidadoPede(convidado1, g1, convite)
  await guardianApprovesSomeone(`convidado&id=${g1.id}`)
  await anfitriaAprova(anfitria, g1.nickname)
  await naSala(convidado1, /\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/)

  // Terceira e quarta: duas crianças de OUTRA família, cada uma no seu tablet. A Nina tem pouco
  // tempo hoje (o responsável combinou): o fim do dia dela chega no meio da partida.
  const theoAcesso = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca?quem=theo',
  )
  const theo = await abrirAparelho(browser, aparelhos.tablet, REDE_BOA, 'Theo', 57_103)
  await criancaPede(theo, theoAcesso.origin, theoAcesso.code, convite)
  await guardianApprovesSomeone('theo')
  await anfitriaAprova(anfitria, theoAcesso.nickname)
  await naSala(theo, /\/sala\/[0-9a-f-]{36}\?g=\d+$/)

  const ninaAcesso = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca?quem=nina',
  )
  const nina = await abrirAparelho(browser, aparelhos.tablet, REDE_BOA, 'Nina', 57_104)
  await criancaPede(nina, ninaAcesso.origin, ninaAcesso.code, convite)
  await guardianApprovesSomeone('nina')
  // O tempo de hoje da Nina: 150 s a partir de agora (o relógio do dia do Members do ensaio).
  await ensaio('/ensaio/kids/tempo?quem=nina&segundos=150')
  const fimDoDiaDaNina = performance.now() + 150_000
  await anfitriaAprova(anfitria, ninaAcesso.nickname)
  await naSala(nina, /\/sala\/[0-9a-f-]{36}\?g=\d+$/)
  await nina.page.getByRole('button', { name: 'Estou pronto' }).tap()
  await expect(painel.locator('[data-online-status]')).toContainText('Na sala: 4 de 4', {
    timeout: 30_000,
  })

  // A quinta pessoa: outro convidado. O responsável deixa, quem abriu aprova, e a sala recusa o
  // lugar: a frase clara de sala cheia, sem tela quebrada.
  const g2 = await ensaio<{ origin: string; nickname: string; code: string; id: string }>(
    '/ensaio/kids/convidado?numero=22',
  )
  const quinta = await abrirAparelho(browser, aparelhos.celular, REDE_BOA, 'quinta', 57_105)
  await convidadoPede(quinta, g2, convite)
  await guardianApprovesSomeone(`convidado&id=${g2.id}`)
  await anfitriaAprova(anfitria, g2.nickname)
  await quinta.page.waitForURL(/\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
  const cheia = quinta.page.getByRole('dialog', { name: 'Desta vez não deu' })
  await expect(cheia).toBeVisible({ timeout: 60_000 })
  await expect(cheia).toContainText('Esta sala já tem quatro jogadores. Tente de novo mais tarde.')
  await expect(cheia.getByRole('link', { name: 'Voltar' })).toBeVisible()
  await semBarreiras(quinta.page, 'body', 'a sala cheia no celular')
  await cabeNaLargura(quinta.page, 'a sala cheia no celular')
  await expect(painel.locator('[data-online-status]')).toContainText('Na sala: 4 de 4')

  // Todo mundo pronto; a anfitriã começa a partida pelo editor dela.
  for (const pessoa of [convidado1, theo]) {
    await expect(pessoa.page.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
      'Na sala: 4 de 4.',
      { timeout: 60_000 },
    )
    await pessoa.page.getByRole('button', { name: 'Estou pronto' }).tap()
  }
  await painel.getByRole('button', { name: 'Estou pronto' }).click()
  await expect(painel.locator('[data-online-status]')).toContainText('Prontos: 4', {
    timeout: 60_000,
  })
  inicio = performance.now()
  await painel.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(painel).toHaveAttribute('data-phase', 'playing', { timeout: 60_000 })
  for (const [pessoa, nome] of [
    [convidado1, 'convidado1'],
    [theo, 'theo'],
    [nina, 'nina'],
  ] as const) {
    const screen = await screenOf(pessoa.page, 60_000)
    medirAqui(`${nome}_partida_na_tela_ms`, inicio)
    expect((await facts(screen)).players, `${nome} vê os quatro na partida`).toBe(4)
  }
  // O leitor de tela ouve que a partida começou (a região viva da sala).
  await expect(
    convidado1.page.getByRole('status').filter({ hasText: 'A partida começou.' }),
  ).toBeAttached({ timeout: 15_000 })
  await andar(convidado1, browserName, 'convidado1_toque_ate_mover_ms')

  // O responsável do Theo tira a permissão "Entrar em salas de jogo de outras pessoas" com a tela
  // dele aberta: o Members avisa as salas na hora, a sala reconfere e tira só o Theo.
  inicio = performance.now()
  await ensaio('/ensaio/kids/responsavel/tirar-permissao?quem=theo')
  const theoFora = theo.page.getByRole('dialog', { name: 'Você não está mais nesta sala.' })
  await expect(theoFora).toBeVisible({ timeout: 30_000 })
  medirAqui('theo_permissao_tirada_ate_aviso_ms', inicio)
  await expect(theoFora.getByRole('link', { name: 'Voltar para o Estúdio' })).toBeVisible()
  await semBarreiras(theo.page, 'body', 'a criança tirada pelo responsável, no tablet')
  await cabeNaLargura(theo.page, 'a criança tirada pelo responsável, no tablet')
  await expect(painel).toHaveAttribute('data-phase', 'playing')
  await andar(convidado1, browserName, 'convidado1_toque_depois_da_permissao_ms')

  // O tempo de hoje da Nina: o aviso de 2 minutos aparece na partida; no fim, só ela sai.
  const tempo = nina.page.getByRole('alertdialog', { name: 'Seu tempo de hoje está acabando' })
  await expect(tempo).toBeVisible({ timeout: Math.max(5_000, fimDoDiaDaNina - performance.now()) })
  await expect(tempo).toContainText('Em 2 minutos você sai da sala. Os outros continuam jogando.')
  await semBarreiras(nina.page, 'body', 'o aviso do tempo de hoje, no tablet')
  await tempo.getByRole('button', { name: 'Entendi' }).tap()
  await expect(tempo).toBeHidden()
  // No fim do dia, o relógio da página fecha a área (a janela "O tempo de hoje acabou", com o resto
  // da página parado) e a sala solta a Nina; a sala também tira o lugar dela no fim do direito.
  const acabou = nina.page.getByRole('alertdialog', {
    name: /O tempo de hoje acabou|Por hoje é só/,
  })
  await expect(acabou).toBeVisible({
    timeout: Math.max(30_000, fimDoDiaDaNina - performance.now() + 30_000),
  })
  medidasDaSala.nina_fim_do_dia_ate_aviso_ms = Math.round(performance.now() - fimDoDiaDaNina)
  await expect(acabou).toContainText('Seu trabalho está guardado.')
  await semBarreiras(nina.page, 'body', 'o fim do tempo de hoje, no tablet')
  await cabeNaLargura(nina.page, 'o fim do tempo de hoje, no tablet')
  await expect(painel).toHaveAttribute('data-phase', 'playing')
  await andar(convidado1, browserName, 'convidado1_toque_depois_do_tempo_ms')

  // A anfitriã encerra: a sala fecha no celular do convidado.
  inicio = performance.now()
  await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
  await expect(convidado1.page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
    timeout: 60_000,
  })
  medirAqui('convidado1_sala_fechou_ms', inicio)
  console.log(`[MP-57 parte 2 medidas] ${JSON.stringify(medidasDaSala)}`)
  writeFileSync(
    testInfo.outputPath('medidas-mp57-parte2.json'),
    `${JSON.stringify(medidasDaSala, null, 2)}\n`,
  )
})

/**
 * MP-45: a rede de um aparelho no Chromium pelo protocolo do navegador
 * (`Network.emulateNetworkConditions`), por cima da rota com atraso do contexto. Vale para o HTTP da
 * página (a rota continua a requisição pela pilha de rede do navegador); o socket da sala passa
 * pela rota do Playwright (`routeWebSocket`), que já tem o atraso, a perda e a queda da rede dele.
 */
interface CondicoesCdp {
  readonly nome: string
  readonly latency: number
  readonly downloadThroughput: number
  readonly uploadThroughput: number
}
const WIFI_CDP: CondicoesCdp = {
  nome: 'Wi-Fi (CDP: 10 ms, 30 Mbit/s de descida, 15 de subida)',
  latency: 10,
  downloadThroughput: 3_750_000,
  uploadThroughput: 1_875_000,
}
const MOVEL_3G_CDP: CondicoesCdp = {
  nome: '3G fraco (CDP: 300 ms, 1,6 Mbit/s de descida, 750 kbit/s de subida)',
  latency: 300,
  downloadThroughput: 200_000,
  uploadThroughput: 93_750,
}

/**
 * A sessão do protocolo de cada página fica aberta: a emulação da rede vale enquanto a sessão que a
 * pediu existir (desligar a sessão desfaz a emulação, e a primeira rodada mediu a rede sem ela).
 */
const sessoesCdp = new WeakMap<Page, CDPSession>()
async function redeCdp(page: Page, condicoes: CondicoesCdp, offline = false) {
  let cdp = sessoesCdp.get(page)
  if (!cdp) {
    cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    sessoesCdp.set(page, cdp)
  }
  await cdp.send('Network.emulateNetworkConditions', {
    offline,
    latency: condicoes.latency,
    downloadThroughput: condicoes.downloadThroughput,
    uploadThroughput: condicoes.uploadThroughput,
  })
}

/** A ida e volta do HTTP da página (a mediana de três pedidos sem cache), em ms. */
async function idaEVolta(page: Page): Promise<number> {
  const tempos: number[] = []
  for (let vez = 0; vez < 3; vez++)
    tempos.push(
      await page.evaluate(async () => {
        const inicio = performance.now()
        await fetch(`${location.origin}/favicon.ico?ida=${Math.random()}`, {
          cache: 'no-store',
        }).catch(() => null)
        return performance.now() - inicio
      }),
    )
  tempos.sort((a, b) => a - b)
  return Math.round(tempos[1] ?? 0)
}

/** Guarda na página tudo o que a região viva de chegadas e saídas disser (o leitor de tela ouve). */
async function ouvirChegadas(page: Page) {
  await page.evaluate(() => {
    const janela = window as unknown as { __chegadas?: string[] }
    janela.__chegadas = []
    const regiao = document.querySelector('[data-sala-chegadas]')
    if (!regiao) throw new Error('A sala não tem a região viva de chegadas e saídas.')
    const anotar = () => {
      const texto = (regiao.textContent ?? '').trim()
      if (texto && janela.__chegadas?.at(-1) !== texto) janela.__chegadas?.push(texto)
    }
    anotar()
    new MutationObserver(anotar).observe(regiao, {
      childList: true,
      characterData: true,
      subtree: true,
    })
  })
}
const chegadasOuvidas = (page: Page) =>
  page.evaluate(() => [...((window as unknown as { __chegadas?: string[] }).__chegadas ?? [])])
const esquecerChegadas = (page: Page) =>
  page.evaluate(() => {
    const janela = window as unknown as { __chegadas?: string[] }
    if (janela.__chegadas) janela.__chegadas.length = 0
  })
const semRegex = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A árvore de acessibilidade da sala tem o controle com este papel e este nome. */
function naArvore(arvore: string, papel: string, nome: string) {
  expect(
    new RegExp(`- ${papel} "${semRegex(nome)}"`).test(arvore),
    `a árvore de acessibilidade tem ${papel} "${nome}":\n${arvore}`,
  ).toBe(true)
}

/** O elemento com o foco agora: o nome que o leitor de tela lê e se o foco aparece na tela. */
async function focoAgora(page: Page) {
  return page.evaluate(() => {
    const ativo = document.activeElement as HTMLElement | null
    if (!ativo || ativo === document.body) return { nome: '', visivel: false, papel: '' }
    const estilo = getComputedStyle(ativo)
    const rotulado = ativo.getAttribute('aria-labelledby')
    const nome = (
      ativo.getAttribute('aria-label') ??
      (rotulado ? document.getElementById(rotulado)?.textContent : null) ??
      ativo.querySelector('.kz-botao__inteira')?.textContent ??
      ativo.textContent ??
      ''
    )
      .replace(/\s+/g, ' ')
      .trim()
    const contorno =
      estilo.outlineStyle !== 'none' && Number.parseFloat(estilo.outlineWidth || '0') >= 2
    return {
      nome,
      papel: ativo.getAttribute('role') ?? ativo.tagName.toLowerCase(),
      visivel: ativo.matches(':focus-visible') && (contorno || estilo.boxShadow !== 'none'),
    }
  })
}

/** Anda com o teclado (Tab ou Shift+Tab) e devolve, na ordem, o nome de cada parada do foco. */
async function percorrer(page: Page, tecla: string, vezes: number) {
  const paradas: { nome: string; visivel: boolean; papel: string }[] = []
  for (let vez = 0; vez < vezes; vez++) {
    await page.keyboard.press(tecla)
    paradas.push(await focoAgora(page))
  }
  return paradas
}

/** `esperados` aparecem em `nomes`, nesta ordem (outros podem estar no meio). */
function naOrdem(nomes: readonly string[], esperados: readonly string[], label: string) {
  let desde = 0
  for (const esperado of esperados) {
    const achado = nomes.indexOf(esperado, desde)
    expect(achado, `${label}: "${esperado}" depois de ${JSON.stringify(nomes)}`).toBeGreaterThan(-1)
    desde = achado + 1
  }
}

/** A aba escondida ou de volta à frente (o que o navegador diz quando o aparelho apaga a tela). */
async function visibilidade(page: Page, estado: 'hidden' | 'visible') {
  await page.evaluate((agora) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => agora })
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => agora === 'hidden',
    })
    document.dispatchEvent(new Event('visibilitychange'))
  }, estado)
}

test('MP-45: a sala da criança no leitor de tela, no teclado e no toque; a aba suspensa e dois aparelhos em redes diferentes, com queda e volta', async ({
  browser,
  browserName,
}, testInfo) => {
  test.setTimeout(600_000)
  const aparelhos = APARELHOS[testInfo.project.name]
  if (!aparelhos) throw new Error(`Projeto sem aparelhos: ${testInfo.project.name}`)
  const chromium = browserName === 'chromium'
  const medidas45: Record<string, number | string | boolean | string[]> = {
    navegador: testInfo.project.name,
    tablet: aparelhos.tablet.nome,
    celular: aparelhos.celular.nome,
    rede_da_crianca: chromium ? `${REDE_BOA.nome} + ${WIFI_CDP.nome}` : REDE_BOA.nome,
    rede_do_convidado: chromium ? `${REDE_RUIM.nome} + ${MOVEL_3G_CDP.nome}` : REDE_RUIM.nome,
  }
  // O Tab do WebKit no macOS não passa por botões (só com Alt); no Linux do CI, passa.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

  // A pessoa da equipe abre a sala no editor, no computador.
  const host = await openEditor(browser, 'a')
  await online(host.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(host, 'lobby', 90_000)
  await online(host.page).getByRole('button', { name: 'Gerar o convite' }).click()
  const invitation = online(host.page).locator('[data-online-invitation-code]')
  await expect(invitation).toHaveText(/^[A-Za-z0-9_-]{43}$/, { timeout: 30_000 })
  const code = ((await invitation.textContent()) ?? '').trim()

  // A criança, no tablet e na Wi-Fi, entra pelo convite (como no primeiro caso).
  const child = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca',
  )
  const kid = await abrirAparelho(browser, aparelhos.tablet, REDE_BOA, 'criança', 45_001)
  await kid.page.goto(`${child.origin}/sala#${code}`)
  await expect(
    kid.page.getByRole('heading', { name: 'Você recebeu um convite para jogar' }),
  ).toBeVisible({ timeout: 30_000 })
  await kid.page.getByRole('link', { name: 'Entrar com a minha conta' }).tap()
  await enterKidsCode(kid.page, child.code, 'tap')
  await kid.page.waitForURL(`${child.origin}/sala`, { timeout: 30_000 })
  const pedirCrianca = kid.page.getByRole('button', { name: 'Pedir para entrar' })
  await expect(pedirCrianca).toBeEnabled({ timeout: 30_000 })
  await pedirCrianca.tap()
  await expect(kid.page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await guardianApproves('crianca')
  await hostApproves(host, child.nickname)
  await naSala(kid, /\/sala\/[0-9a-f-]{36}\?g=\d+$/)
  const salaDaCrianca = kid.page.locator('[data-sala-de-jogo]')

  // 1. O leitor de tela na sala de espera: a árvore de acessibilidade com os nomes e os papéis.
  // O jogo, escondido enquanto a partida não começa, fica fora da árvore.
  const espera = await salaDaCrianca.ariaSnapshot()
  naArvore(espera, 'heading', 'Você está na sala')
  naArvore(espera, 'button', 'Ajuda')
  naArvore(espera, 'button', 'Sair da sala')
  naArvore(espera, 'list', 'Lugares')
  naArvore(espera, 'button', 'Estou pronto')
  expect(/- region "Jogo"/.test(espera), `o jogo escondido fica fora da árvore:\n${espera}`).toBe(
    false,
  )
  // A região viva das chegadas e saídas existe desde a espera e é educada (não interrompe).
  const chegadas = kid.page.locator('[data-sala-chegadas]')
  await expect(chegadas).toHaveAttribute('aria-live', 'polite')
  await expect(chegadas).toHaveAttribute('role', 'status')
  await ouvirChegadas(kid.page)

  // O teclado na espera: Tab passa por Ajuda, Sair da sala e Estou pronto, nessa ordem, com o foco
  // à vista; Shift+Tab volta. "Estou pronto" só vale (e só recebe o foco) com a pessoa já na sala:
  // enquanto a tela diz "Entrando na sala…", ele fica desligado.
  await expect(salaDaCrianca.getByText(/^Na sala: \d de 4\./)).toBeVisible({ timeout: 30_000 })
  await expect(salaDaCrianca.getByRole('button', { name: 'Estou pronto' })).toBeEnabled()
  await kid.page.locator('body').evaluate((corpo) => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    corpo.focus()
  })
  const ida = await percorrer(kid.page, tab, 12)
  naOrdem(
    ida.map((parada) => parada.nome),
    ['Ajuda', 'Sair da sala', 'Estou pronto'],
    'o Tab na sala de espera',
  )
  for (const parada of ida.filter((p) =>
    ['Ajuda', 'Sair da sala', 'Estou pronto'].includes(p.nome),
  ))
    expect(parada.visivel, `o foco aparece em "${parada.nome}"`).toBe(true)
  await kid.page.getByRole('button', { name: 'Estou pronto' }).focus()
  const volta = await percorrer(kid.page, `Shift+${tab}`, 1)
  expect(volta[0]?.nome, 'Shift+Tab volta de "Estou pronto"').toBe('Sair da sala')
  await semBarreiras(kid.page, '[data-sala-de-jogo]', 'a sala de espera depois do teclado')

  // O convidado no celular, na rede móvel fraca. O mesmo convidado do responsável da criança com
  // um código novo (o responsável tem no máximo três convidados no ensaio).
  const guest = await ensaio<{ origin: string; nickname: string; code: string; id: string }>(
    '/ensaio/kids/convidado?numero=14',
  )
  const visitor = await abrirAparelho(browser, aparelhos.celular, REDE_RUIM, 'convidado', 45_002)
  await convidadoPede(visitor, guest, code)
  await guardianApprovesSomeone(`convidado&id=${guest.id}`)
  await hostApproves(host, guest.nickname)
  await naSala(visitor, /\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/)

  // O leitor de tela da criança ouve que o convidado entrou (sem lugar, o número do lugar).
  const entrou = new RegExp(`^(${semRegex(guest.nickname)}|Jogador [1-4]) entrou na sala\\.$`)
  await expect
    .poll(() => chegadasOuvidas(kid.page), {
      timeout: 30_000,
      message: 'a criança ouve que o convidado entrou',
    })
    .toEqual(expect.arrayContaining([expect.stringMatching(entrou)]))
  for (const ouvido of await chegadasOuvidas(kid.page))
    expect(ouvido, 'a pessoa nunca ouve a própria chegada').not.toMatch(/^Você /)
  medidas45.chegadas_na_espera = await chegadasOuvidas(kid.page)

  // 4. O toque: todo mundo pronto pelo toque; quem abriu começa a partida.
  for (const pessoa of [kid, visitor]) {
    await expect(pessoa.page.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
      'Na sala: 3 de 4.',
      { timeout: 60_000 },
    )
    await pessoa.page.getByRole('button', { name: 'Estou pronto' }).tap()
  }
  await online(host.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(host.page)).toContainText('Prontos: 3', { timeout: 60_000 })
  await online(host.page).getByRole('button', { name: 'Começar a partida' }).click()
  await expectPhase(host, 'playing')
  const kidScreen = await screenOf(kid.page, 60_000)
  await screenOf(visitor.page, 60_000)
  expect((await facts(kidScreen)).players).toBe(3)

  // 1. O leitor de tela na partida: o jogo, a barra da partida, as reações, a chave e o Denunciar.
  const partida = await salaDaCrianca.ariaSnapshot()
  naArvore(partida, 'region', 'Jogo')
  naArvore(partida, 'complementary', 'Partida')
  naArvore(partida, 'button', 'Ajuda')
  naArvore(partida, 'button', 'Sair da sala')
  for (const reacao of ['Boa!', 'Haha!', 'Uau!', 'Valeu!', 'De novo?', 'Espera!'])
    naArvore(partida, 'button', reacao)
  naArvore(partida, 'switch', 'Mostrar as reações dos outros')
  naArvore(partida, 'button', 'Denunciar')
  const barra = kid.page.getByRole('complementary', { name: 'Partida' })
  const naPartida = barra.getByRole('list').first().getByRole('listitem')
  await expect(naPartida).toHaveCount(3)

  // O teclado na partida: das reações à chave e ao Denunciar, com o foco à vista; a chave muda
  // pelo Espaço e o leitor de tela lê o estado dela.
  await barra.getByRole('button', { name: 'Boa!' }).focus()
  const pelaBarra = await percorrer(kid.page, tab, 7)
  naOrdem(
    pelaBarra.map((parada) => parada.nome),
    [
      'Haha!',
      'Uau!',
      'Valeu!',
      'De novo?',
      'Espera!',
      'Mostrar as reações dos outros',
      'Denunciar',
    ],
    'o Tab na barra da partida',
  )
  for (const parada of pelaBarra)
    expect(parada.visivel, `o foco aparece em "${parada.nome}"`).toBe(true)
  const chave = barra.getByRole('switch', { name: 'Mostrar as reações dos outros' })
  await chave.focus()
  await expect(chave).toHaveAttribute('aria-checked', 'true')
  await kid.page.keyboard.press('Space')
  await expect(chave).toHaveAttribute('aria-checked', 'false')
  await kid.page.keyboard.press('Space')
  await expect(chave).toHaveAttribute('aria-checked', 'true')
  const deVolta = await percorrer(kid.page, `Shift+${tab}`, 1)
  expect(deVolta[0]?.nome, 'Shift+Tab volta da chave para a última reação').toBe('Espera!')
  await semBarreiras(kid.page, '[data-sala-de-jogo]', 'a partida no tablet, depois do teclado')
  await semBarreiras(visitor.page, '[data-sala-de-jogo]', 'a partida no celular')

  // A reação pelo toque, do celular, chega ao tablet.
  await visitor.page
    .getByRole('complementary', { name: 'Partida' })
    .getByRole('button', { name: 'Valeu!' })
    .tap()
  await expect(naPartida.filter({ hasText: guest.nickname })).toContainText('Valeu!', {
    timeout: 10_000,
  })

  // 3. Dois aparelhos em redes diferentes. No Chromium, o protocolo do navegador põe a Wi-Fi no
  // tablet e o 3G fraco no celular (por cima da rota com atraso); nos outros, a rota com atraso de
  // cada contexto. A ida e volta do HTTP de cada aparelho mostra as duas redes.
  if (chromium) {
    const soRota = await idaEVolta(visitor.page)
    await redeCdp(kid.page, WIFI_CDP)
    await redeCdp(visitor.page, MOVEL_3G_CDP)
    const comProtocolo = await idaEVolta(visitor.page)
    medidas45.convidado_ida_e_volta_so_rota_ms = soRota
    // A latência do protocolo soma à da rota em cada pedido (a mediana tira a variação).
    expect(
      comProtocolo - soRota,
      `o 3G do protocolo vale no celular (${soRota} ms só com a rota, ${comProtocolo} ms com ele)`,
    ).toBeGreaterThanOrEqual(MOVEL_3G_CDP.latency - 100)
  }
  const idaCrianca = await idaEVolta(kid.page)
  const idaConvidado = await idaEVolta(visitor.page)
  medidas45.crianca_ida_e_volta_http_ms = idaCrianca
  medidas45.convidado_ida_e_volta_http_ms = idaConvidado
  expect(idaConvidado, 'a rede do celular é a fraca').toBeGreaterThanOrEqual(2 * REDE_RUIM.atrasoMs)
  expect(idaCrianca, 'a rede do tablet é a boa').toBeLessThan(idaConvidado)
  await andar(kid, browserName, 'mp45_crianca_toque_wifi_ms')
  await andar(visitor, browserName, 'mp45_convidado_toque_3g_ms')

  // A rede do celular cai no meio da partida e fica 10 s fora: a sala segue com a criança, e o
  // convidado volta ao MESMO lugar. No Chromium a queda também é a do protocolo (`offline`).
  const vagaDoConvidado = (await facts(await screenOf(visitor.page))).slot
  const socketsDoConvidado = visitor.rede.sockets()
  let inicio = performance.now()
  await visitor.rede.cair()
  if (chromium) await redeCdp(visitor.page, MOVEL_3G_CDP, true)
  const voltandoConvidado = visitor.page.getByRole('alertdialog', {
    name: 'Voltando para a partida…',
  })
  await expect(voltandoConvidado).toBeVisible({ timeout: 15_000 })
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')
  await andar(kid, browserName, 'mp45_crianca_toque_com_o_convidado_fora_ms')
  const fora = performance.now() - inicio
  if (fora < 10_000) await visitor.page.waitForTimeout(10_000 - fora)
  inicio = performance.now()
  await visitor.rede.voltar()
  // O `setOffline` do Playwright desliga a emulação do protocolo; o 3G volta junto com a rede.
  if (chromium) await redeCdp(visitor.page, MOVEL_3G_CDP)
  await expect
    .poll(() => visitor.rede.sockets(), { timeout: 60_000, intervals: [50] })
    .toBeGreaterThan(socketsDoConvidado)
  await expect(voltandoConvidado).toBeHidden({ timeout: 60_000 })
  medidas45.convidado_rede_volta_ate_partida_ms = Math.round(performance.now() - inicio)
  const depoisDaQueda = await screenOf(visitor.page, 60_000)
  expect((await facts(depoisDaQueda)).slot, 'o convidado volta ao mesmo lugar').toBe(
    vagaDoConvidado,
  )
  expect((await facts(depoisDaQueda)).players, 'ninguém a mais depois da volta').toBe(3)
  await andar(visitor, browserName, 'mp45_convidado_toque_depois_da_volta_ms')

  // 2. A aba suspensa (o tablet apaga a tela). Em todos: a aba fica escondida
  // (`visibilitychange`). No Chromium, a aba é congelada pelo protocolo (`Page.setWebLifecycleState`
  // frozen e depois active) por 5 s. No Firefox e no WebKit, sem como congelar, a página recebe os
  // eventos do ciclo de vida que o navegador do aparelho manda (`freeze`, 5 s, `resume`). Na volta:
  // o MESMO lugar, sem lugar repetido, ninguém a mais, e o convidado jogou durante a suspensão. As
  // batidas de um relógio de 100 ms e os eventos que a página viu ficam nas medidas: o primeiro
  // caso viu o congelamento do protocolo sem `freeze` nem `resume` na página (run 51871963957).
  const vagaDaCrianca = (await facts(kidScreen)).slot
  await kid.page.evaluate(() => {
    const janela = window as unknown as { __batidas?: number; __ciclo?: string[] }
    janela.__batidas = 0
    janela.__ciclo = []
    setInterval(() => {
      janela.__batidas = (janela.__batidas ?? 0) + 1
    }, 100)
    for (const evento of ['freeze', 'resume', 'visibilitychange'])
      document.addEventListener(evento, () =>
        janela.__ciclo?.push(`${evento}:${document.visibilityState}`),
      )
  })
  await visibilidade(kid.page, 'hidden')
  const batidasAntes = await kid.page.evaluate(
    () => (window as unknown as { __batidas: number }).__batidas,
  )
  const suspensa = performance.now()
  if (chromium) {
    const cdp = await kid.page.context().newCDPSession(kid.page)
    await cdp.send('Page.enable')
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' })
    await andar(visitor, browserName, 'mp45_convidado_toque_com_a_aba_congelada_ms')
    const resto = 5_000 - (performance.now() - suspensa)
    if (resto > 0) await new Promise((pronto) => setTimeout(pronto, resto))
    await cdp.send('Page.setWebLifecycleState', { state: 'active' })
    await cdp.detach()
  } else {
    await kid.page.evaluate(() => document.dispatchEvent(new Event('freeze')))
    await andar(visitor, browserName, 'mp45_convidado_toque_com_a_aba_suspensa_ms')
    const resto = 5_000 - (performance.now() - suspensa)
    if (resto > 0) await kid.page.waitForTimeout(resto)
    await kid.page.evaluate(() => document.dispatchEvent(new Event('resume')))
  }
  const tempoSuspensa = performance.now() - suspensa
  const batidasDepois = await kid.page.evaluate(
    () => (window as unknown as { __batidas: number }).__batidas,
  )
  // Quantas batidas de 100 ms a página deu durante a suspensão (congelada de verdade: quase 0).
  medidas45.crianca_batidas_na_suspensao = batidasDepois - batidasAntes
  medidas45.crianca_suspensao_ms = Math.round(tempoSuspensa)
  await visibilidade(kid.page, 'visible')
  medidas45.crianca_ciclo_de_vida_visto = await kid.page.evaluate(() => [
    ...((window as unknown as { __ciclo?: string[] }).__ciclo ?? []),
  ])
  inicio = performance.now()
  const voltandoCrianca = kid.page.getByRole('alertdialog', { name: 'Voltando para a partida…' })
  await expect(voltandoCrianca).toBeHidden({ timeout: 60_000 })
  const depoisDaAba = await screenOf(kid.page, 60_000)
  expect((await facts(depoisDaAba)).slot, 'a aba volta ao mesmo lugar').toBe(vagaDaCrianca)
  expect((await facts(depoisDaAba)).players, 'sem lugar repetido nem quinto').toBe(3)
  await expect(naPartida).toHaveCount(3)
  await andar(kid, browserName, 'mp45_crianca_toque_depois_da_aba_ms')
  medidas45.crianca_aba_volta_ate_mover_ms = Math.round(performance.now() - inicio)
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')

  // 1. A saída anunciada: o convidado sai pelo toque, com a confirmação, e a criança ouve quem saiu.
  await expect(naPartida.filter({ hasText: guest.nickname })).toHaveCount(1)
  await esquecerChegadas(kid.page)
  await visitor.page.getByRole('button', { name: 'Sair da sala' }).first().tap()
  const sair = visitor.page.getByRole('dialog', { name: 'Sair da sala?' })
  await expect(sair).toBeVisible()
  await sair.getByRole('button', { name: 'Sair da sala' }).tap()
  await visitor.page.waitForURL(/\/convidado$/, { timeout: 30_000 })
  await expect
    .poll(() => chegadasOuvidas(kid.page), {
      timeout: 30_000,
      message: 'a criança ouve que o convidado saiu',
    })
    .toContain(`${guest.nickname} saiu da sala.`)
  await expect(naPartida).toHaveCount(2, { timeout: 30_000 })
  await semBarreiras(kid.page, '[data-sala-de-jogo]', 'a partida depois da saída anunciada')

  // Quem abriu encerra: a sala fecha no tablet.
  await online(host.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(host, 'closed')
  await expect(kid.page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
    timeout: 60_000,
  })
  await semBarreiras(kid.page, 'body', 'a sala fechou, no tablet')
  const resultado = {
    medidas: { ...medidas45, ...medidas },
    trafego: {
      crianca: { ...kid.rede.contagem(), fechamentos: kid.rede.fechamentos() },
      convidado: { ...visitor.rede.contagem(), fechamentos: visitor.rede.fechamentos() },
    },
  }
  console.log(`[MP-45 aparelhos] ${JSON.stringify(resultado)}`)
  writeFileSync(testInfo.outputPath('medidas-mp45.json'), `${JSON.stringify(resultado, null, 2)}\n`)
})
