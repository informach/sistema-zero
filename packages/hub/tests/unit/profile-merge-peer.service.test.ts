import { describe, expect, test } from 'bun:test'
import { type ProfileMergePurpose, profileMergeChoicesHash } from '@sistemazero/core/profile-merge'
import { ProfileMergeHubPeerService } from '../../src/application/profile-merge/profile-merge-peer.service'
import { ProfileMergePurposeMismatchError } from '../../src/domain/profile-merge/errors'

// Lote M do Sistema Zero Escola: o par Hub relê o propósito antes de prever, aplicar ou desfazer.

const RUN = '11111111-1111-4111-8111-111111111111'
const pair = {
  sourceProfileId: '22222222-2222-4222-8222-222222222222',
  targetProfileId: '33333333-3333-4333-8333-333333333333',
}
const now = new Date('2026-12-08T12:00:00.000Z')

function purpose(allows: 'preview' | 'apply' | 'revert' | null): ProfileMergePurpose {
  return {
    source: 'auth-profile-merge-purpose-v1',
    request: { purpose: 'profile_merge_purpose_v1', runId: RUN, peer: 'hub' },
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
  }
}

function service(allows: 'preview' | 'apply' | 'revert' | null) {
  const calls: string[] = []
  const merges = new ProfileMergeHubPeerService({
    clock: () => now,
    purpose: { read: async () => purpose(allows) },
    repository: {
      preview: async () => {
        calls.push('preview')
        return {} as never
      },
      apply: async (_request, target) => {
        calls.push(`apply:${target.creatorAccountId}`)
        return {} as never
      },
      revert: async () => {
        calls.push('revert')
        return {} as never
      },
    },
  })
  return { merges, calls }
}

const apply = {
  purpose: 'profile_merge_peer_v1',
  action: 'apply',
  peer: 'hub',
  runId: RUN,
  pair,
  consentHash: 'c'.repeat(64),
  inventoryHash: 'a'.repeat(64),
  choices: {},
}

describe('ProfileMergeHubPeerService', () => {
  test('aplica com os fatos de F do propósito', async () => {
    const { merges, calls } = service('apply')
    await merges.apply(apply)
    expect(calls).toEqual(['apply:44444444-4444-4444-8444-444444444444'])
  })

  test('sem o propósito da ação, não toca em nada', async () => {
    const { merges, calls } = service('revert')
    expect(await merges.apply(apply).catch((error) => error)).toBeInstanceOf(
      ProfileMergePurposeMismatchError,
    )
    expect(calls).toEqual([])
  })

  test('pedido de outro par recusa', async () => {
    const { merges } = service('apply')
    expect(
      await merges.apply({ ...apply, peer: 'members' }).catch((error) => error),
    ).toBeInstanceOf(ProfileMergePurposeMismatchError)
  })
})
