/** A linha do Jogo 3D na prévia Multiplayer (Etapa 3). Baixada só por ela. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameThreeDMultiplayerRuntimeFor } from '../../game-3d/multiplayerRuntime'
import { type MultiplayerPreviewEngine, prepareEngineMultiplayerResources } from './enginePrelude'
import { MULTIPLAYER_PREVIEW_LOADING } from './enginePreludes'
import type { Game3dMultiplayerPreludeData } from './game3dBootstrap'
import bundle from './game3dBootstrap.generated.json'

export const GAME_3D_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'game-3d',
  label: 'Jogo 3D',
  dimension: '3d',
  multiplayerRuntimeFor: gameThreeDMultiplayerRuntimeFor,
  // O documento da partida leva o módulo das cenas (MP-36): as quatro variantes do runtime abrem
  // a partida; esta frase só sai para um runtime que não é nenhuma delas.
  sceneRefusal:
    'Este Jogo 3D não é o preparado para a partida com quatro jogadores. Abra o projeto de novo. Seu projeto foi preservado.',
  loading: MULTIPLAYER_PREVIEW_LOADING['game-3d'],
  bootstrapSource: bundle.source,
})

export function prepareGame3dMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game3dMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(GAME_3D_PREVIEW_ENGINE, resources, extensionIds, data)
}
