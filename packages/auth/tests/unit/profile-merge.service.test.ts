import { describe, expect, test } from 'bun:test'
import type {
  ProfileMergePeer,
  ProfileMergePeerPreview,
  ProfileMergePeerReceipt,
  ProfileMergeReason,
  ProfileMergeStep,
  ProfileMergeView,
} from '@sistemazero/core/profile-merge'
import { profileMergePeerReceiptHash } from '@sistemazero/core/profile-merge'
import { ProfileMergeService } from '../../src/application/profile-merge/profile-merge.service'
import type { ProfileMergePeerClient } from '../../src/domain/ports/profile-merge-peer.port'
import {
  ProfileMergeNotAllowedError,
  ProfileMergePeerPendingError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../src/domain/profile-merge/errors'
import {
  nextProfileMergeStep,
  type ProfileMergeWork,
  type StepRecord,
} from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'

// Lote M do Sistema Zero Escola: o coordenador da junção no Auth, com o repositório e os pares
// falsos. O SQL do repositório tem a prova no Postgres real (tests/db/profile-merge.test.ts).

const RUN = '11111111-1111-4111-8111-111111111111'
const S = '22222222-2222-4222-8222-222222222222'
const F = '33333333-3333-4333-8333-333333333333'
const ACTOR = {
  actorId: '44444444-4444-4444-8444-444444444444',
  sessionId: '55555555-5555-4555-8555-555555555555',
}
const now = new Date('2026-12-08T12:00:00.000Z')
const pair = { sourceProfileId: S, targetProfileId: F }

function previewOf(peer: ProfileMergePeer, items = 0): ProfileMergePeerPreview {
  return {
    peer,
    runId: RUN,
    pair,
    moves: { linhas: 1 },
    kept: {},
    items: Array.from({ length: items }, (_, index) => ({
      key: `${peer}:lesson:aula-${index}`,
      kind: 'lesson' as const,
      label: `Aula ${index}`,
      school: { at: null, summary: '' },
      family: { at: null, summary: '' },
    })),
    inventoryHash: 'a'.repeat(64),
    previewedAt: now.toISOString(),
  }
}

function receiptFor(
  peer: ProfileMergePeer,
  action: 'apply' | 'revert',
  consentHash: string,
): ProfileMergePeerReceipt {
  const base = {
    peer,
    runId: RUN,
    pair,
    action,
    state: action === 'apply' ? ('applied' as const) : ('reverted' as const),
    consentHash,
    moved: {},
    swapped: {},
    kept: {},
    preserved: {},
    completedAt: now.toISOString(),
  }
  return { ...base, replay: false, receiptHash: profileMergePeerReceiptHash(base) }
}

type PeerBehavior = {
  preview?: () => Promise<ProfileMergePeerPreview>
  apply?: () => Promise<ProfileMergePeerReceipt>
  revert?: () => Promise<ProfileMergePeerReceipt>
}

function peers(log: string[], behavior: Partial<Record<ProfileMergePeer, PeerBehavior>> = {}) {
  return (['members', 'hub', 'institutions'] as const).map(
    (peer): ProfileMergePeerClient => ({
      peer,
      preview: async () => {
        log.push(`preview:${peer}`)
        return (behavior[peer]?.preview ?? (async () => previewOf(peer)))()
      },
      apply: async (request) => {
        log.push(`apply:${peer}`)
        return (
          behavior[peer]?.apply ?? (async () => receiptFor(peer, 'apply', request.consentHash))
        )()
      },
      revert: async (request) => {
        log.push(`revert:${peer}`)
        return (
          behavior[peer]?.revert ?? (async () => receiptFor(peer, 'revert', request.consentHash))
        )()
      },
    }),
  )
}

/** O repositório na memória: só o que o coordenador usa, com o mesmo cálculo do passo seguinte. */
function fakeRepository(log: string[]) {
  const state = {
    run: null as null | {
      state: string
      reason: ProfileMergeReason | null
      steps: Record<string, StepRecord>
      attempts: number
      peers: ProfileMergePeerPreview[]
    },
    stored: null as null | { peers: ProfileMergePeerPreview[] } | { reason: ProfileMergeReason },
  }
  const view = (): ProfileMergeView => ({
    runId: RUN,
    origin: 'taken_provisional',
    state: (state.run?.state ?? 'previewing') as ProfileMergeView['state'],
    source: { profileId: S, name: 'Bruno' },
    target: { profileId: F, name: 'Bruno' },
    institutionName: 'Escola Ipê Amarelo',
    preview: null,
    steps: [],
    reason: state.run?.reason ?? null,
    createdAt: now.toISOString(),
    consentedAt: null,
    finishedAt: null,
  })
  const repository = {
    state,
    startFromProfiles: async () => {
      state.run = { state: 'previewing', reason: null, steps: {}, attempts: 0, peers: [] }
      return { run: view(), created: true }
    },
    startFromTicket: async () => {
      state.run = { state: 'previewing', reason: null, steps: {}, attempts: 0, peers: [] }
      return { run: view(), created: true }
    },
    storePreview: async (
      _id: string,
      result: { peers: ProfileMergePeerPreview[] } | { reason: ProfileMergeReason },
    ) => {
      state.stored = result
      if (!state.run) return
      if ('reason' in result) {
        state.run.state = 'unavailable'
        state.run.reason = result.reason
      } else {
        state.run.state = 'preview'
        state.run.peers = result.peers
      }
    },
    read: async () => view(),
    readForStaff: async () => view(),
    candidates: async () => [],
    consent: async () => {
      if (state.run) state.run.state = 'consented'
      return view()
    },
    purpose: async () => {
      throw new Error('não usado')
    },
    claim: async (): Promise<ProfileMergeWork[]> => {
      const run = state.run
      if (!run || !['consented', 'running', 'reverting'].includes(run.state)) return []
      if (run.state === 'consented') run.state = 'running'
      return [
        {
          runId: RUN,
          origin: 'taken_provisional',
          state: run.state as 'running' | 'reverting',
          pair,
          consentHash: 'c'.repeat(64),
          choices: {},
          peers: run.peers.length
            ? run.peers
            : [previewOf('members'), previewOf('hub'), previewOf('institutions')],
          steps: { ...run.steps },
          attempts: run.attempts,
        },
      ]
    },
    recordStep: async (_id: string, step: ProfileMergeStep, record: Omit<StepRecord, 'at'>) => {
      if (state.run)
        state.run.steps[step] = { ...state.run.steps[step], ...record, at: now.toISOString() }
      if (state.run) state.run.attempts = 0
    },
    finish: async (_id: string, final: 'done' | 'reverted' | 'failed') => {
      log.push(`finish:${final}`)
      if (state.run) state.run.state = final
    },
    startReverting: async (_id: string, reason: ProfileMergeReason) => {
      log.push(`reverting:${reason}`)
      if (state.run) {
        state.run.state = 'reverting'
        state.run.reason = reason
        state.run.attempts = 0
      }
    },
    requestRevert: async () => {
      if (state.run) state.run.state = 'reverting'
    },
    fail: async () => {
      if (!state.run) return 0
      state.run.attempts += 1
      return state.run.attempts
    },
    applyFence: async () => {
      log.push('apply:auth_fence')
      return { status: 'active' }
    },
    revertFence: async () => {
      log.push('revert:auth_fence')
    },
    applyLink: async () => {
      log.push('apply:auth_link')
      return { learner: null }
    },
    revertLink: async () => {
      log.push('revert:auth_link')
      return { preserved: 0 }
    },
  }
  return repository
}

function service(
  log: string[],
  behavior: Partial<Record<ProfileMergePeer, PeerBehavior>> = {},
  allowed: (profileId: string) => boolean = () => true,
) {
  const repository = fakeRepository(log)
  const merges = new ProfileMergeService({
    repository: repository as never,
    peers: peers(log, behavior),
    guardianAuthority: {
      authorize: async (request) => ({
        actor: request.actor,
        profileId: request.profileId,
        permission: request.permission,
        allowed: allowed(request.profileId),
        authorizationVersion: allowed(request.profileId) ? 1 : null,
        validUntil: new Date(Date.now() + 1_500).toISOString(),
      }),
    } as never,
    provisionalWork: { hasWork: async () => true },
    logger: { warn() {}, error() {} },
  })
  return { merges, repository }
}

describe('o passo seguinte', () => {
  test('na aplicação, o primeiro não feito; na volta, o último feito', () => {
    expect(nextProfileMergeStep('running', {})).toBe('auth_fence')
    const done = (state: 'done' | 'reverted') => ({ state, at: now.toISOString() })
    expect(
      nextProfileMergeStep('running', { auth_fence: done('done'), members: done('done') }),
    ).toBe('hub')
    expect(
      nextProfileMergeStep('reverting', { auth_fence: done('done'), members: done('done') }),
    ).toBe('members')
    expect(
      nextProfileMergeStep('reverting', { auth_fence: done('done'), members: done('reverted') }),
    ).toBe('auth_fence')
    expect(nextProfileMergeStep('reverting', { auth_fence: done('reverted') })).toBeNull()
  })
})

describe('ProfileMergeService', () => {
  test('sem organizar as atividades de F, não começa', async () => {
    const log: string[] = []
    const { merges } = service(log, {}, (profileId) => profileId !== F)
    const error = await merges.start(ACTOR, pair).catch((caught) => caught)
    expect(error).toBeInstanceOf(ProfileMergeNotAllowedError)
    expect(log).toEqual([])
  })

  test('começa e pede a prévia aos três pares', async () => {
    const log: string[] = []
    const { merges, repository } = service(log)
    await merges.start(ACTOR, pair)
    expect(log.sort()).toEqual(['preview:hub', 'preview:institutions', 'preview:members'])
    expect(repository.state.run?.state).toBe('preview')
  })

  test('a fonte fora de canonical deixa a junção indisponível com o motivo', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      members: {
        preview: async () => {
          throw new ProfileMergePeerUnavailableError('creation_source_not_canonical')
        },
      },
    })
    await merges.start(ACTOR, pair)
    expect(repository.state.run?.state).toBe('unavailable')
    expect(repository.state.run?.reason).toBe('creation_source_not_canonical')
  })

  test('itens demais fecham a prévia', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      members: { preview: async () => previewOf('members', 150) },
      hub: { preview: async () => previewOf('hub', 60) },
    })
    await merges.start(ACTOR, pair)
    expect(repository.state.run?.reason).toBe('too_many_items')
  })

  test('depois do consentimento, os passos andam na ordem e terminam', async () => {
    const log: string[] = []
    const { merges, repository } = service(log)
    await merges.start(ACTOR, pair)
    log.length = 0
    if (repository.state.run) repository.state.run.state = 'consented'
    await merges.runCycle(1)
    expect(log).toEqual([
      'apply:auth_fence',
      'apply:members',
      'apply:hub',
      'apply:auth_link',
      'apply:institutions',
      'finish:done',
    ])
  })

  test('uma recusa definitiva volta do passo mais novo para o mais antigo', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      hub: {
        apply: async () => {
          throw new ProfileMergePeerRefusedError('changed')
        },
      },
    })
    await merges.start(ACTOR, pair)
    log.length = 0
    if (repository.state.run) repository.state.run.state = 'consented'
    await merges.runCycle(1)
    expect(log).toEqual([
      'apply:auth_fence',
      'apply:members',
      'apply:hub',
      'reverting:changed',
      'revert:members',
      'revert:auth_fence',
      'finish:reverted',
    ])
    expect(repository.state.run?.reason).toBe('changed')
  })

  test('falha passageira espera; esgotadas as tentativas, o passo incerto entra na volta', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      members: {
        apply: async () => {
          throw new ProfileMergePeerPendingError()
        },
      },
    })
    await merges.start(ACTOR, pair)
    if (repository.state.run) repository.state.run.state = 'consented'
    for (let index = 0; index < 4; index++)
      expect(await merges.runCycle(1)).toEqual({ [RUN]: 'retry' })
    expect(repository.state.run?.state).toBe('running')
    log.length = 0
    await merges.runCycle(1)
    expect(log).toEqual(['apply:members', 'reverting:step_failed'])
    await merges.runCycle(1)
    // O Members desfaz pelo livro dele (sem nada aplicado, não muda nada); depois a cerca.
    expect(log.slice(2)).toEqual(['revert:members', 'revert:auth_fence', 'finish:reverted'])
  })

  test('na volta, tentativas esgotadas deixam a junção para a equipe', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      members: {
        revert: async () => {
          throw new ProfileMergePeerPendingError()
        },
      },
    })
    await merges.start(ACTOR, pair)
    const run = repository.state.run
    if (!run) throw new Error('sem junção')
    run.state = 'reverting'
    run.steps = {
      auth_fence: { state: 'done', at: now.toISOString() },
      members: { state: 'done', at: now.toISOString() },
    }
    for (let index = 0; index < 5; index++) await merges.runCycle(1)
    expect(run.state).toBe('failed')
  })

  test('a junção exige os três pares', () => {
    expect(
      () =>
        new ProfileMergeService({
          repository: fakeRepository([]) as never,
          peers: peers([]).slice(0, 2),
          guardianAuthority: { authorize: async () => ({}) } as never,
          provisionalWork: { hasWork: async () => false },
          logger: { warn() {}, error() {} },
        }),
    ).toThrow()
  })
})
