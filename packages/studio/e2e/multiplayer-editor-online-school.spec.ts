import { type Browser, expect, type Page, test } from '@playwright/test'
import { enterSchoolTablet, type SchoolTabletPupil } from './fixtures/school-tablet-entry'

/**
 * Multiplayer na escola (`playwright.multiplayer-online-school.config.ts`): a sala da turma de ponta
 * a ponta, com o Auth, a borda, o serviço de salas, o Members das aulas e o app Kids de verdade.
 *
 * - A autora (aluna do 5º A) entra pela entrada real do tablet e abre a aula pela atividade que a
 *   professora mandou (`/escola/aula/[lessonId]?atividade=`). A aula vem depois de outra que ela
 *   não fez: o Members só a abre porque o serviço das escolas confirma que a professora a mandou.
 * - No Estúdio da aula, a aba "Jogar com a turma" pede o Multiplayer ("Pôr o Multiplayer"); o
 *   rascunho do bloco sobe ao armazenamento S3 do ensaio pelo C1 (PUT assinado) e a sala nasce da
 *   cópia selada desse rascunho (origem `school-lesson-draft`), pelo BFF real do tablet.
 * - O colega da mesma turma entra pelo tablet, vê a sala em "Salas da turma", pede para entrar, a
 *   autora aprova e ele entra na sala.
 * - A aluna de outra turma não recebeu a aula, não vê a sala e é recusada ao pedir e no ambiente
 *   Python da sala.
 * - O ambiente Python da sala pela rota da escola (`/api/escola/salas/:id/ambiente-python`): quem
 *   tem lugar passa pelo lugar e pela geração (o jogo do ensaio é JavaScript: a rota responde que o
 *   jogo não é Python); geração velha é recusada.
 * - A escola (o professor da turma, pelo cliente real do serviço das escolas) tira o colega e
 *   encerra a sala; cada um vê o aviso.
 */
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5412}`
const logs: string[] = []

test.afterEach(({ browserName }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus)
    console.log(`[${browserName}] console das telas:\n${logs.slice(-120).join('\n')}`)
})

function watch(page: Page, who: string) {
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      logs.push(`[${who}] ${message.text()}`)
  })
  page.on('pageerror', (error) => logs.push(`[${who}] erro da página: ${error.message}`))
  // As recusas do BFF com o código (o corpo é só o `{error: {code, message}}` do app).
  page.on('response', async (response) => {
    const path = new URL(response.url()).pathname
    if (!path.startsWith('/api/') || response.status() < 400) return
    const body = await response.text().catch(() => '')
    logs.push(
      `[${who}] ${response.request().method()} ${path} → ${response.status()} ${body.slice(0, 300)}`,
    )
  })
}

async function ensaio<T>(path: string): Promise<T> {
  const response = await fetch(`${stack}${path}`, { method: 'POST' })
  const body = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${body}`)
  return JSON.parse(body) as T
}

interface Author extends SchoolTabletPupil {
  readonly lessonId: string
  readonly blockId: string
  readonly activityId: string
}

/** Um pedido da página do tablet ao BFF do tablet (com a prova da página, como o app faz). */
function fromTablet(page: Page, path: string, body: unknown, session: string) {
  return page.evaluate(
    async ({ path, body, session }) => {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sz-session': session },
        body: JSON.stringify(body),
        cache: 'no-store',
      })
      const json = (await response.json().catch(() => null)) as {
        error?: { code?: string }
      } | null
      return { status: response.status, code: json?.error?.code ?? null }
    },
    { path, body, session },
  )
}

/** Um aluno da escola num tablet novo do navegador, depois da entrada real. */
async function pupilTablet(browser: Browser, who: 'colega' | 'outra') {
  const pupil = await ensaio<SchoolTabletPupil>(`/ensaio/escola/aluno?quem=${who}`)
  // O app Kids do ensaio é HTTPS com o certificado do próprio ensaio (`kids-family.ts`).
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage()
  watch(page, who)
  const sessionId = await enterSchoolTablet(page, pupil)
  return { page, pupil, sessionId }
}

const DRAFT_STEP = (step: 'reservar' | 'confirmar') =>
  new RegExp(`/api/escola/aulas/[^/]+/rascunhos/lesson-studio/[^/]+/${step}$`)

test('a sala da turma: abre no Estúdio da aula, o colega entra, a outra turma não, a escola tira e encerra', async ({
  browser,
}) => {
  test.setTimeout(600_000)
  const autora = await ensaio<Author>('/ensaio/escola/autora')

  // A autora entra no tablet e abre a aula pela atividade que a professora mandou.
  const author = await (
    await browser.newContext({ viewport: { width: 1440, height: 1000 }, ignoreHTTPSErrors: true })
  ).newPage()
  watch(author, 'autora')
  await enterSchoolTablet(author, autora)
  await author.goto(
    `${autora.origin}/escola/aula/${autora.lessonId}?atividade=${autora.activityId}`,
  )
  // O Estúdio da aula, em tela cheia, na aba "Jogar com a turma".
  const expand = author.getByRole('button', { name: 'Expandir' })
  await expect(expand).toBeEnabled({ timeout: 120_000 })
  // A aula vem depois de outra que ela não fez: abriu porque a professora a mandou.
  const released = await ensaio<{ questions: { profileId: string; assigned: boolean }[] }>(
    '/ensaio/escola/liberacoes',
  )
  expect(released.questions).toContainEqual({ profileId: autora.profileId, assigned: true })
  await expand.click()
  await author.getByRole('tab', { name: 'Jogar com a turma' }).click()
  const room = author.getByRole('region', { name: 'Jogar com a turma' })
  await expect(room).toBeVisible({ timeout: 30_000 })
  // O modelo da aula não traz o Multiplayer: a aba pede para pôr (o texto aprovado).
  await expect(room).toContainText('Para jogar com a turma, este jogo precisa do Multiplayer.')
  await expect(room.getByRole('button', { name: 'Abrir a sala online' })).toHaveCount(0)

  // Pôr o Multiplayer: o rascunho do bloco sobe de novo pelo C1 (reservar, PUT assinado no
  // armazenamento, confirmar). A sala usa a revisão confirmada DEPOIS da mudança.
  let installed = false
  let reservedAfterInstall = false
  const storagePuts: number[] = []
  author.on('request', (request) => {
    if (
      installed &&
      request.method() === 'POST' &&
      DRAFT_STEP('reservar').test(new URL(request.url()).pathname)
    )
      reservedAfterInstall = true
  })
  author.on('response', (response) => {
    if (
      response.request().method() === 'PUT' &&
      /^\/sz-ensaio-ugc-[0-9a-f]+\//.test(new URL(response.url()).pathname)
    )
      storagePuts.push(response.status())
  })
  const confirmed = author.waitForResponse(
    (response) =>
      reservedAfterInstall &&
      response.request().method() === 'POST' &&
      DRAFT_STEP('confirmar').test(new URL(response.url()).pathname) &&
      response.ok(),
    { timeout: 90_000 },
  )
  installed = true
  await room.getByRole('button', { name: 'Pôr o Multiplayer' }).click()
  await confirmed
  // O rascunho subiu ao armazenamento pelo endereço assinado (o S3 do ensaio confere a assinatura).
  expect(storagePuts.length).toBeGreaterThan(0)
  expect(storagePuts.every((status) => status === 200)).toBe(true)

  // Sem convite nem código: a sala aparece para a turma.
  await expect(room.getByRole('textbox')).toHaveCount(0)
  await room.getByRole('button', { name: 'Abrir a sala online' }).click()
  try {
    await expect(room).toHaveAttribute('data-phase', 'lobby', { timeout: 120_000 })
  } catch (error) {
    const shown = await room
      .locator('[data-online-status]')
      .textContent()
      .catch(() => null)
    throw new Error(`${String(error)}\nTela: ${shown ?? '(sem texto)'}`)
  }
  await expect(room.locator('[data-online-classroom]')).toContainText(
    'A sala aparece em "Salas da turma" para os colegas do 5º A.',
  )
  await expect(room.locator('[data-online-invitation]')).toHaveCount(0)
  const listed = await ensaio<{
    classes: { rooms: { roomId: string; hostLabel: string }[] }[]
  }>('/ensaio/escola/salas')
  const opened = listed.classes[0]?.rooms[0]
  if (!opened) throw new Error('A sala da turma não apareceu para a equipe.')
  expect(opened.hostLabel).toBe(autora.nickname)

  // O colega da mesma turma: "Salas da turma" no tablet, pede para entrar e a autora aprova.
  const colega = await pupilTablet(browser, 'colega')
  await colega.page.goto(`${colega.pupil.origin}/escola/salas`)
  const card = colega.page.getByRole('listitem').filter({ hasText: `Sala de ${autora.nickname}` })
  await expect(card).toBeVisible({ timeout: 30_000 })
  await card.getByRole('button', { name: 'Pedir para entrar' }).click()
  const requests = room.locator('[data-online-requests]')
  await expect(requests).toContainText(colega.pupil.nickname, { timeout: 30_000 })
  await expect(requests).toContainText('da sua turma')
  await requests.getByRole('button', { name: 'Aprovar' }).click()
  await colega.page.waitForURL(/\/escola\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 30_000 })
  await expect(colega.page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(room.locator('[data-online-status]')).toContainText('Na sala: 2 de 4', {
    timeout: 30_000,
  })
  // O jogo da sala chegou à página do colega (o nome no topo sai da mesma leitura da partida).
  await expect(colega.page.getByText('Coleta da turma')).toBeVisible({ timeout: 30_000 })
  const generation = Number(new URL(colega.page.url()).searchParams.get('g'))

  // A rota do ambiente Python da escola, pela página real do tablet: com lugar e a geração certa,
  // passa pelo lugar e pela geração (o jogo do ensaio é JavaScript); geração velha é recusada.
  expect(
    await fromTablet(
      colega.page,
      `/api/escola/salas/${opened.roomId}/ambiente-python`,
      { generation },
      colega.sessionId,
    ),
  ).toEqual({ status: 409, code: 'ROOM_GAME_NOT_PYTHON' })
  expect(
    await fromTablet(
      colega.page,
      `/api/escola/salas/${opened.roomId}/ambiente-python`,
      { generation: generation + 1 },
      colega.sessionId,
    ),
  ).toEqual({ status: 409, code: 'STALE_GENERATION' })

  // A aluna de outra turma: a aula não é dela, não vê a sala, e pedir (ou o ambiente da sala) é
  // recusado.
  const outra = await pupilTablet(browser, 'outra')
  await outra.page.goto(
    `${outra.pupil.origin}/escola/aula/${autora.lessonId}?atividade=${autora.activityId}`,
  )
  await expect(outra.page.getByRole('heading', { name: 'Abra a aula pela atividade' })).toBeVisible(
    { timeout: 30_000 },
  )
  await outra.page.goto(`${outra.pupil.origin}/escola/salas`)
  await expect(outra.page.getByText('Nenhum colega abriu uma sala agora.')).toBeVisible({
    timeout: 30_000,
  })
  const asked = await fromTablet(
    outra.page,
    `/api/escola/salas/${opened.roomId}/pedir`,
    {},
    outra.sessionId,
  )
  // A sala de outra turma não existe para ela (a mesma recusa de uma sala que acabou).
  expect(asked).toEqual({ status: 404, code: 'INVITE_INVALID' })
  const python = await fromTablet(
    outra.page,
    `/api/escola/salas/${opened.roomId}/ambiente-python`,
    { generation },
    outra.sessionId,
  )
  // Sem lugar na sala, o serviço não entrega o jogo dela (nem para o ambiente Python).
  expect(python).toEqual({ status: 403, code: 'SPACE_FORBIDDEN' })
  await expect(requests).not.toContainText(outra.pupil.nickname)

  // A escola tira o colega: ele vê o aviso, e a sala segue com a autora.
  await ensaio(`/ensaio/escola/tirar?sala=${opened.roomId}`)
  await expect(
    colega.page.getByRole('heading', { name: 'Você não está mais nesta sala' }),
  ).toBeVisible({ timeout: 30_000 })
  await expect(colega.page.getByText('A escola tirou você desta sala.')).toBeVisible()
  await expect(room.locator('[data-online-status]')).toContainText('Na sala: 1 de 4', {
    timeout: 30_000,
  })

  // A escola encerra a sala: a autora vê no Estúdio da aula que a sala foi encerrada (por outra
  // pessoa: a fase é a da sala que acabou sem ela pedir, como na sala da família).
  await ensaio(`/ensaio/escola/encerrar?sala=${opened.roomId}`)
  await expect(room).toHaveAttribute('data-phase', 'failed', { timeout: 30_000 })
  await expect(room).toContainText('A sala foi encerrada.')
})
