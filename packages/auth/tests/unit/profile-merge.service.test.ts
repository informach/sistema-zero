import { describe, expect, test } from 'bun:test'
import type {
  ProfileMergeCandidate,
  ProfileMergePeer,
  ProfileMergePeerPreview,
  ProfileMergePeerReceipt,
  ProfileMergeReason,
  ProfileMergeStep,
  ProfileMergeView,
} from '@sistemazero/core/profile-merge'
import { profileMergePeerReceiptHash } from '@sistemazero/core/profile-merge'
import {
  ProfileMergeService,
  type ProfileMergeServiceDeps,
} from '../../src/application/profile-merge/profile-merge.service'
import { FamilyAuthorityUnavailableError } from '../../src/domain/family/family.errors'
import type { GuardianAuthorizationRepository } from '../../src/domain/ports/guardian-authorization-repository.port'
import type { ProfileMergePeerClient } from '../../src/domain/ports/profile-merge-peer.port'
import {
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergePeerPendingError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../src/domain/profile-merge/errors'
import {
  nextProfileMergeStep,
  PROFILE_MERGE_MAX_ATTEMPTS,
  type ProfileMergeLease,
  type ProfileMergeWork,
  type StepRecord,
} from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import { schoolProvisionalWorkFixture } from '../support/school-provisional-work-fixture'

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
      leaseToken: string | null
      origin: ProfileMergeView['origin']
    },
    stored: null as null | { peers: ProfileMergePeerPreview[] } | { reason: ProfileMergeReason },
    claims: 0,
    sweeps: 0,
    sweepGate: null as null | Promise<void>,
    consented: null as null | { target: Date; source: Date | null },
  }
  const view = (): ProfileMergeView => ({
    runId: RUN,
    origin: state.run?.origin ?? 'taken_provisional',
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
  const held = (lease: ProfileMergeLease, expected?: string) =>
    state.run !== null &&
    state.run.leaseToken === lease.token &&
    (expected === undefined || state.run.state === expected)
  const record = (step: ProfileMergeStep, value: Omit<StepRecord, 'at'>) => {
    if (!state.run) return null
    state.run.steps[step] = { ...state.run.steps[step], ...value, at: now.toISOString() }
    state.run.attempts = 0
    return { ...state.run.steps }
  }
  const fresh = (origin: ProfileMergeView['origin'] = 'taken_provisional') => {
    state.run = {
      state: 'previewing',
      reason: null,
      steps: {},
      attempts: 0,
      peers: [],
      leaseToken: null,
      origin,
    }
  }
  const repository = {
    state,
    fresh,
    startFromProfiles: async () => {
      fresh()
      return { run: view(), created: true }
    },
    startFromTicket: async () => {
      fresh('school_ticket')
      return { run: view(), created: true }
    },
    storePreview: async (
      _id: string,
      result: { peers: ProfileMergePeerPreview[] } | { reason: ProfileMergeReason },
    ) => {
      state.stored = result
      if (state.run?.state !== 'previewing') return
      if ('reason' in result) {
        state.run.state = 'unavailable'
        state.run.reason = result.reason
      } else {
        state.run.state = 'preview'
        state.run.peers = result.peers
      }
    },
    read: async () => view(),
    candidates: async (
      _actor: Parameters<ProfileMergeServiceDeps['repository']['candidates']>[0],
      _profileId: string,
      _deps: Parameters<ProfileMergeServiceDeps['repository']['candidates']>[2],
    ): Promise<ProfileMergeCandidate[]> => [],
    consent: async (
      _actor: unknown,
      _id: string,
      _command: unknown,
      authorized: { target: Date; source: Date | null },
    ) => {
      state.consented = authorized
      if (state.run) state.run.state = 'consented'
      return view()
    },
    purpose: async () => {
      throw new Error('não usado')
    },
    sweep: async () => {
      state.sweeps += 1
      if (state.sweepGate) await state.sweepGate
    },
    claim: async (): Promise<ProfileMergeWork[]> => {
      const run = state.run
      if (!run || !['consented', 'running', 'reverting'].includes(run.state)) return []
      if (run.state === 'consented') run.state = 'running'
      state.claims += 1
      run.leaseToken = `token-${state.claims}`
      return [
        {
          runId: RUN,
          leaseToken: run.leaseToken,
          origin: run.origin,
          state: run.state as 'running' | 'reverting',
          pair,
          sourceAccountUserId: ACTOR.actorId,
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
    renewLease: async (lease: ProfileMergeLease, expected: string) => held(lease, expected),
    recordStep: async (
      lease: ProfileMergeLease,
      expected: string,
      step: ProfileMergeStep,
      value: Omit<StepRecord, 'at'>,
    ) => (held(lease, expected) ? record(step, value) : null),
    finish: async (
      lease: ProfileMergeLease,
      from: string,
      final: 'done' | 'reverted',
    ): Promise<boolean> => {
      if (!held(lease, from) || !state.run) return false
      log.push(`finish:${final}`)
      state.run.state = final
      state.run.leaseToken = null
      return true
    },
    startReverting: async (lease: ProfileMergeLease, reason: ProfileMergeReason) => {
      if (!held(lease, 'running') || !state.run) return null
      log.push(`reverting:${reason}`)
      state.run.state = 'reverting'
      state.run.reason = reason
      state.run.attempts = 0
      return { ...state.run.steps }
    },
    requestRevert: async () => {
      throw new Error('Esta fixture não representa autorização nominal de equipe.')
    },
    prepareStaffRevert: async () => {
      throw new Error('Esta fixture não representa autorização nominal de equipe.')
    },
    readStaffRevert: async () => {
      throw new Error('Esta fixture não representa autorização nominal de equipe.')
    },
    failStep: async (
      lease: ProfileMergeLease,
      expected: 'running' | 'reverting',
      step: ProfileMergeStep,
    ): Promise<'retry' | 'reverting' | 'failed' | 'lost'> => {
      if (!held(lease, expected) || !state.run) return 'lost'
      const run = state.run
      run.leaseToken = null
      run.attempts += 1
      if (run.attempts < PROFILE_MERGE_MAX_ATTEMPTS) return 'retry'
      if (expected === 'reverting') {
        run.state = 'failed'
        return 'failed'
      }
      if (step === 'members' || step === 'hub' || step === 'institutions')
        run.steps[step] = { state: 'done', receipt: { uncertain: true }, at: now.toISOString() }
      log.push('reverting:step_failed')
      run.state = 'reverting'
      run.reason = 'step_failed'
      run.attempts = 0
      return 'reverting'
    },
    applyFence: async (lease: ProfileMergeLease) => {
      if (!held(lease, 'running')) return null
      log.push('apply:auth_fence')
      return record('auth_fence', { state: 'done', before: { status: 'active' } })
    },
    revertFence: async (lease: ProfileMergeLease, maxProfiles: number | null) => {
      if (!held(lease, 'reverting')) return null
      log.push(`revert:auth_fence:${maxProfiles}`)
      return record('auth_fence', { state: 'reverted' })
    },
    applyLink: async (lease: ProfileMergeLease) => {
      if (!held(lease, 'running')) return null
      log.push('apply:auth_link')
      return record('auth_link', { state: 'done', before: { learner: null } })
    },
    revertLink: async (lease: ProfileMergeLease) => {
      if (!held(lease, 'reverting')) return null
      log.push('revert:auth_link')
      return record('auth_link', { state: 'reverted', receipt: { preserved: 0 } })
    },
  }
  return repository
}

function service(
  log: string[],
  behavior: Partial<Record<ProfileMergePeer, PeerBehavior>> = {},
  allowed: (profileId: string) => boolean = () => true,
  options: Partial<
    Pick<
      ProfileMergeServiceDeps,
      'previewWaitMs' | 'guardianAuthority' | 'clock' | 'monotonic' | 'provisionalWork'
    >
  > = {},
) {
  const repository = fakeRepository(log)
  const guardianAuthority: GuardianAuthorizationRepository = {
    authorize: async (request) => ({
      actor: request.actor,
      profileId: request.profileId,
      permission: request.permission,
      allowed: allowed(request.profileId),
      authorizationVersion: allowed(request.profileId) ? 1 : null,
      validUntil: new Date(Date.now() + 1_500).toISOString(),
    }),
  }
  const merges = new ProfileMergeService({
    repository: repository as never,
    peers: peers(log, behavior),
    guardianAuthority,
    provisionalWork: schoolProvisionalWorkFixture(async () => true),
    allowance: { getAllowance: async () => ({ maxProfiles: 4 }) },
    logger: { warn() {}, error() {} },
    ...options,
  })
  return { merges, repository }
}

describe('o passo seguinte', () => {
  test.each([
    'authority',
    'work',
  ] as const)('a consulta lenta de %s consome o prazo factual original com UTC parado', async (phase) => {
    let mono = 0,
      batches = 0,
      workReads = 0
    const { merges, repository } = service([], {}, () => true, {
      clock: () => now,
      monotonic: () => mono,
      provisionalWork: schoolProvisionalWorkFixture(async () => {
        workReads++
        mono += 100
        return true
      }),
      guardianAuthority: {
        authorize: async () => {
          throw new Error('Unexpected individual authority')
        },
        authorizeBatch: async (requests, at) => {
          batches++
          if (phase === 'authority') mono += 100
          return requests.map((request) => ({
            ...request,
            allowed: true,
            authorizationVersion: 1,
            validUntil: new Date(at.getTime() + 100).toISOString(),
          }))
        },
      },
    })
    repository.candidates = async (_actor, _profileId, deps) => {
      await deps.organizes([S, F])
      await deps.hasWorkBatch([S])
      return []
    }
    await expect(merges.candidates(ACTOR, F)).rejects.toBeInstanceOf(
      FamilyAuthorityUnavailableError,
    )
    expect(batches).toBe(1)
    expect(workReads).toBe(phase === 'authority' ? 0 : 1)
  })
  test.each([
    'wall',
    'monotonic',
    'backwards',
  ] as const)('a listagem não entrega autoridade vencida nem revive após %s', async (mode) => {
    let wall = now.getTime(),
      mono = 0,
      workReads = 0,
      oldHasWork: (ids: readonly string[]) => Promise<ReadonlyMap<string, boolean>> = async () => {
        throw new Error('Missing captured operation')
      }
    const { merges, repository } = service([], {}, () => true, {
      clock: () => new Date(wall),
      monotonic: () => mono,
      provisionalWork: schoolProvisionalWorkFixture(async () => {
        workReads++
        return true
      }),
      guardianAuthority: {
        authorize: async () => {
          throw new Error('Unexpected individual authority')
        },
        authorizeBatch: async (requests, at) =>
          requests.map((request) => ({
            ...request,
            allowed: true,
            authorizationVersion: 1,
            validUntil: new Date(at.getTime() + 100).toISOString(),
          })),
      },
    })
    repository.candidates = async (_actor, _profileId, deps) => {
      expect(await deps.organizes([S, F])).toEqual(new Set([S, F]))
      oldHasWork = deps.hasWorkBatch
      if (mode === 'wall') wall += 100
      else if (mode === 'monotonic') mono += 100
      else wall -= 1
      return []
    }
    await expect(merges.candidates(ACTOR, F)).rejects.toBeInstanceOf(
      FamilyAuthorityUnavailableError,
    )
    wall = now.getTime()
    mono = 0
    await expect(oldHasWork([S])).rejects.toBeInstanceOf(FamilyAuthorityUnavailableError)
    expect(workReads).toBe(0)
  })
  test('a listagem confere toda a guarda em um lote, sem uma autorização por perfil', async () => {
    let single = 0,
      batches = 0
    const guardianAuthority = {
      authorize: async (
        request: Parameters<GuardianAuthorizationRepository['authorize']>[0],
        at: Date,
      ) => {
        single++
        return {
          ...request,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(at.getTime() + 1500).toISOString(),
        }
      },
      authorizeBatch: async (
        requests: readonly Parameters<GuardianAuthorizationRepository['authorize']>[0][],
        at: Date,
      ) => {
        batches++
        return requests.map((request) => ({
          ...request,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(at.getTime() + 1500).toISOString(),
        }))
      },
    }
    const { merges, repository } = service([], {}, () => true, { guardianAuthority })
    repository.candidates = async (_actor, _profileId, deps) => {
      expect(await deps.organizes([S, F, S])).toEqual(new Set([S, F]))
      return []
    }
    await merges.candidates(ACTOR, F)
    expect(single).toBe(0)
    expect(batches).toBe(1)
  })

  test('o trabalho em lote conserva cada booleano e recusa resultado incompleto ou trocado', async () => {
    for (const reply of [
      new Map([
        [S, true],
        [F, false],
      ]),
      new Map([[S, true]]),
      new Map([
        [S, true],
        [RUN, false],
      ]),
    ]) {
      let calls = 0
      const { merges, repository } = service([], {}, () => true, {
        provisionalWork: {
          hasWork: async () => {
            throw Error('Unexpected individual work read')
          },
          hasWorkBatch: async (ids) => {
            calls++
            expect(ids).toEqual([S, F])
            return reply
          },
        },
      })
      repository.candidates = async (_actor, _profileId, deps) => {
        expect([...(await deps.hasWorkBatch([S, F]))]).toEqual([
          [S, true],
          [F, false],
        ])
        return []
      }
      if (reply.has(F)) await merges.candidates(ACTOR, F)
      else
        await expect(merges.candidates(ACTOR, F)).rejects.toBeInstanceOf(
          FamilyAuthorityUnavailableError,
        )
      expect(calls).toBe(1)
    }
  })

  test('a decisão de outra sessão da mesma conta não autoriza iniciar uma junção', async () => {
    const { merges, repository } = service([], {}, () => true, {
      guardianAuthority: {
        authorize: async (request) => ({
          actor: { ...request.actor, sessionId: RUN },
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(Date.now() + 1500).toISOString(),
        }),
      },
    })
    await expect(merges.start(ACTOR, pair)).rejects.toBeInstanceOf(ProfileMergeNotAllowedError)
    expect(repository.state.run).toBeNull()
  })

  test('um lote incompleto, de outro escopo ou sem produtor não vira lista parcial nem leitura individual', async () => {
    for (const mode of ['sid', 'profile', 'permission', 'window', 'missing', 'unsupported']) {
      let singles = 0
      const guardianAuthority: GuardianAuthorizationRepository = {
        authorize: async () => {
          singles++
          throw new Error('A missing batch cannot fall back to individual authority')
        },
        authorizeBatch:
          mode === 'unsupported'
            ? undefined
            : async (requests, at) =>
                requests
                  .map((request) => ({
                    ...request,
                    actor: mode === 'sid' ? { ...request.actor, sessionId: RUN } : request.actor,
                    profileId: mode === 'profile' ? F : request.profileId,
                    permission:
                      mode === 'permission' ? ('read_progress' as const) : request.permission,
                    allowed: true,
                    authorizationVersion: 1,
                    validUntil: new Date(
                      at.getTime() + (mode === 'window' ? 3000 : 1500),
                    ).toISOString(),
                  }))
                  .slice(0, mode === 'missing' ? 1 : requests.length),
      }
      const { merges, repository } = service([], {}, () => true, { guardianAuthority })
      repository.candidates = async (_actor, _profileId, deps) => {
        await deps.organizes([S, F])
        return []
      }
      await expect(merges.candidates(ACTOR, F)).rejects.toBeInstanceOf(
        FamilyAuthorityUnavailableError,
      )
      expect(singles).toBe(0)
    }
  })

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
      'revert:auth_fence:4',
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
    expect(log.slice(2)).toEqual(['revert:members', 'revert:auth_fence:4', 'finish:reverted'])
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
          provisionalWork: schoolProvisionalWorkFixture(async () => false),
          allowance: { getAllowance: async () => ({ maxProfiles: 0 }) },
          logger: { warn() {}, error() {} },
        }),
    ).toThrow()
  })

  test('a prévia lenta: o começo responde em previewing e a prévia termina sozinha', async () => {
    const log: string[] = []
    let release = () => {}
    const slow = new Promise<void>((resolve) => {
      release = resolve
    })
    const { merges, repository } = service(
      log,
      {
        hub: {
          preview: async () => {
            await slow
            return previewOf('hub')
          },
        },
      },
      () => true,
      { previewWaitMs: 5 },
    )
    const view = await merges.start(ACTOR, pair)
    expect(view.state).toBe('previewing')
    expect(repository.state.run?.state).toBe('previewing')
    release()
    for (let index = 0; index < 20 && repository.state.run?.state === 'previewing'; index++)
      await new Promise((resolve) => setTimeout(resolve, 0))
    expect(repository.state.run?.state).toBe('preview')
    await merges.stopWorker()
  })

  test('outro trabalhador pegou a junção: o passo não grava e este para', async () => {
    const log: string[] = []
    let stolen = false
    const { merges, repository } = service(log, {
      members: {
        apply: async () => {
          // A resposta demorou e o arrendamento passou para outro trabalhador.
          if (repository.state.run) repository.state.run.leaseToken = 'outro-trabalhador'
          stolen = true
          return receiptFor('members', 'apply', 'c'.repeat(64))
        },
      },
    })
    await merges.start(ACTOR, pair)
    log.length = 0
    if (repository.state.run) repository.state.run.state = 'consented'
    expect(await merges.runCycle(1)).toEqual({ [RUN]: 'lost' })
    expect(stolen).toBe(true)
    expect(log).toEqual(['apply:auth_fence', 'apply:members'])
    expect(repository.state.run?.steps.members).toBeUndefined()
    expect(repository.state.run?.state).toBe('running')
  })

  test('a volta relê os passos do banco (não a cópia da pegada)', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {
      hub: {
        apply: async () => {
          // O banco tem um passo que a cópia do trabalhador não viu (o passo incerto do hub).
          if (repository.state.run)
            repository.state.run.steps.hub = {
              state: 'done',
              receipt: { uncertain: true },
              at: now.toISOString(),
            }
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
      'revert:hub',
      'revert:members',
      'revert:auth_fence:4',
      'finish:reverted',
    ])
  })

  test('o empurrão do consentimento espera a volta em andamento e corre logo depois', async () => {
    const log: string[] = []
    const { merges, repository } = service(log)
    repository.fresh()
    if (repository.state.run) repository.state.run.state = 'preview'
    let open = () => {}
    repository.state.sweepGate = new Promise<void>((resolve) => {
      open = resolve
    })
    merges.startWorker(60_000)
    expect(repository.state.sweeps).toBe(1)
    await merges.consent(ACTOR, RUN, {
      previewHash: 'a'.repeat(64),
      choices: {},
      acknowledged: true,
    })
    // A volta do trabalhador ainda está na varredura: o empurrão não abre outra ao lado.
    expect(repository.state.sweeps).toBe(1)
    expect(repository.state.claims).toBe(0)
    open()
    for (let index = 0; index < 50 && repository.state.sweeps < 2; index++)
      await new Promise((resolve) => setTimeout(resolve, 0))
    await merges.stopWorker()
    expect(repository.state.sweeps).toBe(2)
    expect(repository.state.claims).toBe(1)
    expect(repository.state.run?.state).toBe('done')
    expect(log.filter((entry) => entry === 'apply:auth_fence')).toEqual(['apply:auth_fence'])
  })

  test('na coorte b, o consentimento exige a guarda de agora também em S', async () => {
    const log: string[] = []
    const { merges, repository } = service(log, {}, (profileId) => profileId !== S)
    repository.fresh('taken_provisional')
    if (repository.state.run) repository.state.run.state = 'preview'
    const error = await merges
      .consent(ACTOR, RUN, { previewHash: 'a'.repeat(64), choices: {}, acknowledged: true })
      .catch((caught) => caught)
    expect(error).toBeInstanceOf(ProfileMergeConsentMismatchError)
    expect(repository.state.consented).toBeNull()

    const allowedBoth = service([], {}, () => true)
    allowedBoth.repository.fresh('taken_provisional')
    await allowedBoth.merges.consent(ACTOR, RUN, {
      previewHash: 'a'.repeat(64),
      choices: {},
      acknowledged: true,
    })
    expect(allowedBoth.repository.state.consented?.source).toBeInstanceOf(Date)
    await allowedBoth.merges.stopWorker()
  })
})
