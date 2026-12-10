import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import {
  CreationSubjectAnchoringService,
  classifyCreationAnchoringError,
  nextCreationAnchoringBudget,
} from '../../src/application/creations/creation-subject-anchoring.service'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import {
  batchCreationAnchoringSubjects,
  type CreationAnchoringCandidate,
  type CreationAnchoringSelection,
  CreationAnchoringSourceClosedError,
  CreationAnchoringSubjectRefusedError,
  creationAnchoringDomains,
  creationAnchoringModeRefusal,
  creationAnchoringOperationId,
  creationAnchoringSubjectId,
  creationAnchoringSubjectRefusal,
} from '../../src/domain/creations/creation-subject-anchoring'
import {
  JourneyHistoryIntegrityError,
  JourneyHistoryInventoryLimitError,
  JourneyHistoryReviewBusyError,
  JourneyHistoryReviewChangedError,
  JourneyHistoryReviewContext,
  JourneyHistoryReviewFactsError,
  JourneyHistorySnapshotRefusedError,
} from '../../src/domain/gamification/journey-history-review'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../src/domain/learning/learning-event-lifecycle'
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

  test('modo: legacy sempre; frozen só antes da captura; sem linha, nunca; canonical sujeito a sujeito', () => {
    expect(creationAnchoringModeRefusal('legacy', 3)).toBeNull()
    expect(creationAnchoringModeRefusal('frozen', 0)).toBeNull()
    expect(creationAnchoringModeRefusal('frozen', 1)).toBe('cut_started')
    expect(creationAnchoringModeRefusal(null, 0)).toBe('source_missing')
    expect(creationAnchoringModeRefusal('outro', 0)).toBe('source_missing')
    // Depois da virada a rodada começa; o corte ativado é de outro freeze e não fecha nada.
    expect(creationAnchoringModeRefusal('canonical', 0)).toBeNull()
    expect(creationAnchoringModeRefusal('canonical', 2)).toBeNull()
    // Em canonical, só o sujeito sem nenhuma linha V1; antes da virada, a régua não pesa.
    expect(creationAnchoringSubjectRefusal('canonical', true)).toBe('canonical_v1_history')
    expect(creationAnchoringSubjectRefusal('canonical', false)).toBeNull()
    expect(creationAnchoringSubjectRefusal('legacy', true)).toBeNull()
    expect(creationAnchoringSubjectRefusal('frozen', true)).toBeNull()
    const refused = new CreationAnchoringSubjectRefusedError('canonical_v1_history')
    expect(refused.code).toBe('CREATION_ANCHORING_SUBJECT_REFUSED')
    expect(refused.refusal).toBe('canonical_v1_history')
    expect(refused.message).toContain('linhas V1')
    // O motivo do sujeito vira revisão (a rodada segue); a fonte fechada para a rodada.
    expect(classifyCreationAnchoringError(refused)).toEqual({
      kind: 'review',
      reason: 'canonical_v1_history',
    })
    expect(() =>
      classifyCreationAnchoringError(new CreationAnchoringSourceClosedError('source_missing')),
    ).toThrow(CreationAnchoringSourceClosedError)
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
    // Ativo com registro sem prova (conta inativa, histórico de responsável sem custódia): a
    // política do V3 só relaxa o arquivado, então recusa.
    const unproven = await capture('convert', (auth, id) =>
      auth.add({
        kind: 'profile',
        id,
        creator: randomUUID(),
        createdAt: birth,
        registration: 'unproven',
      }),
    )
    expect(problem(unproven)).toBe('auth_inactive')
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
      mode?: 'legacy' | 'frozen' | 'canonical' | null
      deadlockTimeoutMs?: number
      /** Quanto cada revisão leva, por índice de chamada (padrão: `stepMs`). */
      step?: (call: number) => number
      preview?: (operationId: string) => Error | null
      lifecycleFails?: ReadonlySet<string>
      apply?: (operationId: string) => 'applied' | 'replayed' | Error
      /** A régua da fonte dentro da transação (recebe o sujeito de cada revisão). */
      sourceOn?: (subject: LearningSubject) => Error | null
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
    const fingerprint = hash(99)
    const mode = options.mode === undefined ? 'legacy' : options.mode
    const selection: CreationAnchoringSelection = {
      database: 'disposable',
      databaseFingerprint: fingerprint,
      takenAt: '2026-12-07T12:00:00.000000Z',
      sourceMode: mode,
      owners: { learnerProfile: 0, adultAccount: candidates.length },
      historyOnly: { learnerProfile: 0, adultAccount: 0 },
      alreadyAnchored: { learnerProfile: 0, adultAccount: 0 },
      candidates,
      skipped: [],
    }
    const sourceChecks: LearningSubject[] = []
    const store: CreationSubjectAnchoringStore = {
      select: async () => selection,
      sourceState: async () => ({
        database: 'disposable',
        databaseFingerprint: fingerprint,
        mode,
        startedCuts: 0,
        deadlockTimeoutMs: options.deadlockTimeoutMs ?? 1000,
      }),
      assertSourceOn: async (_tx, _before, subject) => {
        sourceChecks.push(subject)
        const refused = options.sourceOn?.(subject)
        if (refused) throw refused
      },
    }
    let calls = 0
    const step = () => options.step?.(calls++) ?? options.stepMs ?? 0
    const reviews: JourneyHistoryReviewRepository = {
      preview: async (context, picked) => {
        now += step()
        context.assertCurrent()
        const refused = options.preview?.(picked.operationId)
        if (refused) throw refused
        return {
          snapshots: [],
          expectedSnapshots: picked.domains.map((domain, index) => ({
            domain,
            snapshotHash: hash(index + 1),
          })),
        }
      },
      apply: async (context, command, applyOptions) => {
        now += step()
        context.assertCurrent()
        await applyOptions?.beforeTableLock?.({}, async () => {})
        applyOptions?.onTablesLocked?.()
        const outcome = options.apply?.(command.operationId) ?? 'applied'
        if (outcome instanceof Error) throw outcome
        return { state: outcome, receipts: [] }
      },
    }
    const lifecycle: typeof auth.lifecycle = {
      read: async (request, window) => {
        const [subject] = request.subjects
        if (subject?.kind === 'adult_account' && options.lifecycleFails?.has(subject.accountId))
          throw new LearningEventDeliveryLifecycleUnavailableError()
        return auth.lifecycle.read(request, window)
      },
    }
    const service = new CreationSubjectAnchoringService({
      identities: auth.identities,
      lifecycle,
      reviews,
      store,
      clock,
      timer: () => now,
      sleep: async (ms) => {
        now += ms
      },
    })
    return { service, auth, candidates, selection, sourceChecks }
  }

  test('201 sujeitos: dois lotes, inspeções de até 200 ids, um ciclo de vida por sujeito', async () => {
    const h = harness({ count: 201 })
    const preview = await h.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
    expect(preview.batches.map((batch) => batch.length)).toEqual([200, 1])
    expect(h.auth.calls.inspections.every((ids) => ids >= 1 && ids <= 200)).toBe(true)
    expect(h.auth.calls.lifecycleReads).toBe(201)
    expect(preview.stats.lifecycleReads).toBe(201)
    expect(preview.needsReview).toEqual([])
  })

  test('a janela de 2 s acaba: os restantes são inspecionados de novo, sem perder ninguém', async () => {
    const h = harness({ count: 30, stepMs: 300 })
    const preview = await h.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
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
    const preview = await h.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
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
      await down.service.preview(actor, { operation: randomUUID(), environment: 'local' })
    } catch (error) {
      stopped = error
    }
    expect(stopped).toMatchObject({ code: 'CREATION_ANCHORING_AUTH_UNAVAILABLE' })
  })

  test('a aplicação separa aplicados, repetidos, mudados, ocupados e revisão, com a pausa', async () => {
    const operation = randomUUID()
    const outcomes = new Map<string, 'applied' | 'replayed' | Error>()
    const h = harness({ count: 5, apply: (id) => outcomes.get(id) ?? 'applied' })
    const preview = await h.service.preview(actor, { operation, environment: 'local' })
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
    await h.service.apply(
      actor,
      preview,
      { operation, environment: 'local', pauseMs: 200, lockTimeoutMs: 300 },
      result,
    )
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
    const preview = await h.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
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
        { operation: result.operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 300 },
        result,
      )
    } catch (error) {
      refused = error
    }
    expect(refused).toBeInstanceOf(RangeError)
    expect(result.stoppedBy).toBe('preview_mismatch')
    expect(result.outcomes).toEqual([])
    const closed = harness({ count: 1, mode: null })
    let modeError: unknown = null
    try {
      await closed.service.preview(actor, { operation: randomUUID(), environment: 'local' })
    } catch (error) {
      modeError = error
    }
    expect(modeError).toBeInstanceOf(CreationAnchoringSourceClosedError)
    expect((modeError as CreationAnchoringSourceClosedError).refusal).toBe('source_missing')
  })

  test('depois da virada: a prévia em canonical planeja quem tem histórico sem V1; a transação recusa só o sujeito com V1 e a rodada segue', async () => {
    const withV1 = new Set<string>()
    const h = harness({
      count: 3,
      mode: 'canonical',
      sourceOn: (subject) =>
        withV1.has(creationAnchoringSubjectId(subject))
          ? new CreationAnchoringSubjectRefusedError('canonical_v1_history')
          : null,
    })
    // Os três vieram da seleção dos sujeitos com histórico sem âncora e sem V1.
    h.selection.owners = { learnerProfile: 0, adultAccount: 0 }
    h.selection.historyOnly = { learnerProfile: 0, adultAccount: 3 }
    const operation = randomUUID()
    const preview = await h.service.preview(actor, { operation, environment: 'staging' })
    expect(preview.sourceMode).toBe('canonical')
    expect(preview.historyOnly).toEqual({ learnerProfile: 0, adultAccount: 3 })
    expect(preview.owners).toEqual({ learnerProfile: 0, adultAccount: 0 })
    const planned = preview.batches.flat()
    expect(planned).toHaveLength(3)
    expect(planned.every((item) => item.domains[0] === 'creations')).toBe(true)
    // O segundo ganhou uma linha V1 desde a prévia (só defesa: o gatilho 0219 recusa em canonical).
    const [first, second, third] = planned
    if (!first || !second || !third) throw new Error('Prévia incompleta')
    withV1.add(creationAnchoringSubjectId(second.subject))
    const result = CreationSubjectAnchoringService.emptyResult({
      operation,
      database: preview.database,
      previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
      pauseMs: 0,
      lockTimeoutMs: 300,
      startedAt: new Date().toISOString(),
    })
    await h.service.apply(
      actor,
      preview,
      { operation, environment: 'staging', pauseMs: 0, lockTimeoutMs: 300 },
      result,
    )
    expect(result.outcomes.map((o) => [o.state, o.reason])).toEqual([
      ['applied', null],
      ['needs_review', 'canonical_v1_history'],
      ['applied', null],
    ])
    expect(result.stoppedBy).toBeNull()
    expect(result.finishedAt).not.toBeNull()
    // A régua da fonte recebeu o sujeito de cada transação, na ordem.
    expect(h.sourceChecks).toEqual([first.subject, second.subject, third.subject])
  })

  function emptyResult(
    preview: Awaited<ReturnType<CreationSubjectAnchoringService['preview']>>,
    operation: string,
    lockTimeoutMs = 300,
  ) {
    return CreationSubjectAnchoringService.emptyResult({
      operation,
      database: preview.database,
      previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
      pauseMs: 0,
      lockTimeoutMs,
      startedAt: new Date().toISOString(),
    })
  }

  test('o tempo reservado decai: um sujeito lento não prende os pedaços seguintes em um', async () => {
    expect(nextCreationAnchoringBudget(0, 1900)).toEqual({ recent: 1900, budget: 900 })
    expect(nextCreationAnchoringBudget(1900, 40).recent).toBe(950)
    expect(nextCreationAnchoringBudget(30, 40)).toEqual({ recent: 40, budget: 150 })
    let recent = 1900
    for (let i = 0; i < 6; i++) recent = nextCreationAnchoringBudget(recent, 40).recent
    expect(recent).toBeLessThan(60)
    // Na prática: o primeiro sujeito leva 1,9 s e os outros 40 ms.
    const h = harness({ count: 40, step: (call) => (call === 0 ? 1900 : 40) })
    const preview = await h.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
    expect(preview.batches.flat()).toHaveLength(40)
    // Sem o decaimento, cada janela depois do pico levaria um sujeito só (40 inspeções).
    expect(preview.stats.inspections).toBeLessThan(15)
  })

  test('janela vencida duas vezes: auth_unavailable na prévia e window_expired na aplicação', async () => {
    const fails = new Set<string>()
    const failing = harness({ count: 3, lifecycleFails: fails })
    const [, second] = failing.candidates
    if (second?.subject.kind !== 'adult_account') throw new Error('Fixture vazia')
    fails.add(second.subject.accountId)
    const preview = await failing.service.preview(actor, {
      operation: randomUUID(),
      environment: 'local',
    })
    expect(preview.needsReview).toEqual([{ subject: second.subject, reason: 'auth_unavailable' }])
    expect(preview.batches.flat()).toHaveLength(2)
    // Na aplicação, a transação que perde a janela duas vezes (o embrulho devolve indisponível).
    const operation = randomUUID()
    const window = harness({
      count: 2,
      apply: () => new StaffConversationAuthorityUnavailableError(),
    })
    const planned = await window.service.preview(actor, { operation, environment: 'local' })
    const result = emptyResult(planned, operation)
    await window.service.apply(
      actor,
      planned,
      { operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 300 },
      result,
    )
    expect(result.outcomes.map((o) => o.state)).toEqual(['window_expired', 'window_expired'])
    expect(result.stats.inspections).toBeGreaterThanOrEqual(2)
  })

  test('limite do inventário: o sujeito fica de fora e os outros seguem; a corrupção para a rodada', async () => {
    const limited = new Set<string>()
    const h = harness({
      count: 3,
      preview: (operationId) =>
        limited.has(operationId) ? new JourneyHistoryInventoryLimitError() : null,
    })
    const operation = randomUUID()
    const [, second] = h.candidates
    if (!second) throw new Error('Fixture vazia')
    limited.add(creationAnchoringOperationId(operation, second.subject))
    const preview = await h.service.preview(actor, { operation, environment: 'local' })
    expect(preview.needsReview).toEqual([{ subject: second.subject, reason: 'inventory_limit' }])
    expect(preview.batches.flat()).toHaveLength(2)
    const corrupt = harness({ count: 3, apply: () => new JourneyHistoryIntegrityError() })
    const planned = await corrupt.service.preview(actor, { operation, environment: 'local' })
    const result = emptyResult(planned, operation)
    let stopped: unknown = null
    try {
      await corrupt.service.apply(
        actor,
        planned,
        { operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 300 },
        result,
      )
    } catch (error) {
      stopped = error
    }
    expect(stopped).toBeInstanceOf(JourneyHistoryIntegrityError)
    expect(result.stoppedBy).toBe('JOURNEY_HISTORY_INTEGRITY')
    expect(result.outcomes.map((o) => [o.state, o.reason])).toEqual([
      ['needs_review', 'integrity_failure'],
    ])
  })

  test('outro ambiente ou espera por trava acima do deadlock_timeout: nada começa', async () => {
    const operation = randomUUID()
    const h = harness({ count: 1, deadlockTimeoutMs: 1000 })
    const preview = await h.service.preview(actor, { operation, environment: 'local' })
    const other = emptyResult(preview, operation)
    let refused: unknown = null
    try {
      await h.service.apply(
        actor,
        preview,
        { operation, environment: 'staging', pauseMs: 0, lockTimeoutMs: 300 },
        other,
      )
    } catch (error) {
      refused = error
    }
    expect(refused).toBeInstanceOf(RangeError)
    expect(other.outcomes).toEqual([])
    const slow = emptyResult(preview, operation, 950)
    let settings: unknown = null
    try {
      await h.service.apply(
        actor,
        preview,
        { operation, environment: 'local', pauseMs: 0, lockTimeoutMs: 950 },
        slow,
      )
    } catch (error) {
      settings = error
    }
    expect(settings).toMatchObject({ code: 'CREATION_ANCHORING_SETTINGS' })
    expect(slow.stoppedBy).toBe('CREATION_ANCHORING_SETTINGS')
    expect(slow.outcomes).toEqual([])
  })
})
