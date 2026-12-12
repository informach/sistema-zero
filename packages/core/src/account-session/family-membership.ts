import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Limite do inventário factual dentro do corpo privado de64KiB; exceder é indisponibilidade. */
export const ACCOUNT_FAMILY_MEMBERSHIP_LIMIT = 100

export const CurrentFamilyMembershipSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    familyVersion: VersionSchema,
    membershipVersion: VersionSchema,
    startsAt: InstantSchema,
    endsAt: InstantSchema.nullable(),
  })
  .refine(
    (member) => member.endsAt === null || Date.parse(member.endsAt) > Date.parse(member.startsAt),
    'Vigência do vínculo financeiro inválida.',
  )
  .readonly()

/** Fatos da conta no mesmo snapshot da sessão. Não concede guarda, consentimento ou licença. */
export const AccountFamilyMembershipSchema = z
  .strictObject({
    source: z.literal('auth-family-adult-membership-v1'),
    accountId: IdentityUuidSchema,
    memberships: z
      .array(CurrentFamilyMembershipSchema)
      .max(ACCOUNT_FAMILY_MEMBERSHIP_LIMIT)
      .refine(
        (members) => new Set(members.map((member) => member.familyId)).size === members.length,
        'Família duplicada no inventário financeiro.',
      )
      .readonly(),
  })
  .readonly()
export type AccountFamilyMembership = z.infer<typeof AccountFamilyMembershipSchema>

/** O fim conhecido restringe o vínculo financeiro, não a identidade nem outras fontes válidas. */
export function familyMembershipsKnownAt(facts: AccountFamilyMembership, checkedAt: number) {
  return facts.memberships.every(
    (member) =>
      Date.parse(member.startsAt) <= checkedAt &&
      (member.endsAt === null || Date.parse(member.endsAt) > checkedAt),
  )
}
