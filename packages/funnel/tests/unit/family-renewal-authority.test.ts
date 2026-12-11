import { expect, test } from 'bun:test'
import {
  CurrentFamilyRenewalAuthority,
  type FamilyRenewalFamilySource,
} from '../../src/server/family-order/renewal-authority'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'

test('ambos os adultos financeiros usam a mesma autoridade; os destinatários não dependem do pagador', async () => {
  const adults = [crypto.randomUUID(), crypto.randomUUID()],
    familyId = crypto.randomUUID()
  const source: FamilyRenewalFamilySource = {
    capture: async () => ({
      familyId,
      adultAccountIds: adults,
      assertCurrent() {},
      remainingMs: () => 1500,
    }),
  }
  for (const accountId of adults) {
    const account = await syntheticFamilyAccountAuthority('renewal-cancel', accountId, { familyId })
    const authority = await CurrentFamilyRenewalAuthority.capture(
      source,
      account,
      accountId,
      familyId,
    )
    expect(authority.recipientAccountIds).toEqual(adults)
    expect(authority.actorId).toBe(accountId)
    expect(() => authority.assertFor(crypto.randomUUID())).toThrow()
    expect(authority.account.remainingMs() <= 1500).toBe(true)
  }
})

test('conta omitida, outra família e destinatários duplicados não geram autoridade', async () => {
  const accountId = crypto.randomUUID(),
    familyId = crypto.randomUUID()
  for (const facts of [
    { familyId, adultAccountIds: [crypto.randomUUID()] },
    { familyId: crypto.randomUUID(), adultAccountIds: [accountId] },
    { familyId, adultAccountIds: [accountId, accountId] },
  ]) {
    const account = await syntheticFamilyAccountAuthority('renewal-cancel', accountId, { familyId })
    const source: FamilyRenewalFamilySource = {
      capture: async () => ({ ...facts, assertCurrent() {}, remainingMs: () => 1500 }),
    }
    await expect(
      CurrentFamilyRenewalAuthority.capture(source, account, accountId, familyId),
    ).rejects.toThrow()
  }
})

test('a consulta familiar não renova a janela da sessão original', async () => {
  const accountId = crypto.randomUUID(),
    familyId = crypto.randomUUID()
  let now = new Date('2026-12-11T12:00:00.000Z')
  const account = await syntheticFamilyAccountAuthority(
    'renewal-cancel',
    accountId,
    { familyId },
    () => now,
  )
  const source: FamilyRenewalFamilySource = {
    capture: async () => {
      now = new Date(now.getTime() + 2000)
      return { familyId, adultAccountIds: [accountId], assertCurrent() {}, remainingMs: () => 2000 }
    },
  }
  await expect(
    CurrentFamilyRenewalAuthority.capture(source, account, accountId, familyId),
  ).rejects.toThrow()
})
