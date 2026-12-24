import type { AgeBand } from '@sistemazero/core/age-bands'

/**
 * A Cena Viva na faixa (C7b-a, 07/12/2026): Faísca e Explorador começam no Estúdio pela Cena Viva.
 * - `faisca` (5 e 6 anos, ainda não leem): o editor no jeito da faixa (`features.faisca`: só as
 *   gavetas da Cena Viva com ícone, sem Pesquisar, Áreas, Mais blocos, barra de baixo, Ponte e
 *   Zappy, o aviso de deitar o tablet), só no modo Blocos;
 * - `explorador` (7 e 8 anos): as gavetas direto na coluna, com a palavra ao lado da figura nos blocos da
 *   Cena Viva (`features.blockWords`).
 * Nas outras faixas a Cena Viva nunca é a inicial (ela aparece em "Mais blocos" para quem ganhou os
 * blocos dela nos cursos, como qualquer extensão).
 *
 * Módulo leve, sem o catálogo de blocos: serve à página (servidor), ao Estúdio livre e à aula.
 */
export type StudioCenaVivaMode = 'faisca' | 'explorador'

export const CENA_VIVA_EXTENSION_ID = 'cena-viva'

/** O jeito da Cena Viva para a faixa efetiva da criança; nas outras faixas (e sem faixa), nenhum. */
export function cenaVivaModeForBand(band: AgeBand | null | undefined): StudioCenaVivaMode | null {
  return band === 'faisca' || band === 'explorador' ? band : null
}

/** O projeto declara a Cena Viva (formato estranho conta como "não declara"). */
export function projectUsesCenaViva(project: unknown): boolean {
  const installed =
    project && typeof project === 'object'
      ? (project as { installedExtensions?: unknown }).installedExtensions
      : undefined
  return (
    Array.isArray(installed) &&
    installed.some(
      (extension) =>
        !!extension &&
        typeof extension === 'object' &&
        (extension as { id?: unknown }).id === CENA_VIVA_EXTENSION_ID,
    )
  )
}

export interface CenaVivaEditorSetup {
  /** `features.faisca` do Estúdio. */
  faisca: boolean
  /** `features.blockWords` do Estúdio. */
  blockWords: boolean
  /** `features.explorador` do Estúdio (gavetas com ícone e nome, Começo e estrelas com número). */
  explorador: boolean
  /** O editor da Faísca só tem o modo Blocos: o host passa `allowedModes: ['blocks']`. */
  blocksOnly: boolean
}

/**
 * Como o editor abre um projeto: o jeito da Faísca só num projeto da Cena Viva (sem ela, a
 * paleta seria a comum sem o menu ⋯, que não serve a ninguém); as palavras do Explorador só valem
 * nos blocos com figura, que são os da Cena Viva. O Estúdio fixa isso na montagem do editor: o
 * host remonta o editor a cada projeto aberto.
 */
export function cenaVivaEditorSetup(
  mode: StudioCenaVivaMode | null | undefined,
  project: unknown,
): CenaVivaEditorSetup {
  const faisca = mode === 'faisca' && projectUsesCenaViva(project)
  return {
    faisca,
    blockWords: mode === 'explorador',
    explorador: mode === 'explorador' && projectUsesCenaViva(project),
    blocksOnly: faisca,
  }
}
