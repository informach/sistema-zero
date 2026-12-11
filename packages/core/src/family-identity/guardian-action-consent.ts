import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Recibo nominal de uma ação específica; o registro da ação prende alvo e conteúdo. */
export const GuardianActionConsentSchema = z
  .array(
    z.strictObject({
      profileId: IdentityUuidSchema,
      userId: IdentityUuidSchema,
      authorizationVersion: VersionSchema,
      authorityRef: IdentityUuidSchema,
      approval: z
        .strictObject({
          sessionId: IdentityUuidSchema,
          consentedAt: InstantSchema,
          scopeHash: Sha256Schema,
        })
        .nullable(),
    }),
  )
  .min(1)
  .max(200)
  .superRefine((parties, ctx) => {
    const keys = parties.map((party) => `${party.profileId}:${party.userId}`)
    if (
      keys.some((key, index) => {
        const previous = keys[index - 1]
        return previous !== undefined && key <= previous
      })
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Responsáveis duplicados ou fora da ordem canônica.',
      })
  })
  .readonly()
export type GuardianActionConsent = z.infer<typeof GuardianActionConsentSchema>

export function guardianActionConsentComplete(parties: GuardianActionConsent) {
  return parties.length > 0 && parties.every((party) => party.approval !== null)
}

/** Uma pessoa pode confirmar as relações dos dois perfis na mesma ação explícita. */
export function guardianActionConsentSummary(parties: GuardianActionConsent, userId?: string) {
  const users = new Map<string, boolean>()
  let canConfirm = false
  for (const party of parties) {
    users.set(party.userId, (users.get(party.userId) ?? true) && party.approval !== null)
    if (party.userId === userId && party.approval === null) canConfirm = true
  }
  return { required: users.size, confirmed: [...users.values()].filter(Boolean).length, canConfirm }
}

/** Mudanças da relação/prova nunca ratificam um aceite capturado anteriormente. */
export function guardianActionRosterMatches(a: GuardianActionConsent, b: GuardianActionConsent) {
  return (
    a.length === b.length &&
    a.every((party, index) => {
      const other = b[index]
      return (
        other !== undefined &&
        party.profileId === other.profileId &&
        party.userId === other.userId &&
        party.authorizationVersion === other.authorizationVersion &&
        party.authorityRef === other.authorityRef
      )
    })
  )
}
