import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import {
  type Browser,
  type BrowserContextOptions,
  devices,
  expect,
  type Frame,
  type Locator,
  type Page,
  test,
} from '@playwright/test'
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
 * volta ao mesmo lugar. O convidado passa por uma piscada da rede (3 s sem nada) sem cair. No
 * Chromium, a aba da criança também é suspensa e retomada. O tablet gira no meio da partida. Mede
 * o tempo até cada tela abrir e até a próxima ação, e passa o Axe nas telas da sala no toque.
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
  const { approved } = await ensaio<{ approved: number }>(
    `/ensaio/kids/responsavel/aprovar?quem=${who}`,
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
  await expect(kid.page.getByRole('heading', { name: 'Quem vai entrar?' })).toBeVisible({
    timeout: 30_000,
  })
  await kid.page.getByRole('link', { name: /Eu sou criador\(a\)/ }).tap()
  await kid.page.getByLabel('Código de acesso').fill(child.code)
  const enter = kid.page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(enter).toBeEnabled({ timeout: 30_000 })
  await enter.tap()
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
  const kidScreenDepois = await screenOf(kid.page, 60_000)
  expect((await facts(kidScreenDepois)).slot, 'a criança volta ao mesmo lugar').toBe(vaga)
  expect((await facts(kidScreenDepois)).players).toBe(3)
  await andar(kid, browserName, 'crianca_toque_depois_da_volta_ms')
  await expect(online(host.page)).toHaveAttribute('data-phase', 'playing')

  // A aba suspensa e a volta (o tablet apaga a tela ou a criança troca de app). Só o Chromium
  // congela a página de verdade pelo protocolo dele: a página recebe `freeze` e `resume` (contados
  // aqui, para provar que a suspensão aconteceu) e a criança volta a jogar no mesmo lugar.
  if (browserName === 'chromium') {
    await kid.page.evaluate(() => {
      const ciclo = { congelou: 0, voltou: 0 }
      Reflect.set(window, '__cicloDaAba', ciclo)
      document.addEventListener('freeze', () => ciclo.congelou++)
      document.addEventListener('resume', () => ciclo.voltou++)
    })
    const cdp = await kid.page.context().newCDPSession(kid.page)
    const socketsAntes = kid.rede.sockets()
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' })
    await host.page.waitForTimeout(3_000)
    inicio = performance.now()
    await cdp.send('Page.setWebLifecycleState', { state: 'active' })
    const ciclo = await kid.page.evaluate(() => Reflect.get(window, '__cicloDaAba'))
    expect(ciclo, 'a página foi suspensa e voltou').toEqual({ congelou: 1, voltou: 1 })
    await expect(voltando).toBeHidden({ timeout: 30_000 })
    const depoisDaAba = await screenOf(kid.page, 60_000)
    expect((await facts(depoisDaAba)).slot, 'a aba volta ao mesmo lugar').toBe(vaga)
    await andar(kid, browserName, 'crianca_toque_depois_da_aba_ms')
    medir('crianca_aba_volta_ate_mover_ms', inicio)
    medidas.crianca_aba_sockets_novos = kid.rede.sockets() - socketsAntes
    await cdp.detach()
  }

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
