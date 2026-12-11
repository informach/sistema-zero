import type { AgeBand } from '@sistemazero/core/age-bands'

/**
 * Qual apresentação visual de faixa a plataforma usa (propostas visuais de 11/12/2026: a Faísca,
 * 5–6 anos, o Explorador, 7–8, e o Construtor, 9–10). As demais faixas e a falta de faixa seguem as
 * telas comuns.
 *
 * ⚠️ Toda tela que muda por faixa pergunta AQUI, nunca compara a faixa sozinha. As três dividem as
 * peças `fx-*` (`app/faisca.css`), cada uma num tamanho (`--ex` no Explorador, `--co` no Construtor).
 * Onde a regra é só das faixas pequenas (o caminho em curva da Faísca, os blocos de cor), use
 * `jeitoPequeno`. ⚠️ Nas FERRAMENTAS a pergunta é outra: `creatorBandLayout` (core) continua só
 * Faísca e Explorador, porque muda o trilho e as barras do Pinta e do Molda.
 */
export type BandVisual = 'faisca' | 'explorador' | 'construtor'

export function bandVisual(band: AgeBand | null | undefined): BandVisual | null {
  return band === 'faisca' || band === 'explorador' || band === 'construtor' ? band : null
}

/** A Faísca e o Explorador: as faixas que ainda usam o jeito pequeno das telas. */
export function jeitoPequeno(visual: BandVisual | null): visual is 'faisca' | 'explorador' {
  return visual === 'faisca' || visual === 'explorador'
}
