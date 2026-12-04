/** Lazy packaging used by the actual Classic document recipe, never by project serialization. */
import {
  type ConfirmedSnapshot,
  copyRuleWireJson,
  MULTIPLAYER_LIMITS_V1,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { prepareConfirmedAuthoringView } from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext } from '@sistemazero/multiplayer-client/bridge'
import { uniqueExtensionIds } from '../../../extensions/runtime'
import { preparePreviewPrelude } from '../../../preview/executionPrelude'
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameTwoDMultiplayerRuntime } from '../../game-2d/multiplayerRuntime'
import { gameTwoDRuntime } from '../../game-2d/runtime'
import { multiplayerRuntimeSource } from '../runtime'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'
import bundle from './game2dBootstrap.generated.json'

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

export function prepareGame2dMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
): JavaScriptClassicResources {
  const ids = uniqueExtensionIds(extensionIds)
  const gameIndex = ids.indexOf('game-2d'),
    multiplayerIndex = ids.indexOf('multiplayer')
  // Replace exactly the two approved runtimes. Supplemental trusted scripts are appended by
  // the caller afterwards; regional engines require their admitted native compositor.
  if (
    ids.length !== 2 ||
    gameIndex < 0 ||
    multiplayerIndex < 0 ||
    resources.executionPrelude ||
    resources.extensionScripts.length !== 2 ||
    resources.extensionScripts[gameIndex] !== gameTwoDRuntime ||
    resources.extensionScripts[multiplayerIndex] !== multiplayerRuntimeSource
  )
    throw new Error(
      'Esta execução precisa do Jogo 2D e do Multiplayer preparados para o mesmo projeto.',
    )
  const checked = validateRules(data.rules),
    declarations = validateRules(data.declarationRules)
  if (!checked.ok || !declarations.ok || checked.value.dimension !== '2d')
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
    `(function(){var __szInstallMultiplayer;${bundle.source}\n` +
    `var prepared=__szInstallMultiplayer(JSON.parse(${JSON.stringify(serialized)}));` +
    `try{${gameTwoDMultiplayerRuntime}\nprepared.finish();}catch(error){prepared.dispose();throw error;}})();`
  return { ...resources, extensionScripts: [], executionPrelude: preparePreviewPrelude(source) }
}
