/** A linha do Mundo 3D na prévia Multiplayer (Etapa 3.4). Baixada só por ela. */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { world3DMultiplayerRuntimeFor } from '../../world-3d/multiplayerRuntime'
import { type MultiplayerPreviewEngine, prepareEngineMultiplayerResources } from './enginePrelude'
import { MULTIPLAYER_PREVIEW_LOADING } from './enginePreludes'
import type { World3dMultiplayerPreludeData } from './world3dBootstrap'
import bundle from './world3dBootstrap.generated.json'

export const WORLD_3D_PREVIEW_ENGINE: MultiplayerPreviewEngine = Object.freeze({
  engineId: 'world-3d',
  label: 'Mundo 3D',
  dimension: '3d',
  multiplayerRuntimeFor: world3DMultiplayerRuntimeFor,
  // O mapa publicado ainda não leva o cenário do Molda (MP-38).
  sceneRefusal:
    'Este projeto usa um cenário do Molda (bloco loadScene), que ainda não abre a partida com quatro jogadores. Para jogar junto, troque o cenário por o terreno do próprio Mundo 3D (os blocos de terreno, água e natureza). Seu projeto foi preservado.',
  loading: MULTIPLAYER_PREVIEW_LOADING['world-3d'],
  bootstrapSource: bundle.source,
})

export function prepareWorld3dMultiplayerResources(
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: World3dMultiplayerPreludeData,
): JavaScriptClassicResources {
  return prepareEngineMultiplayerResources(WORLD_3D_PREVIEW_ENGINE, resources, extensionIds, data)
}
