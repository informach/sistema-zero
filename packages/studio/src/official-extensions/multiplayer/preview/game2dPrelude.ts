/** Lazy packaging used by the actual Classic document recipe, never by project serialization. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameTwoDMultiplayerRuntime } from '../../game-2d/multiplayerRuntime'
import { gameTwoDRuntime } from '../../game-2d/runtime'
import {
  exactMultiplayerRuntime,
  type MultiplayerPreviewEngine,
  PINTA_SCENE_REFUSAL,
  prepareEngineMultiplayerResources,
} from './enginePrelude'
import { MULTIPLAYER_PREVIEW_LOADING } from './enginePreludes'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'
import bundle from './game2dBootstrap.generated.json'

export const GAME_2D_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'game-2d',
  label: 'Jogo 2D',
  dimension: '2d',
  multiplayerRuntimeFor: exactMultiplayerRuntime(gameTwoDRuntime, gameTwoDMultiplayerRuntime),
  sceneRefusal: PINTA_SCENE_REFUSAL,
  loading: MULTIPLAYER_PREVIEW_LOADING['game-2d'],
  bootstrapSource: bundle.source,
})

export function prepareGame2dMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(GAME_2D_PREVIEW_ENGINE, resources, extensionIds, data)
}
