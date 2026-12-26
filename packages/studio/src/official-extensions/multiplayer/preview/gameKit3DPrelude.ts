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
  // O documento da partida ainda não leva o módulo das cenas do Molda.
  sceneRefusal:
    'Este projeto usa um cenário do Molda (bloco loadScene), que ainda não abre a partida com quatro jogadores. Para jogar junto, troque o cenário por o chão e as plataformas do próprio Jogo 3D Avançado. Seu projeto foi preservado.',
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
