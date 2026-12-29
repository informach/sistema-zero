import {
  type AgeBand,
  type BandCelebrationSource,
  type BandCelebrationView,
  compareAgeBands,
  type EffectiveAgeBandSource,
} from '@sistemazero/core/age-bands'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * Trilhas por faixa (G2): o presente da faixa nova. 100 moedas, sem XP ("idade não é conquista"),
 * fora do teto diário. Só quando a faixa chega pelo aniversário: a faixa que vem da turma da escola
 * é celebrada sem presente.
 */
export const BAND_GIFT_COINS = 100

// Namespace FIXO (nunca mudar: o ledger deduplica o presente de cada faixa por ele).
const BAND_GIFT_NAMESPACE = '4c8e2b71-9d35-4a06-b8f1-7e2d5c94a1b3'

/** O sourceId do presente de uma faixa (uma vez por faixa, por criança). */
export function bandGiftSourceId(band: AgeBand): string {
  return deterministicSourceId(BAND_GIFT_NAMESPACE, band)
}

export type BandCelebrationDecision =
  | { readonly kind: 'none' }
  | {
      readonly kind: 'celebrate'
      readonly band: AgeBand
      readonly source: BandCelebrationSource
      readonly coins: number
    }

/**
 * A faixa de agora passou da última celebrada? Só subir conta, e cada faixa uma vez: a faixa que
 * desce (uma turma de faixa menor) e volta não é nova. Sem faixa celebrada (o retrato que nasceu sem
 * faixa), nada: quem grava a faixa de chegada é o próprio retrato (chegar não é faixa nova).
 */
export function bandCelebrationDecision(input: {
  readonly celebrated: AgeBand | null
  readonly band: AgeBand | null
  readonly source: EffectiveAgeBandSource
}): BandCelebrationDecision {
  if (input.band === null || input.source === 'none' || input.celebrated === null)
    return { kind: 'none' }
  if (compareAgeBands(input.band, input.celebrated) <= 0) return { kind: 'none' }
  return {
    kind: 'celebrate',
    band: input.band,
    source: input.source,
    coins: input.source === 'age' ? BAND_GIFT_COINS : 0,
  }
}

/** A última celebração guardada no retrato, como a tela a recebe. */
export function bandCelebrationView(row: {
  readonly celebratedBand: AgeBand | null
  readonly celebratedSource: BandCelebrationSource | null
  readonly celebratedAt: Date | null
}): BandCelebrationView | null {
  if (!row.celebratedBand || !row.celebratedSource || !row.celebratedAt) return null
  return {
    band: row.celebratedBand,
    source: row.celebratedSource,
    coins: row.celebratedSource === 'age' ? BAND_GIFT_COINS : 0,
    at: row.celebratedAt.toISOString(),
  }
}
