import { describe, expect, test } from 'bun:test'
import { profileMergeChoicesHash } from '@sistemazero/core/profile-merge'
import { ProfileMergeInstitutionsPeerService } from '../../src/application/profile-merge/profile-merge-peer.service'
import { ProfileMergeError } from '../../src/domain/profile-merge'

// Lote M do Sistema Zero Escola: o par do serviço das escolas relê o propósito pela borda.

const RUN = '11111111-1111-4111-8111-111111111111'
const pair = {
  sourceProfileId: '22222222-2222-4222-8222-222222222222',
  targetProfileId: '33333333-3333-4333-8333-333333333333',
}
const now = new Date('2026-12-08T12:00:00.000Z')
const apply = {
  purpose: 'profile_merge_peer_v1',
  action: 'apply',
  peer: 'institutions',
  runId: RUN,
  pair,
  consentHash: 'c'.repeat(64),
  inventoryHash: 'a'.repeat(64),
  choices: {},
}

function service(status: number, allows: 'apply' | 'revert' | null) {
  const calls: string[] = []
  const merges = new ProfileMergeInstitutionsPeerService({
    clock: () => now,
    gateway: {
      profileMergePurpose: async () => ({
        status,
        body: {
          source: 'auth-profile-merge-purpose-v1',
          request: { purpose: 'profile_merge_purpose_v1', runId: RUN, peer: 'institutions' },
          run: {
            pair,
            state: 'running',
            allows,
            consentHash: 'c'.repeat(64),
            inventoryHash: 'a'.repeat(64),
            choicesHash: profileMergeChoicesHash({}),
            target: {
              creatorAccountId: '44444444-4444-4444-8444-444444444444',
              familyId: null,
              createdAt: '2025-01-01T00:00:00.000000Z',
            },
          },
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 2000).toISOString(),
        },
      }),
    },
    repository: {
      preview: async () => ({}) as never,
      apply: async () => {
        calls.push('apply')
        return {} as never
      },
      revert: async () => ({}) as never,
    },
  })
  return { merges, calls }
}

describe('ProfileMergeInstitutionsPeerService', () => {
  test('aplica só com o propósito da aplicação', async () => {
    const { merges, calls } = service(200, 'apply')
    await merges.apply(apply)
    expect(calls).toEqual(['apply'])
  })

  test('o propósito de outra ação recusa com 409', async () => {
    const { merges, calls } = service(200, 'revert')
    const error = await merges.apply(apply).catch((caught) => caught)
    expect(error instanceof ProfileMergeError && error.status).toBe(409)
    expect(calls).toEqual([])
  })

  test('a borda fora deixa o passo pendente (503)', async () => {
    const { merges } = service(502, 'apply')
    const error = await merges.apply(apply).catch((caught) => caught)
    expect(error instanceof ProfileMergeError && error.status).toBe(503)
  })
})
