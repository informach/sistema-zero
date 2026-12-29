import type { ExtensionDefinition } from '#extensions'
import { defineExtensionExamples, MULTIPLAYER_LIFECYCLE, validateManifest } from '#extensions'
import { multiplayerPromptContext, multiplayerPromptSummary } from './ai'
import { multiplayerBlocks, multiplayerToolboxCategory } from './blocks'
import { multiplayerManifest } from './manifest'
import { multiplayerRuntimeSource } from './runtime'

validateManifest(multiplayerManifest)

/**
 * Complemento Multiplayer (MP-29): paleta, blocos e ida e volta JavaScript.
 *
 * ⚠️ Fica FORA da loja de extensões (`catalogVisibility: 'unlisted'`) até existirem o SDK, a
 * ponte do host e os adaptadores homologados. Projetos que já o declaram continuam abrindo com
 * os blocos e o código; a prévia fecha com aviso (`runtime.ts`).
 *
 * `minLevel` segue o primeiro degrau do primeiro motor compatível (Jogo 2D), para que a paleta
 * não esconda os blocos de um projeto que já os usa.
 */
export const multiplayerExtension: ExtensionDefinition = {
  manifest: multiplayerManifest,
  catalogVisibility: 'unlisted',
  examples: defineExtensionExamples(0, async () => []),
  minLevel: 'iniciante-2d',
  blockly: {
    blocks: multiplayerBlocks,
    toolboxCategory: multiplayerToolboxCategory,
  },
  runtime: {
    bootstrapScript: multiplayerRuntimeSource,
    lifecycle: MULTIPLAYER_LIFECYCLE,
  },
  ai: {
    promptContext: multiplayerPromptContext,
    promptSummary: multiplayerPromptSummary,
  },
}

export { multiplayerBlocks, multiplayerManifest, multiplayerToolboxCategory }
