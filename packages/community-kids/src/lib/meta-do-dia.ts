/**
 * A meta do dia do Inventor (proposta visual de 11/12/2026, prancha P1, do Duolingo): um anel com o
 * XP ganho hoje contra uma meta fixa. A meta não tranca nem libera nada; só mostra o dia.
 * O XP de hoje vem do members (`streak.xpToday`, dia civil de São Paulo).
 */
export const META_DIARIA_XP = 50

export interface MetaDoDia {
  feito: number
  meta: number
  /** De 0 a 100, para o anel. */
  percentual: number
  frase: string
}

export function metaDoDia(xpHoje: number | null | undefined): MetaDoDia | null {
  if (xpHoje == null || !Number.isFinite(xpHoje) || xpHoje < 0) return null
  const feito = Math.floor(xpHoje)
  const percentual = Math.min(100, Math.round((feito / META_DIARIA_XP) * 100))
  const frase =
    feito >= META_DIARIA_XP
      ? 'Meta do dia feita.'
      : feito === 0
        ? 'Uma aula já começa a meta.'
        : `Faltam ${META_DIARIA_XP - feito} XP para a meta.`
  return { feito, meta: META_DIARIA_XP, percentual, frase }
}
