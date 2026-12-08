import { describe, expect, test } from 'bun:test'
import {
  type ProfileMergePeerReceipt,
  type ProfileMergePurpose,
  profileMergeChoicesHash,
} from '@sistemazero/core/profile-merge'
import { ProfileMergePeerService } from '../../src/application/profile-merge/profile-merge-peer.service'
import {
  ProfileMergeChangedError,
  ProfileMergePurposeMismatchError,
  ProfileMergeStorageUnavailableError,
} from '../../src/domain/profile-merge/errors'

// Lote M do Sistema Zero Escola: o par Members da junção relê o propósito e copia os bytes antes
// da transação. O SQL do motor tem a prova no Postgres real (tests/db/profile-merge.test.ts).

const RUN = '11111111-1111-4111-8111-111111111111'
const pair = {
  sourceProfileId: '22222222-2222-4222-8222-222222222222',
  targetProfileId: '33333333-3333-4333-8333-333333333333',
}
const consentHash = 'c'.repeat(64)
const inventoryHash = 'a'.repeat(64)
const now = new Date('2026-12-08T12:00:00.000Z')
const target = {
  creatorAccountId: '44444444-4444-4444-8444-444444444444',
  familyId: null,
  createdAt: '2025-01-01T00:00:00.000Z',
}

function purpose(allows: 'preview' | 'apply' | 'revert' | null, choices = {}): ProfileMergePurpose {
  return {
    source: 'auth-profile-merge-purpose-v1',
    request: { purpose: 'profile_merge_purpose_v1', runId: RUN, peer: 'members' },
    run: {
      pair,
      state: allows === 'preview' ? 'previewing' : allows === 'revert' ? 'reverting' : 'running',
      allows,
      consentHash: allows === 'preview' ? null : consentHash,
      inventoryHash: allows === 'preview' ? null : inventoryHash,
      choicesHash: allows === 'preview' ? null : profileMergeChoicesHash(choices),
      target,
    },
    checkedAt: now.toISOString(),
    validUntil: new Date(now.getTime() + 2000).toISOString(),
  }
}

const apply = {
  purpose: 'profile_merge_peer_v1',
  action: 'apply',
  peer: 'members',
  runId: RUN,
  pair,
  consentHash,
  inventoryHash,
  choices: {},
} as const

function service(options: {
  allows: 'preview' | 'apply' | 'revert' | null
  plan?: { sourceKey: string; targetKey: string }[]
  copy?: 'copied' | 'existing' | 'missing' | 'conflict'
  objects?: boolean
  moves?: Record<string, number>
  stored?: ProfileMergePeerReceipt
}) {
  const calls: string[] = []
  const copied: string[] = []
  const merges = new ProfileMergePeerService({
    clock: () => now,
    purpose: { read: async () => purpose(options.allows) },
    objects:
      options.objects === false
        ? null
        : {
            copy: async (object) => {
              copied.push(object.targetKey)
              return { state: options.copy ?? 'copied', bytes: 10, sha256: 'b'.repeat(64) }
            },
          },
    repository: {
      preview: async () => {
        calls.push('preview')
        return {
          peer: 'members',
          runId: RUN,
          pair,
          moves: options.moves ?? {},
          kept: {},
          items: [],
          inventoryHash,
          previewedAt: now.toISOString(),
        }
      },
      objectPlan: async () => options.plan ?? [],
      storedReceipt: async () => options.stored ?? null,
      apply: async (_request, _target, set) => {
        calls.push(`apply:${[...set].join(',')}`)
        return {} as never
      },
      revert: async () => {
        calls.push('revert')
        return {} as never
      },
    },
  })
  return { merges, calls, copied }
}

describe('ProfileMergePeerService (Members)', () => {
  test('sem o propósito que autoriza a ação, nada é lido nem gravado', async () => {
    const { merges, calls } = service({ allows: 'preview' })
    expect(await merges.apply(apply).catch((error) => error)).toBeInstanceOf(
      ProfileMergePurposeMismatchError,
    )
    expect(calls).toEqual([])
  })

  test('a prévia com criações a copiar e sem o R2 diz que não está disponível', async () => {
    const { merges } = service({
      allows: 'preview',
      objects: false,
      moves: { learning_creations: 2 },
    })
    expect(
      await merges
        .preview({
          purpose: 'profile_merge_peer_v1',
          action: 'preview',
          peer: 'members',
          runId: RUN,
          pair,
        })
        .catch((error) => error),
    ).toBeInstanceOf(ProfileMergeStorageUnavailableError)
  })

  test('copia os bytes antes e passa à transação o conjunto copiado', async () => {
    const plan = [
      {
        sourceKey: 'subject-creations/v1/learner_profile/creations/s/molda/i/1.json.gz',
        targetKey: 't1',
      },
      {
        sourceKey: 'subject-creations/v1/learner_profile/creations/s/molda/i/parts/x.1.gz',
        targetKey: 't2',
      },
    ]
    const { merges, calls, copied } = service({ allows: 'apply', plan })
    await merges.apply(apply)
    expect(copied).toEqual(['t1', 't2'])
    expect(calls).toEqual(['apply:t1,t2'])
  })

  test('o objeto que sumiu ou o destino com outros bytes recusam (a junção volta)', async () => {
    for (const copy of ['missing', 'conflict'] as const) {
      const { merges, calls } = service({
        allows: 'apply',
        plan: [{ sourceKey: 'a', targetKey: 'b' }],
        copy,
      })
      expect(await merges.apply(apply).catch((error) => error)).toBeInstanceOf(
        ProfileMergeChangedError,
      )
      expect(calls).toEqual([])
    }
  })

  test('a repetição de uma aplicação já feita devolve o recibo sem copiar nem gravar', async () => {
    const stored = {
      peer: 'members',
      runId: RUN,
      pair,
      action: 'apply',
      state: 'applied',
      consentHash,
      moved: { xp_events: 1 },
      swapped: {},
      kept: {},
      preserved: {},
      completedAt: now.toISOString(),
      replay: true,
      receiptHash: 'e'.repeat(64),
    } satisfies ProfileMergePeerReceipt
    const { merges, calls, copied } = service({
      allows: 'apply',
      plan: [{ sourceKey: 'a', targetKey: 'b' }],
      stored,
    })
    expect(await merges.apply(apply)).toEqual(stored)
    expect(copied).toEqual([])
    expect(calls).toEqual([])
  })

  test('a volta relê o propósito da volta', async () => {
    const { merges, calls } = service({ allows: 'revert' })
    await merges.revert({
      purpose: 'profile_merge_peer_v1',
      action: 'revert',
      peer: 'members',
      runId: RUN,
      pair,
      consentHash,
    })
    expect(calls).toEqual(['revert'])
  })
})
