import type { ExtensionDefinition } from '#extensions'
import { defineExtensionExamples, TRAINING_GAME_LIFECYCLE, validateManifest } from '#extensions'
import { fullscreenConflictsFor } from '../fullscreenConflicts'
import { trainingGamePromptContext } from './ai'
import { trainingGameBlocks, trainingGameToolboxCategory } from './blocks'
import { trainingGameManifest } from './manifest'

validateManifest(trainingGameManifest)

/**
 * Jogo de Treino: jogos educativos de perguntas (matemática e computação) que a criança monta
 * e joga. Extensão normal: aparece em "Mais blocos" quando um curso liberou algum bloco dela
 * (a régua de sempre, `extensionsForBlocks`). Traz três áreas próprias (`areas.ts`).
 */
export const trainingGameExtension: ExtensionDefinition = {
  manifest: trainingGameManifest,
  examples: defineExtensionExamples(
    11,
    async () => (await import('./examples')).trainingGameExamples,
  ),
  conflictsWith: fullscreenConflictsFor('jogo-de-treino'),
  // Quem decide quem usa é o curso que libera os blocos; o nível só não esconde a extensão de
  // quem está começando.
  minLevel: 'iniciante-2d',
  blockly: {
    blocks: trainingGameBlocks,
    toolboxCategory: trainingGameToolboxCategory,
  },
  runtime: {
    loadBootstrapScript: async () => (await import('./runtime')).trainingGameRuntime,
    lifecycle: TRAINING_GAME_LIFECYCLE,
  },
  ai: {
    promptContext: trainingGamePromptContext,
  },
}

export { trainingGameBlocks, trainingGameManifest, trainingGameToolboxCategory }
