import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalEarlyExitAcceptance,
  canonicalEarlyExitIntentSource,
  EarlyExitAcceptanceRecordSchema,
} from '@sistemazero/core/commerce/family-order'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { FulfillPurchasedComponentsService } from '../src/application/commerce/fulfill-purchased-components.service'
import type { EarlyExitIntentReader } from '../src/domain/commerce/accepted-early-exit'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { commerceFulfillmentRoutes } from '../src/interfaces/http/routes/commerce-fulfillment.routes'

const TOKEN = 'commercial-delivery-only-test-token-0123456789'
const GENERAL_TOKEN = 'members-generic-test-token-0123456789'
const logger = createLogger({ level: 'error' })

function app(
  calls: unknown[],
  token: string | null = TOKEN,
  earlyExitIntents?: EarlyExitIntentReader,
) {
  const service = new FulfillPurchasedComponentsService({
    clock: () => new Date(),
    earlyExitIntents,
    // Dublê só desta borda HTTP; a autoridade SQL/HTTP integrada tem bateria própria.
    authority: {
      async checkoutScope() {
        throw new Error('Fora deste cenário de seleção.')
      },
      async selectionScope(accountId, familyId, profileIds) {
        const now = new Date()
        return {
          op: 'selection_scope',
          accountId,
          familyId,
          profileIds,
          allowed: true,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 2_000).toISOString(),
        }
      },
    },
    purchases: {
      fulfill: async (body) => {
        calls.push(body)
        return { status: 'needs_review', operationId: randomUUID(), reason: 'teste' }
      },
      endSubscription: async (body) => {
        calls.push(body)
        return { status: 'not_delivered' as const, operationId: body.operationId }
      },
      refundPurchase: async (body) => {
        calls.push(body)
        return { status: 'not_delivered' as const, operationId: body.operationId }
      },
      endLicenseEarly: async (body, _now, accepted) => {
        if (!accepted) throw new Error('Saída sem prova aceita.')
        accepted.assertCommand(body)
        calls.push(body)
        return { status: 'not_active' as const, operationId: body.operationId, reason: 'teste' }
      },
      selectProfiles: async (body) => {
        calls.push(body)
        return { operationId: randomUUID(), allocationIds: [], capacity: 2, allocated: 0 }
      },
    },
  })
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(commerceFulfillmentRoutes({ service, deliveryToken: token ?? undefined }))
}

const selection = {
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  beneficiary: { kind: 'family', familyId: randomUUID() },
  profileIds: [randomUUID()],
}
const post = (
  target: ReturnType<typeof app>,
  headers: Record<string, string>,
  path = 'profile-selections',
) =>
  target.handle(
    new Request(`http://members.test/members/internal/commerce/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ accountId: randomUUID(), command: selection }),
    }),
  )

describe('P1-05: rotas internas da entrega', () => {
  test('só o funil pelo Gateway, sem identidade do navegador e sem token ausente', async () => {
    const calls: unknown[] = []
    const ok = await post(app(calls), { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(calls[0]).toEqual(selection)
    const rejectedHeaders: Record<string, string>[] = [
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'member-shell' },
      { 'x-internal-token': 'outro-token-qualquer-0123', 'x-consumer-id': 'funnel' },
      { 'x-internal-token': GENERAL_TOKEN, 'x-consumer-id': 'funnel' },
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel', authorization: 'Bearer forged' },
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel', 'x-auth-user-id': randomUUID() },
    ]
    for (const path of [
      'fulfillments',
      'profile-selections',
      'subscription-ends',
      'purchase-refunds',
      'license-early-ends',
    ]) {
      for (const headers of rejectedHeaders)
        expect((await post(app(calls), headers, path)).status).toBe(401)
      for (const provided of [TOKEN, GENERAL_TOKEN]) {
        const absent = await post(
          app(calls, null),
          {
            'x-internal-token': provided,
            'x-consumer-id': 'funnel',
          },
          path,
        )
        expect(absent.status).toBe(401)
        expect(absent.headers.get('cache-control')).toBe('private, no-store')
      }
    }
    expect(calls).toHaveLength(1)
  })

  test('estorno (decisão 5): só o funil, com o comando estrito', async () => {
    const calls: unknown[] = []
    const command = {
      operationId: randomUUID(),
      orderId: randomUUID(),
      componentId: randomUUID(),
      fulfillmentOperationId: randomUUID(),
      period: { startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-02-01T00:00:00.000Z' },
      notifyAccountIds: [randomUUID()],
    }
    const send = (body: unknown) =>
      app(calls).handle(
        new Request('http://members.test/members/internal/commerce/purchase-refunds', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': TOKEN,
            'x-consumer-id': 'funnel',
          },
          body: JSON.stringify(body),
        }),
      )
    // Fora do contrato: período invertido, campo a mais, contas demais para avisar.
    for (const body of [
      { ...command, period: { startsAt: command.period.endsAt, endsAt: command.period.startsAt } },
      { ...command, extra: true },
      { ...command, notifyAccountIds: [randomUUID(), randomUUID(), randomUUID()] },
      { ...command, fulfillmentOperationId: 'nao-e-uuid' },
    ])
      expect((await send(body)).status).toBe(400)
    expect(calls).toHaveLength(0)
    const ok = await send(command)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ status: 'not_delivered', operationId: command.operationId })
    expect(calls).toEqual([command])
  })

  test('saída antecipada: só o funil, com o comando estrito', async () => {
    const calls: unknown[] = []
    const at = Date.now()
    const command = {
      operationId: randomUUID(),
      orderId: randomUUID(),
      componentId: randomUUID(),
      endsAt: new Date(at).toISOString(),
    }
    // Fonte sintética apenas desta borda; aceite durável e dinheiro têm provas SQL próprias.
    const raw = EarlyExitAcceptanceRecordSchema.parse({
      kind: 'family_early_exit_acceptance_v2',
      command: {
        operationId: command.operationId,
        orderId: command.orderId,
        componentId: command.componentId,
        reason: 'Saída sintética para conferir a borda HTTP.',
      },
      familyId: randomUUID(),
      endsAt: command.endsAt,
      acceptedAt: command.endsAt,
      basis: {
        sourceId: randomUUID(),
        sourceVersion: 1,
        fulfillmentOperationId: randomUUID(),
        componentHash: 'a'.repeat(64),
        period: {
          startsAt: new Date(at - 86_400_000).toISOString(),
          endsAt: new Date(at + 86_400_000).toISOString(),
        },
      },
      operator: {
        accountId: randomUUID(),
        role: 'admin',
        userVersion: 1,
        checkedAt: command.endsAt,
        validUntil: new Date(at + 2000).toISOString(),
        sourceHash: 'b'.repeat(64),
      },
      recordHash: '0'.repeat(64),
    })
    const record = { ...raw, recordHash: sha256Hex(canonicalEarlyExitAcceptance(raw)) }
    const delivery = {
      protocol: 'family_early_exit_v2',
      command,
      acceptanceHash: record.recordHash,
    }
    const target = app(calls, TOKEN, {
      async read(request) {
        const source = {
          source: 'funnel-family-early-exit-intent-v2' as const,
          request,
          decision: { state: 'accepted' as const, record },
          checkedAt: new Date().toISOString(),
          validUntil: request.window.validUntil,
        }
        return { ...source, snapshotHash: sha256Hex(canonicalEarlyExitIntentSource(source)) }
      },
    })
    const send = (body: unknown) =>
      target.handle(
        new Request('http://members.test/members/internal/commerce/license-early-ends', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': TOKEN,
            'x-consumer-id': 'funnel',
          },
          body: JSON.stringify(body),
        }),
      )
    const ok = await send(delivery)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({
      status: 'not_active',
      operationId: command.operationId,
      reason: 'teste',
    })
    expect(calls).toEqual([command])
    expect((await send(command)).status).toBe(400)
    expect((await send({ ...delivery, extra: true })).status).toBe(400)
    expect((await send({ ...delivery, command: { ...command, extra: true } })).status).toBe(400)
    expect((await send({ ...delivery, command: { ...command, endsAt: 'amanhã' } })).status).toBe(
      400,
    )
    expect((await send({ ...delivery, acceptanceHash: 'c'.repeat(64) })).status).toBe(503)
    expect(calls).toHaveLength(1)
  })
})

describe('proposta Família: cursos avulsos dos adultos para o crédito do curso', () => {
  const ACCOUNT = randomUUID()
  function standaloneApp(calls: unknown[], wired = true) {
    const service = new FulfillPurchasedComponentsService({
      clock: () => new Date(),
      authority: {
        async checkoutScope() {
          throw new Error('Fora deste cenário.')
        },
        async selectionScope() {
          throw new Error('Fora deste cenário.')
        },
      },
      purchases: {
        fulfill: async () => {
          throw new Error('Fora deste cenário.')
        },
        endSubscription: async () => {
          throw new Error('Fora deste cenário.')
        },
        refundPurchase: async () => {
          throw new Error('Fora deste cenário.')
        },
        endLicenseEarly: async () => {
          throw new Error('Fora deste cenário.')
        },
        selectProfiles: async () => {
          throw new Error('Fora deste cenário.')
        },
      },
    })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const { status, body } = buildErrorResponse({ code, error, logger })
        set.status = status
        return body
      })
      .use(
        commerceFulfillmentRoutes({
          service,
          deliveryToken: TOKEN,
          ...(wired
            ? {
                standaloneCourses: {
                  list: async (input: unknown) => {
                    calls.push(input)
                    return { asOf: new Date().toISOString(), courses: [] }
                  },
                },
              }
            : {}),
        }),
      )
  }
  const ask = (
    target: ReturnType<typeof standaloneApp>,
    headers: Record<string, string>,
    body: unknown = { accountIds: [ACCOUNT] },
  ) =>
    target.handle(
      new Request('http://members.test/members/internal/commerce/standalone-courses', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
  const funnel = { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' }

  test('só o funil pelo Gateway; contrato estrito; sem leitor responde indisponível', async () => {
    const calls: unknown[] = []
    const ok = await ask(standaloneApp(calls), funnel)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([{ accountIds: [ACCOUNT] }])
    for (const headers of [
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'member-shell' },
      { 'x-internal-token': GENERAL_TOKEN, 'x-consumer-id': 'funnel' },
      { ...funnel, authorization: 'Bearer forged' },
      { ...funnel, 'x-auth-user-id': randomUUID() },
    ])
      expect((await ask(standaloneApp(calls), headers)).status).toBe(401)
    for (const body of [{}, { accountIds: [] }, { accountIds: [ACCOUNT], extra: 1 }])
      expect((await ask(standaloneApp(calls), funnel, body)).status).toBe(400)
    expect(calls).toHaveLength(1)
    expect((await ask(standaloneApp(calls, false), funnel)).status).toBe(503)
  })
})
