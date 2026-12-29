import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalPurpose,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import {
  LearnerRemovalNotConfirmedError,
  LearnerRemovalPeerConflictError,
} from '../../src/domain/account-removal/learner-removal-errors'

/** O par só apaga com o propósito confirmado no Auth: prazo vencido, mesma operação, mesmo hash. */
const profileId = randomUUID(),
  operationId = randomUUID()
const requestedAt = Date.parse('2026-12-01T12:00:00.000Z')
const record = {
  operationId,
  target: { kind: 'learner_profile' as const, profileId },
  requestedBy: randomUUID(),
  requestedAt: new Date(requestedAt).toISOString(),
  eraseAfter: new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS).toISOString(),
}
const purposeHash = learnerRemovalPurposeHash(record)
const now = new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS + 60_000)

function setup(confirmed: boolean) {
  const calls: unknown[] = []
  const purpose: LearnerRemovalPurpose = {
    source: 'auth-learner-removal-purpose-v1',
    request: {
      purpose: 'learner_removal_purpose_v1',
      operationId,
      target: record.target,
    },
    confirmation: confirmed ? { record, purposeHash } : null,
    checkedAt: now.toISOString(),
    validUntil: new Date(now.getTime() + 2000).toISOString(),
  }
  const service = new LearnerRemovalPeerService(
    { read: async () => purpose },
    {
      purge: async (command) => {
        calls.push(command)
        return { ok: true } as never
      },
    },
    () => new Date(now.getTime() + 10),
  )
  return { service, calls }
}
const request = (over: Record<string, unknown> = {}) => ({
  purpose: 'learner_removal_peer_v1' as const,
  namespace: 'members' as const,
  operationId,
  target: record.target,
  expectedPurposeHash: purposeHash,
  ...over,
})

describe('par Members da exclusão da criança', () => {
  test('confirmado, mesma operação e mesmo hash: apaga', async () => {
    const f = setup(true)
    await f.service.purge(request())
    expect(f.calls).toHaveLength(1)
  })

  test('sem confirmação (no prazo ou cancelada), hash diferente ou outro serviço: nada é apagado', async () => {
    const waiting = setup(false)
    expect(await waiting.service.purge(request()).catch((error: unknown) => error)).toBeInstanceOf(
      LearnerRemovalNotConfirmedError,
    )
    const f = setup(true)
    expect(
      await f.service
        .purge(request({ expectedPurposeHash: 'b'.repeat(64) }))
        .catch((error: unknown) => error),
    ).toBeInstanceOf(LearnerRemovalNotConfirmedError)
    expect(
      await f.service.purge(request({ namespace: 'hub' })).catch((error: unknown) => error),
    ).toBeInstanceOf(LearnerRemovalPeerConflictError)
    expect(waiting.calls.length + f.calls.length).toBe(0)
  })
})
