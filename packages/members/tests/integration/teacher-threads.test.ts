/**
 * Conversas com o professor (canal de retorno) pela API CANÔNICA por sujeito (P1-02).
 *
 * Os cenários são os mesmos do canal antigo; o que mudou é o contrato:
 * - a conversa pertence a um SUJEITO explícito (aqui, o perfil infantil), nunca a um UUID solto,
 *   à conta pagadora ou à audiência da query;
 * - toda escrita leva um nonce (`id`) e devolve um RECIBO, não a conversa inteira;
 * - a equipe usa a sessão própria regular (a autoridade Auth e o diretório são dublês de
 *   protocolo declarados aqui; a fonte real é qualificada no SQL e nos probes);
 * - a leitura coletiva marca conversas ESCOLHIDAS até uma sequência observada.
 * O corpo antigo de cada rota é recusado, e isso é afirmado junto do caminho que funciona.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { REGULAR_SESSION_HEADER, sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type StaffRecipientDirectoryRequest,
} from '@sistemazero/core/staff'
import { buildApp, signedWebhookHeaders } from '../helpers'

// Perfis infantis (o sujeito das conversas) e as contas que os criaram.
const STUDENT = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '77777777-7777-4777-8777-777777777777'
const STUDENT2 = '44444444-4444-4444-8444-444444444444'
const ACCOUNT2 = '88888888-8888-4888-8888-888888888888'
const ADMIN = '99999999-9999-4999-8999-999999999999'
const ADMIN2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const BLOCK = '33333333-3333-4333-8333-333333333333'
const OTHER_BLOCK = '33333333-3333-4333-8333-3333333333bb'
const COURSE = '55555555-5555-4555-8555-555555555555'
const LESSON = '66666666-6666-4666-8666-666666666666'
const CREATORS: Record<string, string> = { [STUDENT]: ACCOUNT, [STUDENT2]: ACCOUNT2 }
const subjectOf = (profileId: string) => ({ kind: 'learner_profile' as const, profileId })
const subjectQuery = (profileId: string) => encodeURIComponent(JSON.stringify(subjectOf(profileId)))

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

/**
 * App com o diretório de destinatários declarado: os dois perfis da fixture existem, ativos e
 * admitidos, sob a custódia familiar da conta criadora. Qualquer outro perfil é ausência factual.
 */
function setup() {
  let now = () => new Date()
  const ctx = buildApp({
    conversationDirectory: {
      async read(request: StaffRecipientDirectoryRequest) {
        const at = now(),
          records =
            request.query.kind === 'select'
              ? request.query.profileIds.map((profileId) => {
                  const creator = CREATORS[profileId]
                  return {
                    profileId,
                    profile: creator
                      ? {
                          profileId,
                          creatorAccountSnapshotId: creator,
                          displayName: profileId === STUDENT ? 'Nina' : 'Téo',
                          status: 'active' as const,
                          admissionState: 'ready' as const,
                          detailsVersion: 1,
                          createdAt: '2026-01-01T00:00:00.000001Z',
                          custody: {
                            kind: 'family_account' as const,
                            familyId: '00000000-0000-4000-8000-00000000fa01',
                          },
                          familyState: 'active' as const,
                        }
                      : null,
                  }
                })
              : [],
          page = { total: records.filter((record) => record.profile).length, nextCursor: null }
        return {
          source: 'staff-recipient-directory-v1' as const,
          request,
          operator: {
            state: 'resolved' as const,
            request: { actor: request.actor, action: 'read' as const },
            role: 'staff' as const,
            userVersion: 1,
            checkedAt: at.toISOString(),
            validUntil: new Date(at.getTime() + 2000).toISOString(),
          },
          records,
          page,
          snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
        }
      },
    },
  })
  now = () => ctx.clockRef.now
  return ctx
}

/** Sessão de estudo Kids: o perfil no `x-auth-user-id`, a conta no `x-auth-account-id`. */
const studentHeaders = (id = STUDENT) => ({
  'x-auth-user-id': id,
  'x-auth-account-id': CREATORS[id] ?? ACCOUNT,
  'content-type': 'application/json',
})
/** Sessão própria regular da equipe (o Auth real confere este SID; aqui é dublê declarado). */
const teamHeaders = (userId: string, name: string, sessionId: string): Record<string, string> => ({
  'x-auth-user-id': userId,
  'x-auth-user-name': name,
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: sessionId,
  'content-type': 'application/json',
})
const adminHeaders = teamHeaders(ADMIN, 'Helena', '99999999-0000-4000-8000-000000000001')
const adminHeaders2 = teamHeaders(ADMIN2, 'Marcos', 'aaaaaaaa-0000-4000-8000-000000000002')

const adminCall = (
  app: App,
  path: string,
  body?: unknown,
  headers: Record<string, string> = adminHeaders,
) =>
  app.handle(
    new Request(`http://localhost/members/admin/teacher-threads${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )

const studioBody = (overrides: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  subject: subjectOf(STUDENT),
  contextType: 'studio_submission',
  contextRef: BLOCK,
  courseId: COURSE,
  lessonId: LESSON,
  title: 'Entrega: Meu primeiro jogo',
  body: 'Oi! Seu jogo trava no bloco de repetição — falta fechar o laço.',
  ...overrides,
})
const generalBody = (overrides: Record<string, unknown> = {}) =>
  studioBody({
    contextType: 'general',
    contextRef: null,
    courseId: null,
    lessonId: null,
    title: null,
    ...overrides,
  })

/** Professor abre/continua uma conversa por contexto (Entrega ou geral); devolve o recibo. */
const adminPost = (app: App, body: unknown) => adminCall(app, '', body)
const openThread = async (app: App, body: unknown): Promise<string> => {
  const res = await adminPost(app, body)
  expect(res.status, await res.clone().text()).toBe(200)
  const receipt = await readJson(res)
  expect(receipt.state).toBe('recorded')
  return receipt.conversationId
}
const adminGet = (app: App, id: string, headers: Record<string, string> = adminHeaders) =>
  adminCall(app, `/${id}`, undefined, headers)
const adminInbox = (app: App, qs = '', headers: Record<string, string> = adminHeaders) =>
  adminCall(app, qs, undefined, headers)

const studentCall = (
  app: App,
  path: string,
  options: { id?: string; audience?: string; method?: string; body?: unknown; qs?: string } = {},
  headers?: Record<string, string>,
) =>
  app.handle(
    new Request(
      `http://localhost/members/teacher-threads${path}?audience=${options.audience ?? 'kids'}${options.qs ?? ''}`,
      {
        method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
        headers: headers ?? studentHeaders(options.id),
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      },
    ),
  )
const studentInbox = (app: App, id = STUDENT, audience = 'kids') =>
  studentCall(app, '', { id, audience })
const studentUnread = (app: App, id = STUDENT, audience = 'kids') =>
  studentCall(app, '/unread-count', { id, audience })
const studentGet = (app: App, threadId: string, id = STUDENT, audience = 'kids', before?: string) =>
  studentCall(app, `/${threadId}`, {
    id,
    audience,
    qs: before ? `&before=${encodeURIComponent(before)}` : '',
  })
const studentReply = (
  app: App,
  threadId: string,
  body: string,
  id = STUDENT,
  extra: Record<string, unknown> = {},
) =>
  studentCall(app, `/${threadId}/messages`, {
    id,
    body: { id: randomUUID(), body, ...extra },
  })
const studentMarkRead = (app: App, threadId: string, id = STUDENT, audience = 'kids') =>
  studentCall(app, `/${threadId}/read`, { id, audience, method: 'POST' })
const unreadCountAs = async (app: App, headers: Record<string, string>, audience?: string) =>
  readJson(
    await adminCall(
      app,
      `/unread-count${audience ? `?audience=${audience}` : ''}`,
      undefined,
      headers,
    ),
  )

describe('conversas com o professor (canal de retorno)', () => {
  test('professor abre conversa na Entrega → aluno vê, sino conta, lê e zera', async () => {
    const { app } = setup()

    const opened = await adminPost(app, studioBody())
    expect(opened.status).toBe(200)
    expect(opened.headers.get('cache-control')).toBe('private, no-store')
    const receipt = await readJson(opened)
    expect(receipt.state).toBe('recorded')
    expect(receipt.conversationId).toBeString()
    const created = await readJson(await adminGet(app, receipt.conversationId))
    expect(created.contextType).toBe('studio_submission')
    expect(created.subject).toEqual(subjectOf(STUDENT))
    expect(created.messages).toHaveLength(1)
    expect(created.messages[0].authorRole).toBe('teacher')
    expect(created.messages[0].authorName).toBe('Helena')

    // O corpo antigo (UUID solto + audiência + blockId, sem nonce nem sujeito) é recusado.
    const legacy = await adminPost(app, {
      userId: STUDENT,
      audience: 'kids',
      contextType: 'studio_submission',
      blockId: BLOCK,
      courseId: COURSE,
      lessonId: LESSON,
      title: 'Entrega: Meu primeiro jogo',
      body: 'Oi!',
    })
    expect(legacy.status).toBe(400)

    // Aluno vê na caixa de entrada, com não-lido.
    const inbox = await readJson(await studentInbox(app))
    expect(inbox.threads).toHaveLength(1)
    expect(inbox.threads[0].id).toBe(receipt.conversationId)
    expect(inbox.threads[0].unread).toBe(true)
    expect(inbox.threads[0].title).toBe('Entrega: Meu primeiro jogo')
    expect(inbox.threads[0].lastMessageRole).toBe('teacher')
    expect((await readJson(await studentUnread(app))).count).toBe(1)

    // Marca lido → sino zera.
    expect((await studentMarkRead(app, receipt.conversationId)).status).toBe(200)
    expect((await readJson(await studentUnread(app))).count).toBe(0)
  })

  test('aluno responde → professor vê como não-lido; texto vazio é 400', async () => {
    const { app, clockRef } = setup()
    const id = await openThread(app, studioBody())

    const empty = await studentReply(app, id, '   ')
    expect(empty.status).toBe(400)
    // A resposta antiga, sem o nonce da mensagem, também é recusada.
    const semNonce = await studentCall(app, `/${id}/messages`, { body: { body: 'Consertei!' } })
    expect(semNonce.status).toBe(400)

    // O tempo avança entre o recado do professor e a resposta do aluno (real).
    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    const replied = await studentReply(app, id, 'Consertei, obrigado!')
    expect(replied.status).toBe(200)
    expect(await readJson(replied)).toMatchObject({ conversationId: id, state: 'recorded' })
    const thread = await readJson(await studentGet(app, id))
    expect(thread.messages).toHaveLength(2)
    expect(thread.messages[1].authorRole).toBe('student')
    expect(thread.messages[1].body).toBe('Consertei, obrigado!')

    // Caixa do professor mostra a conversa com não-lido (mensagem do aluno).
    const adminUnread = await readJson(await adminInbox(app, '?unread=true'))
    expect(adminUnread.threads).toHaveLength(1)
    expect(adminUnread.threads[0].unread).toBe(true)
    expect(adminUnread.threads[0].lastMessageRole).toBe('student')
    expect(adminUnread.threads[0].displayName).toBe('Nina')
  })

  test('nonce da resposta: repetir o MESMO comando não duplica a mensagem; conteúdo alterado é 409', async () => {
    const { app } = setup()
    const id = await openThread(app, studioBody())
    const command = { id: randomUUID(), body: 'Consertei!' }
    const send = (body: unknown) => studentCall(app, `/${id}/messages`, { body })

    expect((await readJson(await send(command))).state).toBe('recorded')
    expect((await readJson(await send(command))).state).toBe('replayed')
    expect((await send({ ...command, body: 'Outro texto' })).status).toBe(409)
    const thread = await readJson(await studentGet(app, id))
    expect(thread.messages.map((m: { body: string }) => m.body)).toEqual([
      'Oi! Seu jogo trava no bloco de repetição — falta fechar o laço.',
      'Consertei!',
    ])
  })

  test('voz para texto: a resposta FALADA leva `spoken`; sem o campo e a equipe ficam `false`', async () => {
    const { app, clockRef } = setup()
    const id = await openThread(app, studioBody())
    expect((await readJson(await adminGet(app, id))).messages[0].spoken).toBe(false)

    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    const falada = await studentReply(app, id, 'Eu fechei o laço', STUDENT, { spoken: true })
    expect(falada.status).toBe(200)
    const doAluno = await readJson(await studentGet(app, id))
    expect(doAluno.messages.at(-1)).toMatchObject({ body: 'Eu fechei o laço', spoken: true })

    // Sem o campo, a resposta conta como digitada.
    clockRef.now = new Date('2026-06-02T12:06:00.000Z')
    expect((await studentReply(app, id, 'Digitei esta')).status).toBe(200)

    // A marca é só da criança: a rota da EQUIPE recusa o campo (antes ela o ignorava).
    clockRef.now = new Date('2026-06-02T12:07:00.000Z')
    const comMarca = await adminCall(app, `/${id}/messages`, {
      id: randomUUID(),
      body: 'Muito bem!',
      spoken: true,
    })
    expect(comMarca.status).toBe(400)
    const daEquipe = await adminCall(app, `/${id}/messages`, {
      id: randomUUID(),
      body: 'Muito bem!',
    })
    expect(daEquipe.status).toBe(200)

    const visto = await readJson(await adminGet(app, id))
    expect(
      visto.messages.map((m: { authorRole: string; spoken: boolean }) => [m.authorRole, m.spoken]),
    ).toEqual([
      ['teacher', false],
      ['student', true],
      ['student', false],
      ['teacher', false],
    ])
  })

  test('leitura é individual por professor', async () => {
    const { app, clockRef } = setup()
    const id = await openThread(app, studioBody())
    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    expect((await studentReply(app, id, 'Posso tentar de novo?')).status).toBe(200)

    const markReadAs = (headers: Record<string, string>) =>
      app.handle(
        new Request(`http://localhost/members/admin/teacher-threads/${id}/read`, {
          method: 'POST',
          headers,
        }),
      )

    expect((await markReadAs(adminHeaders)).status).toBe(200)
    expect((await readJson(await adminInbox(app, '?unread=true'))).threads).toHaveLength(0)
    const secondTeacherInbox = await readJson(await adminInbox(app, '?unread=true', adminHeaders2))
    expect(secondTeacherInbox.threads).toHaveLength(1)
    expect(secondTeacherInbox.threads[0].unread).toBe(true)
    // A leitura da equipe não mexe na marca da criança: para ela, nada novo do professor.
    expect((await readJson(await studentUnread(app))).count).toBe(0)
  })

  test('unread-count do PROFESSOR: individual por staff; a leitura coletiva zera só o dele', async () => {
    const { app, clockRef } = setup()
    // Duas conversas com resposta do aluno (a da Entrega e um recado geral).
    const a = await openThread(app, studioBody())
    const b = await openThread(app, generalBody())
    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    await studentReply(app, a, 'Consertei!')
    await studentReply(app, b, 'Recebi o recado!')

    expect((await unreadCountAs(app, adminHeaders)).count).toBe(2)
    // Individual: o 2º professor também vê 2 (a marca é POR profissional).
    expect((await unreadCountAs(app, adminHeaders2)).count).toBe(2)
    // `?audience=` escopa o badge à plataforma ativa (seletor global do painel).
    expect((await unreadCountAs(app, adminHeaders, 'kids')).count).toBe(2)
    expect((await unreadCountAs(app, adminHeaders, 'adult')).count).toBe(0)

    // A leitura coletiva marca as conversas ESCOLHIDAS até a sequência que a tela observou.
    const selection = {
      audience: 'kids',
      items: [a, b].map((conversationId) => ({
        subject: subjectOf(STUDENT),
        conversationId,
        throughSequence: 2,
      })),
    }
    const readAll = await readJson(await adminCall(app, '/read-all', selection))
    expect(readAll.conversations).toHaveLength(2)
    expect(
      readAll.conversations.every(
        (row: { changed: boolean; readSequence: number }) => row.changed && row.readSequence === 2,
      ),
    ).toBe(true)
    expect((await unreadCountAs(app, adminHeaders)).count).toBe(0)
    expect((await unreadCountAs(app, adminHeaders2)).count).toBe(2)

    // Idempotente: repetir não muda nada.
    const again = await readJson(await adminCall(app, '/read-all', selection))
    expect(again.conversations.map((row: { changed: boolean }) => row.changed)).toEqual([
      false,
      false,
    ])
    // O "marcar tudo" antigo, sem dizer quais conversas e até onde, é recusado.
    expect((await adminCall(app, '/read-all', {})).status).toBe(400)
    expect((await adminCall(app, '/read-all', { context: 'studio_submission' })).status).toBe(400)
  })

  test('leitura coletiva respeita o recorte (contexto) e mensagem nova volta a contar', async () => {
    const { app, clockRef } = setup()
    const entrega = await openThread(app, studioBody())
    const geral = await openThread(app, generalBody())
    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    await studentReply(app, entrega, 'a')
    await studentReply(app, geral, 'b')

    // O recorte vem da própria caixa filtrada: só as Entregas são escolhidas.
    const entregas = await readJson(await adminInbox(app, '?context=studio_submission'))
    expect(entregas.threads.map((t: { id: string }) => t.id)).toEqual([entrega])
    const marked = await readJson(
      await adminCall(app, '/read-all', {
        audience: 'kids',
        items: entregas.threads.map(
          (t: { id: string; subject: unknown; lastMessageSequence: number }) => ({
            subject: t.subject,
            conversationId: t.id,
            throughSequence: t.lastMessageSequence,
          }),
        ),
      }),
    )
    expect(marked.conversations).toEqual([{ id: entrega, readSequence: 2, changed: true }])
    expect((await unreadCountAs(app, adminHeaders)).count).toBe(1) // só a geral segue não-lida

    // Mensagem NOVA do aluno depois da leitura volta a contar (marca por sequência, não flag).
    clockRef.now = new Date('2026-06-02T12:10:00.000Z')
    await studentReply(app, entrega, 'mais uma')
    expect((await unreadCountAs(app, adminHeaders)).count).toBe(2)
    // E a tela não marca além do que existe: sequência futura é conflito.
    const future = await adminCall(app, '/read-all', {
      audience: 'kids',
      items: [{ subject: subjectOf(STUDENT), conversationId: entrega, throughSequence: 99 }],
    })
    expect(future.status).toBe(409)
  })

  test('filtro por aluno: pelo SUJEITO explícito; a conta criadora não é o sujeito e lixo é recusado', async () => {
    const { app } = setup()
    await openThread(app, studioBody())
    await openThread(app, studioBody({ subject: subjectOf(STUDENT2), contextRef: OTHER_BLOCK }))

    const bySubject = await readJson(await adminInbox(app, `?subject=${subjectQuery(STUDENT)}`))
    expect(bySubject.threads).toHaveLength(1)
    expect(bySubject.threads[0].subject).toEqual(subjectOf(STUDENT))
    expect(bySubject.total).toBe(1)

    const byId = await readJson(await adminInbox(app, `?subjectId=${STUDENT2}`))
    expect(byId.threads).toHaveLength(1)
    expect(byId.threads[0].subject).toEqual(subjectOf(STUDENT2))

    // A conta do responsável NÃO alcança a conversa da criança: o filtro não faz OR com o
    // criador, o pagador ou o guardião (antes `?userIds=<conta>` trazia a família toda).
    const byAccount = await readJson(await adminInbox(app, `?subjectId=${ACCOUNT}`))
    expect(byAccount.threads).toHaveLength(0)
    expect(byAccount.total).toBe(0)

    // O filtro antigo por CSV de UUIDs soltos e o lixo deixam de ser ignorados: 400.
    expect((await adminInbox(app, `?userIds=${STUDENT}`)).status).toBe(400)
    expect((await adminInbox(app, '?subjectId=xyz')).status).toBe(400)
    expect((await adminInbox(app, '?subject=xyz')).status).toBe(400)

    // Sem filtro, a caixa completa.
    const all = await readJson(await adminInbox(app))
    expect(all.threads).toHaveLength(2)
    expect(all.total).toBe(2)
  })

  test('posse: outro aluno não acessa a conversa (404 sem vazar)', async () => {
    const { app } = setup()
    const id = await openThread(app, studioBody())

    expect((await studentGet(app, id, STUDENT2)).status).toBe(404)
    expect((await studentReply(app, id, 'oi', STUDENT2)).status).toBe(404)
    expect((await studentMarkRead(app, id, STUDENT2)).status).toBe(404)
    expect((await readJson(await studentInbox(app, STUDENT2))).threads).toEqual([])
    // O dono segue com a conversa intacta, sem a mensagem do intruso.
    expect((await readJson(await studentGet(app, id))).messages).toHaveLength(1)
  })

  test('audiência: conversa kids não aparece na vitrine adulta', async () => {
    const { app } = setup()
    await openThread(app, studioBody())

    // O perfil infantil não pede a vitrine adulta.
    expect((await studentInbox(app, STUDENT, 'adult')).status).toBe(403)
    expect((await studentUnread(app, STUDENT, 'adult')).status).toBe(403)
    // Um ADULTO com o mesmo UUID do perfil é outro sujeito: caixa própria, vazia.
    const adult = { 'x-auth-user-id': STUDENT, 'content-type': 'application/json' }
    for (const audience of ['adult', 'kids']) {
      const inbox = await studentCall(app, '', { audience }, adult)
      expect(inbox.status).toBe(200)
      expect((await readJson(inbox)).threads).toEqual([])
      expect(
        (await readJson(await studentCall(app, '/unread-count', { audience }, adult))).count,
      ).toBe(0)
    }
    // E a criança continua vendo a dela.
    expect((await readJson(await studentInbox(app))).threads).toHaveLength(1)
  })

  test('marcar como lida respeita a audiência da conversa', async () => {
    const { app } = setup()
    const id = await openThread(app, studioBody())

    // Vitrine errada: o perfil é recusado e a marca de leitura não muda.
    expect((await studentMarkRead(app, id, STUDENT, 'adult')).status).toBe(403)
    // O adulto de mesmo UUID não alcança a conversa da criança (404 sem vazar).
    const adult = { 'x-auth-user-id': STUDENT, 'content-type': 'application/json' }
    for (const audience of ['adult', 'kids'])
      expect(
        (await studentCall(app, `/${id}/read`, { audience, method: 'POST' }, adult)).status,
      ).toBe(404)
    expect((await readJson(await studentUnread(app))).count).toBe(1)
  })

  test('leitura coletiva preserva o aluno escolhido e deixa os outros não-lidos', async () => {
    const { app, clockRef } = setup()
    const ids: Record<string, string> = {}
    for (const profileId of [STUDENT, STUDENT2]) {
      const id = await openThread(app, generalBody({ subject: subjectOf(profileId) }))
      ids[profileId] = id
      clockRef.now = new Date(clockRef.now.getTime() + 1000)
      expect((await studentReply(app, id, 'Tenho uma dúvida', profileId)).status).toBe(200)
    }
    const response = await adminCall(app, '/read-all', {
      audience: 'kids',
      items: [{ subject: subjectOf(STUDENT), conversationId: ids[STUDENT], throughSequence: 2 }],
    })
    expect(await readJson(response)).toEqual({
      conversations: [{ id: ids[STUDENT], readSequence: 2, changed: true }],
    })
    const other = await readJson(await adminInbox(app, `?subject=${subjectQuery(STUDENT2)}`))
    expect(other.threads[0].unread).toBe(true)
    const chosen = await readJson(await adminInbox(app, `?subject=${subjectQuery(STUDENT)}`))
    expect(chosen.threads[0].unread).toBe(false)
    // A conversa de um aluno não é marcada dizendo que é de outro (sujeito trocado: 404).
    const mismatched = await adminCall(app, '/read-all', {
      audience: 'kids',
      items: [{ subject: subjectOf(STUDENT), conversationId: ids[STUDENT2], throughSequence: 2 }],
    })
    expect(mismatched.status).toBe(404)
    expect((await readJson(await adminInbox(app, '?unread=true'))).threads).toHaveLength(1)
  })

  test('Entrega deduplica por bloco; recado geral cria conversa nova a cada vez', async () => {
    const { app } = setup()

    // Mesmo bloco 2× → 1 conversa, 2 turnos do professor.
    const first = await openThread(app, studioBody({ body: 'primeira dica' }))
    const second = await openThread(app, studioBody({ body: 'segunda dica' }))
    expect(second).toBe(first)
    const inbox = await readJson(await studentInbox(app))
    expect(inbox.threads).toHaveLength(1)
    expect(inbox.threads[0].messageCount).toBe(2)

    // 2 recados gerais → 2 conversas.
    const g1 = await openThread(app, generalBody({ body: 'oi 1' }))
    const g2 = await openThread(app, generalBody({ body: 'oi 2' }))
    expect(g1).not.toBe(g2)
    const inbox2 = await readJson(await studentInbox(app))
    expect(
      inbox2.threads.filter((t: { contextType: string }) => t.contextType === 'general'),
    ).toHaveLength(2)
  })

  test('caixa do aluno informa quando há conversas além da primeira página', async () => {
    const { app, clockRef } = setup()
    for (let i = 0; i < 31; i++) {
      clockRef.now = new Date(`2026-06-03T12:${String(i).padStart(2, '0')}:00.000Z`)
      await openThread(app, generalBody({ body: `Recado ${i}` }))
    }

    const firstPage = await readJson(await studentInbox(app))
    expect(firstPage.threads).toHaveLength(30)
    expect(firstPage.threads[0].lastMessagePreview).toBe('Recado 30')
    // A continuação é um cursor opaco (data + id), não mais um deslocamento numérico.
    expect(firstPage.nextCursor).toEqual(expect.any(String))
    expect(firstPage).not.toHaveProperty('nextOffset')
    const rest = await readJson(
      await studentCall(app, '', { qs: `&before=${encodeURIComponent(firstPage.nextCursor)}` }),
    )
    expect(rest.threads).toHaveLength(1)
    expect(rest.threads[0].lastMessagePreview).toBe('Recado 0')
    expect(rest.nextCursor).toBeNull()
  })

  test('Entrega sem a referência do bloco é rejeitada (400)', async () => {
    const { app } = setup()
    const res = await adminPost(app, studioBody({ contextRef: null }))
    expect(res.status).toBe(400)
    // E o recado geral não aceita referência (o contexto geral é sempre uma conversa nova).
    expect((await adminPost(app, generalBody({ contextRef: BLOCK }))).status).toBe(400)
    expect((await readJson(await studentInbox(app))).threads).toEqual([])
  })

  test('aluno não inicia conversa: só responde a existentes', async () => {
    const { app } = setup()
    // Sem conversa criada, um GET de id aleatório dá 404, e responder a ela também.
    const unknown = '00000000-0000-4000-8000-000000000000'
    expect((await studentGet(app, unknown)).status).toBe(404)
    expect((await studentReply(app, unknown, 'Oi, professor!')).status).toBe(404)
    // Não há rota do aluno para abrir conversa por contexto.
    const opened = await studentCall(app, '', {
      body: { id: randomUUID(), contextType: 'general', contextRef: null, body: 'Oi!' },
    })
    expect(opened.status).toBe(404)
    expect((await readJson(await studentInbox(app))).threads).toEqual([])
  })

  test('equipe não abre conversa para aprendiz ausente do diretório nem recado geral para adulto', async () => {
    const { app } = setup()
    const absent = '12121212-1212-4121-8121-121212121212'
    expect((await adminPost(app, generalBody({ subject: subjectOf(absent) }))).status).toBe(404)
    const adult = { kind: 'adult_account', accountId: ACCOUNT }
    expect((await adminPost(app, generalBody({ subject: adult }))).status).toBe(404)
    expect((await readJson(await adminInbox(app))).total).toBe(0)
  })

  test('admin abre a conversa da Entrega por contexto (viewer)', async () => {
    const { app } = setup()
    const byContext = (blockId: string) =>
      adminCall(
        app,
        `/by-context?subject=${subjectQuery(STUDENT)}&contextType=studio_submission&contextRef=${blockId}`,
      )

    // Sem conversa → { thread: null }.
    const none = await byContext(BLOCK)
    expect(none.status).toBe(200)
    expect((await readJson(none)).thread).toBeNull()

    // Depois de o professor abrir a conversa, o by-context devolve com os turnos.
    const id = await openThread(app, studioBody())
    const found = await readJson(await byContext(BLOCK))
    expect(found.thread).toBeTruthy()
    expect(found.thread.id).toBe(id)
    expect(found.thread.contextType).toBe('studio_submission')
    expect(found.thread.messages).toHaveLength(1)
    // Outro bloco continua sem conversa; a consulta antiga por UUID solto é recusada.
    expect((await readJson(await byContext(OTHER_BLOCK))).thread).toBeNull()
    const legacy = await adminCall(
      app,
      `/by-context?userId=${STUDENT}&contextType=studio_submission&contextRef=${BLOCK}`,
    )
    expect(legacy.status).toBe(400)
  })

  test('a rota da equipe exige a sessão própria regular: aluno, suporte e papel comum não passam', async () => {
    const { app } = setup()
    const id = await openThread(app, studioBody())

    expect((await adminGet(app, id, studentHeaders())).status).toBe(403)
    expect(
      (await adminGet(app, id, { ...adminHeaders, 'x-auth-impersonator-id': randomUUID() })).status,
    ).toBe(403)
    expect((await adminGet(app, id, { ...adminHeaders, 'x-auth-user-role': 'user' })).status).toBe(
      403,
    )
    expect(
      (await adminGet(app, id, { ...adminHeaders, [REGULAR_SESSION_HEADER]: '' })).status,
    ).toBe(401)
    expect((await adminGet(app, id)).status).toBe(200)
  })

  test('histórico é paginado por cursor sem ocultar mensagens antigas', async () => {
    const { app, clockRef } = setup()
    const first = await openThread(app, studioBody({ body: 'Mensagem 0' }))

    for (let i = 1; i <= 50; i++) {
      clockRef.now = new Date(`2026-06-02T12:${String(i).padStart(2, '0')}:00.000Z`)
      expect(await openThread(app, studioBody({ body: `Mensagem ${i}` }))).toBe(first)
    }

    const latest = await readJson(await studentGet(app, first))
    expect(latest.messages).toHaveLength(50)
    expect(latest.messages[0].body).toBe('Mensagem 1')
    expect(latest.nextCursor).toEqual(expect.any(String))

    const older = await readJson(await studentGet(app, first, STUDENT, 'kids', latest.nextCursor))
    expect(older.messages).toHaveLength(1)
    expect(older.messages[0].body).toBe('Mensagem 0')
    expect(older.nextCursor).toBeNull()
  })

  test('cursor malformado, ou do formato antigo, retorna 400', async () => {
    const { app } = setup()
    const id = await openThread(app, studioBody())
    // O cursor antigo (`data|id`) e um cursor bem codificado com sequência inválida.
    const legacyCursor = Buffer.from('2026-06-02T12:00:00.000Z|not-a-uuid').toString('base64url')
    const invalidSequence = Buffer.from(JSON.stringify({ sequence: 'x' })).toString('base64url')

    expect((await studentGet(app, id, STUDENT, 'kids', legacyCursor)).status).toBe(400)
    expect((await studentGet(app, id, STUDENT, 'kids', invalidSequence)).status).toBe(400)
    expect((await studentGet(app, id)).status).toBe(200)
  })

  test('marcar como lida usa a última mensagem persistida, sem apagar recado concorrente', async () => {
    const { app, clockRef } = setup()
    clockRef.now = new Date('2026-06-02T12:00:00.000Z')
    const id = await openThread(app, studioBody())

    // Simula o professor ter capturado o horário antes de ficar aguardando a
    // transação, enquanto o aluno abre a conversa depois. O watermark precisa
    // apontar para a última mensagem efetivamente persistida, não para "agora".
    clockRef.now = new Date('2026-06-02T12:10:00.000Z')
    expect((await studentMarkRead(app, id)).status).toBe(200)
    expect((await readJson(await studentUnread(app))).count).toBe(0)
    clockRef.now = new Date('2026-06-02T12:05:00.000Z')
    await openThread(app, studioBody({ body: 'Recado que chegou durante a leitura' }))

    expect((await readJson(await studentUnread(app))).count).toBe(1)
  })

  test('caixa do professor não esconde a conversa pendente atrás da paginação', async () => {
    const { app, clockRef } = setup()
    clockRef.now = new Date('2026-06-02T12:00:00.000Z')
    const pending = await openThread(app, studioBody({ contextRef: BLOCK }))
    clockRef.now = new Date('2026-06-02T12:01:00.000Z')
    await studentReply(app, pending, 'Tenho uma dúvida')

    clockRef.now = new Date('2026-06-02T12:02:00.000Z')
    const recent = await openThread(
      app,
      studioBody({ contextRef: OTHER_BLOCK, body: 'Conversa recente' }),
    )

    // A caixa canônica é cronológica (cursor por data + id), sem reordenar por não-lida. O que
    // impede a pendência de sumir: os contadores valem para a caixa INTEIRA, não só para a
    // página, e o filtro de não-lidas a traz primeiro.
    const page = await readJson(await adminInbox(app, '?limit=1'))
    expect(page.threads.map((t: { id: string }) => t.id)).toEqual([recent])
    expect(page.threads[0].unread).toBe(false)
    expect(page.total).toBe(2)
    expect(page.unreadCount).toBe(1)
    expect(page.nextCursor).toEqual(expect.any(String))

    const unread = await readJson(await adminInbox(app, '?unread=true&limit=1'))
    expect(unread.threads[0].id).toBe(pending)
    expect(unread.threads[0].unread).toBe(true)
    expect(unread.total).toBe(1)
  })
})

describe('webhook do Mural (motivo da moderação → recado ao aluno)', () => {
  const muralBody = {
    userId: STUDENT,
    accountId: ACCOUNT,
    audience: 'kids',
    // Id do tópico no HUB — TEXTO, não uuid (snapshot de outro serviço).
    contextRef: 'hub-thread-abc-123',
    reason: 'Escondi seu jogo porque a capa tinha um palavrão. Troque a capa e publique de novo!',
    moderatorName: 'Helena',
    title: 'Meu jogo de nave',
  }
  const raw = JSON.stringify(muralBody)
  const postWebhook = (app: App, deliveryId?: string) =>
    app.handle(
      new Request('http://localhost/members/webhooks/mural-message', {
        method: 'POST',
        headers: signedWebhookHeaders('/members/webhooks/mural-message', raw, deliveryId),
        body: raw,
      }),
    )

  // ⚠️ Este webhook é o escritor ANTIGO do recado do Mural: grava no armazenamento legado
  // (`teacher_threads`), enquanto a caixa do aluno lê só as conversas canônicas por sujeito. O
  // recado canônico da moderação nasce de `/members/internal/hub-moderation-deliveries/apply`
  // (provado em tests/proposta/p1-02-hub-moderation-delivery.test.ts). Aqui fica provado o que o
  // webhook ainda faz (registro único + dedupe por entrega) e que ele NÃO cria conversa canônica
  // a partir de um UUID sem sujeito atestado.
  test('grava o recado mural_publication uma vez (dedupe por entrega) e não cria conversa canônica por UUID', async () => {
    const { app, teacherThreadsRepo } = setup()

    expect((await postWebhook(app, 'del-1')).status).toBe(200)

    const mural = teacherThreadsRepo.threads.filter((t) => t.contextType === 'mural_publication')
    expect(mural).toHaveLength(1)
    expect(mural[0]).toMatchObject({
      userId: STUDENT,
      accountId: ACCOUNT,
      audience: 'kids',
      contextRef: 'hub-thread-abc-123',
      title: 'Meu jogo de nave',
    })
    expect(teacherThreadsRepo.messages).toHaveLength(1)
    expect(teacherThreadsRepo.messages[0]).toMatchObject({
      threadId: mural[0]?.id,
      authorRole: 'teacher',
      authorName: 'Helena',
      body: muralBody.reason,
    })

    // Reentrega da MESMA entrega → dedupe (não duplica conversa nem mensagem).
    expect((await readJson(await postWebhook(app, 'del-1'))).deduped).toBe(true)
    expect(
      teacherThreadsRepo.threads.filter((t) => t.contextType === 'mural_publication'),
    ).toHaveLength(1)
    expect(teacherThreadsRepo.messages).toHaveLength(1)

    // Nenhuma conversa canônica nasce do UUID do corpo: nem na caixa do aluno, nem na da equipe.
    const inbox = await readJson(await studentInbox(app))
    expect(inbox.threads).toEqual([])
    expect((await readJson(await studentUnread(app))).count).toBe(0)
    expect((await readJson(await adminInbox(app))).total).toBe(0)
  })

  test('recusa webhook sem delivery id para não duplicar recados em retries', async () => {
    const { app, teacherThreadsRepo } = setup()

    const response = await postWebhook(app)
    expect(response.status).toBe(400)

    expect(teacherThreadsRepo.threads).toEqual([])
    expect(teacherThreadsRepo.messages).toEqual([])
    const inbox = await readJson(await studentInbox(app))
    expect(inbox.threads).toEqual([])
  })

  test('rejeita trocar o delivery id de uma entrega já assinada', async () => {
    const { app, teacherThreadsRepo } = setup()
    const headers = signedWebhookHeaders('/members/webhooks/mural-message', raw, 'del-original')
    headers['x-delivery-id'] = 'del-adulterado'

    const response = await app.handle(
      new Request('http://localhost/members/webhooks/mural-message', {
        method: 'POST',
        headers,
        body: raw,
      }),
    )

    expect(response.status).toBe(401)
    expect(teacherThreadsRepo.threads).toEqual([])
    expect((await readJson(await studentInbox(app))).threads).toEqual([])
  })

  test('assinatura HMAC inválida → 401 (nada criado)', async () => {
    const { app, teacherThreadsRepo } = setup()
    const res = await app.handle(
      new Request('http://localhost/members/webhooks/mural-message', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': 't=1,v1=deadbeef' },
        body: raw,
      }),
    )
    expect(res.status).toBe(401)
    expect(teacherThreadsRepo.threads).toEqual([])
  })
})
