/** Lazy packaging used by the actual Classic document recipe, never by project serialization. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameTwoDMultiplayerRuntime } from '../../game-2d/multiplayerRuntime'
import { gameTwoDRuntime } from '../../game-2d/runtime'
import { type MultiplayerPreviewEngine, prepareEngineMultiplayerResources } from './enginePrelude'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'
import bundle from './game2dBootstrap.generated.json'

export const GAME_2D_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'game-2d',
  label: 'Jogo 2D',
  dimension: '2d',
  individualRuntime: gameTwoDRuntime,
  multiplayerRuntime: gameTwoDMultiplayerRuntime,
  bootstrapSource: bundle.source,
})

export function prepareGame2dMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(GAME_2D_PREVIEW_ENGINE, resources, extensionIds, data)
}
