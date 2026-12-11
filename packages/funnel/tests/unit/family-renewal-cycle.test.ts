import { expect, test } from 'bun:test'
import {
  createFamilyRenewals,
  type FamilyRenewalClaim,
  type FamilyRenewalStore,
} from '../../src/server/family-order/renewal'

test.each([
  {
    outcome: 'needs_review',
    ageMinutes: 1,
    persisted: true,
    event: 'family_order.renewal_needs_review_error',
  },
  {
    outcome: 'pending',
    ageMinutes: 31,
    persisted: true,
    event: 'family_order.renewal_confirmation_failed',
  },
  { outcome: 'pending', ageMinutes: 29, persisted: true, event: null },
  { outcome: 'needs_review', ageMinutes: 31, persisted: false, event: null },
] as const)('alerta operacional: $outcome com idade$ageMinutes e confirmaçãoSQL$persisted', async ({
  outcome,
  ageMinutes,
  persisted,
  event,
}) => {
  const now = new Date('2026-12-11T12:00:00.000Z')
  const claim: FamilyRenewalClaim = {
    receipt: {
      operationId: crypto.randomUUID(),
      familyId: crypto.randomUUID(),
      target: {
        orderId: crypto.randomUUID(),
        chargeId: crypto.randomUUID(),
        subscriptionId: crypto.randomUUID(),
      },
      state: 'requested',
      requestedAt: new Date(+now - ageMinutes * 60_000).toISOString(),
      completedAt: null,
    },
    actorId: crypto.randomUUID(),
    recipientAccountIds: [],
    notifiedAccountIds: [],
    attempt: 1,
    leaseToken: crypto.randomUUID(),
    leaseUntil: new Date(+now + 120_000).toISOString(),
  }
  const unused = async (): Promise<never> => {
    throw new Error('Porta alheia ao ciclo')
  }
  const commits: Parameters<FamilyRenewalStore['finish']>[1][] = []
  let acknowledged = false
  const events: {
    name: string
    context?: Record<string, unknown>
    afterAcknowledgment: boolean
  }[] = []
  const service = createFamilyRenewals({
    store: {
      list: unused,
      listOwned: unused,
      ownsContract: unused,
      request: unused,
      claim: async () => [claim],
      finish: async (_claim, value) => {
        commits.push(value)
        acknowledged = persisted
        return persisted
      },
    },
    family: { capture: unused },
    billingRecipients: { capture: unused },
    directory: { read: unused },
    payments: {
      read: unused,
      cancel: async (command) => {
        expect(command.operationId).toBe(claim.receipt.operationId)
        expect(command.target).toEqual(claim.receipt.target)
        expect(command.actorId).toBe(claim.actorId)
        return outcome
      },
    },
    recipients: unused,
    send: unused,
    clock: () => now,
    accountUrl: 'https://familia.test/conta/compras',
    log(name, context) {
      events.push({ name, context, afterAcknowledgment: acknowledged })
    },
  })
  expect(await service.cycle()).toBe(persisted ? 1 : 0)
  expect(commits.length).toBe(1)
  const saved = commits[0]
  expect(saved?.state).toBe(outcome === 'pending' ? 'requested' : 'needs_review')
  expect(saved?.completedAt).toBeNull()
  expect(saved?.retryAt !== null).toBe(outcome === 'pending')
  expect(events).toEqual(
    event
      ? [
          {
            name: event,
            afterAcknowledgment: true,
            context: {
              operationId: claim.receipt.operationId,
              familyId: claim.receipt.familyId,
              attempt: 1,
            },
          },
        ]
      : [],
  )
})
