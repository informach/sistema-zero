import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HistoryIdentityRecord,
  HistoryIdentityRecordSchema,
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { canonicalJson } from '../shared/stable-json'
import { CREATION_TOOLS } from './creation'

export const CREATION_HISTORY_SOURCES = [
  'creations',
  'inventoryFloors',
  'studioHeads',
  'studioObjects',
  'pintaUnits',
  'pintaObjects',
] as const
const count = () => z.number().int().min(0).max(2_147_483_647)
const sourceRef = z
  .string()
  .refine(
    (value) =>
      [...value].length <= 64 &&
      !value.includes('\0') &&
      new TextDecoder().decode(new TextEncoder().encode(value)) === value,
    'Referência física inválida.',
  )

/** Chave física histórica. Só UUID de identidade/unidade é normalizado; itemId é opaco. */
export const CreationHistoryKeySchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    physicalAudience: z.enum(['adult', 'kids']),
    scope: z.enum(['item', 'inventory', 'causal_unit']),
    tool: z.enum(CREATION_TOOLS),
    scopeRef: sourceRef,
  })
  .superRefine((key, ctx) => {
    if (
      (key.scope === 'inventory' && key.scopeRef !== '') ||
      (key.scope === 'item' && key.scopeRef === '') ||
      (key.scope === 'causal_unit' &&
        (key.tool !== 'pinta' || !IdentityUuidSchema.safeParse(key.scopeRef).success))
    )
      ctx.addIssue({ code: 'custom', message: 'Escopo físico incompatível com a referência.' })
  })
  .transform((key) => {
    const unit = key.scope === 'causal_unit' ? IdentityUuidSchema.safeParse(key.scopeRef) : null
    return unit?.success ? { ...key, scopeRef: unit.data } : key
  })
  .readonly()
export type CreationHistoryKey = z.infer<typeof CreationHistoryKeySchema>

export const CreationHistorySummarySchema = z
  .strictObject({
    key: CreationHistoryKeySchema,
    counts: z
      .strictObject({
        creations: count(),
        inventoryFloors: count(),
        studioHeads: count(),
        studioObjects: count(),
        pintaUnits: count(),
        pintaObjects: count(),
      })
      .readonly(),
    origins: z.array(IdentityUuidSchema).max(64).readonly(),
    originCount: count(),
    sourceHash: Sha256Schema,
  })
  .superRefine((row, ctx) => {
    if (Object.values(row.counts).every((value) => value === 0))
      ctx.addIssue({ code: 'custom', message: 'Uma chave capturada precisa de fatos reais.' })
    if (
      row.origins.length !== Math.min(row.originCount, 64) ||
      new Set(row.origins).size !== row.origins.length
    )
      ctx.addIssue({ code: 'custom', message: 'Origens incompletas ou repetidas.' })
  })
  .readonly()
export type CreationHistorySummary = z.infer<typeof CreationHistorySummarySchema>

export const CaptureCreationHistorySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    after: CreationHistoryKeySchema.nullable(),
    limit: z.number().int().min(1).max(200),
  })
  .readonly()
export type CaptureCreationHistory = z.infer<typeof CaptureCreationHistorySchema>

export const CreationSourceStateSchema = z
  .strictObject({
    mode: z.enum(['legacy', 'frozen', 'canonical']),
    version: count(),
    operationId: IdentityUuidSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.mode === 'legacy' && (value.version !== 0 || value.operationId !== null)) ||
      (value.mode !== 'legacy' && (value.version < 1 || value.operationId === null)) ||
      (value.mode === 'canonical' && value.version < 2)
    )
      ctx.addIssue({ code: 'custom', message: 'Estado da fonte sem operação correspondente.' })
  })
  .readonly()
export type CreationSourceState = z.infer<typeof CreationSourceStateSchema>

export const CreationHistoryPlanSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    capturedBy: IdentityUuidSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
    command: CaptureCreationHistorySchema,
    requestHash: Sha256Schema,
    sourceHash: Sha256Schema,
    source: CreationSourceStateSchema,
    items: z.array(CreationHistorySummarySchema).max(200).readonly(),
    nextCursor: CreationHistoryKeySchema.nullable(),
  })
  .superRefine((plan, ctx) => {
    if (
      plan.id !== plan.command.id ||
      plan.items.length > plan.command.limit ||
      (plan.nextCursor !== null && !plan.items.length)
    )
      ctx.addIssue({ code: 'custom', message: 'Plano não corresponde à captura.' })
    for (let i = 0; i < plan.items.length; i++) {
      const item = plan.items[i]
      if (!item) continue
      const previous = plan.items[i - 1]?.key ?? plan.command.after
      if (previous && compareCreationHistoryKeys(previous, item.key) >= 0)
        ctx.addIssue({ code: 'custom', message: 'Coorte fora da ordem física ou repetida.' })
    }
    const last = plan.items.at(-1)
    if (
      plan.nextCursor &&
      (!last || creationHistoryKeyText(plan.nextCursor) !== creationHistoryKeyText(last.key))
    )
      ctx.addIssue({ code: 'custom', message: 'Cursor não corresponde à última chave entregue.' })
  })
  .readonly()
export type CreationHistoryPlan = z.infer<typeof CreationHistoryPlanSchema>

/** A decisão registra revisão humana; o servidor ainda confere fatos, origem, captura e janela. */
export const ClassifyCreationHistorySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    planId: IdentityUuidSchema,
    key: CreationHistoryKeySchema,
    expectedSourceHash: Sha256Schema,
    expectedIdentityHash: Sha256Schema,
    expectedHeadId: IdentityUuidSchema.nullable(),
    decision: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('assign'),
        subject: LearningStorageIdentitySchema,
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
        ]),
      }),
    ]),
  })
  .superRefine((command, ctx) => {
    if (command.decision.kind !== 'assign') return
    const subject = command.decision.subject,
      id = subject.kind === 'adult_account' ? subject.accountId : subject.profileId
    if (id !== command.key.userId)
      ctx.addIssue({
        code: 'custom',
        message: 'Não se pode trocar o UUID físico pelo de outra pessoa.',
      })
  })
  .readonly()
export type ClassifyCreationHistory = z.infer<typeof ClassifyCreationHistorySchema>

export const FreezeCreationSourceSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    action: z.literal('freeze'),
    expectedVersion: z.literal(0),
  })
  .readonly()
export type FreezeCreationSource = z.infer<typeof FreezeCreationSourceSchema>

/** Auditoria privada: uma sessão antiga registrada aqui nunca é autoridade de um job. */
export interface CreationHistoryAudit {
  actorId: string
  actorSessionId: string
  userVersion: number
  role: 'admin' | 'superadmin'
  checkedAt: string
  validUntil: string
}
export interface CreationHistoryPlanRecord {
  version: 'creation-history-plan-v1'
  view: CreationHistoryPlan
  audit: CreationHistoryAudit
}
export interface CreationHistoryDecisionView {
  id: string
  planId: string
  key: CreationHistoryKey
  sourceHash: string
  identityHash: string
  state: 'assigned' | 'retained_review'
  subject: LearningStorageIdentity | null
  /** A decisão de namespace não promete bytes copiados, publicados ou restaurados. */
  recoveryState: 'not_verified' | 'not_applicable'
  createdAt: string
}
export interface CreationHistoryDecisionRecord {
  version: 'creation-history-decision-v1'
  command: ClassifyCreationHistory
  view: CreationHistoryDecisionView
  audit: CreationHistoryAudit
  identityFacts: HistoryIdentityRecord
  previousHeadId: string | null
}
export interface CreationSourceOperationRecord {
  version: 'creation-source-operation-v1'
  command: FreezeCreationSource
  audit: CreationHistoryAudit
  before: CreationSourceState
  after: CreationSourceState
  createdAt: string
}
export interface CreationSourceOperationView {
  id: string
  performedBy: string
  before: CreationSourceState
  after: CreationSourceState
  createdAt: string
}
export interface CreationHistoryPreview {
  planId: string
  source: CreationSourceState
  /** Fatos mínimos Auth separados; presença/ausência nunca escolhem o namespace. */
  items: readonly {
    captured: CreationHistorySummary
    currentState: 'unchanged' | 'changed' | 'missing'
    identityFacts: HistoryIdentityRecord
    identityHash: string
    head: CreationHistoryDecisionView | null
  }[]
}
export function creationSourceOperationView(
  record: CreationSourceOperationRecord,
): CreationSourceOperationView {
  return {
    id: record.command.id,
    performedBy: record.audit.actorId,
    before: record.before,
    after: record.after,
    createdAt: record.createdAt,
  }
}

export const CreationHistoryAuditSchema = z
  .strictObject({
    actorId: IdentityUuidSchema,
    actorSessionId: IdentityUuidSchema,
    userVersion: count(),
    role: z.enum(['admin', 'superadmin']),
    checkedAt: z.iso.datetime(),
    validUntil: z.iso.datetime(),
  })
  .superRefine((value, ctx) => {
    const duration = Date.parse(value.validUntil) - Date.parse(value.checkedAt)
    if (duration <= 0 || duration > 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela administrativa inválida no recibo.' })
  })
  .readonly()
export const CreationHistoryPlanRecordSchema = z
  .strictObject({
    version: z.literal('creation-history-plan-v1'),
    view: CreationHistoryPlanSchema,
    audit: CreationHistoryAuditSchema,
  })
  .superRefine((value, ctx) => {
    if (value.view.capturedBy !== value.audit.actorId)
      ctx.addIssue({ code: 'custom', message: 'Operador do plano divergente.' })
  })
  .readonly()
export const CreationHistoryDecisionViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    planId: IdentityUuidSchema,
    key: CreationHistoryKeySchema,
    sourceHash: Sha256Schema,
    identityHash: Sha256Schema,
    state: z.enum(['assigned', 'retained_review']),
    subject: LearningStorageIdentitySchema.nullable(),
    recoveryState: z.enum(['not_verified', 'not_applicable']),
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((value, ctx) => {
    if (
      (value.state === 'assigned' && (!value.subject || value.recoveryState !== 'not_verified')) ||
      (value.state === 'retained_review' &&
        (value.subject !== null || value.recoveryState !== 'not_applicable'))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Classificação de metadados não corresponde ao recibo.',
      })
  })
  .readonly()
export const CreationHistoryDecisionRecordSchema = z
  .strictObject({
    version: z.literal('creation-history-decision-v1'),
    command: ClassifyCreationHistorySchema,
    view: CreationHistoryDecisionViewSchema,
    audit: CreationHistoryAuditSchema,
    identityFacts: HistoryIdentityRecordSchema,
    previousHeadId: IdentityUuidSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    const { view, command } = value
    if (
      view.id !== command.id ||
      view.planId !== command.planId ||
      creationHistoryKeyText(view.key) !== creationHistoryKeyText(command.key) ||
      view.sourceHash !== command.expectedSourceHash ||
      view.identityHash !== command.expectedIdentityHash ||
      value.identityFacts.id !== command.key.userId ||
      value.previousHeadId !== command.expectedHeadId
    )
      ctx.addIssue({ code: 'custom', message: 'Recibo de decisão não correlacionado.' })
    if (command.decision.kind === 'assign') {
      if (
        view.state !== 'assigned' ||
        JSON.stringify(view.subject) !== JSON.stringify(command.decision.subject)
      )
        ctx.addIssue({ code: 'custom', message: 'Sujeito da decisão divergente.' })
    } else if (view.state !== 'retained_review')
      ctx.addIssue({ code: 'custom', message: 'Retenção não corresponde ao comando.' })
  })
  .readonly()
export const CreationSourceOperationRecordSchema = z
  .strictObject({
    version: z.literal('creation-source-operation-v1'),
    command: FreezeCreationSourceSchema,
    audit: CreationHistoryAuditSchema,
    before: CreationSourceStateSchema,
    after: CreationSourceStateSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((value, ctx) => {
    if (
      value.before.mode !== 'legacy' ||
      value.before.version !== value.command.expectedVersion ||
      value.after.mode !== 'frozen' ||
      value.after.version !== 1 ||
      value.after.operationId !== value.command.id
    )
      ctx.addIssue({ code: 'custom', message: 'Pausa não corresponde à operação.' })
  })
  .readonly()

export class CreationHistoryConflictError extends DomainError {
  readonly code = 'CREATION_HISTORY_CONFLICT'
  constructor() {
    super('A captura ou decisão mudou. Confira o estado canônico antes de tentar novamente.')
  }
}
export class CreationHistoryUnavailableError extends DomainError {
  readonly code = 'CREATION_HISTORY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir este histórico agora. Tente novamente.')
  }
}
export class CreationSourceFrozenError extends DomainError {
  readonly code = 'CREATION_SOURCE_FROZEN'
  constructor() {
    super('O armazenamento antigo está pausado para regularização.')
  }
}

export function creationHistoryKeyText(input: unknown) {
  return JSON.stringify(CreationHistoryKeySchema.parse(input))
}
export function creationHistorySummaryHash(input: unknown) {
  return creationHistoryValueHash('summary', CreationHistorySummarySchema.parse(input))
}
/** Em leitura de ledger, aplicar ao JSON bruto ANTES de qualquer parse/trim/normalização. */
export function creationHistoryValueHash(
  purpose:
    | 'summary'
    | 'cohort'
    | 'plan_record'
    | 'decision_record'
    | 'source_operation_record'
    | 'request',
  value: unknown,
) {
  return sha256Hex(canonicalJson({ version: 'creation-history-hash-v1', purpose, value }))
}
/** Mesma ordem UTF8/C do PostgreSQL, inclusive itemId histórico fora de ASCII. */
export function compareCreationHistoryKeys(left: CreationHistoryKey, right: CreationHistoryKey) {
  const a = [left.userId, left.physicalAudience, left.tool, left.scope, left.scopeRef],
    b = [right.userId, right.physicalAudience, right.tool, right.scope, right.scopeRef]
  for (let column = 0; column < a.length; column++) {
    const aa = new TextEncoder().encode(a[column]),
      bb = new TextEncoder().encode(b[column])
    for (let index = 0; index < Math.max(aa.length, bb.length); index++) {
      const x = aa[index],
        y = bb[index]
      if (x === undefined) return -1
      if (y === undefined) return 1
      if (x !== y) return x < y ? -1 : 1
    }
  }
  return 0
}
