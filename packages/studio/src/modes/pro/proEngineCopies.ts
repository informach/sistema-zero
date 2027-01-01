import {
  STUDIO_PRO_ENGINE_COPIES as PRO_ENGINE_COPIES,
  STUDIO_PRO_ENGINE_EXTENSION_IDS as PRO_ENGINE_EXTENSION_IDS,
  STUDIO_PRO_ENGINE_VARIANTS as PRO_ENGINE_VARIANTS,
  type StudioProEngineExtensionId as ProEngineExtensionId,
  type StudioProEngineInventory as ProEngineInventory,
  type StudioProEngineVariant as ProEngineVariant,
  studioProEngineCopyPath as proEngineCopyPath,
  STUDIO_PRO_3D_PLATFORM_FILES,
  studioProEngineCopyEquivalent,
} from '@sistemazero/core/studio/pro-engine-copies'
import { type StudioProPlatformFiles, studioProDigest } from '@sistemazero/core/studio/pro-revision'
import { isDocumentRecord } from '../../core/projectDocument'
import type { ProjectTree } from '../../core/proProject'
import { loadExtensionBootstrapScript } from '../../extensions/runtime'
import { findExtension } from '../../official-extensions'
import {
  type ProMultiplayerCopy,
  type ProMultiplayerEngineCopies,
  type ProMultiplayerEngineId,
  type ProMultiplayerInventory,
  proMultiplayerCopyPaths,
} from './multiplayerDescriptor'

/**
 * "Atualizar o motor" no Pro (decisão de 23/11/2026: sem troca automática, com uma troca segura).
 * A conversão para o Pro escreve o motor 2D como arquivo do projeto (`public/sz-ext/<id>.js`) e ele
 * fica parado na versão daquele dia. Só oferecemos o motor de agora quando a cópia ainda é, byte a
 * byte, um motor que o próprio Estúdio escreveu: o inventário do core
 * (`@sistemazero/core/studio/pro-engine-copies`, o mesmo que os servidores usam) guarda o sha256 de
 * cada cópia publicada. Uma cópia que não está lá foi editada (ou é de antes de 13/08, quando a
 * fonte ainda morava dentro do motor) e não é trocada nem oferecida.
 */
export {
  PRO_ENGINE_COPIES,
  PRO_ENGINE_EXTENSION_IDS,
  PRO_ENGINE_VARIANTS,
  type ProEngineExtensionId,
  type ProEngineInventory,
  type ProEngineVariant,
  proEngineCopyPath,
}
export const PRO_ENGINE_COPY_PATHS = PRO_ENGINE_EXTENSION_IDS.map(proEngineCopyPath)

/** Os dois textos que a conversão escreve hoje para o motor (os mesmos que o build regional aceita). */
export async function currentProEngineCopies(
  extensionId: ProEngineExtensionId,
): Promise<Record<ProEngineVariant, string>> {
  const extension = findExtension(extensionId)
  if (!extension) throw new Error(`O motor ${extensionId} não está disponível neste Estúdio.`)
  const [full, withoutScene] = await Promise.all([
    loadExtensionBootstrapScript(extension),
    loadExtensionBootstrapScript(extension, { code: '' }),
  ])
  return { completo: full, 'sem-cenario-pinta': withoutScene }
}

/**
 * As cópias do motor que a revisão do Pro aceita como da plataforma, nos caminhos do motor entre
 * `paths`: os hashes publicados de 2D e 3D e os das duas variantes 2D de agora. A cópia tem
 * perto de 400 mil caracteres, acima do teto de 256 mil por arquivo da revisão; com um destes
 * sha256 ela fica na revisão e no hash, mas fora do orçamento dos arquivos da criança. Uma cópia
 * editada (ou o motor de um jogo em outro caminho) é dela e segue o teto como qualquer arquivo.
 * `undefined` quando nenhum caminho é do motor: nada a carregar.
 */
export async function proEngineRevisionFiles(
  paths: Iterable<string>,
  known: ProEngineInventory = PRO_ENGINE_COPIES,
): Promise<StudioProPlatformFiles | undefined> {
  const present = new Set(paths)
  const files: Record<string, string[]> = {}
  for (const [path, digests] of Object.entries(STUDIO_PRO_3D_PLATFORM_FILES)) {
    if (present.has(path)) files[path] = [...digests]
  }
  for (const extensionId of PRO_ENGINE_EXTENSION_IDS) {
    const path = proEngineCopyPath(extensionId)
    if (!present.has(path)) continue
    const current = await currentProEngineCopies(extensionId)
    const digests = await Promise.all(
      PRO_ENGINE_VARIANTS.map((variant) => studioProDigest(current[variant])),
    )
    files[path] = [
      ...new Set([
        ...PRO_ENGINE_VARIANTS.flatMap((variant) => known[extensionId][variant]),
        ...digests,
      ]),
    ]
  }
  return Object.keys(files).length ? files : undefined
}

export type ProEngineCopyState =
  | { kind: 'current' }
  | { kind: 'known'; variant: ProEngineVariant }
  | { kind: 'changed' }

export async function classifyProEngineCopy(
  extensionId: ProEngineExtensionId,
  content: string,
  known: ProEngineInventory = PRO_ENGINE_COPIES,
): Promise<ProEngineCopyState> {
  const current = await currentProEngineCopies(extensionId)
  if (PRO_ENGINE_VARIANTS.some((variant) => current[variant] === content))
    return { kind: 'current' }
  const digest = await studioProDigest(content)
  const currentDigests = await Promise.all(
    PRO_ENGINE_VARIANTS.map((variant) => studioProDigest(current[variant])),
  )
  if (
    currentDigests.some((currentDigest) =>
      studioProEngineCopyEquivalent(extensionId, currentDigest, digest),
    )
  )
    return { kind: 'current' }
  const variant = PRO_ENGINE_VARIANTS.find((name) => known[extensionId][name].includes(digest))
  return variant ? { kind: 'known', variant } : { kind: 'changed' }
}

/**
 * MP-44: cada texto que a conversão para o Pro pode escrever como cópia de um dos cinco motores
 * JavaScript, por variante do runtime individual. Os 2D são as duas variantes de agora
 * (`currentProEngineCopies`); os 3D, as combinações do Kit Plataforma (só no Jogo 3D) e do cenário
 * do Molda que `bootstrapVariant` escolhe pelo código. O nome `completo` é a variante `''`.
 */
export async function currentProEngineVariantCopies(
  engineId: ProMultiplayerEngineId,
): Promise<Array<{ variant: string; content: string }>> {
  if (engineId === 'game-2d' || engineId === 'game-2d-advanced') {
    const copies = await currentProEngineCopies(engineId)
    return PRO_ENGINE_VARIANTS.map((variant) => ({ variant, content: copies[variant] }))
  }
  const { WITHOUT_SCENE_VARIANT } = await import('../../official-extensions/sceneVariant')
  const scene = ['', WITHOUT_SCENE_VARIANT]
  let variants: string[]
  let compose: (variant: string) => string
  if (engineId === 'game-3d') {
    const { GAME_3D_WITHOUT_PLATFORM_VARIANT } = await import(
      '../../official-extensions/game-3d/platformKitVariant'
    )
    variants = ['', GAME_3D_WITHOUT_PLATFORM_VARIANT].flatMap((kit) =>
      scene.map((part) => [kit, part].filter(Boolean).join('+')),
    )
    compose = (await import('../../official-extensions/game-3d/runtime'))
      .gameThreeDRuntimeForVariant
  } else if (engineId === 'game-3d-advanced') {
    variants = scene
    compose = (await import('../../official-extensions/game-3d-advanced/runtime'))
      .gameKit3DRuntimeForVariant
  } else {
    variants = scene
    compose = (await import('../../official-extensions/world-3d/runtime')).world3DRuntimeForVariant
  }
  return variants.map((variant) => ({ variant: variant || 'completo', content: compose(variant) }))
}

/** A porta nativa de cada motor: a mesma troca que a partida faz (`preview/*Prelude.ts`). */
async function multiplayerRuntimeFor(
  engineId: ProMultiplayerEngineId,
): Promise<(individual: string) => string | null> {
  if (engineId === 'game-2d')
    return (await import('../../official-extensions/multiplayer/preview/game2dPrelude'))
      .GAME_2D_PREVIEW_ENGINE.multiplayerRuntimeFor
  if (engineId === 'game-2d-advanced')
    return (await import('../../official-extensions/multiplayer/preview/gameKitPrelude'))
      .GAME_2D_ADVANCED_PREVIEW_ENGINE.multiplayerRuntimeFor
  // MP-50: o Pro leva o carregador do cenário do Molda que a conversão escreve antes do motor (a
  // regra da página o confere), então as quatro variantes do Jogo 3D abrem a partida (MP-36). O
  // Jogo 3D Avançado do Pro com o cenário (MP-37) continua só no modo Blocos.
  if (engineId === 'game-3d')
    return (await import('../../official-extensions/game-3d/multiplayerRuntime'))
      .gameThreeDMultiplayerRuntimeFor
  if (engineId === 'game-3d-advanced')
    return (await import('../../official-extensions/game-3d-advanced/multiplayerRuntime'))
      .gameKit3DMultiplayerRuntimeWithoutSceneFor
  // O Mundo 3D do Pro (MP-44) abre as duas variantes desde 31/12/2026, como o Clássico desde a
  // MP-38: com o cenário do Molda, a foto do mundo e o jogo da partida vão ao compilador (a árvore do
  // Pro com o carregador do cenário e os materiais do cenário), e o mapa leva o chão do cenário.
  return (await import('../../official-extensions/world-3d/multiplayerRuntime'))
    .world3DMultiplayerRuntimeFor
}

async function currentProMultiplayerEngineCopies(
  engineId: ProMultiplayerEngineId,
): Promise<ProMultiplayerEngineCopies> {
  const accept = await multiplayerRuntimeFor(engineId)
  const qualified: ProMultiplayerCopy[] = []
  const scene: ProMultiplayerCopy[] = []
  for (const { variant, content } of await currentProEngineVariantCopies(engineId))
    (accept(content) === null ? scene : qualified).push({
      variant,
      sha256: await studioProDigest(content),
    })
  return { qualified, scene }
}

/**
 * MP-44: a tabela de qualificação de agora. Uma variante é qualificada quando a porta nativa da
 * partida a aceita (há a variante Multiplayer exata dela); as outras de agora levam um cenário.
 * O SDK é a cópia do Multiplayer que a conversão escreve. `gen:pro-engine-copies` grava esta
 * tabela em `multiplayerCopies.generated.json` e o teste confere que ela é a de agora.
 */
export async function currentProMultiplayerInventory(): Promise<ProMultiplayerInventory> {
  const multiplayer = findExtension('multiplayer')
  if (!multiplayer) throw new Error('O Multiplayer não está disponível neste Estúdio.')
  const sdk = await studioProDigest(await loadExtensionBootstrapScript(multiplayer))
  // Antes do JSDoc de attachRun, a conversão gravava o mesmo programa sem a anotação.
  // Só reconheça essa cópia enquanto o programa de hoje for o registrado com a anotação.
  const annotated = '6dca9ff86e5b1fb51b53e5a20dede6710bf1f46025c3cfc3227bd7ebb0251a98'
  const previous = '38cca829e86e2b6fb21d2235fd3ce6ae9330185e20564b5fed273741d4d6c65e'
  return {
    engines: {
      'game-2d': await currentProMultiplayerEngineCopies('game-2d'),
      'game-2d-advanced': await currentProMultiplayerEngineCopies('game-2d-advanced'),
      'game-3d': await currentProMultiplayerEngineCopies('game-3d'),
      'game-3d-advanced': await currentProMultiplayerEngineCopies('game-3d-advanced'),
      'world-3d': await currentProMultiplayerEngineCopies('world-3d'),
    },
    sdk: sdk === annotated ? [sdk, previous] : [sdk],
    sceneLoader: [
      // Projetos Pro convertidos antes das missões mantêm o leitor original.
      '1cb78a29140f3952ce04dc34ff262434242fa85be0a936fce54a6d7d583b7a29',
      await studioProDigest(
        (await (await import('../../three/scene3dResources')).carregarModuloDeCenas3D()).script,
      ),
    ],
  }
}

/**
 * As duas cópias que a conversão escreve hoje para um motor com o Multiplayer, já qualificadas:
 * o motor (a primeira variante aceita pela porta nativa) e o Multiplayer, nos caminhos de
 * `proMultiplayerCopyPaths`. Usado por quem monta um projeto Pro igual ao convertido.
 */
export async function currentProMultiplayerCopies(
  engineId: ProMultiplayerEngineId,
): Promise<Record<string, { kind: 'file'; content: string }>> {
  const accept = await multiplayerRuntimeFor(engineId)
  const engine = (await currentProEngineVariantCopies(engineId)).find(
    (copy) => accept(copy.content) !== null,
  )
  const multiplayer = findExtension('multiplayer')
  if (!engine || !multiplayer)
    throw new Error(`O ${engineId} não tem uma cópia que abra a partida neste Estúdio.`)
  const paths = proMultiplayerCopyPaths(engineId)
  return {
    [paths.engine]: { kind: 'file', content: engine.content },
    [paths.sdk]: { kind: 'file', content: await loadExtensionBootstrapScript(multiplayer) },
  }
}

export interface ProEngineCopyUpdate {
  path: string
  extensionId: ProEngineExtensionId
  variant: ProEngineVariant
  /** A cópia que está no projeto, exatamente como foi conferida. */
  before: string
  /** O motor de agora, na mesma variante da cópia antiga. */
  content: string
}

/**
 * As trocas de motor que este projeto pode receber, ou `null` quando não há o que oferecer. Basta
 * uma cópia editada (ou um caminho do motor que não é arquivo) para nada ser oferecido: a troca é
 * do projeto inteiro ou de nenhum arquivo.
 */
export async function proEngineUpdatePlan(
  tree: Readonly<ProjectTree> | undefined,
  known: ProEngineInventory = PRO_ENGINE_COPIES,
): Promise<ProEngineCopyUpdate[] | null> {
  const updates: ProEngineCopyUpdate[] = []
  for (const extensionId of PRO_ENGINE_EXTENSION_IDS) {
    const path = proEngineCopyPath(extensionId)
    const node: unknown = tree?.[path]
    if (node === undefined) continue
    if (!isDocumentRecord(node) || node.kind !== 'file' || typeof node.content !== 'string')
      return null
    const state = await classifyProEngineCopy(extensionId, node.content, known)
    if (state.kind === 'changed') return null
    if (state.kind === 'known')
      updates.push({
        path,
        extensionId,
        variant: state.variant,
        before: node.content,
        content: (await currentProEngineCopies(extensionId))[state.variant],
      })
  }
  return updates.length ? updates : null
}
