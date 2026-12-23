import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { type BrowserContext, expect, type Page, test } from '@playwright/test'

/**
 * Multiplayer na escola (`playwright.multiplayer-online-school.config.ts`): a sala da turma de ponta
 * a ponta, com o Auth, a borda, o serviço de salas e o app Kids de verdade.
 *
 * - A autora (aluna do 5º A, sessão do crachá emitida pelo Auth) abre a sala no Estúdio, na aba
 *   "Jogar com a turma", pelo BFF REAL do tablet: a sala nasce da cópia selada do rascunho do bloco
 *   da aula (origem `school-lesson-draft`).
 * - O colega da mesma turma vê a sala em "Salas da turma" na página REAL do tablet, pede para
 *   entrar, a autora aprova e ele entra na sala.
 * - A aluna de outra turma não vê a sala e é recusada ao pedir e no ambiente Python da sala.
 * - O ambiente Python da sala pela rota da escola (`/api/escola/salas/:id/ambiente-python`): quem
 *   tem lugar passa pelo lugar e pela geração (o jogo do ensaio é JavaScript: a rota responde que o
 *   jogo não é Python); geração velha é recusada.
 * - A escola (o professor da turma, pelo cliente real do serviço das escolas) tira o colega e
 *   encerra a sala; cada um vê o aviso.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? 5412}`
let project = ''
const logs: string[] = []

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

function watch(page: Page, who: string) {
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      logs.push(`[${who}] ${message.text()}`)
  })
  page.on('pageerror', (error) => logs.push(`[${who}] erro da página: ${error.message}`))
}

async function ensaio<T>(path: string): Promise<T> {
  const response = await fetch(`${stack}${path}`, { method: 'POST' })
  const body = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${body}`)
  return JSON.parse(body) as T
}

interface Pupil {
  readonly origin: string
  readonly nickname: string
  readonly profileId: string
  readonly sessionId: string
  readonly cookies: { name: string; value: string }[]
}

/** Um aluno do crachá no tablet do app Kids: os cookies que o tablet guarda depois da entrada. */
async function tablet(context: BrowserContext, who: 'colega' | 'outra') {
  const pupil = await ensaio<Pupil>(`/ensaio/escola/aluno?quem=${who}`)
  await context.addCookies(
    pupil.cookies.map((cookie) => ({
      ...cookie,
      url: pupil.origin,
      secure: true,
      httpOnly: true,
      sameSite: 'Lax' as const,
    })),
  )
  const page = await context.newPage()
  watch(page, who)
  return { page, pupil }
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

test('a sala da turma: abre no Estúdio, o colega entra, a outra turma não, a escola tira e encerra', async ({
  browser,
}) => {
  test.setTimeout(420_000)
  const autora = await ensaio<{ lessonId: string; blockId: string; nickname: string }>(
    '/ensaio/escola/autora',
  )

  // A autora no Estúdio da aula: a aba "Jogar com a turma" e a sala pelo BFF do tablet.
  const editor = await (await browser.newContext()).newPage()
  watch(editor, 'autora')
  await editor.goto(
    `/?multiplayer-escola=${autora.lessonId}.${autora.blockId}&multiplayer-online=${encodeURIComponent(stack)}&pessoa=a`,
  )
  await editor.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(project),
  })
  await expect(editor).toHaveURL(/\/editor\//, { timeout: 30_000 })
  await editor.getByRole('tab', { name: 'Jogar com a turma' }).click()
  const room = editor.getByRole('region', { name: 'Jogar com a turma' })
  await expect(room).toBeVisible({ timeout: 30_000 })
  // Sem convite nem código: a sala aparece para a turma.
  await expect(room.getByRole('textbox')).toHaveCount(0)
  await room.getByRole('button', { name: 'Abrir a sala online' }).click()
  try {
    await expect(room).toHaveAttribute('data-phase', 'lobby', { timeout: 90_000 })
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
  const colega = await tablet(await browser.newContext(), 'colega')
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
  const generation = Number(new URL(colega.page.url()).searchParams.get('g'))

  // A rota do ambiente Python da escola, pela página real do tablet: com lugar e a geração certa,
  // passa pelo lugar e pela geração (o jogo do ensaio é JavaScript); geração velha é recusada.
  expect(
    await fromTablet(
      colega.page,
      `/api/escola/salas/${opened.roomId}/ambiente-python`,
      { generation },
      colega.pupil.sessionId,
    ),
  ).toEqual({ status: 409, code: 'ROOM_GAME_NOT_PYTHON' })
  expect(
    await fromTablet(
      colega.page,
      `/api/escola/salas/${opened.roomId}/ambiente-python`,
      { generation: generation + 1 },
      colega.pupil.sessionId,
    ),
  ).toEqual({ status: 409, code: 'STALE_GENERATION' })

  // A aluna de outra turma: não vê a sala, e pedir (ou o ambiente da sala) é recusado.
  const outra = await tablet(await browser.newContext(), 'outra')
  await outra.page.goto(`${outra.pupil.origin}/escola/salas`)
  await expect(outra.page.getByText('Nenhum colega abriu uma sala agora.')).toBeVisible({
    timeout: 30_000,
  })
  const asked = await fromTablet(
    outra.page,
    `/api/escola/salas/${opened.roomId}/pedir`,
    {},
    outra.pupil.sessionId,
  )
  expect(asked.status).toBe(403)
  const python = await fromTablet(
    outra.page,
    `/api/escola/salas/${opened.roomId}/ambiente-python`,
    { generation },
    outra.pupil.sessionId,
  )
  expect([403, 404]).toContain(python.status)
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

  // A escola encerra a sala: a autora vê a sala fechada no Estúdio.
  await ensaio(`/ensaio/escola/encerrar?sala=${opened.roomId}`)
  await expect(room).toHaveAttribute('data-phase', 'closed', { timeout: 30_000 })
})
