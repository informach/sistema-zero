import type { AuthGateway } from '../../domain/ports/auth-gateway.port'

export type AdultPublicNamesSource = Pick<AuthGateway, 'getAdultPublicIdentities'>

/**
 * A identidade pública adulta tem fonte única no Auth. Indisponibilidade só retira o nome;
 * não autoriza usar o nome privado/legado nem altera o opt-in, que pertence ao Members.
 */
export async function readPublicAdultNames(
  source: AdultPublicNamesSource | null | undefined,
  userIds: string[],
): Promise<ReadonlyMap<string, string | null>> {
  const names = new Map<string, string | null>()
  try {
    const facts = await source?.getAdultPublicIdentities?.(userIds)
    for (const id of userIds) {
      const identity = facts?.get(id)
      names.set(id, identity && !identity.moderated ? identity.nickname?.trim() || null : null)
    }
  } catch {
    // O dado de jogo continua público pelo opt-in; o nome indisponível permanece neutro.
  }
  return names
}
