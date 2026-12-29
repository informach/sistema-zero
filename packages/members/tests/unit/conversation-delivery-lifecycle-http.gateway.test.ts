import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ConversationDeliveryLifecycleRecord,
  ConversationDeliveryLifecycleRequestSchema,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  ConversationDeliveryLifecycleUnavailableError,
  captureConversationDeliveryLifecycle,
} from '../../src/domain/conversations/conversation-delivery-lifecycle'
import { createConversationDeliveryLifecycleHttpGateway } from '../../src/infrastructure/gateways/conversation-delivery-lifecycle-http.gateway'

const at = Date.parse('2026-12-01T00:00:00Z')
function fixture() {
  const profileId = randomUUID(),
    request = ConversationDeliveryLifecycleRequestSchema.parse({
      purpose: 'conversation_delivery',
      operationId: randomUUID(),
      profileIds: [profileId],
    }),
    records = [
      {
        profileId,
        profile: {
          profileId,
          creatorAccountSnapshotId: randomUUID(),
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 1,
          createdAt: '2026-11-29T00:00:00.123456Z',
          custody: null,
        },
      },
    ] satisfies ConversationDeliveryLifecycleRecord[],
    value = {
      source: 'auth-conversation-delivery-lifecycle-v1',
      request,
      records,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
      snapshotHash: sha256Hex(canonicalConversationDeliveryLifecycle({ request, records })),
    }
  return { request, value }
}
test('gateway de ciclo dos destinatários envia somente operação, propósito e IDs com token privado', async () => {
  const f = fixture(),
    gateway = createConversationDeliveryLifecycleHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'delivery-test-token',
      clock: () => new Date(at),
      fetchImpl: async (url, init) => {
        expect(url.pathname).toBe('/auth/internal/conversation-delivery-lifecycle')
        expect(init?.headers).toEqual({
          'content-type': 'application/json',
          'x-internal-token': 'delivery-test-token',
        })
        expect(JSON.parse(String(init?.body))).toEqual(f.request)
        return Response.json(f.value)
      },
    })
  const facts = await gateway.read(f.request)
  expect(facts.records).toEqual(f.value.records)
  expect(Object.isFrozen(facts.records[0]?.profile)).toBe(true)
})
test('gateway de ciclo dos destinatários recusa operação ou seleção trocadas mesmo com hash válido', async () => {
  const f = fixture(),
    other = randomUUID(),
    differentOperation = { ...f.value, request: { ...f.request, operationId: other } },
    records = [{ profileId: other, profile: null }],
    differentSelection = { ...f.value, request: { ...f.request, profileIds: [other] }, records }
  for (const draft of [differentOperation, differentSelection]) {
    const value = {
        ...draft,
        snapshotHash: sha256Hex(canonicalConversationDeliveryLifecycle(draft)),
      },
      gateway = createConversationDeliveryLifecycleHttpGateway({
        baseUrl: 'https://auth.example.invalid',
        internalToken: 'token',
        clock: () => new Date(at),
        fetchImpl: async () => Response.json(value),
      })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      ConversationDeliveryLifecycleUnavailableError,
    )
  }
})
test('gateway de ciclo dos destinatários não converte falha, hash inválido, prazo vencido ou dado privado em ausência', async () => {
  const f = fixture(),
    record = f.value.records[0]
  if (!record?.profile) throw new Error('Perfil ausente.')
  for (const response of [
    new Response('denied', { status: 403 }),
    new Response('not-json'),
    Response.json({ ...f.value, snapshotHash: '0'.repeat(64) }),
    Response.json({ ...f.value, validUntil: '2026-12-01T00:00:02.001Z' }),
    Response.json({
      ...f.value,
      records: [{ ...record, profile: { ...record.profile, displayName: 'Privado' } }],
    }),
  ]) {
    const gateway = createConversationDeliveryLifecycleHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => response,
    })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      ConversationDeliveryLifecycleUnavailableError,
    )
  }
  const missing = createConversationDeliveryLifecycleHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: undefined,
    clock: () => new Date(at),
    fetchImpl: async () => {
      throw new Error('Não deve enviar.')
    },
  })
  await expect(missing.read(f.request)).rejects.toBeInstanceOf(
    ConversationDeliveryLifecycleUnavailableError,
  )
})
test('gateway de ciclo dos destinatários captura o pedido antes da rede e a cópia não renova prazo', async () => {
  const f = fixture(),
    expected = structuredClone(f.request),
    value = structuredClone(f.value),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at
  const gateway = createConversationDeliveryLifecycleHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(time),
      fetchImpl: async () => {
        entered.resolve()
        await release.promise
        return Response.json(value)
      },
    }),
    pending = gateway.read(f.request)
  await entered.promise
  f.request.profileIds[0] = randomUUID()
  release.resolve()
  const facts = await pending,
    captured = captureConversationDeliveryLifecycle(facts, expected, () => new Date(time))
  expect(facts.request).toEqual(expected)
  value.checkedAt = new Date(at + 2000).toISOString()
  value.validUntil = new Date(at + 4000).toISOString()
  time = at + 2000
  expect(() => captured.assertCurrent()).toThrow(ConversationDeliveryLifecycleUnavailableError)
})
test('gateway de ciclo dos destinatários não devolve resposta vencida após a consulta HTTP', async () => {
  const f = fixture()
  let time = at
  const gateway = createConversationDeliveryLifecycleHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: 'token',
    clock: () => new Date(time),
    fetchImpl: async () => {
      time = at + 2000
      return Response.json(f.value)
    },
  })
  await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
    ConversationDeliveryLifecycleUnavailableError,
  )
})
