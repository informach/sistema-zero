import { createHash } from 'node:crypto'
import { FinancialSourceReferenceSchema } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { DomainError } from '../shared/errors'
import { ENTITLEMENT_ACCESS_INTERVAL_LIMIT } from './entitlement-access-definition'
import { MURAL_GIFT_ACCESS } from './mural-visitor'

const digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const version = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)
const instant = z.iso
  .datetime({ offset: true })
  .max(40)
  .refine((value) => {
    const date = new Date(value),
      year = date.getUTCFullYear()
    return Number.isFinite(date.getTime()) && year >= 100 && year <= 9999
  })
  .transform((value) => new Date(value).toISOString())

const legacyNormalizer = Object.freeze({
  id: 'members.entitlement-access',
  version: 1,
  hash: digest([
    'members.entitlement-access-normalizer',
    1,
    'separate-cash-license-manual',
    'original-grace-before-cuts',
    'disjoint-indexed-periods',
    'current-financial-and-admin-heads',
    'known-zero-without-course-policy',
  ]),
})
export const ENTITLEMENT_ACCESS_NORMALIZER = Object.freeze({
  id: 'members.entitlement-access',
  version: 2,
  hash: digest([
    'members.entitlement-access-normalizer',
    2,
    'separate-cash-license-manual',
    'original-grace-before-cuts',
    'disjoint-indexed-periods',
    'current-financial-and-admin-heads',
    'known-zero-without-course-policy',
    'derived-mural-visitor-parent-source',
  ]),
})
export const EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH = digest([])
export const ENTITLEMENT_ACCESS_PROPOSAL_MAX_BYTES = 8192

const dependency = z.strictObject({
  kind: z.enum(['payments', 'admin', 'course-policy', 'normalizer']),
  id: z.string().min(1).max(200),
  version: version.nullable(),
  hash,
})
const watermark = dependency.extend({ hash: hash.nullable() })
const definition = z
  .strictObject({
    hash,
    status: z.enum(['resolved', 'review']),
    intervalCount: z.number().int().min(0).max(ENTITLEMENT_ACCESS_INTERVAL_LIMIT),
  })
  .refine((value) => value.status !== 'review' || value.intervalCount === 0)

function proposalSchema(allowHistorical: boolean) {
  return z
    .strictObject({
      binding: z.strictObject({
        entitlementId: IdentityUuidSchema,
        accountId: IdentityUuidSchema,
        productId: IdentityUuidSchema,
        source: FinancialSourceReferenceSchema.shape.source,
        snapshotHash: hash,
        contractHash: hash,
        derivation: z
          .strictObject({
            version: z.literal(1),
            kind: z.literal('mural-visitor'),
            audience: z.enum(['kids', 'adult']),
            parentSource: FinancialSourceReferenceSchema.shape.source,
            anchorEntitlementId: IdentityUuidSchema,
            anchorSnapshotHash: hash,
          })
          .optional(),
      }),
      financial: z.strictObject({ reference: FinancialSourceReferenceSchema, inputHash: hash }),
      licensed: definition,
      manual: definition.nullable(),
      dependencies: z.array(dependency).length(4),
    })
    .superRefine((proposal, ctx) => {
      const binding = proposal.binding,
        reference = proposal.financial.reference,
        expected = new Map<string, string>([
          ['payments', `${reference.source.kind}:${reference.source.id}`],
          ['admin', binding.entitlementId],
          ['course-policy', binding.entitlementId],
          ['normalizer', ENTITLEMENT_ACCESS_NORMALIZER.id],
        ]),
        seen = new Set<string>()
      let invalid =
        reference.source.kind !== binding.source.kind || reference.source.id !== binding.source.id
      const derived = binding.derivation
      if (derived) {
        invalid =
          binding.source.kind !== 'payment' ||
          binding.productId !== MURAL_GIFT_ACCESS[derived.audience].visitorProductId ||
          reference.source.kind !== derived.parentSource.kind ||
          reference.source.id !== derived.parentSource.id ||
          derived.anchorEntitlementId === binding.entitlementId ||
          (reference.source.kind === 'payment' && reference.source.id !== binding.source.id) ||
          (reference.source.kind === 'subscription' && derived.audience !== 'kids')
      }
      for (const item of proposal.dependencies) {
        if (seen.has(item.kind) || item.id !== expected.get(item.kind)) invalid = true
        seen.add(item.kind)
        if (
          item.kind === 'payments' &&
          (item.version !== reference.sourceVersion || item.hash !== proposal.financial.inputHash)
        )
          invalid = true
        if (
          item.kind === 'normalizer' &&
          !(
            (item.version === ENTITLEMENT_ACCESS_NORMALIZER.version &&
              item.hash === ENTITLEMENT_ACCESS_NORMALIZER.hash) ||
            (allowHistorical &&
              !derived &&
              item.version === legacyNormalizer.version &&
              item.hash === legacyNormalizer.hash)
          )
        )
          invalid = true
        if (item.kind === 'admin') {
          if (
            item.version === 0 &&
            (item.hash !== EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH || proposal.manual !== null)
          )
            invalid = true
          if (
            item.version === null &&
            (proposal.licensed.status !== 'review' || proposal.manual?.status !== 'review')
          )
            invalid = true
        }
        if (
          item.kind === 'course-policy' &&
          item.version === null &&
          proposal.licensed.status !== 'review' &&
          proposal.licensed.intervalCount > 0
        )
          invalid = true
      }
      if (invalid)
        ctx.addIssue({
          code: 'custom',
          message: 'As dependências não correspondem à autoridade do acesso.',
        })
      if (
        new TextEncoder().encode(canonicalJson(proposal)).byteLength >
        ENTITLEMENT_ACCESS_PROPOSAL_MAX_BYTES
      )
        ctx.addIssue({ code: 'custom', message: 'A proposta de acesso excede o limite.' })
    })
}
export const EntitlementAccessProposalSchema = proposalSchema(false)

export const EntitlementAccessSnapshotSchema = z.strictObject({
  version: z.literal(1),
  revision: version.refine((value) => value > 0),
  eventId: IdentityUuidSchema,
  recordedAt: instant,
  proposal: proposalSchema(true),
  bindingHash: hash,
  dependencyHash: hash,
  contentHash: hash,
  snapshotHash: hash,
  watermarks: z.array(watermark).length(4),
})
export type EntitlementAccessProposal = z.infer<typeof EntitlementAccessProposalSchema>
type ReadonlyState<T> = T extends object ? { readonly [K in keyof T]: ReadonlyState<T[K]> } : T
export type EntitlementAccessSnapshot = ReadonlyState<
  z.infer<typeof EntitlementAccessSnapshotSchema>
>

function freezeState<T>(value: T): ReadonlyState<T> {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeState(child)
    Object.freeze(value)
  }
  return value as ReadonlyState<T>
}

export class EntitlementAccessConflictError extends DomainError {
  readonly code = 'ENTITLEMENT_ACCESS_CONFLICT'
  constructor() {
    super('A projeção não corresponde ao acesso original registrado.')
  }
}

const ordered = (items: readonly z.infer<typeof dependency>[]) =>
  [...items].sort((a, b) => a.kind.localeCompare(b.kind))

export function assertEntitlementAccessSnapshot(raw: unknown): EntitlementAccessSnapshot {
  const parsed = EntitlementAccessSnapshotSchema.safeParse(raw)
  if (!parsed.success) throw new EntitlementAccessConflictError()
  const snapshot = parsed.data,
    proposal = snapshot.proposal,
    { snapshotHash, ...body } = snapshot
  if (
    digest(proposal.binding) !== snapshot.bindingHash ||
    digest(proposal.dependencies) !== snapshot.dependencyHash ||
    digest(proposal) !== snapshot.contentHash ||
    canonicalJson(proposal.dependencies) !== canonicalJson(ordered(proposal.dependencies)) ||
    digest(['members.entitlement-access-snapshot', 1, body]) !== snapshotHash
  )
    throw new EntitlementAccessConflictError()
  for (const [index, item] of proposal.dependencies.entries()) {
    const mark = snapshot.watermarks[index]
    if (
      !mark ||
      mark.kind !== item.kind ||
      mark.id !== item.id ||
      (item.version !== null && (mark.version !== item.version || mark.hash !== item.hash)) ||
      (mark.version === null) !== (mark.hash === null)
    )
      throw new EntitlementAccessConflictError()
  }
  return freezeState(snapshot)
}

/** Storage integrity only. The owning transaction must supply the real financial/admin/policy proof. */
export function prepareEntitlementAccessSnapshot(
  raw: unknown,
  previous: EntitlementAccessSnapshot | null,
  eventId: string,
  recordedAt: string,
): { outcome: 'changed' | 'unchanged'; snapshot: EntitlementAccessSnapshot } {
  const parsed = EntitlementAccessProposalSchema.safeParse(raw)
  const event = IdentityUuidSchema.safeParse(eventId),
    at = instant.safeParse(recordedAt)
  if (!parsed.success || !event.success || !at.success) throw new EntitlementAccessConflictError()
  const proposal = parsed.data
  proposal.dependencies = ordered(proposal.dependencies)
  previous = previous === null ? null : assertEntitlementAccessSnapshot(previous)
  const bindingHash = digest(proposal.binding),
    dependencyHash = digest(proposal.dependencies),
    contentHash = digest(proposal)
  if (
    previous &&
    (bindingHash !== previous.bindingHash ||
      Date.parse(at.data) < Date.parse(previous.recordedAt) ||
      proposal.financial.reference.consumerId !==
        previous.proposal.financial.reference.consumerId ||
      (proposal.financial.reference.sourceVersion ===
        previous.proposal.financial.reference.sourceVersion &&
        canonicalJson(proposal.financial) !== canonicalJson(previous.proposal.financial)))
  )
    throw new EntitlementAccessConflictError()
  const watermarks = proposal.dependencies.map((item, index) => {
    const prior = previous?.watermarks[index]
    if (prior && (prior.kind !== item.kind || prior.id !== item.id))
      throw new EntitlementAccessConflictError()
    if (item.version === null)
      return { ...item, version: prior?.version ?? null, hash: prior?.hash ?? null }
    if (
      prior?.version !== null &&
      prior?.version !== undefined &&
      (item.version < prior.version || (item.version === prior.version && item.hash !== prior.hash))
    )
      throw new EntitlementAccessConflictError()
    return { ...item }
  })
  if (previous?.dependencyHash === dependencyHash) {
    if (previous.contentHash !== contentHash) throw new EntitlementAccessConflictError()
    return { outcome: 'unchanged', snapshot: previous }
  }
  if (previous?.eventId === event.data) throw new EntitlementAccessConflictError()
  const body = {
    version: 1,
    revision: (previous?.revision ?? 0) + 1,
    eventId: event.data,
    recordedAt: at.data,
    proposal,
    bindingHash,
    dependencyHash,
    contentHash,
    watermarks,
  }
  const snapshot = EntitlementAccessSnapshotSchema.safeParse({
    ...body,
    snapshotHash: digest(['members.entitlement-access-snapshot', 1, body]),
  })
  if (!snapshot.success) throw new EntitlementAccessConflictError()
  return { outcome: 'changed', snapshot: assertEntitlementAccessSnapshot(snapshot.data) }
}
