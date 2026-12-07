import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LIVE_GROUP_INVITATION_MAX_MS, type LiveGroupInvitation } from '@sistemazero/core/live'

/**
 * O convite da turma exclusiva (Core `live/group-booking.ts`): um segredo aleatório de 256 bits que
 * só existe no link entregue ao comprador; o members guarda o SHA-256. O link leva a turma e o id
 * do convite para achar o registro sem índice novo.
 */
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const TOKEN = /^([0-9a-f-]{36})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/

/** Um convite novo: o registro guardado e o link entregue (uma vez) ao comprador. */
export function liveGroupInvitationIssue(input: {
  cohortId: string
  invitationId: string
  now: number
  /**
   * O prazo do convite: o primeiro encontro (antes do início) ou, no lugar reaberto pela equipe, o
   * começo do encontro seguinte (`liveGroupInvitationDeadline`). O convite vence antes dele.
   */
  firstStartsAt: string
}): { invitation: LiveGroupInvitation; token: string } {
  const secret = randomBytes(32).toString('base64url')
  const expiresAt = Math.min(
    input.now + LIVE_GROUP_INVITATION_MAX_MS,
    Date.parse(input.firstStartsAt),
  )
  return {
    invitation: {
      id: input.invitationId,
      secretSha256: sha256(secret),
      createdAt: new Date(input.now).toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
    },
    token: `${input.cohortId}.${input.invitationId}.${secret}`,
  }
}

/** Lê o link do convite: a turma, o convite e o segredo; `null` = não é um convite. */
export function liveGroupInvitationToken(
  token: string,
): { cohortId: string; invitationId: string; secret: string } | null {
  const match = TOKEN.exec(token)
  if (!match) return null
  const [, cohortId, invitationId, secret] = match
  if (
    !IdentityUuidSchema.safeParse(cohortId).success ||
    !IdentityUuidSchema.safeParse(invitationId).success
  )
    return null
  return { cohortId: cohortId!, invitationId: invitationId!, secret: secret! }
}

/** O segredo confere com o convite guardado (comparação de tempo constante). */
export function liveGroupInvitationMatches(
  invitation: LiveGroupInvitation,
  secret: string,
): boolean {
  const expected = Buffer.from(invitation.secretSha256, 'hex')
  const actual = Buffer.from(sha256(secret), 'hex')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
