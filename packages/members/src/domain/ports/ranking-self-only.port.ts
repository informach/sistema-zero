/**
 * Quem pediu "Só para mim" na posição da liga e do ranking (preferência da criança,
 * `platform.leagueSelfOnly`). Devolve, entre os ids pedidos, os perfis que pediram.
 */
export interface RankingSelfOnlyReader {
  /** `adult_account`: as contas do Família que saíram do ranking (Realizador, 12/12/2026). */
  selfOnly(
    profileIds: readonly string[],
    subjectKind?: 'learner_profile' | 'adult_account',
  ): Promise<ReadonlySet<string>>
}

/** A linha de outra pessoa que pediu "Só para mim": fica a posição e o XP, sem nome, foto e link. */
export function anonymizeSelfOnly<
  T extends { isMe: boolean; firstName?: string | null; photoUrl?: string | null },
>(entry: T & { profileId?: string; division?: string | null }, hidden: boolean): T {
  if (!hidden || entry.isMe) return entry
  const { profileId: _profileId, ...rest } = entry
  return { ...rest, firstName: null, photoUrl: null, division: null } as T
}
