import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearnerStorageIdentitySchema } from '../learning-identity/storage-identity'
import { staffCanonical } from '../staff'

export const PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH =
  '/members/internal/parent-reports/authorize-acceptance'
export const PARENT_REPORT_ACCEPT_PATH = '/messaging/parent-reports/accept'
export const PARENT_REPORT_STATUS_PATH = '/messaging/parent-reports/status'
export const PARENT_REPORT_COMMAND_MAX_BODY_BYTES = 1024 * 1024

// Limites de fio locais; não alteram o contrato Instant global nem a fonte Auth V1.
const instant = InstantSchema.max(32)
const displayName = z.string().max(512).trim().min(1).max(200)
const generation = z.iso.datetime({ precision: 6 }).regex(/^(?!0000-)/)
export function parentReportEmail(value: string): string {
  return value.trim().toLowerCase()
}
const guardian = z.strictObject({ accountId: IdentityUuidSchema, generationCreatedAt: generation })
const week = z
  .string()
  .regex(/^w:(?!0000-)\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value.slice(2)}T03:00:00Z`)
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value.slice(2) &&
      date.getUTCDay() === 1
    )
  }, 'Semana civil inválida.')
export function parentReportWeekBounds(weekKey: string) {
  const parsed = week.parse(weekKey),
    from = new Date(`${parsed.slice(2)}T03:00:00Z`)
  return { from: from.toISOString(), to: new Date(from.getTime() + 7 * 86_400_000).toISOString() }
}
export const ParentReportAcceptanceWindowSchema = z
  .strictObject({ checkedAt: instant, validUntil: instant })
  .refine(
    (value) =>
      Date.parse(value.validUntil) > Date.parse(value.checkedAt) &&
      Date.parse(value.validUntil) <= Date.parse(value.checkedAt) + 2000,
  )
export const ParentReportIntentLocatorSchema = z.strictObject({ guardian, weekKey: week })
export type ParentReportIntentLocator = z.infer<typeof ParentReportIntentLocatorSchema>
export const ParentReportAcceptanceCommandSchema = z
  .strictObject({
    purpose: z.literal('weekly_parent_report_v2'),
    guardian,
    weekKey: week,
    report: z.strictObject({ from: instant, observedAt: instant }),
    recipient: z.strictObject({
      name: displayName,
      email: z.string().max(1024).transform(parentReportEmail).pipe(z.email().max(320)),
    }),
    children: z
      .array(
        z.strictObject({
          identity: LearnerStorageIdentitySchema,
          generationCreatedAt: generation,
          name: displayName,
          authorizationVersion: VersionSchema,
          basis: z.enum(['guardian', 'legacy_private']),
        }),
      )
      .min(1)
      .max(100),
    variables: z.strictObject({
      nome: z.string().max(200),
      criancas: z.string().max(20200),
      semana: z.string().max(100),
      resumo: z.string().min(1).max(40000),
      link: z
        .url()
        .max(2048)
        .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
    }),
  })
  .superRefine((command, ctx) => {
    const bounds = parentReportWeekBounds(command.weekKey),
      observed = Date.parse(command.report.observedAt)
    if (
      Date.parse(command.report.from) !== Date.parse(bounds.from) ||
      observed < Date.parse(bounds.from) ||
      observed >= Date.parse(bounds.to)
    )
      ctx.addIssue({ code: 'custom', message: 'Período do resumo divergente.' })
    const ids = command.children.map((child) => child.identity.profileId)
    if (ids.some((id, index) => index > 0 && id <= (ids[index - 1] ?? '')))
      ctx.addIssue({
        code: 'custom',
        message: 'Conjunto deve estar completo, ordenado e sem repetição.',
      })
    if (
      command.variables.nome !== command.recipient.name ||
      command.variables.criancas !== command.children.map((child) => child.name).join(', ')
    )
      ctx.addIssue({ code: 'custom', message: 'Nomes do resumo divergentes da intenção.' })
  })
  .readonly()
export type ParentReportAcceptanceCommand = z.infer<typeof ParentReportAcceptanceCommandSchema>
export const ParentReportAcceptRequestSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    command: ParentReportAcceptanceCommandSchema,
    window: ParentReportAcceptanceWindowSchema,
  })
  .readonly()
export type ParentReportAcceptRequest = z.infer<typeof ParentReportAcceptRequestSchema>
export function parentReportIntentKey(input: z.infer<typeof ParentReportIntentLocatorSchema>) {
  const value = ParentReportIntentLocatorSchema.parse({
    guardian: input.guardian,
    weekKey: input.weekKey,
  })
  return `weekly-report-v2:${value.guardian.accountId}:${value.guardian.generationCreatedAt}:${value.weekKey}`
}
export function canonicalParentReportCommand(input: ParentReportAcceptanceCommand): string {
  return staffCanonical(ParentReportAcceptanceCommandSchema.parse(input))
}
export function canonicalParentReportScope(input: ParentReportAcceptanceCommand): string {
  const command = ParentReportAcceptanceCommandSchema.parse(input)
  return staffCanonical({ guardian: command.guardian, children: command.children })
}
export const ParentReportAcceptanceAuthorityRequestSchema = ParentReportAcceptRequestSchema.unwrap()
  .extend({
    purpose: z.literal('weekly_parent_report_acceptance_authorization_v1'),
    fingerprint: Sha256Schema,
  })
  .readonly()
export type ParentReportAcceptanceAuthorityRequest = z.infer<
  typeof ParentReportAcceptanceAuthorityRequestSchema
>
export const ParentReportAcceptanceAuthoritySchema = z
  .strictObject({
    source: z.literal('members-weekly-parent-report-acceptance-v1'),
    request: ParentReportAcceptanceAuthorityRequestSchema,
    result: z.discriminatedUnion('state', [
      z.strictObject({ state: z.literal('denied') }),
      z.strictObject({ state: z.literal('authorized'), snapshotHash: Sha256Schema }),
    ]),
    validUntil: instant,
  })
  .refine(
    (value) =>
      Date.parse(value.validUntil) > Date.parse(value.request.window.checkedAt) &&
      Date.parse(value.validUntil) <= Date.parse(value.request.window.validUntil),
  )
  .readonly()
export type ParentReportAcceptanceAuthority = z.infer<typeof ParentReportAcceptanceAuthoritySchema>
export const ParentReportAcceptanceContextSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    purpose: z.literal('weekly_parent_report_v2'),
    intent: ParentReportIntentLocatorSchema,
    intentKey: z.string().max(200),
    fingerprint: Sha256Schema,
    scopeFingerprint: Sha256Schema,
    authorizationSnapshotHash: Sha256Schema,
    originalWindow: ParentReportAcceptanceWindowSchema,
    authorityValidUntil: instant,
    admissionExpiresAt: instant,
    acceptedAt: instant,
  })
  .superRefine((value, ctx) => {
    const accepted = Date.parse(value.acceptedAt),
      deadline = Math.min(
        Date.parse(value.authorityValidUntil),
        Date.parse(value.originalWindow.validUntil),
        Date.parse(value.admissionExpiresAt),
      )
    if (
      value.intentKey !== parentReportIntentKey(value.intent) ||
      value.admissionExpiresAt !== parentReportWeekBounds(value.intent.weekKey).to ||
      Date.parse(value.authorityValidUntil) > Date.parse(value.originalWindow.validUntil) ||
      accepted < Date.parse(value.originalWindow.checkedAt) ||
      accepted >= deadline
    )
      ctx.addIssue({ code: 'custom', message: 'Contexto do aceite divergente.' })
  })
  .readonly()
export type ParentReportAcceptanceContext = z.infer<typeof ParentReportAcceptanceContextSchema>
export const ParentReportAcceptanceReceiptSchema = z
  .strictObject({
    state: z.literal('accepted'),
    messageId: IdentityUuidSchema,
    intent: ParentReportIntentLocatorSchema,
    intentKey: z.string().max(200),
    fingerprint: Sha256Schema,
    scopeFingerprint: Sha256Schema,
    acceptedAt: instant,
    admissionExpiresAt: instant,
  })
  .refine(
    (value) =>
      value.intentKey === parentReportIntentKey(value.intent) &&
      value.admissionExpiresAt === parentReportWeekBounds(value.intent.weekKey).to &&
      Date.parse(value.acceptedAt) < Date.parse(value.admissionExpiresAt),
  )
  .readonly()
export type ParentReportAcceptanceReceipt = z.infer<typeof ParentReportAcceptanceReceiptSchema>
export const ParentReportAcceptanceStatusSchema = z.union([
  ParentReportAcceptanceReceiptSchema,
  z.strictObject({
    state: z.enum(['not_found', 'history_unavailable']),
    admissionExpiresAt: instant,
  }),
])
export type ParentReportAcceptanceStatus = z.infer<typeof ParentReportAcceptanceStatusSchema>
