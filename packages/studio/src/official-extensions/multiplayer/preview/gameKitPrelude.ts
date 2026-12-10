/** A linha do Jogo 2D Avançado na prévia Multiplayer (Etapa 3). Baixada só por ela. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameKitMultiplayerRuntime } from '../../game-2d-advanced/multiplayerRuntime'
import { gameKitRuntime } from '../../game-2d-advanced/runtime'
import {
  exactMultiplayerRuntime,
  type MultiplayerPreviewEngine,
  PINTA_SCENE_REFUSAL,
  prepareEngineMultiplayerResources,
} from './enginePrelude'
import { MULTIPLAYER_PREVIEW_LOADING } from './enginePreludes'
import type { GameKitMultiplayerPreludeData } from './gameKitBootstrap'
import bundle from './gameKitBootstrap.generated.json'

export const GAME_2D_ADVANCED_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'game-2d-advanced',
  label: 'Jogo 2D Avançado',
  dimension: '2d',
  multiplayerRuntimeFor: exactMultiplayerRuntime(gameKitRuntime, gameKitMultiplayerRuntime),
  sceneRefusal: PINTA_SCENE_REFUSAL,
  loading: MULTIPLAYER_PREVIEW_LOADING['game-2d-advanced'],
  bootstrapSource: bundle.source,
})

export function prepareGameKitMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: GameKitMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(
    GAME_2D_ADVANCED_PREVIEW_ENGINE,
    resources,
    extensionIds,
    data,
  )
}
