import type { LeagueVisibility } from '@sistemazero/core/kids-platform'

export type RankingSelfOnlySubject = 'learner_profile' | 'adult_account'

/**
 * Quem pediu "Só para mim" na posição da liga e do ranking (preferência `platform.leagueSelfOnly`).
 * Devolve, entre os ids pedidos, os que ficam sem nome nem foto para os outros, já com o padrão de
 * cada público aplicado (`effectiveSelfOnly`).
 */
export interface RankingSelfOnlyReader {
  /** `adult_account`: as contas do Família que não aparecem no ranking (Realizador, 12/12/2026). */
  selfOnly(
    profileIds: readonly string[],
    subjectKind?: RankingSelfOnlySubject,
  ): Promise<ReadonlySet<string>>
}

/**
 * O estado efetivo do adulto (decisão de 16/12/2026): quem NUNCA escolheu não aparece para os outros;
 * quem escolheu (`false` = aparecer, `true` = não aparecer) fica como escolheu.
 */
export function adultLeagueVisibility(stored: boolean | undefined): LeagueVisibility {
  return { selfOnly: stored !== false, chosen: stored !== undefined }
}

/**
 * A regra de cada público sobre os valores GUARDADOS (`stored`: só quem tem um booleano guardado).
 * Criança: só o `true` esconde (o padrão dela é o da faixa e das chaves dos responsáveis, fora
 * daqui). Adulto: só o `false` mostra.
 */
export function effectiveSelfOnly(
  ids: readonly string[],
  stored: ReadonlyMap<string, boolean>,
  subjectKind: RankingSelfOnlySubject = 'learner_profile',
): ReadonlySet<string> {
  return new Set(
    ids.filter((id) =>
      subjectKind === 'adult_account'
        ? adultLeagueVisibility(stored.get(id)).selfOnly
        : stored.get(id) === true,
    ),
  )
}

/**
 * A leitura de quem chama (ranking e liga), em melhor esforço. Sem leitor ou com a leitura falhando,
 * a criança continua como antes (ninguém escondido: a chave dos responsáveis já decidiu quem entra)
 * e o adulto fica de fora para os outros (o padrão dele é não aparecer).
 */
export async function readSelfOnly(
  reader: RankingSelfOnlyReader | null | undefined,
  ids: readonly string[],
  subjectKind: RankingSelfOnlySubject = 'learner_profile',
): Promise<ReadonlySet<string>> {
  const fallback = (): ReadonlySet<string> =>
    subjectKind === 'adult_account' ? new Set(ids) : new Set()
  if (!reader || !ids.length) return fallback()
  return reader.selfOnly(ids, subjectKind).catch(fallback)
}

/** A linha de outra pessoa que pediu "Só para mim": fica a posição e o XP, sem nome, foto e link. */
export function anonymizeSelfOnly<
  T extends { isMe: boolean; firstName?: string | null; photoUrl?: string | null },
>(entry: T & { profileId?: string; division?: string | null }, hidden: boolean): T {
  if (!hidden || entry.isMe) return entry
  const { profileId: _profileId, ...rest } = entry
  return { ...rest, firstName: null, photoUrl: null, division: null } as T
}
