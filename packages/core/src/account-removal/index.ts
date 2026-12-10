import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import {
  FamilyMemberPermissionSchema,
  LearnerCustodySchema,
  ProfileGuardianPermissionSchema,
} from '../family-identity'
import { IdentityUuidSchema, USER_ROLES } from '../identity'
import {
  INSTITUTION_KINDS,
  INSTITUTION_LINK_STATUSES,
  INSTITUTION_STAFF_ROLES,
} from '../institutions'

const CursorsSchema = z.strictObject({
  profiles: IdentityUuidSchema.nullable().default(null),
  guardianships: IdentityUuidSchema.nullable().default(null),
  financialFamilies: IdentityUuidSchema.nullable().default(null),
  memberships: IdentityUuidSchema.nullable().default(null),
  adultInstitutionLinks: IdentityUuidSchema.nullable().default(null),
})
export const AdultRemovalPreflightRequestSchema = z
  .strictObject({
    purpose: z.literal('adult_removal_preflight'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
    target: z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
    limit: z.number().int().min(1).max(200).default(100),
    cursors: CursorsSchema.default({
      profiles: null,
      guardianships: null,
      financialFamilies: null,
      memberships: null,
      adultInstitutionLinks: null,
    }),
  })
  .readonly()
export type AdultRemovalPreflightRequest = z.infer<typeof AdultRemovalPreflightRequestSchema>
function page<T extends z.ZodType>(item: T) {
  return z.strictObject({
    items: z.array(item).max(200),
    total: z.number().int().min(0).max(2_147_483_647),
    nextCursor: IdentityUuidSchema.nullable(),
  })
}
const SqlInstantSchema = z.iso.datetime({ precision: 6 }),
  UserVersionSchema = z.number().int().min(0).max(2_147_483_647)
const ProfileSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  creatorAccountSnapshotId: IdentityUuidSchema,
  status: z.enum(['active', 'archived']),
  admissionState: z.enum(['pending', 'ready']),
  detailsVersion: VersionSchema,
  createdAt: SqlInstantSchema,
  custody: LearnerCustodySchema.nullable(),
  relations: z.strictObject({ historicalCreator: z.boolean(), guardianshipHistory: z.boolean() }),
  /** Ausente nos recibos antigos; nunca inferir titularidade da conta criadora ou da guarda. */
  adultOwnership: z
    .strictObject({
      userId: IdentityUuidSchema,
      version: VersionSchema,
      confirmedAt: SqlInstantSchema,
    })
    .optional(),
})
export function adultRemovalProfileBelongsToTarget(
  profile: z.infer<typeof ProfileSchema>,
  target: string,
) {
  return (
    profile.relations.historicalCreator === (profile.creatorAccountSnapshotId === target) &&
    (!profile.adultOwnership || profile.adultOwnership.userId === target) &&
    (profile.relations.historicalCreator ||
      profile.relations.guardianshipHistory ||
      profile.adultOwnership !== undefined)
  )
}
const GuardianshipSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  role: z.enum(['principal', 'companion']),
  state: z.enum(['pending', 'active', 'revoked']),
  permissions: z.array(ProfileGuardianPermissionSchema).min(1).max(4),
  authorizationVersion: VersionSchema,
  authorityDecisionRef: IdentityUuidSchema,
  startsAt: SqlInstantSchema,
  endsAt: SqlInstantSchema.nullable(),
})
const FinancialFamilySchema = z.strictObject({
  familyId: IdentityUuidSchema,
  principalUserId: IdentityUuidSchema,
  state: z.enum(['active', 'recovery_pending', 'closed']),
  version: VersionSchema,
  createdAt: SqlInstantSchema,
})
const MembershipSchema = z.strictObject({
  familyId: IdentityUuidSchema,
  permissions: z.array(FamilyMemberPermissionSchema).min(1).max(2),
  version: VersionSchema,
  startsAt: SqlInstantSchema,
  endsAt: SqlInstantSchema.nullable(),
})
const AdultInstitutionLinkSchema = z.strictObject({
  id: IdentityUuidSchema,
  subject: z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
  institutionId: IdentityUuidSchema,
  institutionKind: z.enum(INSTITUTION_KINDS),
  role: z.enum(INSTITUTION_STAFF_ROLES),
  status: z.enum(INSTITUTION_LINK_STATUSES),
  startsAt: SqlInstantSchema,
  endsAt: SqlInstantSchema.nullable(),
})
export const AdultRemovalPreflightFactsSchema = z.strictObject({
  operator: z.strictObject({
    userId: IdentityUuidSchema,
    role: z.literal('superadmin'),
    userVersion: UserVersionSchema,
  }),
  account: z
    .strictObject({
      accountId: IdentityUuidSchema,
      role: z.enum(USER_ROLES),
      status: z.enum(['active', 'blocked']),
      version: UserVersionSchema,
      createdAt: SqlInstantSchema,
    })
    .nullable(),
  legacyDeletion: z.strictObject({ prepared: z.boolean(), completed: z.boolean() }),
  profiles: page(ProfileSchema),
  guardianships: page(GuardianshipSchema),
  financialFamilies: page(FinancialFamilySchema),
  memberships: page(MembershipSchema),
  adultInstitutionLinks: page(AdultInstitutionLinkSchema),
})
export type AdultRemovalPreflightFacts = z.infer<typeof AdultRemovalPreflightFactsSchema>
/** Current bounded inventory only. No deletion approval, history classification or durable execution purpose. */
export const AdultRemovalPreflightSchema = z
  .strictObject({
    source: z.literal('auth-adult-removal-preflight-v1'),
    request: AdultRemovalPreflightRequestSchema,
    facts: AdultRemovalPreflightFactsSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil),
      target = value.request.target.accountId
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de inventário inconsistente.' })
    if (
      value.facts.operator.userId !== value.request.actor.userId ||
      (value.facts.account && value.facts.account.accountId !== target)
    )
      ctx.addIssue({ code: 'custom', message: 'Conta ou operador não corresponde ao pedido.' })
    const checkPage = (ids: string[], total: number, next: string | null, after: string | null) => {
      if (
        ids.length > value.request.limit ||
        total < ids.length ||
        ids.some(
          (id, i) => (i > 0 && id <= (ids[i - 1] ?? '')) || (after !== null && id <= after),
        ) ||
        (next !== null &&
          (ids.length !== value.request.limit || next !== ids.at(-1) || total <= ids.length)) ||
        (after === null && total > ids.length !== (next !== null))
      )
        ctx.addIssue({ code: 'custom', message: 'Página inconsistente com cursor/limite/total.' })
    }
    const facts = value.facts,
      cursors = value.request.cursors
    checkPage(
      facts.profiles.items.map((p) => p.profileId),
      facts.profiles.total,
      facts.profiles.nextCursor,
      cursors.profiles,
    )
    checkPage(
      facts.guardianships.items.map((p) => p.profileId),
      facts.guardianships.total,
      facts.guardianships.nextCursor,
      cursors.guardianships,
    )
    checkPage(
      facts.financialFamilies.items.map((p) => p.familyId),
      facts.financialFamilies.total,
      facts.financialFamilies.nextCursor,
      cursors.financialFamilies,
    )
    checkPage(
      facts.memberships.items.map((p) => p.familyId),
      facts.memberships.total,
      facts.memberships.nextCursor,
      cursors.memberships,
    )
    checkPage(
      facts.adultInstitutionLinks.items.map((p) => p.id),
      facts.adultInstitutionLinks.total,
      facts.adultInstitutionLinks.nextCursor,
      cursors.adultInstitutionLinks,
    )
    if (
      facts.profiles.items.some((p) => !adultRemovalProfileBelongsToTarget(p, target)) ||
      facts.financialFamilies.items.some((f) => f.principalUserId !== target) ||
      facts.adultInstitutionLinks.items.some((l) => l.subject.accountId !== target)
    )
      ctx.addIssue({ code: 'custom', message: 'Referência fora do sujeito adulto observado.' })
  })
  .readonly()
export type AdultRemovalPreflight = z.infer<typeof AdultRemovalPreflightSchema>
export function canonicalAdultRemovalPreflight(input: { request: unknown; facts: unknown }) {
  return JSON.stringify({
    purpose: 'adult_removal_preflight_snapshot_v1',
    request: AdultRemovalPreflightRequestSchema.parse(input.request),
    facts: AdultRemovalPreflightFactsSchema.parse(input.facts),
  })
}
