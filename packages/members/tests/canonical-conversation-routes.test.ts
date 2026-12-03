import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationReceiptSchema, ConversationViewSchema } from '@sistemazero/core/conversations'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { buildApp } from './helpers'

async function fixture() {
  const result = buildApp(),
    accountId = randomUUID(),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    headers = {
      'x-auth-user-id': actor.userId,
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: actor.sessionId,
      'content-type': 'application/json',
    },
    receipt = await result.nativeConversations.learner.post(
      { kind: 'adult_account', accountId },
      { audience: 'adult', scopeKey: 'profile' },
      {
        id: randomUUID(),
        target: { kind: 'context', contextType: 'studio_submission', contextRef: 'block-fixture' },
        body: 'Meu recado',
        spoken: true,
        authorName: null,
        helpContext: null,
      },
      { courseId: null, lessonId: null, title: 'Meu projeto' },
    )
  const call = (path: string, body?: unknown, override?: Record<string, string>) =>
    result.app.handle(
      new Request(`http://members.test/members/admin/teacher-threads${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { ...headers, ...override },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return { ...result, accountId, headers, receipt, call }
}
describe('P1-02: API canônica de conversas', () => {
  test('lê somente cabeçalho factual com sujeito explícito e sem origem privada no DTO', async () => {
    const f = await fixture(),
      response = await f.call(`/${f.receipt.conversationId}`)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const view = ConversationViewSchema.parse(await response.json())
    expect(view.subject).toEqual({ kind: 'adult_account', accountId: f.accountId })
    expect(view.messages[0]).toMatchObject({ body: 'Meu recado', spoken: true })
    expect(Object.keys(view)).not.toContain('creatorAccountSnapshotId')
    const explicit = encodeURIComponent(JSON.stringify(view.subject))
    expect(
      (
        await f.call(
          `/by-context?subject=${explicit}&contextType=studio_submission&contextRef=block-fixture`,
        )
      ).status,
    ).toBe(200)
    expect(
      (
        await f.call(
          `/by-context?userId=${f.accountId}&contextType=studio_submission&contextRef=block-fixture`,
        )
      ).status,
    ).toBe(400)
  })
  test('nonce do navegador conserva uma mensagem após ACK perdido e recusa conteúdo alterado', async () => {
    const f = await fixture(),
      id = randomUUID(),
      path = `/${f.receipt.conversationId}/messages`,
      command = { id, body: 'Uma orientação' }
    const first = await f.call(path, command),
      retry = await f.call(path, command)
    expect(ConversationReceiptSchema.parse(await first.json()).state).toBe('recorded')
    expect(ConversationReceiptSchema.parse(await retry.json()).state).toBe('replayed')
    expect((await f.call(path, { ...command, body: 'Outro texto' })).status).toBe(409)
    const view = ConversationViewSchema.parse(
      await (await f.call(`/${f.receipt.conversationId}`)).json(),
    )
    expect(view.messages.map((message) => message.body)).toEqual(['Meu recado', 'Uma orientação'])
    expect((await f.call(path, { ...command, authority: { role: 'admin' } })).status).toBe(400)
  })
  test('situação compara revisão observada e nunca resolve por cima de mensagem nova', async () => {
    const f = await fixture(),
      path = `/${f.receipt.conversationId}`,
      initial = ConversationViewSchema.parse(await (await f.call(path)).json()),
      expected = {
        lastMessageSequence: initial.lastMessageSequence,
        workflowStatus: initial.workflowStatus,
      }
    expect(
      (await f.call(`${path}/messages`, { id: randomUUID(), body: 'Mais uma pergunta' })).status,
    ).toBe(200)
    expect((await f.call(`${path}/status`, { expected, workflowStatus: 'resolved' })).status).toBe(
      409,
    )
    const fresh = ConversationViewSchema.parse(await (await f.call(path)).json())
    expect(
      (
        await f.call(`${path}/status`, {
          expected: {
            lastMessageSequence: fresh.lastMessageSequence,
            workflowStatus: fresh.workflowStatus,
          },
          workflowStatus: 'resolved',
        })
      ).status,
    ).toBe(200)
  })
  test('suporte, perfil Kids e SID ausente nunca alcançam a conversa pela rota de equipe', async () => {
    const f = await fixture(),
      path = `/${f.receipt.conversationId}`
    expect((await f.call(path, undefined, { 'x-auth-impersonator-id': randomUUID() })).status).toBe(
      403,
    )
    expect((await f.call(path, undefined, { 'x-auth-kids-context': 'student' })).status).toBe(403)
    expect((await f.call(path, undefined, { [REGULAR_SESSION_HEADER]: '' })).status).toBe(401)
    expect((await f.call(path, undefined, { 'x-auth-user-role': 'user' })).status).toBe(403)
  })
  test('geral adulto arbitrário é404 sem órfão; cursor e sujeito malformados são400', async () => {
    const f = await fixture(),
      other = randomUUID(),
      context = { kind: 'adult_account' as const, accountId: other },
      scope = { audience: 'adult' as const, scopeKey: 'profile' }
    expect((await f.nativeConversations.learner.list(context, scope)).conversations).toEqual([])
    expect(
      (
        await f.call('', {
          id: randomUUID(),
          subject: context,
          contextType: 'general',
          contextRef: null,
          courseId: null,
          lessonId: null,
          title: null,
          body: 'Olá',
        })
      ).status,
    ).toBe(404)
    expect((await f.nativeConversations.learner.list(context, scope)).conversations).toEqual([])
    expect((await f.call('?audience=adult&subject=invalid')).status).toBe(400)
    expect(
      (
        await f.call(
          `/${f.receipt.conversationId}?before=${encodeURIComponent(Buffer.from('{"createdAt":"old"}').toString('base64url'))}`,
        )
      ).status,
    ).toBe(400)
  })
})
