import { InstantSchema, Sha256Schema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityRecordSchema,
} from '@sistemazero/core/learning-identity'
import { PensaSubjectSnapshotSchema } from '@sistemazero/core/pensa-execution'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { canonicalJson } from '../shared/stable-json'

/** Separate version: none of the six creation-history sources or their hashes changes. */
export const PENSA_HISTORY_SOURCES = [
  'projects',
  'members',
  'roles',
  'revisions',
  'drafts',
  'progress',
  'messages',
  'events',
  'operations',
  'checkpoints',
  'narrations',
  'cleanup',
  'reservations',
  'daily',
  'providerUsage',
] as const
export type PensaHistorySource = (typeof PENSA_HISTORY_SOURCES)[number]
const parts: Record<PensaHistorySource, readonly z.ZodType<string>[]> = {
  projects: [IdentityUuidSchema],
  members: [IdentityUuidSchema, IdentityUuidSchema],
  roles: [IdentityUuidSchema, IdentityUuidSchema, z.enum(['code', 'art'])],
  revisions: [IdentityUuidSchema],
  drafts: [IdentityUuidSchema],
  progress: [IdentityUuidSchema],
  messages: [IdentityUuidSchema],
  events: [IdentityUuidSchema],
  operations: [IdentityUuidSchema],
  checkpoints: [IdentityUuidSchema],
  narrations: [Sha256Schema],
  cleanup: [IdentityUuidSchema],
  reservations: [IdentityUuidSchema],
  daily: [IdentityUuidSchema, z.iso.date(), z.enum(['pensa-planning', 'pensa-help'])],
  providerUsage: [IdentityUuidSchema, z.iso.date()],
}
export const PensaHistoryKeySchema = z
  .strictObject({
    source: z.enum(PENSA_HISTORY_SOURCES),
    parts: z.array(z.string()).min(1).max(3),
  })
  .transform((key, ctx) => {
    const validators = parts[key.source]
    if (key.parts.length !== validators.length) {
      ctx.addIssue({ code: 'custom', message: 'Chave física incompleta.' })
      return z.NEVER
    }
    const normalized: string[] = []
    for (const [index, validator] of validators.entries()) {
      const parsed = validator.safeParse(key.parts[index])
      if (!parsed.success) {
        ctx.addIssue({
          code: 'custom',
          message: 'Parte da chave física inválida.',
          path: ['parts', index],
        })
        return z.NEVER
      }
      normalized.push(parsed.data)
    }
    return { source: key.source, parts: Object.freeze(normalized) }
  })
  .readonly()
export type PensaHistoryKey = z.infer<typeof PensaHistoryKeySchema>

export function comparePensaHistoryKeys(left: PensaHistoryKey, right: PensaHistoryKey) {
  if (left.source !== right.source) return left.source < right.source ? -1 : 1
  for (let index = 0; index < Math.max(left.parts.length, right.parts.length); index++) {
    const a = left.parts[index],
      b = right.parts[index]
    if (a !== b) return a === undefined || (b !== undefined && a < b) ? -1 : 1
  }
  return 0
}
/** Only a physical locator. UUID/audience/financial account never chooses a namespace. */
export function pensaHistoryKeyText(input: PensaHistoryKey) {
  return canonicalJson(PensaHistoryKeySchema.parse(input))
}
export const PensaHistoryItemSchema = z
  .strictObject({
    key: PensaHistoryKeySchema,
    projectId: IdentityUuidSchema.nullable(),
    projectPresent: z.boolean().nullable(),
    relation: z.enum(['project', 'shared_unresolved', 'financial_reference', 'cleanup_reference']),
    /** PostgreSQL to_jsonb(row)::text, including every column and six timestamp digits. */
    rowSha256: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    const source = value.key.source,
      expected = ['reservations', 'daily', 'providerUsage'].includes(source)
        ? 'financial_reference'
        : source === 'cleanup'
          ? 'cleanup_reference'
          : source === 'narrations' && value.projectId === null
            ? 'shared_unresolved'
            : 'project'
    if (
      value.relation !== expected ||
      (value.projectId === null) !== (value.projectPresent === null) ||
      (value.relation === 'project' && value.projectId === null) ||
      (['daily', 'providerUsage', 'cleanup'].includes(source) && value.projectId !== null) ||
      (['projects', 'members', 'roles'].includes(source) &&
        value.projectId !== value.key.parts[0]) ||
      (source === 'projects' && value.projectPresent !== true)
    )
      ctx.addIssue({ code: 'custom', message: 'Relação física incompatível com o registro.' })
  })
  .readonly()
export type PensaHistoryItem = z.infer<typeof PensaHistoryItemSchema>

export const CapturePensaHistorySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    after: PensaHistoryKeySchema.nullable(),
    limit: z.number().int().min(1).max(200),
  })
  .readonly()
export type CapturePensaHistory = z.infer<typeof CapturePensaHistorySchema>

/** Seal for a bounded observed page; this is neither a complete capture nor a classification. */
export function pensaHistoryPageHash(input: readonly PensaHistoryItem[]) {
  const items = z.array(PensaHistoryItemSchema).max(200).parse(input)
  for (let index = 1; index < items.length; index++) {
    const previous = items[index - 1],
      current = items[index]
    if (!previous || !current || comparePensaHistoryKeys(previous.key, current.key) >= 0)
      throw new Error('Página de histórico fora de ordem ou repetida.')
  }
  return sha256Hex(canonicalJson({ version: 'pensa_history_page_v1', items }))
}

export const PensaHistorySourceStateSchema = z
  .strictObject({
    mode: z.enum(['legacy', 'frozen', 'canonical']),
    version: z.number().int().min(0).max(2_147_483_647),
    operationId: IdentityUuidSchema.nullable(),
  })
  .superRefine((state, ctx) => {
    if (
      (state.mode === 'legacy' && (state.version !== 0 || state.operationId !== null)) ||
      (state.mode !== 'legacy' && (state.version < 1 || state.operationId === null)) ||
      (state.mode === 'canonical' && state.version < 2)
    )
      ctx.addIssue({ code: 'custom', message: 'Estado Pensa sem operação correspondente.' })
  })
  .readonly()
export type PensaHistorySourceState = z.infer<typeof PensaHistorySourceStateSchema>
/** Private operator audit; source request is hashed, never a durable session capability. */
export const PensaHistoryAuditSchema = z
  .strictObject({
    actorId: IdentityUuidSchema,
    role: z.enum(['admin', 'superadmin']),
    userVersion: z.number().int().min(0).max(2_147_483_647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    sourceRequestSha256: Sha256Schema,
  })
  .superRefine((audit, ctx) => {
    const duration = Date.parse(audit.validUntil) - Date.parse(audit.checkedAt)
    if (duration <= 0 || duration > 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela administrativa inválida.' })
  })
  .readonly()
export type PensaHistoryAudit = z.infer<typeof PensaHistoryAuditSchema>

export const PensaHistoryPlanSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    capturedBy: IdentityUuidSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
    command: CapturePensaHistorySchema,
    requestSha256: Sha256Schema,
    source: PensaHistorySourceStateSchema,
    pageSha256: Sha256Schema,
    items: z.array(PensaHistoryItemSchema).max(200).readonly(),
    nextCursor: PensaHistoryKeySchema.nullable(),
  })
  .superRefine((plan, ctx) => {
    if (
      plan.id !== plan.command.id ||
      plan.items.length > plan.command.limit ||
      (plan.nextCursor &&
        (plan.items.length !== plan.command.limit ||
          pensaHistoryKeyText(plan.nextCursor) !==
            pensaHistoryKeyText(plan.items.at(-1)?.key ?? plan.nextCursor)))
    )
      ctx.addIssue({ code: 'custom', message: 'Captura Pensa não corresponde ao pedido.' })
    let ordered = true
    for (const [index, item] of plan.items.entries()) {
      const previous = index === 0 ? plan.command.after : plan.items[index - 1]?.key
      if (previous && comparePensaHistoryKeys(previous, item.key) >= 0) {
        ordered = false
        ctx.addIssue({ code: 'custom', message: 'Captura Pensa repetida ou fora de ordem.' })
      }
    }
    if (ordered && plan.pageSha256 !== pensaHistoryPageHash(plan.items))
      ctx.addIssue({ code: 'custom', message: 'Selo da página Pensa divergente.' })
  })
  .readonly()
export type PensaHistoryPlan = z.infer<typeof PensaHistoryPlanSchema>
export const PensaHistoryPlanRecordSchema = z
  .strictObject({
    version: z.literal('pensa_history_plan_v1'),
    plan: PensaHistoryPlanSchema,
    audit: PensaHistoryAuditSchema,
  })
  .superRefine((value, ctx) => {
    if (value.audit.actorId !== value.plan.capturedBy)
      ctx.addIssue({ code: 'custom', message: 'Operador da captura divergente.' })
  })
  .readonly()
export type PensaHistoryPlanRecord = z.infer<typeof PensaHistoryPlanRecordSchema>

/** Explicit semantic reference; backend still must enumerate and match ALL slots of the V1 row. */
export const PensaHistoryReferenceSelectionSchema = z
  .strictObject({
    slot: z.string().min(1).max(1024),
    physicalId: IdentityUuidSchema,
    subject: PensaSubjectSnapshotSchema,
  })
  .superRefine((reference, ctx) => {
    const identity = reference.subject.identity,
      selected = identity.kind === 'adult_account' ? identity.accountId : identity.profileId
    if (selected !== reference.physicalId)
      ctx.addIssue({ code: 'custom', message: 'Referência física de outra pessoa.' })
  })
  .readonly()
export const ClassifyPensaHistorySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    planId: IdentityUuidSchema,
    key: PensaHistoryKeySchema,
    expectedRowSha256: Sha256Schema,
    expectedIdentitySha256: Sha256Schema,
    expectedHeadId: IdentityUuidSchema.nullable(),
    decision: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('assign_references'),
        references: z.array(PensaHistoryReferenceSelectionSchema).min(1).max(200).readonly(),
        review: z
          .strictObject({
            kind: z.literal('operator_attestation'),
            reference: z.string().trim().min(1).max(200),
            sha256: Sha256Schema,
          })
          .readonly(),
      }),
      z.strictObject({
        kind: z.literal('retain_review'),
        reason: z.enum([
          'insufficient_provenance',
          'conflicting_namespace',
          'orphan',
          'missing_current_identity',
          'shared_scope_unproven',
          'unsupported_payload',
          'financial_reference',
        ]),
      }),
    ]),
  })
  .superRefine((command, ctx) => {
    if (command.decision.kind !== 'assign_references') return
    if (['cleanup', 'reservations', 'daily', 'providerUsage'].includes(command.key.source))
      ctx.addIssue({
        code: 'custom',
        message: 'Esta dependência não atribui proprietário aprendiz.',
      })
    const slots = command.decision.references.map((reference) => reference.slot)
    if (new Set(slots).size !== slots.length)
      ctx.addIssue({ code: 'custom', message: 'Referência semântica repetida.' })
  })
  .readonly()
export type ClassifyPensaHistory = z.infer<typeof ClassifyPensaHistorySchema>

export const FreezePensaHistorySourceSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    action: z.literal('freeze'),
    expectedVersion: z.literal(0),
  })
  .readonly()
export type FreezePensaHistorySource = z.infer<typeof FreezePensaHistorySourceSchema>

/** Stored facts corroborate the explicit choice; they do not make the old audit a current grant. */
export const PensaHistoryDecisionRecordSchema = z
  .strictObject({
    version: z.literal('pensa_history_decision_v1'),
    command: ClassifyPensaHistorySchema,
    audit: PensaHistoryAuditSchema,
    facts: z.array(HistoryIdentityRecordSchema).min(1).max(200).readonly(),
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((record, ctx) => {
    if (
      new Set(record.facts.map((fact) => fact.id)).size !== record.facts.length ||
      record.command.expectedIdentitySha256 !==
        sha256Hex(canonicalHistoryIdentityRecords(record.facts))
    )
      ctx.addIssue({ code: 'custom', message: 'Fatos de identidade divergentes.' })
    if (record.command.decision.kind !== 'assign_references') return
    for (const reference of record.command.decision.references) {
      const identity = reference.subject.identity,
        fact = record.facts.find((value) => value.id === reference.physicalId)
      const valid =
        identity.kind === 'adult_account'
          ? fact?.account?.id === identity.accountId &&
            fact.account.status === 'active' &&
            !fact.account.removalMarked &&
            fact.account.createdAt === reference.subject.generationCreatedAt
          : fact?.profile?.id === identity.profileId &&
            fact.profile.status === 'active' &&
            fact.profile.recordCreatorAccountId === identity.creatorAccountSnapshotId &&
            fact.profile.createdAt === reference.subject.generationCreatedAt &&
            (!fact.creation || fact.creation.creatorAccountId === identity.creatorAccountSnapshotId)
      if (!valid)
        ctx.addIssue({ code: 'custom', message: 'Escolha explícita incompatível com os fatos.' })
    }
  })
  .readonly()
export type PensaHistoryDecisionRecord = z.infer<typeof PensaHistoryDecisionRecordSchema>
export const PensaHistorySourceOperationRecordSchema = z
  .strictObject({
    version: z.literal('pensa_history_source_operation_v1'),
    command: FreezePensaHistorySourceSchema,
    audit: PensaHistoryAuditSchema,
    before: PensaHistorySourceStateSchema,
    after: PensaHistorySourceStateSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((record, ctx) => {
    if (
      record.before.mode !== 'legacy' ||
      record.before.version !== record.command.expectedVersion ||
      record.after.mode !== 'frozen' ||
      record.after.version !== 1 ||
      record.after.operationId !== record.command.id
    )
      ctx.addIssue({ code: 'custom', message: 'Transição de pausa Pensa divergente.' })
  })
  .readonly()
export type PensaHistorySourceOperationRecord = z.infer<
  typeof PensaHistorySourceOperationRecordSchema
>
