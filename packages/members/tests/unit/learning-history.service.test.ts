import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type ClassifyLessonHistory,
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
  type LessonHistoryPlan,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { StaffConversationRequest } from '@sistemazero/core/staff'
import { LearningHistoryService } from '../../src/application/learning-history/learning-history.service'
import { HistoryClassificationConflictError } from '../../src/domain/conversations/conversation-history-classification'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import {
  type LessonHistoryClassificationRepository,
  LessonHistoryLearnerGateRequiredError,
  type LessonHistoryPlanRepository,
  type LessonHistoryPreviewReader,
} from '../../src/domain/learning-history/lesson-history'

const at = Date.parse('2026-12-02T00:00:00.000Z')
const sha = 'c'.repeat(64)

function proof(
  request: StaffConversationRequest,
  role: 'admin' | 'staff' = 'admin',
  now: number = at,
) {
  return {
    state: 'resolved' as const,
    request,
    role,
    userVersion: 0,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
}

function inspection(
  request: HistoryIdentityInspectionRequest,
  now: number = at,
): HistoryIdentityInspection {
  const records = request.ids.map((id) => ({ id, account: null, profile: null, creation: null }))
  return {
    request,
    operator: proof({ actor: request.actor, action: 'manage' }, 'admin', now),
    records,
    snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
  }
}

function item(subjectId = randomUUID()): ClassifyLessonHistory {
  return {
    id: randomUUID(),
    planId: randomUUID(),
    subjectId,
    expectedPlanHash: sha,
    expectedSourceHash: sha,
    expectedIdentityHash: sha,
    replaces: null,
    reason: 'Conferido com o histórico da família.',
    confirmLearnerHistory: false,
    decision: { state: 'needs_review' },
  }
}

function harness(
  options: {
    plan?: Partial<LessonHistoryPlan>
    classify?: LessonHistoryClassificationRepository['classify']
    role?: 'admin' | 'staff'
    denied?: boolean
    /** Milliseconds each classify call takes on the injected clock. */
    classifyTakes?: number
  } = {},
) {
  let time = at
  const calls = { authority: 0, inspect: 0, plans: 0, preview: 0, classify: 0 }
  const plan: LessonHistoryPlan = {
    id: randomUUID(),
    sourceVersion: 'learning-lessons-v1',
    after: null,
    upperBound: null,
    sourceHash: sha,
    capturedBy: randomUUID(),
    createdAt: new Date(at).toISOString(),
    items: [],
    ...options.plan,
  }
  const plans: LessonHistoryPlanRepository = {
    capture: async () => {
      calls.plans++
      return { plan, state: 'recorded' }
    },
    read: async () => {
      calls.plans++
      return plan
    },
    coverage: async () => {
      calls.plans++
      time = at + 2000
      return {
        checkedAt: new Date(at).toISOString(),
        unboundSubjects: 0,
        unboundLessons: 0,
        bySource: {} as never,
        heads: { classified: 0, needsReview: 0 },
      }
    },
  }
  const previews: LessonHistoryPreviewReader = {
    preview: async () => {
      calls.preview++
      return {} as never
    },
  }
  const classifier: LessonHistoryClassificationRepository = {
    classify: async (...args) => {
      calls.classify++
      time += options.classifyTakes ?? 0
      if (options.classify) return options.classify(...args)
      throw new Error('classify não configurado')
    },
  }
  const service = new LearningHistoryService(
    {
      read: async (request) => {
        calls.authority++
        return options.denied
          ? { state: 'denied', request }
          : proof(request as StaffConversationRequest, options.role)
      },
    },
    {
      inspect: async (request) => {
        calls.inspect++
        return inspection(request, time)
      },
    },
    plans,
    previews,
    classifier,
    () => new Date(time),
  )
  return { service, calls, plan }
}

const actor = () => ({ userId: randomUUID(), sessionId: randomUUID() })

test('comando inválido ou com autoridade no corpo é recusado antes de qualquer chamada ao Auth', async () => {
  const h = harness()
  const refusals = [
    await h.service
      .capture(actor(), { id: randomUUID(), after: null, limit: 0, reason: 'xxxxx' })
      .then(
        () => null,
        (e) => e,
      ),
    await h.service
      .classify(actor(), { items: [{ ...item(), operator: { state: 'resolved' } }] })
      .then(
        () => null,
        (e) => e,
      ),
    await h.service.read(actor(), 'nao-uuid').then(
      () => null,
      (e) => e,
    ),
  ]
  for (const refusal of refusals) expect(refusal).toBeInstanceOf(Error)
  expect(h.calls).toEqual({ authority: 0, inspect: 0, plans: 0, preview: 0, classify: 0 })
})

test('autoridade negada não chega ao banco; resposta não sai depois de a janela vencer', async () => {
  const denied = harness({ denied: true })
  const refusal = await denied.service.coverage(actor()).then(
    () => null,
    (e) => e,
  )
  expect(refusal).toBeInstanceOf(ForbiddenError)
  expect(denied.calls.plans).toBe(0)
  const expired = harness()
  const late = await expired.service.coverage(actor()).then(
    () => null,
    (e) => e,
  )
  expect(late).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(expired.calls.plans).toBe(1)
})

test('prévia de captura vazia não consulta identidades no Auth', async () => {
  const h = harness()
  const result = await h.service.preview(actor(), h.plan.id)
  expect(result.subjects).toEqual([])
  expect(result.totals.subjects).toBe(0)
  expect(h.calls.inspect).toBe(0)
  expect(h.calls.preview).toBe(0)
})

test('prévia inspeciona os sujeitos na ordem da captura, uma vez, antes do leitor', async () => {
  const ids = [randomUUID(), randomUUID()].sort()
  const h = harness({
    plan: {
      items: ids.map((subjectId) => ({ subjectId, lessons: [] as never, sourceHash: sha })),
    },
  })
  await h.service.preview(actor(), h.plan.id)
  expect(h.calls.inspect).toBe(1)
  expect(h.calls.preview).toBe(1)
})

test('lote: recusa por pessoa não interrompe; Auth indisponível interrompe o restante', async () => {
  const items = [item(), item(), item(), item()]
  let index = 0
  const h = harness({
    classify: async (source, command, assertCurrent) => {
      expect(source.request.ids).toEqual([command.subjectId])
      expect(typeof assertCurrent).toBe('function')
      const current = index++
      if (current === 0) throw new LessonHistoryLearnerGateRequiredError()
      if (current === 1) return { state: 'recorded', decision: { id: command.id } as never }
      throw new StaffConversationAuthorityUnavailableError()
    },
  })
  const { results } = await h.service.classify(actor(), { items })
  expect(h.calls.inspect).toBe(3)
  expect(results.map((row) => row.state)).toEqual([
    'refused',
    'recorded',
    'refused',
    'not_attempted',
  ])
  expect(results[0]).toMatchObject({ code: 'HISTORY_LEARNER_GATE_REQUIRED' })
  expect(h.calls.classify).toBe(3)
})

test('conflito de domínio vira recusa do item; falha inesperada vira recusa e encerra o lote', async () => {
  const conflict = harness({
    classify: async () => {
      throw new HistoryClassificationConflictError()
    },
  })
  const { results } = await conflict.service.classify(actor(), { items: [item()] })
  expect(results[0]).toMatchObject({ state: 'refused', code: 'HISTORY_CLASSIFICATION_CONFLICT' })
  // Review 3075ad251: an unexpected error after committed items used to discard every result.
  const items = [item(), item(), item(), item()]
  let index = 0
  const broken = harness({
    classify: async (_source, command) => {
      const current = index++
      if (current === 0) return { state: 'recorded', decision: { id: command.id } as never }
      if (current === 1) throw new ForbiddenError('Conta cercada.')
      throw Object.assign(new Error('duplicate key'), { code: '23505' })
    },
  })
  const outcome = await broken.service.classify(actor(), { items }).then(
    (value) => value,
    (e) => e,
  )
  expect(outcome instanceof Error).toBe(false)
  expect(outcome.results.map((row: { state: string }) => row.state)).toEqual([
    'recorded',
    'refused',
    'refused',
    'not_attempted',
  ])
  expect(outcome.results[1]).toMatchObject({ code: 'FORBIDDEN' })
  expect(outcome.results[2]).toMatchObject({ code: 'HISTORY_ITEM_FAILED' })
})

test('cada pessoa do lote tem a própria janela do Auth: um lote lento não vence no meio', async () => {
  // Review 3075ad251: one inspection served the whole batch, so items after ~2 s all failed.
  const items = [item(), item(), item()]
  const h = harness({
    classifyTakes: 1500,
    classify: async (_source, command, assertCurrent) => {
      assertCurrent?.()
      expect(typeof assertCurrent).toBe('function')
      return { state: 'recorded', decision: { id: command.id } as never }
    },
  })
  const { results } = await h.service.classify(actor(), { items })
  expect(results.map((row) => row.state)).toEqual(['recorded', 'recorded', 'recorded'])
  expect(h.calls.inspect).toBe(3)
})
