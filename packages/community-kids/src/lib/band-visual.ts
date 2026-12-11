import type { AgeBand } from '@sistemazero/core/age-bands'
import { type CreatorBandLayout, creatorBandLayout } from '@sistemazero/core/creator-tools'

/**
 * Qual apresentação visual de faixa a plataforma usa (propostas visuais de 11/12/2026: a Faísca,
 * 5–6 anos, e o Explorador, 7–8 anos). As demais faixas e a falta de faixa seguem as telas comuns.
 *
 * ⚠️ Toda tela que muda por faixa pergunta AQUI, nunca compara `band === 'faisca'` sozinha: as duas
 * faixas dividem as peças `fx-*` e os componentes de `components/kids/faisca/`, e o Explorador é a
 * versão um passo menor, com palavra junto do ícone e os números da gamificação.
 */
export type BandVisual = CreatorBandLayout

export function bandVisual(band: AgeBand | null | undefined): BandVisual | null {
  return creatorBandLayout(band)
}

/**
 * As faixas mais velhas com apresentação PRÓPRIA sobre as telas comuns (proposta do Arquiteto,
 * 13–14 anos, 11/12/2026). Não é layout simplificado: as ferramentas continuam completas, por isso
 * NÃO entra em `bandVisual`/`creatorBandLayout` (que ligam as versões das crianças pequenas no
 * Pinta, no Molda e no menu de ladrilhos grandes). O estilo vem de `[data-band="arquiteto"]`
 * (`app/arquiteto.css`) e dos componentes de `components/kids/arquiteto/`.
 */
export type BandTheme = 'arquiteto'

export function bandTheme(band: AgeBand | null | undefined): BandTheme | null {
  return band === 'arquiteto' ? 'arquiteto' : null
}
