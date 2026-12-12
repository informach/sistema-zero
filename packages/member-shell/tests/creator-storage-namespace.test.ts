import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creatorStorageNamespace } from '../src/lib/creator-storage-namespace'

test('biblioteca adulta não abre armazenamento legado Kids da mesma conta', () => {
  expect(creatorStorageNamespace('account-1', 'adult')).toBe('adult:account-1')
  expect(creatorStorageNamespace('account-1', 'kids')).toBe('account-1')
  expect(creatorStorageNamespace('child-1', 'kids')).toBe('child-1')
  expect(creatorStorageNamespace(null, 'kids')).toBe('')
})

test('históricos distintos ficam isolados por conta e perfil, sem ocupar o cache antigo da conta', () => {
  const account = randomUUID(),
    otherAccount = randomUUID(),
    profile = randomUUID(),
    otherProfile = randomUUID()
  const own = creatorStorageNamespace(account, 'adult', profile)
  expect(
    new Set([
      own,
      creatorStorageNamespace(account, 'adult'),
      creatorStorageNamespace(account, 'adult', otherProfile),
      creatorStorageNamespace(otherAccount, 'adult', profile),
      creatorStorageNamespace(profile, 'kids'),
    ]).size,
  ).toBe(5)
  expect(creatorStorageNamespace(account, 'adult', profile)).toBe(own)
  expect(() => creatorStorageNamespace(account, 'kids', profile)).toThrow()
  expect(() => creatorStorageNamespace(account, 'adult', 'invalid')).toThrow()
})
