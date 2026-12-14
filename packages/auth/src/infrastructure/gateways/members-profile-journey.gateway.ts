import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type InstitutionalProfileAdmissionCommand,
  InstitutionalProfileAdmissionCommandSchema,
  InstitutionalProfileAdmissionReceiptSchema,
  institutionalProfileAdmissionReceiptMatches,
} from '@sistemazero/core/profile-admission/institutional-admission'
import { z } from 'zod'
import type { ProfileJourneyGateway } from '../../domain/ports/profile-journey-gateway.port'

const OwnerSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  accountUserId: IdentityUuidSchema,
})
const InstitutionSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  registrationId: IdentityUuidSchema,
  authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
})
const ReceiptSchema = z.strictObject({
  userId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  authCreatedAtUTC6: z.iso.datetime({ precision: 6 }).optional(),
  policyVersion: z.number().int().positive(),
})

export const PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN = 'PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN'
const RefusalSchema = z.object({ error: z.object({ code: z.string() }) })

async function institutionalOriginRefusal(response: Response) {
  const body = RefusalSchema.safeParse(await response.json().catch(() => null))
  return body.success && body.data.error.code === PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN
}

export function createMembersProfileJourneyGateway(options: {
  baseUrl: string
  admissionToken: string | undefined
  timeoutMs: number
  fetchImpl?: typeof fetch
}): ProfileJourneyGateway {
  const baseUrl = options.baseUrl.replace(/\/$/, '')
  const token = options.admissionToken
  const timeoutMs = options.timeoutMs
  const doFetch = options.fetchImpl ?? fetch
  const post = (path: string, body: unknown) => {
    // This credential proves only Auth admission; the general Members/internal token is insufficient.
    if (!token) throw new Error('Profile admission credential is not configured')
    return doFetch(`${baseUrl}/members/internal/kids-journey/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-token': token },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  }
  /**
   * C3: o perfil que a família assumiu da escola. A origem da matrícula original vai no pedido e o
   * recibo tem de repetir o pedido inteiro; sem isso o perfil continua pendente.
   */
  async function institutional(command: InstitutionalProfileAdmissionCommand) {
    const response = await post('admission/institutional', command)
    if (response.status === 202) return 'not_ready' as const
    if (!response.ok) throw new Error(`Profile admission failed (${response.status})`)
    const receipt = InstitutionalProfileAdmissionReceiptSchema.parse(await response.json())
    if (!institutionalProfileAdmissionReceiptMatches(command, receipt))
      throw new Error('Profile admission receipt belongs to another owner')
    return 'admitted' as const
  }
  return {
    async initialize(input) {
      const { institution: rawInstitution, authCreatedAtUTC6, ...rawOwner } = input
      const owner = OwnerSchema.parse(rawOwner)
      if (rawInstitution !== undefined) {
        const origin = InstitutionSchema.parse(rawInstitution)
        return institutional(
          InstitutionalProfileAdmissionCommandSchema.parse({
            purpose: 'institutional_profile_admission_v1',
            profileId: owner.profileId,
            accountUserId: owner.accountUserId,
            institutionId: origin.institutionId,
            registrationId: origin.registrationId,
            authProfileCreatedAtUTC6: origin.authCreatedAtUTC6,
          }),
        )
      }
      const birth = z.iso.datetime({ precision: 6 }).optional().parse(authCreatedAtUTC6)
      const response = await post('admission', {
        authCreatedAtUTC6: birth,
        userId: owner.profileId,
        accountId: owner.accountUserId,
      })
      if (response.status === 202) return 'not_ready'
      // Revisão do C3: o Members recusa a rota da conta para o perfil de origem da escola, antes de
      // qualquer escrita. Nunca é sucesso: o perfil continua pendente e a origem é relida.
      if (response.status === 409 && (await institutionalOriginRefusal(response)))
        return 'institutional_origin'
      if (!response.ok) throw new Error(`Profile admission failed (${response.status})`)
      const receipt = ReceiptSchema.parse(await response.json())
      if (
        receipt.userId !== owner.profileId ||
        receipt.accountId !== owner.accountUserId ||
        receipt.authCreatedAtUTC6 !== birth
      )
        throw new Error('Profile admission receipt belongs to another owner')
      return 'admitted'
    },
  }
}
