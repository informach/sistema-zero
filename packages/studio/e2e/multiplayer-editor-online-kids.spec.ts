import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, expect, type Frame, type Page, test } from '@playwright/test'

/**
 * As telas da criança e do convidado na sala online (`playwright.multiplayer-online-kids.config.ts`):
 * a pessoa da equipe abre a sala no editor de verdade e gera o convite; a criança (sessão de estudo
 * que o Auth emitiu) e o convidado (código de entrada que o responsável gerou no Auth) entram pela
 * página REAL do app Kids. As duas são de outra família: o responsável aprova primeiro (a rota da
 * borda, com a sessão regular dele) e quem abriu aprova depois, no editor. A partida começa, a
 * criança joga e manda uma reação; o balão chega pelo servidor na barra "Na partida" das duas.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5412}`
let project = ''
/** O console de cada tela, mostrado quando o caso falha. */
const logs: string[] = []

test.afterEach(({ browserName }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus)
    console.log(`[${browserName}] console das telas:\n${logs.slice(-60).join('\n')}`)
})

test.beforeAll(() => {
  project = execFileSync(
    'bun',
    ['--no-env-file', 'packages/studio/e2e/fixtures/multiplayer-editor-lab/project.ts'],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  )
})

interface Person {
  readonly page: Page
  readonly errors: string[]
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

/** A pessoa da equipe (uma conta do Auth) com o editor aberto no projeto Jogo 2D. */
async function openEditor(browser: Browser, person: string): Promise<Person> {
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

/** O responsável aprova, com a sessão regular dele, o pedido que espera por ele. */
async function guardianApproves(who: 'crianca' | 'convidado') {
  const { approved } = await ensaio<{ approved: number }>(
    `/ensaio/kids/responsavel/aprovar?quem=${who}`,
  )
  expect(approved).toBe(1)
}

/** Quem abriu aprova, no editor, o pedido que chegou com o apelido de quem pediu. */
async function hostApproves(host: Person, nickname: string) {
  const requests = online(host.page).locator('[data-online-requests]')
  await expect(requests).toContainText(nickname, { timeout: 30_000 })
  await expect(requests.getByRole('button', { name: 'Aprovar' })).toHaveCount(1)
  await requests.getByRole('button', { name: 'Aprovar' }).click()
  await expect(requests).not.toContainText(nickname, { timeout: 30_000 })
}

/** A tela do jogo da sala no app Kids (o quadro protegido que a sala liga). */
async function screenOf(page: Page): Promise<Frame> {
  const frame = page.getByRole('region', { name: 'Jogo' }).locator('iframe[data-online-screen]')
  await expect(frame).toHaveCount(1, { timeout: 30_000 })
  await expect(
    page
      .getByRole('region', { name: 'Jogo' })
      .frameLocator('iframe[data-online-screen]')
      .locator('body'),
  ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
  const content = await (await frame.elementHandle())?.contentFrame()
  if (!content) throw new Error('A tela da sala não abriu.')
  return content
}

/**
 * MP-45: a acessibilidade automática das telas da criança e do convidado (Axe). Barram só as
 * violações sérias e críticas, como no simulador de quatro telas; a tela do jogo (o quadro da
 * partida) fica de fora: ela é o jogo da criança, não a tela da plataforma.
 */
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

interface Facts {
  readonly slot: number
  readonly players: number
  readonly x: number
}
const facts = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { fatosDoAutor(): Facts }).fatosDoAutor() as Facts)

test('a criança e o convidado entram pelo app Kids, jogam e reagem na sala aberta no editor', async ({
  browser,
}) => {
  test.setTimeout(420_000)
  const host = await openEditor(browser, 'a')

  // Quem abre a sala gera o convite (o código vai depois do `#` do link do app Kids).
  await online(host.page).getByRole('button', { name: 'Abrir a sala online' }).click()
  await expectPhase(host, 'lobby', 90_000)
  await online(host.page).getByRole('button', { name: 'Gerar o convite' }).click()
  const invitation = online(host.page).locator('[data-online-invitation-code]')
  await expect(invitation).toHaveText(/^[A-Za-z0-9_-]{43}$/, { timeout: 30_000 })
  const code = ((await invitation.textContent()) ?? '').trim()

  // A criança abre o link do convite sem estar na conta: o código fica só nesta aba, e ela entra
  // pela entrada do app Kids com o código de acesso que o responsável gerou no Auth para este
  // aparelho. O app troca o código pela sessão de estudo e volta ao convite.
  const child = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/crianca',
  )
  // O app Kids do ensaio é HTTPS com o certificado do próprio ensaio (`kids-family.ts`).
  const kid = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage()
  watch(kid, 'criança')
  await kid.goto(`${child.origin}/sala#${code}`)
  const invited = kid.getByRole('heading', { name: 'Você recebeu um convite para jogar' })
  await expect(invited).toBeVisible({ timeout: 30_000 })
  // O código sai do endereço (fica só nesta aba). O título do convite pode aparecer antes de a
  // página terminar de abrir e tirar o código (o efeito da hidratação): espera o endereço mudar.
  await expect.poll(() => new URL(kid.url()).hash, { timeout: 10_000 }).toBe('')
  await semBarreiras(kid, 'body', 'o convite, sem login')
  await kid.getByRole('link', { name: 'Entrar com a minha conta' }).click()
  await expect(kid.getByRole('heading', { name: 'Quem vai entrar?' })).toBeVisible({
    timeout: 30_000,
  })
  await kid.getByRole('link', { name: /Eu sou criador\(a\)/ }).click()
  await kid.getByLabel('Código de acesso').fill(child.code)
  const enter = kid.getByRole('button', { name: 'Entrar', exact: true })
  await expect(enter).toBeEnabled({ timeout: 30_000 })
  await enter.click()
  await kid.waitForURL(`${child.origin}/sala`, { timeout: 30_000 })
  await expect(invited).toBeVisible({ timeout: 30_000 })
  const ask = kid.getByRole('button', { name: 'Pedir para entrar' })
  await expect(ask).toBeEnabled({ timeout: 30_000 })
  await ask.click()
  await expect(kid.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  // Antes do responsável, quem abriu não vê o pedido.
  await expect(online(host.page).locator('[data-online-requests]')).not.toContainText(
    child.nickname,
  )
  await guardianApproves('crianca')
  await expect(kid.getByRole('heading', { name: 'Seu responsável deixou' })).toBeVisible({
    timeout: 30_000,
  })
  await hostApproves(host, child.nickname)
  await kid.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(kid.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(status(host.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })
  await semBarreiras(kid, '[data-sala-de-jogo]', 'a sala de espera da criança')

  // O convidado: o código de entrada que o responsável gerou no Auth vira a sessão dele, pelo
  // app Kids (o cookie próprio do convidado).
  const guest = await ensaio<{ origin: string; nickname: string; code: string }>(
    '/ensaio/kids/convidado',
  )
  const visitor = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage()
  watch(visitor, 'convidado')
  await visitor.goto(`${guest.origin}/convidado#${guest.code}`)
  await expect(visitor.getByRole('heading', { name: 'Entrar como convidado' })).toBeVisible({
    timeout: 30_000,
  })
  await semBarreiras(visitor, 'body', 'a entrada do convidado')
  await visitor.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(visitor.getByRole('heading', { name: `Oi, ${guest.nickname}!` })).toBeVisible({
    timeout: 30_000,
  })
  await visitor.getByLabel('Convite').fill(`${guest.origin}/sala#${code}`)
  await visitor.getByRole('button', { name: 'Pedir para entrar' }).click()
  await expect(visitor.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible({
    timeout: 30_000,
  })
  await guardianApproves('convidado')
  await expect(visitor.getByRole('heading', { name: 'Seu responsável deixou' })).toBeVisible({
    timeout: 30_000,
  })
  await hostApproves(host, guest.nickname)
  await visitor.waitForURL(/\/convidado\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(visitor.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(status(host.page)).toContainText('Na sala: 3 de 4', { timeout: 30_000 })

  // MP-46: o convidado só alcança a sala. Do aparelho dele, as chamadas diretas ao resto do app
  // (gamificação, abrir uma sala, rota fora da lista do convidado) não passam: o cookie do
  // convidado não é a sessão do app, e a lista das rotas dele é fechada.
  for (const [method, path] of [
    ['GET', '/api/members/gamification/me'],
    ['POST', '/api/multiplayer/salas'],
    ['GET', '/api/convidado/cursos'],
    ['POST', '/api/convidado/salas'],
  ] as const) {
    const response = await visitor.request.fetch(`${guest.origin}${path}`, {
      method,
      headers: { origin: guest.origin },
      ...(method === 'POST'
        ? { data: { origin: { kind: 'saved-project', projectId: 'p1' } } }
        : {}),
    })
    expect([401, 403, 404], `${method} ${path}`).toContain(response.status())
  }

  // Todo mundo pronto; só quem abriu começa a partida.
  for (const page of [kid, visitor]) {
    await expect(page.getByRole('status').filter({ hasText: 'Na sala:' })).toContainText(
      'Na sala: 3 de 4.',
      { timeout: 30_000 },
    )
    await page.getByRole('button', { name: 'Estou pronto' }).click()
  }
  await online(host.page).getByRole('button', { name: 'Estou pronto' }).click()
  await expect(status(host.page)).toContainText('Prontos: 3', { timeout: 30_000 })
  await online(host.page).getByRole('button', { name: 'Começar a partida' }).click()
  await expectPhase(host, 'playing')

  // A criança joga: a tela é o jogo da SALA, e o kernel do servidor move o personagem dela.
  const screen = await screenOf(kid)
  await screenOf(visitor)
  const before = await facts(screen)
  expect(before.players).toBe(3)
  await kid.getByRole('region', { name: 'Jogo' }).locator('iframe[data-online-screen]').click()
  await kid.keyboard.down('ArrowRight')
  try {
    await expect
      .poll(async () => (await facts(screen)).x, { timeout: 20_000 })
      .toBeGreaterThan(before.x + 2)
  } finally {
    await kid.keyboard.up('ArrowRight')
  }

  // A reação da criança: o balão só aparece quando o servidor a repassa (o eco), ao lado dela na
  // barra "Na partida" e na do convidado, que a vê pelo apelido público.
  const kidMatch = kid.getByRole('complementary', { name: 'Partida' })
  await kidMatch.getByRole('button', { name: 'Valeu!' }).click()
  await expect(kidMatch.getByRole('listitem').filter({ hasText: 'Você' })).toContainText('Valeu!', {
    timeout: 10_000,
  })
  await expect(
    visitor
      .getByRole('complementary', { name: 'Partida' })
      .getByRole('listitem')
      .filter({ hasText: child.nickname }),
  ).toContainText('Valeu!', { timeout: 10_000 })
  // O Axe da partida vem depois do balão: a reação aparece só por 3 s, e a análise (lenta no
  // WebKit) antes dele deixava o balão sumir da tela do convidado.
  await semBarreiras(kid, '[data-sala-de-jogo]', 'a partida da criança')

  // Quem abriu encerra: a sala fecha nas telas do app Kids.
  await online(host.page).getByRole('button', { name: 'Encerrar a sala' }).click()
  await expectPhase(host, 'closed')
  for (const page of [kid, visitor])
    await expect(page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
      timeout: 30_000,
    })
})
