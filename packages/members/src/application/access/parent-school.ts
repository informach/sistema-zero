import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import type { AdultCommunityAuthority } from '../../domain/ports/family-commerce-authority.port'
import type { HubAccessReadPort } from '../access-check/hub-access-read.port'

export type ParentSchoolAccess = (accountId: string) => Promise<{
  endsAt: number
  validUntil: number
} | null>

/** Só o pacote vigente da família atual. O fim do plano não prolonga a prova curta do vínculo. */
export function parentSchoolAccess(
  authority: AdultCommunityAuthority | undefined,
  reader: HubAccessReadPort,
  clock: () => Date,
): ParentSchoolAccess {
  return async (accountId) => {
    if (!authority) return null
    const start = clock()
    const scope = await authority.adultCommunityScope(accountId).catch(() => null)
    if (!scope || scope.accountId !== accountId || !scope.familyIds.length) return null
    const assertCurrent = () => {
      const now = clock()
      if (!isCurrentFamilyCommerceProof(scope, start, now))
        throw new Error('Vínculo familiar expirado.')
      return now.getTime()
    }
    try {
      assertCurrent()
      const endsAt = await reader.read(
        { validUntil: scope.validUntil, assertCurrent },
        async (session) => session.adultCommunityUntil?.(scope.familyIds) ?? null,
      )
      if (!endsAt || !Number.isFinite(endsAt) || endsAt <= assertCurrent()) return null
      return { endsAt, validUntil: Math.min(endsAt, Date.parse(scope.validUntil)) }
    } catch {
      // O direito familiar não comprovado não pode invalidar compras avulsas.
      return null
    }
  }
}
