import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationViewSchema, TeamConversationPageSchema } from '@sistemazero/core/conversations'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { z } from 'zod'
import { buildApp } from '../helpers'

const TOKEN = 'pinta-recovery-help-token',
  BASE = 'http://localhost/members/teacher-threads',
  STAFF = randomUUID(),
  SID = randomUUID(),
  Receipt = z.strictObject({ threadId: z.uuid() })
const kid = () => ({
  userId: randomUUID(),
  accountId: randomUUID(),
  sessionId: randomUUID(),
  audience: 'kids' as const,
})
type Kid = ReturnType<typeof kid>
const report = (profile: string, overrides: Record<string, unknown> = {}) => ({
  kind: 'retained-recovery',
  profile,
  requestedAt: '2026-11-23T17:03:00.000Z',
  operations: [
    {
      opId: '0b7c8d6e-1f2a-4b3c-8d4e-5f6a7b8c9d0e',
      drawings: [
        { id: 'vila-1', name: 'Vila' },
        { id: 'apagado', name: null },
      ],
    },
  ],
  ...overrides,
})
const headers = (actor: Kid) => ({
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-auth-user-id': actor.userId,
  'x-auth-account-id': actor.accountId,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'student',
  'x-auth-kids-session-id': actor.sessionId,
})
const staffHeaders = {
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-auth-user-id': STAFF,
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: SID,
}
function send(
  env: ReturnType<typeof buildApp>,
  actor: Kid,
  body: unknown,
  overrides: Record<string, string> = {},
) {
  return env.app.handle(
    new Request(`${BASE}/pinta-recovery-help?audience=kids`, {
      method: 'POST',
      headers: { ...headers(actor), ...overrides },
      body: JSON.stringify(body),
    }),
  )
}
async function read(env: ReturnType<typeof buildApp>, actor: Kid, id: string) {
  return ConversationViewSchema.parse(
    await (
      await env.app.handle(new Request(`${BASE}/${id}?audience=kids`, { headers: headers(actor) }))
    ).json(),
  )
}

describe('Ajuda do Pinta: runtime nativo, sujeito atual e nonce do host', () => {
  test('abre a conversa própria e novo pedido continua nela, mesmo resolvida', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      actor = kid(),
      command = { id: randomUUID(), report: report(actor.userId) }
    const first = await send(env, actor, command)
    expect(first.status).toBe(200)
    const { threadId } = Receipt.parse(await first.json()),
      view = await read(env, actor, threadId)
    expect(view).toMatchObject({
      subject: { kind: 'learner_profile', profileId: actor.userId },
      audience: 'kids',
      contextType: 'pinta_recovery',
      courseId: null,
      lessonId: null,
      title: 'Ajuda do Pinta: recuperação de desenhos',
      workflowStatus: 'waiting_teacher',
    })
    expect(view.messages[0]).toMatchObject({
      authorRole: 'student',
      authorId: actor.userId,
      helpContext: null,
    })
    for (const piece of [
      'Ajuda do Pinta: recuperação de desenhos',
      `Perfil no aparelho: ${actor.userId}`,
      'Vila (vila-1), apagado (sem nome)',
      '2026-11-23T17:03:00.000Z',
    ])
      expect(view.messages[0]?.body).toContain(piece)
    const status = await env.app.handle(
      new Request(`http://localhost/members/admin/teacher-threads/${threadId}/status`, {
        method: 'POST',
        headers: staffHeaders,
        body: JSON.stringify({
          expected: {
            lastMessageSequence: view.lastMessageSequence,
            workflowStatus: view.workflowStatus,
          },
          workflowStatus: 'resolved',
        }),
      }),
    )
    expect(status.status).toBe(200)
    expect(
      Receipt.parse(await (await send(env, actor, { ...command, id: randomUUID() })).json())
        .threadId,
    ).toBe(threadId)
    const after = await read(env, actor, threadId)
    expect(after.messages).toHaveLength(2)
    expect(after.workflowStatus).toBe('waiting_teacher')
    const list = await env.app.handle(
      new Request('http://localhost/members/admin/teacher-threads?context=pinta_recovery', {
        headers: staffHeaders,
      }),
    )
    expect(
      TeamConversationPageSchema.parse(await list.json()).threads.map((row) => row.id),
    ).toContain(threadId)
  })
  test('ACK perdido reaproveita a mensagem; alteração do mesmo nonce é conflito', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      actor = kid(),
      command = { id: randomUUID(), report: report(actor.userId) }
    const first = Receipt.parse(await (await send(env, actor, command)).json()),
      again = Receipt.parse(await (await send(env, actor, command)).json())
    expect(again).toEqual(first)
    expect((await read(env, actor, first.threadId)).messages).toHaveLength(1)
    expect(
      (
        await send(env, actor, {
          ...command,
          report: report(actor.userId, { requestedAt: '2026-11-23T18:03:00.000Z' }),
        })
      ).status,
    ).toBe(409)
  })
  test('irmãos não dividem conversa e storage de outro perfil é recusado', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      one = kid(),
      other = { ...kid(), accountId: one.accountId }
    const a = Receipt.parse(
        await (await send(env, one, { id: randomUUID(), report: report(one.userId) })).json(),
      ),
      b = Receipt.parse(
        await (await send(env, other, { id: randomUUID(), report: report(other.userId) })).json(),
      )
    expect(a.threadId).not.toBe(b.threadId)
    expect((await send(env, other, { id: randomUUID(), report: report(one.userId) })).status).toBe(
      403,
    )
    expect(
      (
        await env.app.handle(
          new Request(`${BASE}/${a.threadId}?audience=kids`, { headers: headers(other) }),
        )
      ).status,
    ).toBe(404)
  })
  test('token interno, sessão e ator vêm da borda; antigo HMAC não escreve', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      actor = kid(),
      command = { id: randomUUID(), report: report(actor.userId) }
    const overrides: Record<string, string>[] = [
      { 'x-internal-token': '' },
      { 'x-internal-token': 'outro' },
      { 'x-auth-kids-session-id': '' },
      { 'x-auth-user-status': 'inactive' },
    ]
    for (const override of overrides)
      expect([401, 403]).toContain((await send(env, actor, command, override)).status)
    expect(
      (await send(env, actor, { ...command, userId: randomUUID(), accountId: randomUUID() }))
        .status,
    ).toBe(400)
    expect(
      (
        await env.app.handle(
          new Request('http://localhost/members/internal/teacher-threads/pinta-recovery-help', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': TOKEN,
              'x-consumer-id': 'member-shell',
            },
            body: JSON.stringify({ ...actor, payload: command.report }),
          }),
        )
      ).status,
    ).toBe(404)
  })
  test('pedido grande, malformado ou identidade no corpo não abre conversa', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      actor = kid(),
      drawings = Array.from({ length: 41 }, (_, i) => ({ id: `d-${i}`, name: 'x' }))
    for (const invalid of [
      report(actor.userId, { operations: [{ opId: randomUUID(), drawings }] }),
      report(actor.userId, {
        operations: Array.from({ length: 21 }, () => ({ opId: randomUUID(), drawings: [] })),
      }),
      report(actor.userId, { operations: [] }),
      report(actor.userId, { operations: [{ opId: 'invalido', drawings: [] }] }),
      report(actor.userId, { bytes: 'AAAA' }),
    ])
      expect((await send(env, actor, { id: randomUUID(), report: invalid })).status).toBe(400)
    const list = TeamConversationPageSchema.parse(
      await (
        await env.app.handle(
          new Request('http://localhost/members/admin/teacher-threads', { headers: staffHeaders }),
        )
      ).json(),
    )
    expect(list.threads).toHaveLength(0)
  })
  test('o maior pedido válido cabe no recado sem reduzir os limites do relatório', async () => {
    const env = buildApp({ internalToken: TOKEN }),
      actor = kid(),
      operations = Array.from({ length: 20 }, (_, op) => ({
        opId: randomUUID(),
        drawings: Array.from({ length: 2 }, (_, i) => ({
          id: `${'d'.repeat(60)}-${op}-${i}`.slice(0, 64),
          name: 'n'.repeat(120),
        })),
      }))
    const response = await send(env, actor, {
      id: randomUUID(),
      report: report(actor.userId, { operations }),
    })
    expect(response.status).toBe(200)
    const { threadId } = Receipt.parse(await response.json())
    expect((await read(env, actor, threadId)).messages[0]?.body.length).toBeLessThanOrEqual(8000)
  })
})
