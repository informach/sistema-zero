import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import {
  batchCreationAnchoringSubjects,
  type CreationAnchoringCandidate,
  type CreationAnchoringSelection,
  CreationAnchoringSourceClosedError,
  creationAnchoringDomains,
  creationAnchoringModeRefusal,
  creationAnchoringOperationId,
  creationAnchoringSubjectId,
} from '../../src/domain/creations/creation-subject-anchoring'
import {
  JourneyHistoryReviewBusyError,
  JourneyHistoryReviewChangedError,
  JourneyHistoryReviewContext,
  JourneyHistoryReviewFactsError,
  JourneyHistorySnapshotRefusedError,
} from '../../src/domain/gamification/journey-history-review'
import type { CreationSubjectAnchoringStore } from '../../src/domain/ports/creation-subject-anchoring.port'
import type { JourneyHistoryReviewRepository } from '../../src/domain/ports/journey-history-review.port'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'

const birth = '2026-11-01T12:00:00.123456Z'
const actor = { userId: randomUUID(), sessionId: randomUUID() }
const hash = (n: number) => n.toString(16).padStart(64, '0')

describe('ancoragem das criações (lote V3): regras puras', () => {
  test('lotes de até 200: 201 sujeitos fazem 2 lotes; tamanho fora do teto recusa', () => {
    const items = Array.from({ length: 201 }, (_, index) => index)
    expect(batchCreationAnchoringSubjects(items).map((batch) => batch.length)).toEqual([200, 1])
    expect(batchCreationAnchoringSubjects([])).toEqual([])
    expect(() => batchCreationAnchoringSubjects(items, 201)).toThrow(RangeError)
    expect(() => batchCreationAnchoringSubjects(items, 0)).toThrow(RangeError)
  })

  test('a operação é determinística por rodada e sujeito, e é um UUID válido', () => {
    const run = randomUUID(),
      id = randomUUID(),
      kid: LearningSubject = { kind: 'learner_profile', profileId: id },
      adult: LearningSubject = { kind: 'adult_account', accountId: id }
    const first = creationAnchoringOperationId(run, kid)
    expect(creationAnchoringOperationId(run, kid)).toBe(first)
    expect(creationAnchoringOperationId(run.toUpperCase(), kid)).toBe(first)
    expect(creationAnchoringOperationId(run, adult)).not.toBe(first)
    expect(creationAnchoringOperationId(randomUUID(), kid)).not.toBe(first)
    expect(IdentityUuidSchema.parse(first)).toBe(first)
    expect(() => creationAnchoringOperationId('rodada', kid)).toThrow()
  })

  test('creations sempre; os domínios da Jornada só quando falta a origem', () => {
    expect(creationAnchoringDomains([])).toEqual([
      'creations',
      'gamification',
      'curriculum',
      'persona',
    ])
    expect(creationAnchoringDomains(['gamification', 'curriculum'])).toEqual([
      'creations',
      'persona',
    ])
    expect(creationAnchoringDomains(['gamification', 'curriculum', 'persona'])).toEqual([
      'creations',
    ])
  })

  test('modo: legacy sempre; frozen só antes da captura; canonical e sem linha, nunca', () => {
    expect(creationAnchoringModeRefusal('legacy', 3)).toBeNull()
    expect(creationAnchoringModeRefusal('frozen', 0)).toBeNull()
    expect(creationAnchoringModeRefusal('frozen', 1)).toBe('cut_started')
    expect(creationAnchoringModeRefusal('canonical', 0)).toBe('source_canonical')
    expect(creationAnchoringModeRefusal(null, 0)).toBe('source_missing')
    expect(new CreationAnchoringSourceClosedError('source_canonical').message).toContain(
      'só roda antes da ativação',
    )
  })
})

describe('contexto de vários sujeitos a partir de uma inspeção', () => {
  async function capture(
    policy: 'refuse' | 'convert',
    setup: (auth: ReturnType<typeof creationAnchoringAuthFake>, id: string) => void,
    kind: 'learner_profile' | 'adult_account' = 'learner_profile',
  ) {
    const clock = () => new Date(),
      auth = creationAnchoringAuthFake({ clock }),
      id = randomUUID(),
      other = randomUUID()
    setup(auth, id)
    auth.add({ kind: 'adult', id: other, createdAt: birth })
    const subject: LearningSubject =
      kind === 'adult_account'
        ? { kind, accountId: id }
        : { kind: 'learner_profile', profileId: id }
    const selection = { operationId: randomUUID(), subject, domains: ['creations' as const] }
    const request = { actor, ids: [other, id] }
    const inspection = await auth.identities.inspect(request)
    const lifecycle = await auth.lifecycle.read({
      purpose: 'learning_event_delivery_lifecycle',
      operationId: selection.operationId,
      subjects: [subject],
    })
    try {
      return JourneyHistoryReviewContext.captureFromChunk({
        inspection,
        request,
        lifecycle,
        selection,
        clock,
        policy: { archivedProfiles: policy },
      })
    } catch (error) {
      return error
    }
  }
  const problem = (value: unknown) =>
    value instanceof JourneyHistoryReviewFactsError ? value.problem : value

  test('perfil arquivado: a revisão da Jornada recusa; a política do V3 converte com fatos exatos', async () => {
    const creator = randomUUID()
    const archived = (auth: ReturnType<typeof creationAnchoringAuthFake>, id: string) =>
      auth.add({ kind: 'profile', id, creator, createdAt: birth, status: 'archived' })
    expect(problem(await capture('refuse', archived))).toBe('auth_archived')
    const context = await capture('convert', archived)
    if (!(context instanceof JourneyHistoryReviewContext)) throw context
    expect(context.identity).toMatchObject({ creatorAccountSnapshotId: creator })
    expect(context.authCreatedAtUTC6).toBe(birth)
  })

  test('o perfil ativo continua exigindo registro comprovado, também na política do V3', async () => {
    const context = await capture('convert', (auth, id) =>
      auth.add({ kind: 'profile', id, creator: randomUUID(), createdAt: birth }),
    )
    expect(context).toBeInstanceOf(JourneyHistoryReviewContext)
  })

  test('fatos ausentes, UUID duplo e conflito viram motivos, nunca identidade inferida', async () => {
    expect(problem(await capture('convert', () => {}))).toBe('auth_missing')
    expect(
      problem(
        await capture('convert', (auth, id) => auth.add({ kind: 'both', id, createdAt: birth })),
      ),
    ).toBe('auth_same_uuid')
    expect(
      problem(
        await capture('convert', (auth, id) =>
          auth.add({
            kind: 'profile',
            id,
            creator: randomUUID(),
            createdAt: birth,
            lifecycleCreator: randomUUID(),
          }),
        ),
      ),
    ).toBe('auth_conflicting')
    expect(
      problem(
        await capture(
          'convert',
          (auth, id) => auth.add({ kind: 'adult', id, createdAt: birth, status: 'suspended' }),
          'adult_account',
        ),
      ),
    ).toBe('auth_inactive')
  })
})

describe('serviço: janelas do Auth, lotes e motivos (fakes, sem banco)', () => {
  function harness(
    options: {
      count?: number
      failIds?: Set<string>
      stepMs?: number
      mode?: string
      apply?: (operationId: string) => 'applied' | 'replayed' | Error
    } = {},
  ) {
    let now = Date.parse('2026-12-07T12:00:00.000Z')
    const clock = () => new Date(now)
    const auth = creationAnchoringAuthFake({ clock, failIds: options.failIds })
    const candidates: CreationAnchoringCandidate[] = Array.from(
      { length: options.count ?? 5 },
      () => {
        const id = randomUUID()
        auth.add({ kind: 'adult', id, createdAt: birth })
        return {
          subject: { kind: 'adult_account', accountId: id },
          domains: ['creations'],
          anchor: null,
          canonicalProfile: null,
        }
      },
    )
    const selection: CreationAnchoringSelection = {
      database: 'disposable',
      takenAt: '2026-12-07T12:00:00.000000Z',
      sourceMode: 'legacy',
      owners: { learnerProfile: 0, adultAccount: candidates.length },
      alreadyAnchored: { learnerProfile: 0, adultAccount: 0 },
      candidates,
      skipped: [],
    }
    const store: CreationSubjectAnchoringStore = {
      select: async () => selection,
      sourceState: async () => ({
        database: 'disposable',
        mode: options.mode ?? 'legacy',
        startedCuts: 0,
      }),
      assertSourceOn: async () => {},
    }
    const reviews: JourneyHistoryReviewRepository = {
      preview: async (context, picked) => {
        now += options.stepMs ?? 0
        context.assertCurrent()
        return {
          snapshots: [],
          expectedSnapshots: picked.domains.map((domain, index) => ({
            domain,
            snapshotHash: hash(index + 1),
          })),
        }
      },
      apply: async (context, command, applyOptions) => {
        now += options.stepMs ?? 0
        context.assertCurrent()
        applyOptions?.onTablesLocked?.()
        const outcome = options.apply?.(command.operationId) ?? 'applied'
        if (outcome instanceof Error) throw outcome
        return { state: outcome, receipts: [] }
      },
    }
    const service = new CreationSubjectAnchoringService({
      identities: auth.identities,
      lifecycle: auth.lifecycle,
      reviews,
      store,
      clock,
      timer: () => now,
      sleep: async (ms) => {
        now += ms
      },
    })
    return { service, auth, candidates }
  }

  test('201 sujeitos: dois lotes, inspeções de até 200 ids, um ciclo de vida por sujeito', async () => {
    const h = harness({ count: 201 })
    const preview = await h.service.preview(actor, { operation: randomUUID() })
    expect(preview.batches.map((batch) => batch.length)).toEqual([200, 1])
    expect(h.auth.calls.inspections.every((ids) => ids >= 1 && ids <= 200)).toBe(true)
    expect(h.auth.calls.lifecycleReads).toBe(201)
    expect(preview.stats.lifecycleReads).toBe(201)
    expect(preview.needsReview).toEqual([])
  })

  test('a janela de 2 s acaba: os restantes são inspecionados de novo, sem perder ninguém', async () => {
    const h = harness({ count: 30, stepMs: 300 })
    const preview = await h.service.preview(actor, { operation: randomUUID() })
    expect(preview.batches.flat()).toHaveLength(30)
    expect(preview.stats.inspections).toBeGreaterThan(5)
    expect(h.auth.calls.inspections.every((ids) => ids <= 8)).toBe(true)
  })

  test('inspeção que falha inteira é dividida até um id; só aquele id sai, com motivo', async () => {
    const bad = randomUUID()
    const h = harness({ count: 9, failIds: new Set([bad]) })
    const [first] = h.candidates
    if (first?.subject.kind !== 'adult_account') throw new Error('Fixture vazia')
    const failing = { ...first, subject: { kind: 'adult_account' as const, accountId: bad } }
    h.candidates.splice(4, 0, failing)
    const preview = await h.service.preview(actor, { operation: randomUUID() })
    expect(preview.needsReview).toEqual([
      { subject: failing.subject, reason: 'auth_inspection_failed' },
    ])
    expect(preview.batches.flat()).toHaveLength(9)
    expect(preview.stats.inspectionSplits).toBeGreaterThan(0)
  })

  test('cinco ids seguidos recusados param a rodada (o Auth está fora)', async () => {
    const h = harness({ count: 6 })
    const failing = new Set(h.candidates.map((c) => creationAnchoringSubjectId(c.subject)))
    const down = harness({ count: 0, failIds: failing })
    down.candidates.push(...h.candidates)
    let stopped: unknown = null
    try {
      await down.service.preview(actor, { operation: randomUUID() })
    } catch (error) {
      stopped = error
    }
    expect(stopped).toMatchObject({ code: 'CREATION_ANCHORING_AUTH_UNAVAILABLE' })
  })

  test('a aplicação separa aplicados, repetidos, mudados, ocupados e revisão, com a pausa', async () => {
    const operation = randomUUID()
    const outcomes = new Map<string, 'applied' | 'replayed' | Error>()
    const h = harness({ count: 5, apply: (id) => outcomes.get(id) ?? 'applied' })
    const preview = await h.service.preview(actor, { operation })
    const [a, b, c, d, e] = preview.batches.flat()
    if (!a || !b || !c || !d || !e) throw new Error('Prévia incompleta')
    outcomes.set(b.operationId, 'replayed')
    outcomes.set(c.operationId, new JourneyHistoryReviewChangedError())
    outcomes.set(d.operationId, new JourneyHistoryReviewBusyError())
    outcomes.set(e.operationId, new JourneyHistorySnapshotRefusedError('foreign_rows'))
    const result = CreationSubjectAnchoringService.emptyResult({
      operation,
      database: preview.database,
      previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
      pauseMs: 200,
      lockTimeoutMs: 300,
      startedAt: new Date().toISOString(),
    })
    await h.service.apply(actor, preview, { operation, pauseMs: 200, lockTimeoutMs: 300 }, result)
    expect(result.outcomes.map((o) => [o.state, o.reason])).toEqual([
      ['applied', null],
      ['replayed', null],
      ['changed', null],
      ['busy', null],
      ['needs_review', 'foreign_rows'],
    ])
    expect(result.finishedAt).not.toBeNull()
    expect(result.stoppedBy).toBeNull()
  })

  test('a prévia de outra operação ou de outro banco não aplica; o modo fechado não começa', async () => {
    const h = harness({ count: 1 })
    const preview = await h.service.preview(actor, { operation: randomUUID() })
    const result = CreationSubjectAnchoringService.emptyResult({
      operation: randomUUID(),
      database: preview.database,
      previewSha256: hash(1),
      pauseMs: 0,
      lockTimeoutMs: 300,
      startedAt: new Date().toISOString(),
    })
    let refused: unknown = null
    try {
      await h.service.apply(
        actor,
        preview,
        { operation: result.operation, pauseMs: 0, lockTimeoutMs: 300 },
        result,
      )
    } catch (error) {
      refused = error
    }
    expect(refused).toBeInstanceOf(RangeError)
    expect(result.stoppedBy).toBe('preview_mismatch')
    expect(result.outcomes).toEqual([])
    const closed = harness({ count: 1, mode: 'canonical' })
    let modeError: unknown = null
    try {
      await closed.service.preview(actor, { operation: randomUUID() })
    } catch (error) {
      modeError = error
    }
    expect(modeError).toBeInstanceOf(CreationAnchoringSourceClosedError)
  })
})
