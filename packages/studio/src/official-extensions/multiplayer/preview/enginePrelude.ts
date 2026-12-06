/**
 * Empacotamento comum da prévia Multiplayer de um motor JavaScript (Etapa 3). Usado só pela
 * receita real do documento clássico, nunca pela serialização do projeto. Cada motor entra com a
 * sua linha: o runtime individual que a prévia normal carregaria, a variante Multiplayer com a
 * porta nativa e o bootstrap oficial empacotado (`scripts/gen-multiplayer-bootstrap.ts`).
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
  /** O runtime que a prévia individual carrega: a prévia Multiplayer o troca pela variante. */
  readonly individualRuntime: string
  /** A variante com a porta nativa privada, carregada só aqui. */
  readonly multiplayerRuntime: string
  /** O bootstrap empacotado, que define `__szInstallMultiplayer`. */
  readonly bootstrapSource: string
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
  if (
    ids.length === 2 &&
    gameIndex >= 0 &&
    resources.extensionScripts.length === 2 &&
    resources.extensionScripts[gameIndex] !== engine.individualRuntime
  )
    // O motor composto com o cenário do mapa 2D (Pinta) não é o individual sem cenário.
    throw new Error(
      'Este projeto usa um cenário do Pinta, que ainda não abre a partida com quatro jogadores. Seu projeto foi preservado.',
    )
  if (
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
  })
  const maximum = MULTIPLAYER_LIMITS_V1.maxCheckpointBytes + 3 * MULTIPLAYER_LIMITS_V1.maxRulesBytes
  if (new TextEncoder().encode(serialized).byteLength > maximum)
    throw new Error('A execução preparada excede o espaço desta participação.')
  const source =
    `(function(){var __szInstallMultiplayer;${engine.bootstrapSource}\n` +
    `var prepared=__szInstallMultiplayer(JSON.parse(${JSON.stringify(serialized)}));` +
    `try{${engine.multiplayerRuntime}\nprepared.finish();}catch(error){prepared.dispose();throw error;}})();`
  return { ...resources, extensionScripts: [], executionPrelude: preparePreviewPrelude(source) }
}
