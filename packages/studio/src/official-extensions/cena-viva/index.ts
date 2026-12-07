import type { ExtensionDefinition } from '#extensions'
import { CENA_VIVA_LIFECYCLE, defineExtensionExamples, validateManifest } from '#extensions'
import { fullscreenConflictsFor } from '../fullscreenConflicts'
import { cenaVivaPromptContext } from './ai'
import { cenaVivaBlocks, cenaVivaToolboxCategory } from './blocks'
import { cenaVivaManifest } from './manifest'

validateManifest(cenaVivaManifest)

/**
 * Cena Viva: blocos só com figura para a faixa Faísca (proposta de 06/12/2026). Os "Quando" são
 * chapéus de extensão (`areas.ts`), o palco é o motor `SZCenaViva` (2D sobre o Jogo 2D; 3D sobre
 * three.js). Em construção (`unlisted`): a equipe usa pelo laboratório; o projeto não vai ao Mural
 * até o lançamento, depois do teste com crianças da faixa que a proposta pede.
 */
export const cenaVivaExtension: ExtensionDefinition = {
  manifest: cenaVivaManifest,
  examples: defineExtensionExamples(4, async () => (await import('./examples')).cenaVivaExamples),
  conflictsWith: fullscreenConflictsFor('cena-viva'),
  catalogVisibility: 'unlisted',
  // Quem decide quem usa é a faixa (ferramentas por faixa); o nível não esconde a extensão de
  // quem está começando.
  minLevel: 'iniciante-2d',
  blockly: {
    blocks: cenaVivaBlocks,
    toolboxCategory: cenaVivaToolboxCategory,
  },
  runtime: {
    loadBootstrapScript: async () => (await import('./runtime')).cenaVivaRuntime,
    lifecycle: CENA_VIVA_LIFECYCLE,
  },
  ai: {
    promptContext: cenaVivaPromptContext,
  },
}

export { cenaVivaBlocks, cenaVivaManifest, cenaVivaToolboxCategory }
