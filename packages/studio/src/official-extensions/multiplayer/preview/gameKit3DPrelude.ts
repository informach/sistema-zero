/** A linha do Jogo 3D Avançado na prévia Multiplayer (Etapa 3.3). Baixada só por ela. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { gameKit3DMultiplayerRuntimeFor } from '../../game-3d-advanced/multiplayerRuntime'
import { type MultiplayerPreviewEngine, prepareEngineMultiplayerResources } from './enginePrelude'
import { MULTIPLAYER_PREVIEW_LOADING } from './enginePreludes'
import type { GameKit3DMultiplayerPreludeData } from './gameKit3DBootstrap'
import bundle from './gameKit3DBootstrap.generated.json'

export const GAME_KIT_3D_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'game-3d-advanced',
  label: 'Jogo 3D Avançado',
  dimension: '3d',
  multiplayerRuntimeFor: gameKit3DMultiplayerRuntimeFor,
  // O documento da partida leva o módulo das cenas (MP-37): as duas variantes do runtime (com e sem
  // o cenário) abrem a partida; esta frase só sai para um runtime que não é nenhuma delas.
  sceneRefusal:
    'Este Jogo 3D Avançado não é o preparado para a partida com quatro jogadores. Abra o projeto de novo. Seu projeto foi preservado.',
  loading: MULTIPLAYER_PREVIEW_LOADING['game-3d-advanced'],
  bootstrapSource: bundle.source,
})

export function prepareGameKit3DMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: GameKit3DMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(
    GAME_KIT_3D_PREVIEW_ENGINE,
    resources,
    extensionIds,
    data,
  )
}
