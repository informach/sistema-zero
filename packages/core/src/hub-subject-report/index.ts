import { z } from 'zod'
import { ResolvedOwnRegularSessionSchema } from '../account-session'
import { InstantSchema } from '../contracts'
import { GuardianAuthorizationDecisionSchema } from '../family-identity'
import { HubSubjectSnapshotSchema } from '../hub-moderation-delivery'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '../identity'

const Count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
export const HubReportWindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .superRefine((window, ctx) => {
    const from = Date.parse(window.checkedAt),
      to = Date.parse(window.validUntil)
    if (to <= from || to > from + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela original inválida.' })
  })
  .readonly()
export const HubShowcaseCursorSchema = z
  .strictObject({
    createdAt: z.iso.datetime({ precision: 6 }),
    id: IdentityUuidSchema,
  })
  .readonly()
export const HubSubjectReportQuerySchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('activity') }),
    z.strictObject({
      kind: z.literal('showcase'),
      from: InstantSchema,
      to: InstantSchema,
      after: HubShowcaseCursorSchema.nullable(),
      limit: z.number().int().min(1).max(100),
    }),
  ])
  .superRefine((query, ctx) => {
    if (query.kind === 'showcase') {
      const start = Date.parse(query.from),
        end = Date.parse(query.to)
      if (end <= start || end - start > 45 * 86400000)
        ctx.addIssue({ code: 'custom', message: 'Janela do relatório inválida.' })
      if (
        query.after &&
        (Date.parse(query.after.createdAt) < start || Date.parse(query.after.createdAt) >= end)
      )
        ctx.addIssue({ code: 'custom', message: 'Cursor fora do período.' })
    }
  })
  .readonly()
const common = {
  operationId: IdentityUuidSchema,
  subject: HubSubjectSnapshotSchema,
  window: HubReportWindowSchema,
  query: HubSubjectReportQuerySchema,
}
const regular = {
  actor: z
    .strictObject({
      userId: IdentityUuidSchema,
      sessionId: IdentityUuidSchema,
      jwtExpiresAt: InstantSchema,
    })
    .readonly(),
  operator: ResolvedOwnRegularSessionSchema,
}
/** Somente Members→Hub privado: prova original derivada no servidor, nunca DTO do navegador. */
export const HubSubjectReportRequestSchema = z
  .discriminatedUnion('purpose', [
    z.strictObject({
      ...common,
      ...regular,
      purpose: z.literal('admin_inspection'),
    }),
    z.strictObject({
      ...common,
      ...regular,
      purpose: z.literal('team_tool_usage'),
    }),
    z.strictObject({
      ...common,
      purpose: z.literal('guardian_read_progress'),
      guardian: GuardianAuthorizationDecisionSchema,
    }),
  ])
  .superRefine((request, ctx) => {
    const start = Date.parse(request.window.checkedAt),
      until = Date.parse(request.window.validUntil)
    if (request.purpose !== 'guardian_read_progress') {
      const { actor, operator } = request
      if (
        operator.request.actor.userId !== actor.userId ||
        operator.request.actor.sessionId !== actor.sessionId ||
        operator.accountId !== actor.userId ||
        !(request.purpose === 'admin_inspection' ? TEAM_ADMIN_ROLES : TEAM_ROLES).some(
          (role) => role === operator.role,
        ) ||
        Date.parse(operator.checkedAt) < start ||
        until > Date.parse(operator.validUntil) ||
        until > Date.parse(actor.jwtExpiresAt) ||
        (request.purpose === 'team_tool_usage' && request.query.kind !== 'activity')
      )
        ctx.addIssue({ code: 'custom', message: 'Operador ou prazo original divergente.' })
    } else if (
      request.subject.subjectKind !== 'learner_profile' ||
      request.guardian.profileId !== request.subject.subjectId ||
      request.guardian.permission !== 'read_progress' ||
      !request.guardian.allowed ||
      request.guardian.authorizationVersion === null ||
      until > Date.parse(request.guardian.validUntil) ||
      request.query.kind !== 'showcase'
    ) {
      ctx.addIssue({ code: 'custom', message: 'Permissão parental ou sujeito divergente.' })
    }
  })
  .readonly()
export type HubSubjectReportRequest = z.infer<typeof HubSubjectReportRequestSchema>
export const HubSubjectReportResultSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('activity'),
      legacyState: z.enum(['known', 'classification_pending']),
      clubThreads: Count,
      clubComments: Count,
      lastClubActivityAt: InstantSchema.nullable(),
      showcasePublished: Count,
      showcasePlays: Count,
      lastShowcaseAt: InstantSchema.nullable(),
    }),
    z.strictObject({
      kind: z.literal('showcase'),
      legacyState: z.enum(['known', 'classification_pending']),
      items: z
        .array(
          z.strictObject({
            id: IdentityUuidSchema,
            title: z.string(),
            playId: z.string().nullable(),
            createdAt: InstantSchema,
          }),
        )
        .max(100)
        .readonly(),
      nextCursor: HubShowcaseCursorSchema.nullable(),
    }),
  ])
  .readonly()
export type HubSubjectReportResult = z.infer<typeof HubSubjectReportResultSchema>
export const HubSubjectReportResponseSchema = z
  .strictObject({
    request: HubSubjectReportRequestSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    result: HubSubjectReportResultSchema,
  })
  .superRefine((response, ctx) => {
    const start = Date.parse(response.checkedAt),
      end = Date.parse(response.validUntil)
    if (
      start < Date.parse(response.request.window.checkedAt) ||
      end <= start ||
      end > Date.parse(response.request.window.validUntil) ||
      response.result.kind !== response.request.query.kind
    )
      ctx.addIssue({ code: 'custom', message: 'Resposta fora da consulta ou da janela original.' })
    if (
      response.request.query.kind === 'showcase' &&
      response.result.kind === 'showcase' &&
      (response.result.items.length > response.request.query.limit ||
        new Set(response.result.items.map((item) => item.id)).size !== response.result.items.length)
    )
      ctx.addIssue({ code: 'custom', message: 'Página inválida.' })
  })
  .readonly()
export type HubSubjectReportResponse = z.infer<typeof HubSubjectReportResponseSchema>
