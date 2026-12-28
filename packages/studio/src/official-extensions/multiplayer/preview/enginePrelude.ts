/**
 * Empacotamento comum da prévia Multiplayer de um motor JavaScript (Etapa 3). Usado só pela
 * receita real do documento clássico, nunca pela serialização do projeto. Cada motor entra com a
 * sua linha: como achar a variante Multiplayer (com a porta nativa) do runtime individual que a
 * prévia normal carregou, como o motor carrega e o bootstrap oficial empacotado
 * (`scripts/gen-multiplayer-bootstrap.ts`).
 */
import {
  type ConfirmedSnapshot,
  copyRuleWireJson,
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { prepareConfirmedAuthoringView } from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext } from '@sistemazero/multiplayer-client/bridge'
import { uniqueExtensionIds } from '../../../extensions/runtime'
import { preparePreviewPrelude } from '../../../preview/executionPrelude'
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { multiplayerRuntimeSource } from '../runtime'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'

/** A linha de um motor na prévia Multiplayer. */
export interface MultiplayerPreviewEngine {
  readonly engineId: string
  /** O nome do motor nas mensagens ("Jogo 2D"). */
  readonly label: string
  readonly dimension: RulesArtifact['dimension']
  /**
   * A variante com a porta nativa privada, carregada só aqui, do runtime individual que a prévia
   * carregou para o projeto; `null` quando aquele runtime não é um que a partida aceita (o motor
   * composto com um cenário).
   */
  multiplayerRuntimeFor(individual: string): string | null
  /** A frase da recusa do motor composto com um cenário. */
  readonly sceneRefusal: string
  /**
   * `classic`: o motor é um script clássico e roda dentro do início preparado, que fecha a
   * abertura logo depois dele (Jogo 2D, 2D Avançado). `module`: o motor é um módulo (importa o
   * `three`) que o navegador roda depois de ler a página, antes do script da criança; ele mesmo
   * entrega a porta e fecha a abertura (Jogo 3D).
   */
  readonly loading: 'classic' | 'module'
  /** O bootstrap empacotado, que define `__szInstallMultiplayer`. */
  readonly bootstrapSource: string
}

/** A frase do motor 2D composto com o cenário do mapa 2D (Pinta). */
export const PINTA_SCENE_REFUSAL =
  'Este projeto usa um cenário do Pinta, que ainda não abre a partida com quatro jogadores. Seu projeto foi preservado.'

/** Um motor com um runtime individual só: a variante é aceita só para ele. */
export function exactMultiplayerRuntime(
  individual: string,
  multiplayer: string,
): (loaded: string) => string | null {
  return (loaded) => (loaded === individual ? multiplayer : null)
}

function capturedInitial(data: Game2dMultiplayerPreludeData): ConfirmedSnapshot {
  let captured: ConfirmedSnapshot | null = null
  const view = prepareConfirmedAuthoringView({
    rules: data.rules,
    context: data.context,
    initial: data.initial,
    onError(error) {
      throw error
    },
    onConfirmed(snapshot) {
      captured = snapshot
    },
  })
  view.dispose()
  if (captured === null)
    throw new Error('A confirmação inicial desta participação não foi preparada.')
  return captured
}

/**
 * Os dados de UMA participação, validados e serializados: as regras, o contexto, a origem de quem
 * executa, a confirmação inicial e a apresentação. É o que o bootstrap recebe.
 */
export function engineMultiplayerPreludeData(
  engine: Pick<MultiplayerPreviewEngine, 'dimension'>,
  data: Game2dMultiplayerPreludeData,
): string {
  const checked = validateRules(data.rules),
    declarations = validateRules(data.declarationRules)
  if (!checked.ok || !declarations.ok || checked.value.dimension !== engine.dimension)
    throw new Error('Confira as regras preparadas para esta partida.')
  const context = captureBridgeContext(data.context)
  const parent = new URL(data.parentOrigin)
  if (parent.origin !== data.parentOrigin || !['https:', 'http:'].includes(parent.protocol))
    throw new Error('A origem de quem executa a partida não é válida.')
  const metadata = copyRuleWireJson(
    {
      appearance: data.appearance,
      controls: { movement: data.controls.movement, buttons: data.controls.buttons },
      // O mapa publicado do Mundo 3D: geometria limitada pelos mesmos tetos das regras.
      ...(data.engineData === undefined ? {} : { engineData: data.engineData }),
    },
    MULTIPLAYER_LIMITS_V1.maxRulesBytes,
  )
  if (
    !metadata.ok ||
    !metadata.value ||
    typeof metadata.value !== 'object' ||
    !('appearance' in metadata.value) ||
    !('controls' in metadata.value)
  )
    throw new Error('A apresentação preparada da partida não é válida.')
  const serialized = JSON.stringify({
    parentOrigin: parent.origin,
    context,
    rules: checked.value,
    declarationRules: declarations.value,
    initial: capturedInitial(data),
    appearance: metadata.value.appearance,
    controls: metadata.value.controls,
    ...('engineData' in metadata.value ? { engineData: metadata.value.engineData } : {}),
  })
  const maximum = MULTIPLAYER_LIMITS_V1.maxCheckpointBytes + 3 * MULTIPLAYER_LIMITS_V1.maxRulesBytes
  if (new TextEncoder().encode(serialized).byteLength > maximum)
    throw new Error('A execução preparada excede o espaço desta participação.')
  return serialized
}

/**
 * O início preparado de UMA participação, em texto: o bootstrap oficial com os dados. Num motor
 * clássico, o texto leva o runtime Multiplayer e fecha a abertura logo depois dele (`finish`); num
 * motor em módulo, leva só o início (o próprio motor entrega a porta e fecha a abertura).
 */
export function engineMultiplayerPreludeSource(
  engine: MultiplayerPreviewEngine,
  multiplayerRuntime: string,
  data: Game2dMultiplayerPreludeData,
): string {
  const serialized = engineMultiplayerPreludeData(engine, data)
  const install =
    `(function(){var __szInstallMultiplayer;${engine.bootstrapSource}\n` +
    `var prepared=__szInstallMultiplayer(JSON.parse(${JSON.stringify(serialized)}));`
  // O motor em módulo entrega a porta sozinho, depois de a página ser lida.
  if (engine.loading === 'module') return `${install}})();`
  return (
    install +
    `try{${multiplayerRuntime}\nprepared.finish();}catch(error){prepared.dispose();throw error;}})();`
  )
}

export function prepareEngineMultiplayerResources(
  engine: MultiplayerPreviewEngine,
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
): JavaScriptClassicResources {
  const ids = uniqueExtensionIds(extensionIds)
  const gameIndex = ids.indexOf(engine.engineId),
    multiplayerIndex = ids.indexOf('multiplayer')
  // Troca exatamente os dois runtimes aprovados. Os scripts confiáveis suplementares entram
  // depois, por quem chama; motores regionais exigem o compositor nativo admitido.
  const loaded = resources.extensionScripts[gameIndex]
  const multiplayerRuntime =
    typeof loaded === 'string' ? engine.multiplayerRuntimeFor(loaded) : null
  if (
    ids.length === 2 &&
    gameIndex >= 0 &&
    resources.extensionScripts.length === 2 &&
    multiplayerRuntime === null
  )
    // O motor composto com um cenário não é nenhuma das variantes aceitas sem cenário.
    throw new Error(engine.sceneRefusal)
  if (
    multiplayerRuntime === null ||
    ids.length !== 2 ||
    gameIndex < 0 ||
    multiplayerIndex < 0 ||
    resources.executionPrelude ||
    resources.extensionScripts.length !== 2 ||
    resources.extensionScripts[multiplayerIndex] !== multiplayerRuntimeSource
  )
    throw new Error(
      `Esta execução precisa do ${engine.label} e do Multiplayer preparados para o mesmo projeto.`,
    )
  const source = engineMultiplayerPreludeSource(engine, multiplayerRuntime, data)
  if (engine.loading === 'module')
    // O motor em módulo entra no lugar dos dois runtimes e entrega a porta sozinho, depois de a
    // página ser lida e antes do script deferido da criança.
    return {
      ...resources,
      extensionScripts: [multiplayerRuntime],
      executionPrelude: preparePreviewPrelude(source),
    }
  return { ...resources, extensionScripts: [], executionPrelude: preparePreviewPrelude(source) }
}
