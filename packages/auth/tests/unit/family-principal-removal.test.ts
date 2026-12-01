import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { FamilyStateConflictError } from '../../src/domain/family/family.errors'
import { FamilyAccountAggregate } from '../../src/domain/family/family-account'

test('liberação de principal conserva closed e não cria sucessor financeiro', () => {
  const id = randomUUID(),
    principal = randomUUID(),
    now = new Date('2026-12-01T00:00:00Z')
  for (const state of ['active', 'closed'] as const) {
    const original = { ...FamilyAccountAggregate.create(id, principal, now).toSnapshot(), state },
      family = FamilyAccountAggregate.restore(original)
    family.releasePrincipalForAccountRemoval(principal, now)
    expect(family.toSnapshot()).toMatchObject({
      principalUserId: null,
      state: state === 'closed' ? 'closed' : 'recovery_pending',
      version: 2,
    })
    const released = family.toSnapshot()
    family.releasePrincipalForAccountRemoval(principal, new Date(now.getTime() + 1000))
    expect(family.toSnapshot()).toEqual(released)
  }
})

test('liberação recusa principal diferente, estado ambíguo e overflow sem mudar agregado', () => {
  const principal = randomUUID(),
    now = new Date('2026-12-01T00:00:00Z'),
    original = FamilyAccountAggregate.create(randomUUID(), principal, now).toSnapshot()
  for (const snapshot of [
    original,
    { ...original, state: 'recovery_pending' as const },
    { ...original, version: 2147483647 },
  ]) {
    const family = FamilyAccountAggregate.restore(snapshot)
    expect(() =>
      family.releasePrincipalForAccountRemoval(
        snapshot === original ? randomUUID() : principal,
        now,
      ),
    ).toThrow(FamilyStateConflictError)
    expect(family.toSnapshot()).toEqual(snapshot)
  }
})
