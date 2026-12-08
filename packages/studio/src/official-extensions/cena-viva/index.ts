import type { ExtensionDefinition } from '#extensions'
import { CENA_VIVA_LIFECYCLE, defineExtensionExamples, validateManifest } from '#extensions'
import { THREE_CDN } from '../../preview/coreImports'
import { fullscreenConflictsFor } from '../fullscreenConflicts'
import { cenaVivaPromptContext } from './ai'
import { cenaVivaBlocks, cenaVivaToolboxCategory } from './blocks'
import { cenaVivaManifest } from './manifest'
import { CENA_VIVA_3D_VARIANT, cenaVivaRuntimeVariant } from './variant'

validateManifest(cenaVivaManifest)

/**
 * Cena Viva: blocos só com figura para a faixa Faísca (proposta de 06/12/2026). Os "Quando" são
 * chapéus de extensão (`areas.ts`), o palco é o motor `SZCenaViva` (2D sobre o Jogo 2D; 3D sobre
 * three.js). Liberada no C7b-a (07/12/2026): está na loja para quem ganhou os blocos dela nos
 * cursos e é a extensão inicial das faixas Faísca e Explorador (decidido pela plataforma). O
 * projeto vai ao Mural; com fala gravada pela criança, o servidor recusa tornar público.
 */
export const cenaVivaExtension: ExtensionDefinition = {
  manifest: cenaVivaManifest,
  examples: defineExtensionExamples(4, async () => (await import('./examples')).cenaVivaExamples),
  conflictsWith: fullscreenConflictsFor('cena-viva'),
  // Quem decide quem usa é a faixa (ferramentas por faixa); o nível não esconde a extensão de
  // quem está começando.
  minLevel: 'iniciante-2d',
  blockly: {
    blocks: cenaVivaBlocks,
    toolboxCategory: cenaVivaToolboxCategory,
  },
  runtime: {
    // O palco 3D (variante '3d') só entra quando o projeto usa a mesa 3D; sem contexto, o 2D.
    loadBootstrapScript: async (context) =>
      (await import('./runtime')).cenaVivaRuntimeForVariant(
        context ? cenaVivaRuntimeVariant(context) : '',
      ),
    bootstrapVariant: cenaVivaRuntimeVariant,
    lifecycle: CENA_VIVA_LIFECYCLE,
    // Só a mesa 3D pede o three (as mesmas URLs pinadas do Jogo 3D: nada novo na CSP); o palco 2D
    // continua script clássico. `?external=three` faz o addon usar o three do importmap.
    esmImportsByVariant: {
      [CENA_VIVA_3D_VARIANT]: {
        three: THREE_CDN,
        'three/addons/loaders/GLTFLoader.js': `${THREE_CDN}/examples/jsm/loaders/GLTFLoader.js?external=three`,
        'three/addons/utils/SkeletonUtils.js': `${THREE_CDN}/examples/jsm/utils/SkeletonUtils.js?external=three`,
      },
    },
  },
  ai: {
    promptContext: cenaVivaPromptContext,
  },
}

export { cenaVivaBlocks, cenaVivaManifest, cenaVivaToolboxCategory }
