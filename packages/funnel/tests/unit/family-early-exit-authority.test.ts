import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalEarlyExitIntentSource,
  type EarlyExitIntentSource,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { AcceptedEarlyExit } from '../../../members/src/domain/commerce/accepted-early-exit'
import { CurrentEarlyExitAuthority } from '../../src/server/family-order/early-exit-authority'
import { EARLY_EXIT_ADMIN, syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'

const command = () => ({
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  reason: 'Pedido sintético de saída.',
})
const reject = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (error) => error,
  )
describe('FAM33/35 contratos e janelas originais', () => {
  test('papel atual separa READ TEAM e WRITE ADMIN; eco divergente e fonte indisponível recusam', async () => {
    const body = command(),
      at = new Date('2026-12-04T12:00:00Z'),
      actor = {
        userId: EARLY_EXIT_ADMIN,
        sessionId: randomUUID(),
        sessionExpiresAt: '2026-12-04T13:00:00.000Z',
      }
    const capture = (role: string, action: 'early-exit' | 'early-exits') =>
      CurrentEarlyExitAuthority.capture({
        actor,
        action,
        body: action === 'early-exits' ? { familyId: body.orderId } : body,
        clock: () => at,
        read: async (request) => ({
          state: 'resolved',
          request,
          accountId: actor.userId,
          role,
          userVersion: 0,
          checkedAt: at.toISOString(),
          validUntil: '2026-12-04T12:00:02.000Z',
        }),
      })
    expect(await reject(capture('staff', 'early-exit'))).toMatchObject({
      code: 'EARLY_EXIT_AUTHORITY_DENIED',
    })
    expect(await reject(capture('customer', 'early-exits'))).toMatchObject({
      code: 'EARLY_EXIT_AUTHORITY_DENIED',
    })
    const read = await capture('staff', 'early-exits')
    expect(() => read.assertFor('early-exits', { familyId: body.orderId })).not.toThrow()
    expect(() => read.assertFor('early-exits', { familyId: randomUUID() })).toThrow()
    expect(
      await reject(
        CurrentEarlyExitAuthority.capture({
          actor,
          action: 'early-exit',
          body,
          clock: () => at,
          read: async () => {
            throw new Error('down')
          },
        }),
      ),
    ).toMatchObject({ code: 'EARLY_EXIT_AUTHORITY_UNAVAILABLE' })
    expect(
      await reject(
        CurrentEarlyExitAuthority.capture({
          actor,
          action: 'early-exit',
          body,
          clock: () => at,
          read: async (request) => ({
            state: 'denied',
            request: { ...request, actor: { ...request.actor, sessionId: randomUUID() } },
          }),
        }),
      ),
    ).toMatchObject({ code: 'EARLY_EXIT_AUTHORITY_UNAVAILABLE' })
  })
  test('não reinicia prazo após RPC nem perde highwater de relógio', async () => {
    const body = command(),
      start = Date.parse('2026-12-04T12:00:00Z'),
      actor = {
        userId: EARLY_EXIT_ADMIN,
        sessionId: randomUUID(),
        sessionExpiresAt: '2026-12-04T13:00:00.000Z',
      }
    let at = start
    const current = await CurrentEarlyExitAuthority.capture({
      actor,
      action: 'early-exit',
      body,
      clock: () => new Date(at),
      read: async (request) => {
        at += 1200
        return {
          state: 'resolved',
          request,
          accountId: actor.userId,
          role: 'admin',
          userVersion: 1,
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + 2000).toISOString(),
        }
      },
    })
    at = start + 1199
    expect(() => current.assertCurrent()).toThrow()
    at = start + 2000
    expect(() => current.assertCurrent()).toThrow()
  })
  test('intenção antiga exata aceita leitura nova; nonce/hash/tupla divergentes nunca viram capacidade', async () => {
    const body = command(),
      acceptedAt = new Date('2026-12-04T12:00:00Z'),
      authority = await syntheticEarlyExitAuthority('early-exit', body, () => acceptedAt)
    const record = authority.acceptance({
        command: body,
        familyId: randomUUID(),
        endsAt: acceptedAt.toISOString(),
        basis: {
          sourceId: randomUUID(),
          sourceVersion: 1,
          fulfillmentOperationId: randomUUID(),
          componentHash: 'a'.repeat(64),
          period: { startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-12-01T00:00:00.000Z' },
        },
      }),
      delivery = {
        protocol: 'family_early_exit_v2',
        command: {
          operationId: body.operationId,
          orderId: body.orderId,
          componentId: body.componentId,
          endsAt: record.endsAt,
        },
        acceptanceHash: record.recordHash,
      }
    const now = new Date('2026-12-04T13:00:00Z')
    const reader = (corrupt: 'none' | 'nonce' | 'hash' | 'tuple') => ({
      async read(request: Parameters<Parameters<typeof AcceptedEarlyExit.capture>[1]['read']>[0]) {
        const source: EarlyExitIntentSource = {
          source: 'funnel-family-early-exit-intent-v2',
          request: corrupt === 'nonce' ? { ...request, nonce: randomUUID() } : request,
          decision: {
            state: 'accepted',
            record: corrupt === 'tuple' ? { ...record, familyId: randomUUID() } : record,
          },
          checkedAt: now.toISOString(),
          validUntil: new Date(+now + 2000).toISOString(),
          snapshotHash: '0'.repeat(64),
        }
        return {
          ...source,
          snapshotHash:
            corrupt === 'hash' ? '0'.repeat(64) : sha256Hex(canonicalEarlyExitIntentSource(source)),
        }
      },
    })
    const accepted = await AcceptedEarlyExit.capture(delivery, reader('none'), () => now)
    expect(() => accepted.assertCommand(delivery.command)).not.toThrow()
    expect(() =>
      accepted.assertCommand({ ...delivery.command, componentId: randomUUID() }),
    ).toThrow()
    for (const corrupt of ['nonce', 'hash', 'tuple'] as const)
      expect(
        await reject(AcceptedEarlyExit.capture(delivery, reader(corrupt), () => now)),
      ).toMatchObject({ code: 'EARLY_EXIT_INTENT_UNAVAILABLE' })
  })
})
