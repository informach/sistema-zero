import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearnerStorageIdentitySchema } from '../learning-identity/storage-identity'
import { staffCanonical } from '../staff'
import { ParentReportAcceptanceCommandSchema, parentReportWeekBounds } from './acceptance'

export const PARENT_REPORT_GAMES_AUTHORITY_PATH = '/auth/internal/parent-report-games-authorization'
const generation = z.iso.datetime({ precision: 6 }).regex(/^(?!0000-)/)
const preciseInstant = InstantSchema.max(32).refine(
  (value) => !/\.\d{7,}Z$/.test(value),
  'O período tem precisão máxima de microssegundos.',
)
/** A comparação civil preserva a precisão do timestamptz, sem arredondar para Date/ms. */
export function parentReportGamesInstantMicros(value: string): bigint {
  const parsed = preciseInstant.parse(value),
    fraction = /\.(\d+)Z$/.exec(parsed)?.[1] ?? ''
  return BigInt(Date.parse(parsed)) * 1000n + BigInt(fraction.padEnd(6, '0').slice(3, 6))
}
export const ParentReportGamesRecipientScopeSchema = z
  .strictObject({
    guardian: z.strictObject({ accountId: IdentityUuidSchema, generationCreatedAt: generation }),
    children: z
      .array(
        z.strictObject({
          identity: LearnerStorageIdentitySchema,
          generationCreatedAt: generation,
          authorizationVersion: VersionSchema,
          basis: z.enum(['guardian', 'legacy_private']),
        }),
      )
      .min(1)
      .max(100),
  })
  .superRefine((value, ctx) => {
    const ids = value.children.map((child) => child.identity.profileId)
    if (ids.some((id, index) => index > 0 && id <= ids[index - 1]!))
      ctx.addIssue({
        code: 'custom',
        message: 'A coorte deve estar completa, ordenada e sem repetição.',
      })
  })
  .readonly()
export const ParentReportGamesScopeSchema = z
  .strictObject({
    ...ParentReportGamesRecipientScopeSchema.unwrap().shape,
    weekKey: ParentReportAcceptanceCommandSchema.unwrap().shape.weekKey,
    report: ParentReportAcceptanceCommandSchema.unwrap().shape.report.extend({
      from: preciseInstant,
      observedAt: preciseInstant,
    }),
  })
  .superRefine((value, ctx) => {
    if (
      !ParentReportGamesRecipientScopeSchema.safeParse({
        guardian: value.guardian,
        children: value.children,
      }).success
    )
      ctx.addIssue({ code: 'custom', message: 'Coorte inválida.' })
    if (
      !preciseInstant.safeParse(value.report.from).success ||
      !preciseInstant.safeParse(value.report.observedAt).success ||
      !ParentReportAcceptanceCommandSchema.unwrap().shape.weekKey.safeParse(value.weekKey).success
    )
      return
    const bounds = parentReportWeekBounds(value.weekKey),
      observed = parentReportGamesInstantMicros(value.report.observedAt)
    if (
      parentReportGamesInstantMicros(value.report.from) !==
        parentReportGamesInstantMicros(bounds.from) ||
      observed < parentReportGamesInstantMicros(bounds.from) ||
      observed >= parentReportGamesInstantMicros(bounds.to)
    )
      ctx.addIssue({ code: 'custom', message: 'Período semanal inválido.' })
  })
  .readonly()
export const ParentReportGamesWindowSchema = z
  .strictObject({ checkedAt: preciseInstant, validUntil: preciseInstant })
  .refine(
    (value) =>
      Date.parse(value.validUntil) > Date.parse(value.checkedAt) &&
      Date.parse(value.validUntil) <= Date.parse(value.checkedAt) + 2000,
  )
export const ParentReportGamesAuthorityRequestSchema = z
  .strictObject({
    purpose: z.literal('weekly_parent_report_games_authorization_v1'),
    operationId: IdentityUuidSchema,
    scope: ParentReportGamesScopeSchema,
    window: ParentReportGamesWindowSchema,
  })
  .refine(
    (value) =>
      preciseInstant.safeParse(value.scope.report.observedAt).success &&
      preciseInstant.safeParse(value.window.checkedAt).success &&
      parentReportGamesInstantMicros(value.scope.report.observedAt) <=
        parentReportGamesInstantMicros(value.window.checkedAt),
    'Observação futura.',
  )
  .readonly()
export type ParentReportGamesAuthorityRequest = z.infer<
  typeof ParentReportGamesAuthorityRequestSchema
>
export const ParentReportGamesAuthorityResultSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('denied') }),
  z.strictObject({ state: z.literal('authorized'), scope: ParentReportGamesRecipientScopeSchema }),
])
export const ParentReportGamesAuthorizationSchema = z
  .strictObject({
    source: z.literal('auth-weekly-parent-report-games-v1'),
    request: ParentReportGamesAuthorityRequestSchema,
    result: ParentReportGamesAuthorityResultSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    if (
      Date.parse(value.validUntil) <= Date.parse(value.request.window.checkedAt) ||
      Date.parse(value.validUntil) > Date.parse(value.request.window.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'Prazo fora da janela original.' })
    if (
      value.result.state === 'authorized' &&
      staffCanonical(value.result.scope) !==
        staffCanonical({
          guardian: value.request.scope.guardian,
          children: value.request.scope.children,
        })
    )
      ctx.addIssue({ code: 'custom', message: 'Escopo autorizado divergente.' })
  })
  .readonly()
export type ParentReportGamesAuthorization = z.infer<typeof ParentReportGamesAuthorizationSchema>
export function canonicalParentReportGamesAuthorization(
  input: Pick<ParentReportGamesAuthorization, 'request' | 'result'>,
) {
  return staffCanonical({
    purpose: 'weekly_parent_report_games_snapshot_v1',
    request: ParentReportGamesAuthorityRequestSchema.parse(input.request),
    result: ParentReportGamesAuthorityResultSchema.parse(input.result),
  })
}
