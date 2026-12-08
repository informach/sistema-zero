import { StudioCreationRefusedError } from '@sistemazero/core/studio/creation-refusal'
import { ulid } from 'ulid'
import { type BuildWorkspaceStateOptions, buildWorkspaceStateFromIR } from '#blockly'
import { generateProjectFiles } from '#generators'
import { assignStableIdsToIR, type SZIRV2 } from '#ir'
import { findExtension, OFFICIAL_CATALOG } from '#official-extensions'
import { registerBlockContracts } from '../blockly/blockContracts'
import { createEmptyProject, type Project, type ProjectAsset } from '../core/project'
import { unavailableJavaScriptStarterBlocks } from '../studio/starter-blocks'

/**
 * Um projeto de blocos novo a partir de uma IR pronta: o caminho único da galeria de exemplos
 * (`KitGallery`) e da nova criação da Cena Viva (o palco ou a mesa 3D). Blocos, arquivos e
 * extensões instaladas saem da mesma IR, com os mesmos ids.
 */
export function buildProjectFromIR(
  name: string,
  templateIR: SZIRV2,
  options: {
    assets?: readonly ProjectAsset[]
    workspaceOptions?: BuildWorkspaceStateOptions
    grantedBlockIds?: readonly string[]
  } = {},
): Project {
  // The initial executable and saved blocks must use the same identities.
  // Otherwise first hydration replaces fallback event/cooldown keys and
  // navigates the running game during input. Keep template metadata and IDs.
  const ir = { ...templateIR, ...assignStableIdsToIR(templateIR, 'example') }
  // O construtor troca por código o bloco que não cabe no lugar dele, mas só conhece o lugar de
  // um bloco de extensão pelas regras registradas, e a galeria monta os blocos antes de o editor
  // registrar as extensões do projeto. Sem isto, um bloco fora do lugar (o "Dar corpo físico"
  // dentro de um "para cada" no jogo E) ia para o estado e a carga inteira falhava.
  for (const extension of ir.extensions) {
    const definition = findExtension(extension.extensionId)
    if (definition) registerBlockContracts(definition.blockly.blocks)
  }
  const blocksState = buildWorkspaceStateFromIR(ir, options.workspaceOptions)
  if (unavailableJavaScriptStarterBlocks(blocksState, options.grantedBlockIds).length > 0)
    throw new StudioCreationRefusedError(
      'Este ponto de partida usa blocos que você ainda não conquistou.',
    )
  return {
    ...createEmptyProject(ulid(), name),
    ir,
    blocksState,
    files: generateProjectFiles({ ir, projectName: name }),
    // Assets embutidos do exemplo (ex.: fundo por CSS) já nascem no projeto.
    ...(options.assets && options.assets.length > 0 ? { assets: [...options.assets] } : {}),
    installedExtensions: ir.extensions.map((ext) => ({
      id: ext.extensionId,
      version:
        OFFICIAL_CATALOG.find((c) => c.manifest.id === ext.extensionId)?.manifest.version ??
        '0.0.0',
      installedAt: Date.now(),
    })),
  }
}
