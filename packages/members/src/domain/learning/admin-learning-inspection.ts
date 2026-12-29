import { ResolvedOwnRegularSessionSchema } from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import {
  LearningEventDeliveryLifecycleSchema,
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
  LearningSubjectSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { ContentNotFoundError } from '../course/course.errors'
import { canonicalJson } from '../shared/stable-json'
import { captureLearningEventLifecycle } from './learning-event-lifecycle'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

export const AdminLearningInspectionRequestSchema = z
  .strictObject({
    actor: z
      .strictObject({
        userId: IdentityUuidSchema,
        sessionId: IdentityUuidSchema,
        jwtExpiresAt: InstantSchema,
      })
      .readonly(),
    subject: LearningSubjectSchema,
    operationId: IdentityUuidSchema,
  })
  .readonly()
export type AdminLearningInspectionRequest = z.infer<typeof AdminLearningInspectionRequestSchema>

/** Provas privadas da consulta; nunca são aceitas do navegador ou usadas como Study. */
export const AdminLearningInspectionFrameSchema = z
  .strictObject({
    request: AdminLearningInspectionRequestSchema,
    operator: ResolvedOwnRegularSessionSchema,
    lifecycle: LearningEventDeliveryLifecycleSchema,
    startedAt: InstantSchema,
    receivedAt: InstantSchema,
    observedAt: InstantSchema,
    closed: z.boolean(),
  })
  .readonly()
export type AdminLearningInspectionFrame = z.infer<typeof AdminLearningInspectionFrameSchema>

function captureInspection(
  input: AdminLearningInspectionFrame,
  clock: () => Date,
  purpose: 'admin_history' | 'team_tool_usage',
) {
  const parsed = AdminLearningInspectionFrameSchema.safeParse(structuredClone(input))
  if (!parsed.success) throw new LearningIdentityUnavailableError()
  const frame = parsed.data,
    { request, operator } = frame,
    actor = request.actor,
    started = Date.parse(frame.startedAt),
    received = Date.parse(frame.receivedAt),
    observed = clock().getTime(),
    checkpoint = Date.parse(frame.observedAt),
    expectedSession = {
      purpose: 'own_regular_session',
      actor: { userId: actor.userId, sessionId: actor.sessionId },
    },
    deadline = Math.min(
      started + 2000,
      Date.parse(operator.validUntil),
      Date.parse(frame.lifecycle.validUntil),
      Date.parse(actor.jwtExpiresAt),
    )
  if (
    !(purpose === 'admin_history' ? TEAM_ADMIN_ROLES : TEAM_ROLES).some(
      (role) => role === operator.role,
    )
  )
    throw new ForbiddenError('Esta consulta exige uma sessão própria da administração.')
  if (
    canonicalJson(operator.request) !== canonicalJson(expectedSession) ||
    operator.accountId !== actor.userId ||
    ![started, received, observed, checkpoint, deadline].every(Number.isFinite) ||
    frame.closed ||
    received < started ||
    checkpoint < received ||
    observed < checkpoint ||
    Date.parse(operator.checkedAt) > received ||
    Date.parse(frame.lifecycle.checkedAt) > received ||
    observed >= deadline
  )
    throw new LearningIdentityUnavailableError()
  const lifecycle = captureLearningEventLifecycle(
      frame.lifecycle,
      {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: request.operationId,
        subjects: [request.subject],
      },
      clock,
    ),
    record = lifecycle.facts.records[0]
  let identity: LearningStorageIdentity, generationCreatedAt: string
  if (request.subject.kind === 'adult_account') {
    if (
      record?.kind !== 'adult_account' ||
      record.accountId !== request.subject.accountId ||
      !record.account
    )
      throw new ContentNotFoundError('Conta não encontrada.')
    identity = request.subject
    generationCreatedAt = record.account.createdAt
  } else {
    if (
      record?.kind !== 'learner_profile' ||
      record.profileId !== request.subject.profileId ||
      !record.profile
    )
      throw new ContentNotFoundError('Perfil não encontrado.')
    identity = LearningStorageIdentitySchema.parse({
      kind: 'learner_profile',
      profileId: record.profileId,
      creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
      ...(record.profile.provenance ? { provenance: record.profile.provenance } : {}),
    })
    generationCreatedAt = record.profile.createdAt
  }
  let last = observed,
    closed = false
  const assertCurrent = () => {
    const at = clock().getTime()
    if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
      closed = true
      throw new LearningIdentityUnavailableError()
    }
    try {
      lifecycle.assertCurrent()
    } catch {
      closed = true
      throw new LearningIdentityUnavailableError()
    }
    last = at
    return at
  }
  assertCurrent()
  return {
    identity: Object.freeze(identity),
    generationCreatedAt,
    deadline,
    assertCurrent,
    frame: Object.freeze({
      ...frame,
      lifecycle: lifecycle.facts,
      get observedAt() {
        return new Date(last).toISOString()
      },
      get closed() {
        return closed
      },
    }),
  }
}

/** Certificates/ratings retain their original administrative authority. */
export function captureAdminLearningInspection(
  input: AdminLearningInspectionFrame,
  clock: () => Date,
) {
  return captureInspection(input, clock, 'admin_history')
}
/** Counts only; this authority cannot authorize certificates, ratings or private project inspection. */
export function captureTeamToolUsageInspection(
  input: AdminLearningInspectionFrame,
  clock: () => Date,
) {
  return captureInspection(input, clock, 'team_tool_usage')
}
