import type { AgeBand } from '@sistemazero/core/age-bands'

/** As faixas que têm atividades específicas de planejamento na aula.
 * As medidas de todas as faixas vêm de data-band e da régua do design system. */
export type BandVisual = 'faisca' | 'explorador' | 'construtor' | 'inventor'

export function bandVisual(band: AgeBand | null | undefined): BandVisual | null {
  return band === 'faisca' || band === 'explorador' || band === 'construtor' || band === 'inventor'
    ? band
    : null
}

/** A Faísca e o Explorador: as faixas que ainda usam o jeito pequeno das telas. */
export function jeitoPequeno(visual: AgeBand | null): visual is 'faisca' | 'explorador' {
  return visual === 'faisca' || visual === 'explorador'
}

/**
 * O Construtor e o Inventor: as faixas de projeto. O Inventor usa as telas do Construtor um passo
 * mais densas e acrescenta o que é dele (as partes do projeto, o diário de testes, a Ponte).
 */
export function jeitoDeProjeto(visual: BandVisual | null): visual is 'construtor' | 'inventor' {
  return visual === 'construtor' || visual === 'inventor'
}

/**
 * Do Arquiteto em diante (13 anos ou mais): as três faixas têm a mesma identidade, um passo mais
 * densa, e só o tamanho muda (decisão de 24/12/2026). As ferramentas continuam completas, por isso
 * elas NÃO entram em `bandVisual`/`creatorBandLayout`, que ligam as versões das crianças pequenas.
 *
 * ⚠️ As telas próprias do Arquiteto ainda comparam `bandTheme(band) === 'arquiteto'`; cada uma passa
 * a valer para as três quando for refeita com as peças do design system.
 */
export type BandTheme = 'arquiteto' | 'visionario' | 'realizador'

export function bandTheme(band: AgeBand | null | undefined): BandTheme | null {
  return band === 'arquiteto' || band === 'visionario' || band === 'realizador' ? band : null
}
