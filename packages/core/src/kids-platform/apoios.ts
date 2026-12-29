import type { AgeBand } from '../age-bands'
import type { CreatorPresentationSupports } from '../creator-tools/presentation'
import type { KidsPlatformPreferences } from './preferences'

/**
 * Os apoios de uso (proposta "Atividades, perfil, apoios e ferramentas nas 7 faixas", 12/12/2026):
 * UM menu para a plataforma e as quatro ferramentas, guardado uma vez no perfil (o namespace
 * `platform` das preferências) e valendo na hora.
 *
 * - `largeControls` (Botões maiores): um degrau acima na escala de toque da faixa.
 * - `reducedMotion` (Menos movimento): transições, cenas, mascote, confete e vídeo parados.
 * - `words` (Palavras junto aos ícones): o nome embaixo dos ícones do menu, das barras e dos cartões.
 * - `listen` (Botão para ouvir): o Ouvir com a voz do Zappy. Já vem ligado na Faísca e no Explorador.
 */
export interface ApoiosDeUso {
  readonly largeControls: boolean
  readonly reducedMotion: boolean
  readonly words: boolean
  readonly listen: boolean
}
export type ApoioDeUso = keyof ApoiosDeUso
export const APOIOS_DE_USO = ['largeControls', 'reducedMotion', 'words', 'listen'] as const

/** O Ouvir já vem ligado nas faixas em que a criança ainda lê pouco. */
export function ouvirLigadoNaFaixa(band: AgeBand | null | undefined): boolean {
  return band === 'faisca' || band === 'explorador'
}

/**
 * O valor de cada apoio: o que está guardado no perfil; sem ele, o que a pessoa tinha escolhido
 * antes NUMA ferramenta (as preferências antigas por ferramenta, só lidas, nunca regravadas); sem os
 * dois, o padrão da faixa. Puro: não grava nada.
 */
export function apoiosDeUso(
  platform: KidsPlatformPreferences | null | undefined,
  band: AgeBand | null | undefined,
  legado?: CreatorPresentationSupports | null,
): ApoiosDeUso {
  return {
    largeControls: platform?.largeControls ?? legado?.largeControls ?? false,
    reducedMotion: platform?.reducedMotion ?? legado?.reducedMotion ?? false,
    words: platform?.words ?? legado?.words ?? true,
    listen: platform?.listen ?? legado?.narration ?? ouvirLigadoNaFaixa(band),
  }
}

/**
 * Os apoios que a projeção das ferramentas (`creatorPedagogicalPresentation`) recebe. "Botões
 * maiores" desligado vai como AUSENTE, para a ferramenta manter o tamanho de base da faixa (a Faísca
 * e o Explorador já nascem com os controles grandes): o apoio nunca diminui o que já é grande.
 */
export function apoiosParaFerramenta(apoios: ApoiosDeUso): CreatorPresentationSupports {
  return {
    words: apoios.words,
    reducedMotion: apoios.reducedMotion,
    narration: apoios.listen,
    ...(apoios.largeControls ? { largeControls: true } : {}),
  }
}
