import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, expect, type Page, test } from '@playwright/test'
import { enterKidsCode } from './fixtures/kids-code-entry'

/**
 * MP-45 no navegador (`playwright.multiplayer-online-mural-familia.config.ts`, job
 * `multiplayer-mural-familia`), sobre o ensaio das telas da criança com o Estúdio dela
 * (`multiplayer/tests/e2e/online-stack.ts` com `MP_ONLINE_STACK_MURAL=1` e
 * `MP_ONLINE_STACK_FAMILIA=1`): Auth, borda, serviço de salas com o kernel certificado e a regra
 * do Members, o build de produção do Kids e o do Família, cada um atrás da sua porta HTTPS, o
 * serviço de versões do studio-runtime, o bucket privado do R2 do app e o Hub do ensaio.
 *
 * 1. A sala do jogo de OUTRO autor, a partir da publicação visível no Mural: o jogo da Lia aparece
 *    no Mural do Theo; o player ainda recusa o jogo com o Multiplayer (a extensão está na lista das
 *    que não saíram, `STUDIO_UNRELEASED_EXTENSION_IDS`), e por isso o botão "Jogar junto" do player
 *    não aparece: o Theo abre a sala pelo endereço dela (`/jogar/<id>/sala`, o mesmo que o botão
 *    abre). A sala nasce pelo direito de hospedar do Theo (a chave da Lia desligada não pesa; a da
 *    Nina, desligada, a leva de volta ao jogo), com a Lia no vínculo e no crédito, e fecha com o
 *    motivo quando o jogo sai do Mural.
 * 2. A sala do adulto pelo convite do Família: a Lia abre a sala no Estúdio dela; o responsável do
 *    Theo recebe o convite do Kids, segue o "É adulto?" até o Família, entra com a conta e volta ao
 *    convite; sem uma criança dele na sala, ouve o motivo; com o Theo na sala, pede, a Lia aprova e
 *    ele joga com o primeiro nome, reações prontas e sem chat.
 *
 * As contas do ensaio são fixas e os casos mudam as salas delas: cada navegador roda com o seu
 * ensaio (`--project`), e os dois casos correm na ordem (um só worker). Cada caso arruma as chaves
 * de que precisa: a falha de um não esconde o outro.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5414}`
const logs: string[] = []
let project = ''

test.beforeAll(() => {
  project = execFileSync(
    'bun',
    ['--no-env-file', 'packages/studio/e2e/fixtures/multiplayer-editor-lab/project.ts'],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
})

test.afterEach(({ browserName }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus)
    console.log(`[${browserName}] console das telas:\n${logs.slice(-80).join('\n')}`)
})

/** Uma rota do ensaio (as contas e o estado que só o ensaio conhece). */
async function ensaio<T>(path: string): Promise<T> {
  const response = await fetch(`${stack}${path}`, { method: 'POST' })
  const body = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${body}`)
  return JSON.parse(body) as T
}

/** Uma pessoa num aparelho próprio (os apps do ensaio são HTTPS com o certificado do ensaio). */
async function abrir(browser: Browser, quem: string): Promise<Page> {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 900 },
  })
  const page = await context.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      logs.push(`[${quem}] ${message.text()}`)
  })
  page.on('pageerror', (error) => logs.push(`[${quem}] erro da página: ${error.message}`))
  return page
}

/** A criança entra no app Kids com o código do aparelho e chega ao Estúdio dela. */
async function criancaEntra(page: Page, quem: 'lia' | 'theo' | 'nina') {
  const acesso = await ensaio<{ origin: string; nickname: string; code: string }>(
    `/ensaio/kids/crianca?quem=${quem}`,
  )
  await page.goto(`${acesso.origin}/login?next=%2Festudio`)
  await enterKidsCode(page, acesso.code, 'click')
  await page.waitForURL(`${acesso.origin}/estudio`, { timeout: 60_000 })
  return acesso
}

/** O Axe das telas (sérias e críticas barram; o quadro do jogo fica de fora). */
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

/** O painel "Jogar junto" de quem abre a sala (o Estúdio ou a sala do jogo publicado). */
const painelDaSala = (page: Page) => page.locator('[data-multiplayer-online][data-variant="child"]')

/** Quem abriu aprova o pedido de `nome` no painel dele. */
async function aprova(page: Page, nome: string) {
  const pedidos = painelDaSala(page).locator('[data-online-requests]')
  await expect(pedidos).toContainText(nome, { timeout: 30_000 })
  const linha = pedidos.locator('div').filter({ hasText: nome }).last()
  await linha.getByRole('button', { name: 'Aprovar' }).click()
  await expect(pedidos).not.toContainText(nome, { timeout: 30_000 })
}

/**
 * A criança abre o convite do Kids com a sessão dela e pede para entrar. Da família de quem abriu a
 * sala, o pedido já sai com o sim do responsável ("Seu responsável deixou"); de outra família, espera
 * o responsável ("Pedido enviado").
 */
async function criancaPede(
  page: Page,
  origin: string,
  convite: string,
  espera: 'Pedido enviado' | 'Seu responsável deixou',
) {
  await page.goto(`${origin}/sala#${convite}`)
  await expect(
    page.getByRole('heading', { name: 'Você recebeu um convite para jogar' }),
  ).toBeVisible({ timeout: 30_000 })
  const pedir = page.getByRole('button', { name: 'Pedir para entrar' })
  await expect(pedir).toBeEnabled({ timeout: 30_000 })
  await pedir.click()
  await expect(page.getByRole('heading', { name: espera })).toBeVisible({ timeout: 30_000 })
}

/** O convite do painel (o link `/sala#<código>` que a pessoa copia e manda). */
async function conviteDo(painel: ReturnType<typeof painelDaSala>): Promise<string> {
  const link = painel.locator('[data-online-invitation-link]')
  await expect(link).toHaveAttribute('data-online-invitation-link', /\/sala#[A-Za-z0-9_-]{43}$/, {
    timeout: 30_000,
  })
  const convite = ((await link.getAttribute('data-online-invitation-link')) ?? '').split('#')[1]
  if (!convite) throw new Error('O convite da sala não apareceu.')
  return convite
}

/** A página do convite do Família, com ou sem o `#` (a página o tira do endereço ao ler). */
const conviteDoFamilia = (origin: string) =>
  new RegExp(`^${origin.replaceAll('.', '\\.')}/sala(#.*)?$`)

interface SalaNoBanco {
  readonly id: string
  readonly author_profile_id: string
  readonly author_account_id: string
  readonly opener_profile_id: string | null
  readonly opener_account_id: string | null
  readonly host_profile_id: string
  readonly status: string
  readonly close_reason: string | null
}
interface Pessoas {
  readonly [quem: string]: { readonly profileId: string; readonly accountId: string }
}

test('MP-45: a sala do jogo de outro autor abre a partir da publicação visível no Mural, pelo direito de hospedar de quem abre, com o autor no vínculo e no crédito, e fecha com o motivo quando o jogo sai do Mural', async ({
  browser,
}) => {
  test.setTimeout(480_000)
  // O jogo da Lia (apelido "estrela") no Mural. A chave "Abrir salas de jogo" dela fica DESLIGADA:
  // quem abre a sala do jogo dela é o Theo, com a chave dele ligada.
  const jogo = await ensaio<{ playId: string; title: string; origin: string }>(
    '/ensaio/kids/publicar?quem=lia',
  )
  await ensaio('/ensaio/kids/responsavel/hospedar?quem=lia&ligado=0')
  await ensaio('/ensaio/kids/responsavel/hospedar?quem=theo&ligado=1')
  const kids = jogo.origin
  const doJogo = `${kids}/jogar/${jogo.playId}`

  // A Nina não tem a chave: o endereço da sala a leva de volta ao jogo.
  const nina = await abrir(browser, 'Nina')
  // O apelido público da Nina: é o nome que quem abre a sala vê no pedido dela.
  const { nickname: apelidoDaNina } = await criancaEntra(nina, 'nina')
  await nina.goto(`${doJogo}/sala`)
  await nina.waitForURL(doJogo, { timeout: 30_000 })

  // O Theo vê o jogo da Lia no Mural dos Criadores, com o apelido dela.
  const theo = await abrir(browser, 'Theo')
  await criancaEntra(theo, 'theo')
  await theo.goto(`${kids}/mural-dos-criadores`)
  const jogar = theo.getByRole('link', { name: `Jogar ${jogo.title}` })
  await expect(jogar).toBeVisible({ timeout: 60_000 })
  await expect(theo.getByText('estrela').first()).toBeVisible()
  const [player] = await Promise.all([theo.context().waitForEvent('page'), jogar.click()])
  await player.waitForURL(doJogo, { timeout: 30_000 })
  // A trava de hoje: o Multiplayer ainda não saiu, o player não toca o jogo e não oferece a sala.
  // No lançamento (a extensão sai de `STUDIO_UNRELEASED_EXTENSION_IDS`), este passo vira o clique
  // em "Jogar junto".
  await expect(player.getByText('Não encontramos este jogo.')).toBeVisible({ timeout: 60_000 })
  await expect(player.getByText('Jogar junto')).toHaveCount(0)
  await player.close()

  // A sala do jogo publicado: a página diz que o jogo é de outra pessoa e o crédito fica com ela.
  await theo.goto(`${doJogo}/sala`)
  await expect(
    theo.getByText(
      'Este jogo é de outra pessoa do Mural. Na sala, o crédito continua com quem criou.',
    ),
  ).toBeVisible({ timeout: 60_000 })
  const painel = painelDaSala(theo)
  await expect(painel).toBeVisible({ timeout: 60_000 })
  await painel.getByRole('button', { name: 'Abrir a sala online' }).click()
  await expect(painel).toHaveAttribute('data-phase', 'lobby', { timeout: 90_000 })
  const convite = await conviteDo(painel)

  // No banco do serviço de salas: o vínculo é da Lia (o autor) e quem abriu é o Theo.
  const antes = await ensaio<{ rooms: SalaNoBanco[]; people: Pessoas }>(
    `/ensaio/kids/salas-do-jogo?jogo=${jogo.playId}`,
  )
  expect(antes.rooms).toHaveLength(1)
  const sala = antes.rooms[0] as SalaNoBanco
  expect(sala).toMatchObject({
    author_profile_id: antes.people.lia?.profileId,
    author_account_id: antes.people.lia?.accountId,
    opener_profile_id: antes.people.theo?.profileId,
    opener_account_id: antes.people.theo?.accountId,
    host_profile_id: antes.people.theo?.profileId,
  })
  expect(sala.status).not.toBe('closed')

  // A Nina, da família de quem abriu, entra pelo convite e vê o crédito da autora.
  await criancaPede(nina, kids, convite, 'Seu responsável deixou')
  await aprova(theo, apelidoDaNina)
  await nina.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
  await expect(nina.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 60_000,
  })
  await expect(nina.locator('[data-sala-credito]')).toHaveText('Jogo criado por estrela.', {
    timeout: 30_000,
  })
  await expect(painel.locator('[data-online-status]')).toContainText('Na sala: 2 de 4', {
    timeout: 30_000,
  })

  // O jogo sai do Mural (a moderação no Hub): a sala fecha para todo mundo, com o motivo.
  await ensaio(`/ensaio/kids/retirar?jogo=${jogo.playId}`)
  const fechou = nina.getByRole('dialog', { name: 'A sala fechou' })
  await expect(fechou).toBeVisible({ timeout: 60_000 })
  await expect(fechou).toContainText('O jogo saiu do Mural, e a sala fechou para todo mundo.')
  // O painel de quem abriu termina a sessão pelo servidor (a fase `failed`, como no fim do direito)
  // e diz que a sala foi encerrada; o botão de abrir outra volta.
  await expect(painel.locator('[data-online-status]')).toHaveText('A sala foi encerrada.', {
    timeout: 60_000,
  })
  await expect(painel).toHaveAttribute('data-phase', 'failed')
  const depois = await ensaio<{ rooms: SalaNoBanco[] }>(
    `/ensaio/kids/salas-do-jogo?jogo=${jogo.playId}`,
  )
  expect(depois.rooms[0]).toMatchObject({
    id: sala.id,
    status: 'closed',
    close_reason: 'publication-withdrawn',
  })
  // E o jogo não está mais no Mural.
  await theo.goto(`${kids}/mural-dos-criadores`)
  await expect(theo.getByRole('link', { name: `Jogar ${jogo.title}` })).toHaveCount(0, {
    timeout: 30_000,
  })
  await theo.context().close()
  await nina.context().close()
})

test('MP-45: o adulto entra na sala de outra pessoa pelo convite do Família, com o login que volta ao convite, o primeiro nome, reações prontas e sem chat', async ({
  browser,
}) => {
  test.setTimeout(480_000)
  await ensaio('/ensaio/kids/responsavel/hospedar?quem=lia&ligado=1')

  // A Lia abre a sala no Estúdio dela, com o jogo do laboratório (o Multiplayer instalado).
  const lia = await abrir(browser, 'Lia')
  const { origin: kids } = await criancaEntra(lia, 'lia')
  await lia.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(project),
  })
  await lia.getByRole('tab', { name: 'Jogar junto' }).click({ timeout: 60_000 })
  const painel = painelDaSala(lia)
  await expect(painel).toBeVisible({ timeout: 30_000 })
  await painel.getByRole('button', { name: 'Abrir a sala online' }).click()
  await expect(painel).toHaveAttribute('data-phase', 'lobby', { timeout: 90_000 })
  const convite = await conviteDo(painel)

  // O responsável do Theo (Marcos) recebe o link do convite do Kids e segue o "É adulto?".
  const adulto = await ensaio<{ origin: string; email: string; password: string }>(
    '/ensaio/familia/adulto?quem=theo',
  )
  const marcos = await abrir(browser, 'Marcos')
  await marcos.goto(`${kids}/sala#${convite}`)
  await marcos.getByRole('link', { name: 'Entrar pelo Sistema Zero Família' }).click()
  await marcos.waitForURL(conviteDoFamilia(adulto.origin), { timeout: 30_000 })
  await expect(
    marcos.getByRole('heading', { name: 'Você recebeu um convite para jogar' }),
  ).toBeVisible({ timeout: 30_000 })
  await expect(marcos.locator('[data-convite-impedimento="sem-sessao"]')).toHaveText(
    'Para pedir para entrar, entre com a sua conta do Sistema Zero Família. Depois de entrar, você volta para este convite.',
  )
  await semBarreiras(marcos, '[data-convite-adulto]', 'o convite do adulto sem login')

  // O login volta ao convite (o código ficou guardado só nesta aba).
  await marcos.getByRole('link', { name: 'Entrar com a minha conta' }).click()
  await marcos.waitForURL(`${adulto.origin}/login?next=%2Fsala`, { timeout: 30_000 })
  await marcos.locator('#email').fill(adulto.email)
  await marcos.locator('#password').fill(adulto.password)
  await marcos.getByRole('button', { name: 'Entrar', exact: true }).click()
  await marcos.waitForURL(conviteDoFamilia(adulto.origin), { timeout: 60_000 })
  await expect(marcos.getByText('Quem joga com você vê só o seu primeiro nome.')).toBeVisible({
    timeout: 30_000,
  })
  await semBarreiras(marcos, '[data-convite-adulto]', 'o convite do adulto com login')

  // Sem uma criança dele na sala, o adulto de outra família não entra (o convite encaminhado não
  // leva um adulto desconhecido para perto de crianças de outra família).
  const pedir = marcos.getByRole('button', { name: 'Pedir para entrar' })
  await expect(pedir).toBeEnabled({ timeout: 30_000 })
  await pedir.click()
  await expect(marcos.locator('[data-convite-recusa="adulto-de-fora"]')).toHaveText(
    'Esta sala é de crianças de outra família. Só entra o responsável de uma criança que já está nela.',
    { timeout: 30_000 },
  )

  // O Theo entra (o responsável dele deixa e a Lia aprova).
  const theo = await abrir(browser, 'Theo')
  await criancaEntra(theo, 'theo')
  await criancaPede(theo, kids, convite, 'Pedido enviado')
  await ensaio('/ensaio/kids/responsavel/aprovar?quem=theo')
  await aprova(lia, 'cometa')
  await theo.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })

  // Com o Theo na sala, o Marcos abre o convite de novo e pede: espera quem abriu a sala.
  await marcos.goto(`${kids}/sala#${convite}`)
  await marcos.getByRole('link', { name: 'Entrar pelo Sistema Zero Família' }).click()
  await marcos.waitForURL(conviteDoFamilia(adulto.origin), { timeout: 30_000 })
  await expect(marcos.getByRole('button', { name: 'Pedir para entrar' })).toBeEnabled({
    timeout: 30_000,
  })
  await marcos.getByRole('button', { name: 'Pedir para entrar' }).click()
  await expect(marcos.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(marcos.getByText('Na sala, a conversa é só com reações prontas.')).toBeVisible()

  // A Lia vê só o primeiro nome dele no pedido e na sala.
  await aprova(lia, 'Marcos')
  await marcos.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
  await expect(marcos.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 60_000,
  })
  const sentados = painel.locator('[data-online-seated]')
  await expect(sentados).toContainText('Marcos', { timeout: 30_000 })
  await expect(sentados).not.toContainText('Ensaio')
  await expect(painel.locator('[data-online-status]')).toContainText('Na sala: 3 de 4', {
    timeout: 30_000,
  })
  await semBarreiras(marcos, '[data-sala-do-adulto]', 'a sala do adulto na espera')

  // Todos prontos; a Lia começa a partida.
  await expect(theo.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
    'Na sala: 3 de 4.',
    { timeout: 60_000 },
  )
  await theo.getByRole('button', { name: 'Estou pronto' }).click()
  await expect(marcos.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
    'Na sala: 3 de 4.',
    { timeout: 60_000 },
  )
  await marcos.getByRole('button', { name: 'Estou pronto' }).click()
  await painel.getByRole('button', { name: 'Estou pronto' }).click()
  await expect(painel.locator('[data-online-status]')).toContainText('Prontos: 3', {
    timeout: 60_000,
  })
  await painel.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(painel).toHaveAttribute('data-phase', 'playing', { timeout: 60_000 })

  // Na partida, o adulto conversa só com as seis reações prontas: nenhum campo de texto.
  const partida = marcos.getByRole('complementary', { name: 'Partida' })
  await expect(partida).toBeVisible({ timeout: 60_000 })
  for (const reacao of ['Boa!', 'Haha!', 'Uau!', 'Valeu!', 'De novo?', 'Espera!'])
    await expect(partida.getByRole('button', { name: reacao })).toBeVisible()
  await expect(marcos.getByRole('textbox')).toHaveCount(0)
  await partida.getByRole('button', { name: 'Valeu!' }).click()
  // O balão chega pelo servidor ao Theo, ao lado do primeiro nome do adulto.
  await expect(
    theo
      .getByRole('complementary', { name: 'Partida' })
      .getByRole('listitem')
      .filter({ hasText: 'Marcos' }),
  ).toContainText('Valeu!', { timeout: 10_000 })
  await semBarreiras(marcos, '[data-sala-do-adulto]', 'a sala do adulto na partida')

  // A Lia encerra: a sala fecha na tela do adulto.
  await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
  await expect(marcos.locator('[data-sala-fim="fechou"]')).toHaveText(
    'Quem abriu a sala encerrou a partida. Foi divertido jogar junto!',
    { timeout: 60_000 },
  )
  for (const page of [lia, theo, marcos]) await page.context().close()
})
