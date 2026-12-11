import { expect, test } from 'bun:test'
import {
  createFamilySubscriptionClosureNotices,
  type FamilySubscriptionClosureClaim,
  type FamilySubscriptionClosureNoticeDeps,
} from '../../src/server/family-order/subscription-closure-notices'

function fixture() {
  let now = Date.parse('2026-12-11T12:00:00.000Z')
  const adults = [crypto.randomUUID(), crypto.randomUUID()]
  let claim: FamilySubscriptionClosureClaim = {
    id: crypto.randomUUID(),
    familyId: crypto.randomUUID(),
    recipientAccountIds: null,
    notifiedAccountIds: [],
    attempt: 1,
    leaseToken: crypto.randomUUID(),
    leaseUntil: new Date(now + 120000).toISOString(),
  }
  const sent: string[] = [],
    finished: { notified: readonly string[]; issue: string | null }[] = []
  const deps: FamilySubscriptionClosureNoticeDeps = {
    clock: () => new Date(now),
    accountUrl: 'https://example.invalid/conta/compras',
    log() {},
    billingRecipients: {
      capture: async (familyId) => ({
        familyId,
        adultAccountIds: adults,
        assertCurrent() {},
        remainingMs: () => 2000,
      }),
    },
    contacts: async (ids) =>
      new Map(ids.map((id) => [id, { firstName: 'QA', email: 'qa@example.invalid' }])),
    send: async (_input, key) => {
      sent.push(key)
      return true
    },
    store: {
      claim: async () => [claim],
      resolveRecipients: async (_claim, proof) => {
        claim = { ...claim, recipientAccountIds: proof.adultAccountIds }
        return claim
      },
      finish: async (_claim, notified, issue) => {
        finished.push({ notified, issue })
        return true
      },
    },
  }
  return {
    deps,
    adults,
    sent,
    finished,
    claim: () => claim,
    later: (ms: number) => {
      now += ms
    },
  }
}
test('avisa somente os adultos factuais e preserva a chave de entrega, sem fabricar pagador/ator', async () => {
  const f = fixture()
  expect(await createFamilySubscriptionClosureNotices(f.deps)()).toBe(1)
  expect(f.sent).toEqual(f.adults.map((id) => `family-renewal-ended:${f.claim().id}:${id}`))
  expect(f.finished).toEqual([{ notified: f.adults, issue: null }])
  const empty = fixture()
  expect(
    await createFamilySubscriptionClosureNotices({
      ...empty.deps,
      billingRecipients: {
        capture: async (familyId) => ({
          familyId,
          adultAccountIds: [],
          assertCurrent() {},
          remainingMs: () => 2000,
        }),
      },
    })(),
  ).toBe(1)
  expect(empty.sent).toEqual([])
  expect(empty.finished).toEqual([{ notified: [], issue: null }])
})
test('ausência de fonte não vira lista vazia nem aviso entregue', async () => {
  const f = fixture()
  await createFamilySubscriptionClosureNotices({
    ...f.deps,
    billingRecipients: {
      async capture() {
        throw new Error('Fonte indisponível')
      },
    },
  })()
  expect(f.sent).toEqual([])
  expect(f.finished).toEqual([{ notified: [], issue: 'recipients_unavailable' }])
})
test('lease original não é renovado ao voltar do RPC; expiração impede envio e conclusão', async () => {
  const f = fixture()
  const cycle = createFamilySubscriptionClosureNotices({
    ...f.deps,
    contacts: async (ids) => {
      f.later(120000)
      return f.deps.contacts(ids)
    },
  })
  await expect(cycle()).rejects.toBeInstanceOf(AggregateError)
  expect(f.sent).toEqual([])
  expect(f.finished).toEqual([])
})
