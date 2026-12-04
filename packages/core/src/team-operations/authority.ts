import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema, TEAM_ROLES, USER_ROLES } from '../identity'
import { MAX_TEAM_ASSIGNMENT_LOOKUP, teamItemKeySchema, teamPersonSchema } from './index'

/** Fonte factual própria das filas; não concede caso protegido nem participação em aprendizagem. */
export const TEAM_OPERATION_AUTHORITY_PATH = '/auth/internal/team-operation-authority'
export const TEAM_OPERATION_AUTHORITY_MAX = 200
export const TeamOperationAuthorityRequestSchema = z
  .strictObject({
    purpose: z.literal('team_operation_authority_v1'),
    operationId: IdentityUuidSchema,
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
    candidateIds: z
      .array(IdentityUuidSchema)
      .max(TEAM_OPERATION_AUTHORITY_MAX)
      .refine((ids) => new Set(ids).size === ids.length),
    window: z.strictObject({
      checkedAt: InstantSchema,
      validUntil: InstantSchema,
      sessionExpiresAt: InstantSchema,
    }),
  })
  .superRefine((request, ctx) => {
    const from = Date.parse(request.window.checkedAt),
      to = Date.parse(request.window.validUntil)
    if (to <= from || to > from + 2000 || to > Date.parse(request.window.sessionExpiresAt))
      ctx.addIssue({ code: 'custom', message: 'Janela original da operação inválida.' })
  })
  .readonly()
export type TeamOperationAuthorityRequest = z.infer<typeof TeamOperationAuthorityRequestSchema>
const CandidateSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('absent'), userId: IdentityUuidSchema }),
  z.strictObject({
    state: z.literal('observed'),
    userId: IdentityUuidSchema,
    active: z.boolean(),
    role: z.enum(USER_ROLES),
    userVersion: z.number().int().min(0).max(2147483647),
  }),
])
const PayloadSchema = z
  .strictObject({
    source: z.literal('auth-team-operation-authority-v1'),
    request: TeamOperationAuthorityRequestSchema,
    operator: z.discriminatedUnion('state', [
      z.strictObject({ state: z.literal('denied') }),
      z.strictObject({
        state: z.literal('resolved'),
        userId: IdentityUuidSchema,
        role: z.enum(TEAM_ROLES),
        userVersion: z.number().int().min(0).max(2147483647),
      }),
    ]),
    candidates: z.array(CandidateSchema).max(TEAM_OPERATION_AUTHORITY_MAX),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((frame, ctx) => {
    const start = Date.parse(frame.checkedAt),
      end = Date.parse(frame.validUntil)
    if (
      frame.checkedAt !== frame.request.window.checkedAt ||
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(frame.request.window.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'A fonte não pode renovar a operação original.' })
    if (
      frame.operator.state === 'denied'
        ? frame.candidates.length !== 0
        : frame.operator.userId !== frame.request.actor.userId ||
          frame.candidates.length !== frame.request.candidateIds.length ||
          frame.candidates.some(
            (candidate, index) => candidate.userId !== frame.request.candidateIds[index],
          )
    )
      ctx.addIssue({ code: 'custom', message: 'Ator ou candidatos fora da seleção.' })
  })
export const TeamOperationAuthoritySchema = PayloadSchema.safeExtend({
  snapshotHash: Sha256Schema,
}).readonly()
export type TeamOperationAuthority = z.infer<typeof TeamOperationAuthoritySchema>
export function canonicalTeamOperationAuthority(input: unknown) {
  return JSON.stringify(PayloadSchema.parse(input))
}

export const TeamOwnerResolutionRequestSchema = z.strictObject({
  items: z
    .array(z.strictObject({ itemKey: teamItemKeySchema, openedAt: InstantSchema.nullable() }))
    .max(MAX_TEAM_ASSIGNMENT_LOOKUP)
    .refine((items) => new Set(items.map((item) => item.itemKey)).size === items.length),
})
export const ResolvedTeamOwnerSchema = z.strictObject({
  person: teamPersonSchema.nullable(),
  reason: z.enum(['passado', 'dono', 'cobertura', 'substituto', 'sem_dono', 'unavailable']),
  absent: teamPersonSchema.nullable(),
})
export const TeamOwnerResolutionsSchema = z.strictObject({
  owners: z.array(
    z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('resolved'),
        itemKey: teamItemKeySchema,
        owner: ResolvedTeamOwnerSchema,
      }),
      z.strictObject({ state: z.literal('hidden'), itemKey: teamItemKeySchema }),
    ]),
  ),
  checkedAt: InstantSchema,
  validUntil: InstantSchema,
})
export type TeamOwnerResolutions = z.infer<typeof TeamOwnerResolutionsSchema>
