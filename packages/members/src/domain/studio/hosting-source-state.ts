import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  HostingSourceChangeSchema,
  HostingSourceSchema,
  hostingSourceIntervalId,
  RightsIntervalSchema,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import { DomainError } from '../shared/errors'

export const MAX_HOSTING_SOURCE_SNAPSHOT_BYTES = 2 * 1024 * 1024
export const MAX_CURRENT_HOSTING_SOURCES = 4096
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const instant = RightsIntervalSchema.shape.startsAt
const dependencyKey = z.strictObject({
  kind: z.enum(['normalizer', 'payments', 'admin', 'benefits', 'manual', 'institution']),
  id: HostingSourceSchema.shape.id,
})
const dependency = dependencyKey
  .extend({ version: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(), hash })
  .refine((value) => value.version !== 0 || value.kind === 'admin' || value.kind === 'benefits')
const watermark = dependencyKey
  .extend({
    version: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(),
    hash: hash.nullable(),
  })
  .refine((value) => (value.version === null) === (value.hash === null))
const authority = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('entitlement'),
    entitlementId: IdentityUuidSchema,
    ownerId: IdentityUuidSchema,
    productId: IdentityUuidSchema,
    origin: z.strictObject({
      kind: z.enum(['payment', 'subscription', 'manual']),
      id: z
        .string()
        .min(1)
        .max(4096)
        .refine((value) => !value.includes('\u0000') && !/\p{Cs}/u.test(value)),
    }),
    snapshotHash: hash,
  }),
  z.strictObject({
    kind: z.literal('institution-license'),
    allocationId: IdentityUuidSchema,
    institutionId: IdentityUuidSchema,
    licenseId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
  }),
])
export const HostingSourceDefinitionSchema = z
  .strictObject({
    version: z.literal(1),
    accountId: IdentityUuidSchema,
    source: HostingSourceSchema,
    beneficiary: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('account') }),
      z.strictObject({ kind: z.literal('profile'), profileId: IdentityUuidSchema }),
    ]),
    authority,
    dependencyKeys: z.array(dependencyKey).min(1).max(512),
  })
  .superRefine((value, ctx) => {
    const actual = value.authority
    let required: z.infer<typeof dependencyKey>[]
    if (actual.kind === 'institution-license') {
      if (
        value.source.kind !== 'institution-license' ||
        value.source.id !== actual.allocationId ||
        value.beneficiary.kind !== 'profile' ||
        value.beneficiary.profileId !== actual.profileId
      )
        ctx.addIssue({
          code: 'custom',
          message: 'A concessão institucional precisa manter sua alocação e seu perfil reais.',
        })
      required = [
        { kind: 'institution', id: actual.allocationId },
        { kind: 'benefits', id: actual.allocationId },
      ]
    } else {
      if (
        (value.beneficiary.kind === 'account' && actual.ownerId !== value.accountId) ||
        (value.beneficiary.kind === 'profile' &&
          actual.ownerId !== value.accountId &&
          actual.ownerId !== value.beneficiary.profileId)
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Uma matrícula de perfil não se transforma em uma licença da conta inteira.',
        })
      const admin =
        value.source.kind === 'manual' &&
        value.source.id === `entitlement-admin:${actual.entitlementId}`
      const manual =
        value.source.kind === 'manual' &&
        value.source.id === `entitlement-grant:${actual.entitlementId}` &&
        actual.origin.kind === 'manual'
      const originIdentity = IdentityUuidSchema.safeParse(actual.origin.id)
      const financial =
        ((value.source.kind === 'purchase' && actual.origin.kind === 'payment') ||
          (value.source.kind === 'subscription' && actual.origin.kind === 'subscription')) &&
        originIdentity.success &&
        actual.origin.id === originIdentity.data &&
        value.source.id === `${actual.origin.id}:entitlement:${actual.entitlementId}`
      if (!admin && !manual && !financial)
        ctx.addIssue({
          code: 'custom',
          message: 'A fonte precisa manter a matrícula e sua origem reais.',
        })
      required = [
        { kind: 'admin', id: actual.entitlementId },
        { kind: 'benefits', id: actual.entitlementId },
      ]
      if (financial) required.push({ kind: 'payments', id: actual.origin.id })
      if (manual) required.push({ kind: 'manual', id: actual.entitlementId })
    }
    required.push({ kind: 'normalizer', id: 'hosting' })
    const keys = value.dependencyKeys.map(key)
    if (new Set(keys).size !== keys.length || required.some((entry) => !keys.includes(key(entry))))
      ctx.addIssue({
        code: 'custom',
        message: 'A definição precisa declarar todas as autoridades sem duplicação.',
      })
  })

const window = z
  .strictObject({
    startsAt: instant,
    endsAt: RightsIntervalSchema.shape.endsAt,
    benefits: RightsIntervalSchema.shape.benefits,
  })
  .refine(
    (value) =>
      (value.endsAt === null || Date.parse(value.endsAt) > Date.parse(value.startsAt)) &&
      (value.benefits.singlePlayer || value.benefits.multiplayer),
  )
const resolution = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('resolved'),
    effectiveAt: instant,
    intervals: z.array(window).max(4096),
  }),
  z.strictObject({
    status: z.literal('review'),
    reason: z.enum([
      'financial-proof-unavailable',
      'financial-facts-unresolved',
      'administrative-intent-unresolved',
      'administrative-state-unexplained',
      'benefits-unresolved',
      'identity-unresolved',
      'license-unresolved',
      'unsupported-authority',
    ]),
  }),
])
export const HostingSourceProposalSchema = z.strictObject({
  definition: HostingSourceDefinitionSchema,
  dependencies: z.array(dependency).min(1).max(512),
  resolution,
})
export const HostingSourceSnapshotSchema = HostingSourceProposalSchema.extend({
  version: z.literal(1),
  sourceVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  eventId: IdentityUuidSchema,
  recordedAt: instant,
  watermarks: z.array(watermark).min(1).max(512),
  definitionHash: hash,
  dependencyHash: hash,
  contentHash: hash,
})
export type HostingSourceDefinition = z.infer<typeof HostingSourceDefinitionSchema>
export type HostingSourceProposal = z.infer<typeof HostingSourceProposalSchema>
export type HostingSourceSnapshot = z.infer<typeof HostingSourceSnapshotSchema>

export class HostingSourceConflictError extends DomainError {
  readonly code = 'HOSTING_SOURCE_CONFLICT'
  constructor() {
    super('A fonte de hospedagem não corresponde à autoridade registrada.')
  }
}
export class HostingSourceUnavailableError extends DomainError {
  readonly code = 'HOSTING_SOURCE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir as fontes de hospedagem desta publicação.')
  }
}

/** Storage integrity, not authentication. The owning application must resolve actual current authority. */
export function prepareHostingSourceSnapshot(
  rawProposal: unknown,
  previous: HostingSourceSnapshot | null,
  eventId: string,
  recordedAt: string,
): { outcome: 'changed' | 'unchanged'; snapshot: HostingSourceSnapshot } {
  const parsed = HostingSourceProposalSchema.safeParse(rawProposal)
  if (!parsed.success) throw new HostingSourceConflictError()
  previous = previous === null ? null : assertHostingSourceSnapshot(previous)
  const proposal = parsed.data
  if (proposal.resolution.status === 'resolved')
    proposal.resolution.intervals = canonicalWindows(proposal.resolution.intervals)
  proposal.definition.dependencyKeys.sort(compareKeys)
  proposal.dependencies.sort(compareKeys)
  const keys = proposal.definition.dependencyKeys.map(key)
  if (canonicalJson(keys) !== canonicalJson(proposal.dependencies.map(key)))
    throw new HostingSourceConflictError()
  const definitionHash = digest(proposal.definition),
    dependencyHash = digest(proposal.dependencies),
    contentHash = digest(proposal)
  if (
    previous &&
    (previous.definitionHash !== definitionHash ||
      previous.definition.accountId !== proposal.definition.accountId)
  )
    throw new HostingSourceConflictError()
  const watermarks = proposal.dependencies.map((entry, index) => {
    const prior = previous?.watermarks[index]
    if (prior && key(prior) !== key(entry)) throw new HostingSourceConflictError()
    if (entry.version === null) {
      if (proposal.resolution.status !== 'review') throw new HostingSourceConflictError()
      return {
        kind: entry.kind,
        id: entry.id,
        version: prior?.version ?? null,
        hash: prior?.hash ?? null,
      }
    }
    if (
      prior?.version !== null &&
      prior?.version !== undefined &&
      (entry.version < prior.version ||
        (entry.version === prior.version && entry.hash !== prior.hash))
    )
      throw new HostingSourceConflictError()
    return { ...entry }
  })
  if (previous?.dependencyHash === dependencyHash) {
    if (previous.contentHash !== contentHash) throw new HostingSourceConflictError()
    return { outcome: 'unchanged', snapshot: previous }
  }
  const parsedSnapshot = HostingSourceSnapshotSchema.safeParse({
    ...proposal,
    version: 1,
    sourceVersion: (previous?.sourceVersion ?? 0) + 1,
    eventId,
    recordedAt,
    watermarks,
    definitionHash,
    dependencyHash,
    contentHash,
  })
  if (!parsedSnapshot.success) throw new HostingSourceConflictError()
  const snapshot = parsedSnapshot.data
  if (previous && Date.parse(snapshot.recordedAt) < Date.parse(previous.recordedAt))
    throw new HostingSourceConflictError()
  assertHostingSourceSnapshot(snapshot)
  return { outcome: 'changed', snapshot }
}

/** Rechecks persisted bytes/shape, all derived hashes and the complete dependency vector. */
export function assertHostingSourceSnapshot(raw: unknown): HostingSourceSnapshot {
  const parsed = HostingSourceSnapshotSchema.safeParse(raw)
  if (!parsed.success) throw new HostingSourceConflictError()
  const snapshot = parsed.data
  const { definition, dependencies, resolution } = snapshot
  const keys = definition.dependencyKeys.map(key)
  if (
    canonicalJson(keys) !==
      canonicalJson([...definition.dependencyKeys].sort(compareKeys).map(key)) ||
    canonicalJson(keys) !== canonicalJson(dependencies.map(key)) ||
    canonicalJson(keys) !== canonicalJson(snapshot.watermarks.map(key)) ||
    digest(definition) !== snapshot.definitionHash ||
    digest(dependencies) !== snapshot.dependencyHash ||
    digest({ definition, dependencies, resolution }) !== snapshot.contentHash
  )
    throw new HostingSourceConflictError()
  for (const [index, entry] of dependencies.entries()) {
    const mark = snapshot.watermarks[index]
    if (
      !mark ||
      (entry.version === null && resolution.status !== 'review') ||
      (entry.version !== null && (entry.version !== mark.version || entry.hash !== mark.hash))
    )
      throw new HostingSourceConflictError()
  }
  if (resolution.status === 'resolved') {
    if (
      definition.authority.kind === 'entitlement' &&
      definition.source.kind === 'manual' &&
      definition.source.id === `entitlement-admin:${definition.authority.entitlementId}` &&
      resolution.intervals.length > 0
    ) {
      const entitlementId = definition.authority.entitlementId
      const intent = dependencies.find(
        (entry) => entry.kind === 'admin' && entry.id === entitlementId,
      )
      if (!intent || intent.version === null || intent.version === 0)
        throw new HostingSourceConflictError()
    }
    const change = HostingSourceChangeSchema.safeParse({
      version: 1,
      eventId: snapshot.eventId,
      source: definition.source,
      sourceVersion: snapshot.sourceVersion,
      effectiveAt: resolution.effectiveAt,
      intervals: resolution.intervals.map((entry) => ({
        ...entry,
        sourceId: hostingSourceIntervalId(definition.source),
        sourceVersion: snapshot.sourceVersion,
      })),
    })
    if (
      !change.success ||
      canonicalJson(resolution.intervals) !== canonicalJson(canonicalWindows(resolution.intervals))
    )
      throw new HostingSourceConflictError()
  }
  if (
    new TextEncoder().encode(canonicalJson(snapshot)).byteLength > MAX_HOSTING_SOURCE_SNAPSHOT_BYTES
  )
    throw new HostingSourceConflictError()
  return snapshot
}
export function hostingSourceSnapshotHash(snapshot: HostingSourceSnapshot): string {
  return digest(snapshot)
}
const key = (entry: { kind: string; id: string }) => JSON.stringify([entry.kind, entry.id])
const compareKeys = (a: { kind: string; id: string }, b: { kind: string; id: string }) =>
  key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0
const digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
function canonicalWindows(windows: z.infer<typeof window>[]) {
  const entries = windows.map((value) => [canonicalJson(value), value] as const)
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return [...new Map(entries).values()]
}
