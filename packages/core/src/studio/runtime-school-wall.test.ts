import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  StudioRuntimeDecisionSchema,
  StudioSchoolWallRuntimeContextSchema,
  StudioSchoolWallRuntimeDecisionSchema,
  StudioSchoolWallRuntimeRequestSchema,
} from './runtime-authorization'

const context = {
  kind: 'school-wall',
  postId: randomUUID(),
  revision: 3,
  contentFingerprint: `v2:${'c'.repeat(64)}`,
}

test('D2: o contexto do mural prende o envio e a versão (revisão e impressão)', () => {
  expect(StudioSchoolWallRuntimeContextSchema.safeParse(context).success).toBe(true)
  expect(
    StudioSchoolWallRuntimeContextSchema.safeParse({
      ...context,
      contentFingerprint: `v1:${'c'.repeat(64)}`,
    }).success,
  ).toBe(true)
  for (const forged of [
    { ...context, postId: 'nao-e-uuid' },
    { ...context, revision: 0 },
    { ...context, revision: 1.5 },
    { ...context, contentFingerprint: `v3:${'c'.repeat(64)}` },
    { ...context, contentFingerprint: 'v2:abc' },
    { ...context, kind: 'public' },
    { ...context, lessonId: randomUUID() },
  ])
    expect(StudioSchoolWallRuntimeContextSchema.safeParse(forged).success).toBe(false)
})

test('D2: o pedido e a decisão do mural só executam (sem editar, analisar, terminal ou paletas)', () => {
  const request = StudioSchoolWallRuntimeRequestSchema.shape
  expect(request.operation.safeParse('execute').success).toBe(true)
  for (const operation of ['analyze', 'python-repl'])
    expect(request.operation.safeParse(operation).success).toBe(false)
  expect('baselineId' in request).toBe(false)

  const decision = StudioSchoolWallRuntimeDecisionSchema.shape
  expect(decision.operation.safeParse('execute').success).toBe(true)
  expect(decision.operation.safeParse('analyze').success).toBe(false)
  expect(decision.capabilities.safeParse(['execute', 'pause']).success).toBe(true)
  for (const capabilities of [['edit', 'execute'], ['execute', 'python-repl'], ['publish']])
    expect(decision.capabilities.safeParse(capabilities).success).toBe(false)
  expect(decision.blockIds.safeParse([]).success).toBe(true)
  expect(decision.blockIds.safeParse(['controls_if']).success).toBe(false)
  expect(decision.context.safeParse({ ...context, kind: 'lesson' }).success).toBe(false)
})

test('D2: o ator é quem joga: a conta da equipe, o escopo do crachá ou a vista do tablet', () => {
  const actor = StudioSchoolWallRuntimeDecisionSchema.shape.actor
  const profileId = randomUUID(),
    sessionId = randomUUID()
  expect(actor.safeParse({ userId: randomUUID(), accountId: randomUUID() }).success).toBe(true)
  expect(
    actor.safeParse({
      userId: profileId,
      accountId: null,
      school: {
        purpose: 'school_learning_scope_v1',
        profileId,
        institutionId: randomUUID(),
        sessionId,
      },
    }).success,
  ).toBe(true)
  expect(
    actor.safeParse({
      userId: sessionId,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId },
    }).success,
  ).toBe(true)
  // Sem pessoa (a página pública) não é o mural da escola.
  expect(actor.safeParse(null).success).toBe(false)
})

test('D2: a união que o player confere reconhece o contexto do mural', () => {
  expect(StudioRuntimeDecisionSchema.options.includes(StudioSchoolWallRuntimeDecisionSchema)).toBe(
    true,
  )
})
