import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { ProtectedHubTargetRequestSchema } from '@sistemazero/helpdesk-contracts/protected-reports'
import { createHubProtectedTargetClient } from '../../src/infrastructure/gateways/hub-protected-target.client'

const at = Date.parse('2026-12-03T12:00:00.000Z'),
  secret = 'sintetico-protected-helpdesk-hmac',
  id = randomUUID()
const request = () =>
  ProtectedHubTargetRequestSchema.parse({
    purpose: 'protected_hub_report_target_v1',
    operationId: randomUUID(),
    actor: {
      kind: 'adult_account',
      accountId: id,
      sessionId: randomUUID(),
      sessionExpiresAt: new Date(at + 60000).toISOString(),
    },
    target: { kind: 'thread', id: randomUUID() },
    institutionClaims: '',
  })
const snapshot = {
  subjectKind: 'adult_account',
  subjectId: id,
  creatorAccountSnapshotId: id,
  subjectCreatedAt: null,
}
function answer(r: ReturnType<typeof request>, checked = at, end = at + 2000) {
  return {
    source: 'hub-protected-report-target-v1',
    request: r,
    reporter: snapshot,
    evidence: {
      target: r.target,
      version: 1,
      threadId: r.target.id,
      channelId: randomUUID(),
      spaceId: randomUUID(),
      spaceAudience: 'adult',
      owner: { kind: 'platform' },
      author: snapshot,
      bodySha256: 'a'.repeat(64),
      excerpt: 'Conteúdo verificado',
    },
    checkedAt: new Date(checked).toISOString(),
    validUntil: new Date(end).toISOString(),
  }
}
test('fonte assinada só leva alvo/ator; sem texto do relato, redirecionamento ou cache', async () => {
  const r = request()
  let captured: Request | undefined
  const client = createHubProtectedTargetClient({
    gatewayUrl: 'https://gateway.test',
    secret,
    clock: () => new Date(at),
    fetchImpl: async (url, init) => {
      captured = new Request(url instanceof Request ? url.url : url.toString(), init)
      return Response.json(answer(r))
    },
  })
  const window = await client.read(r)
  if (!captured) throw new Error('Fonte não consultada')
  const body = await captured.text()
  expect(captured.url).toBe('https://gateway.test/hub/internal/protected-report-target')
  expect(JSON.parse(body)).toEqual(r)
  expect(body).not.toContain('reason')
  expect(captured.redirect).toBe('error')
  expect(captured.cache).toBe('no-store')
  expect(
    verifyHmacSignature({
      secret,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/hub/internal/protected-report-target',
        body,
      }),
      signatureHeader: captured.headers.get('x-signature') ?? undefined,
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 30,
    }).valid,
  ).toBe(true)
  expect(window.validUntil).toBe(at + 2000)
  expect(window.assertCurrent()).toBe(at)
})
test('prazo original encerra de forma terminal; voltar relógio não reabre', async () => {
  const r = request()
  let now = at
  const client = createHubProtectedTargetClient({
    gatewayUrl: 'https://gateway.test',
    secret,
    clock: () => new Date(now),
    fetchImpl: async () => Response.json(answer(r)),
  })
  const window = await client.read(r)
  now = at + 2000
  expect(() => window.assertCurrent()).toThrow()
  now = at
  expect(() => window.assertCurrent()).toThrow()
})
test('resposta lenta, eco divergente e lease renovada nunca viram prova positiva', async () => {
  for (const mode of ['slow', 'echo', 'extended'] as const) {
    const r = request()
    let now = at
    const client = createHubProtectedTargetClient({
      gatewayUrl: 'https://gateway.test',
      secret,
      clock: () => new Date(now),
      fetchImpl: async () => {
        const a = answer(r)
        if (mode === 'slow') now = at + 2000
        if (mode === 'echo') a.request = { ...r, operationId: randomUUID() }
        if (mode === 'extended') a.validUntil = new Date(at + 2001).toISOString()
        return Response.json(a)
      },
    })
    let error: unknown
    try {
      await client.read(r)
    } catch (e) {
      error = e
    }
    expect(error).toMatchObject({ code: 'PROTECTED_HUB_REPORT_UNAVAILABLE' })
    expect(String(error)).not.toContain(id)
  }
})
