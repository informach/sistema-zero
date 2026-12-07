/**
 * Início oficial da partida do Jogo 3D Avançado (Etapa 3.3): o início comum dos motores em módulo
 * (`moduleEngineBootstrap.ts`) com a porta `registerGameKit3D`, o global `SZGameKit3D` e a sessão
 * do Jogo 3D Avançado.
 */
import {
  GAME_3D_ADVANCED_HOST_API_KEYS,
  type Game3dAdvancedHostApi,
  type Game3dAdvancedNativePresentation,
} from '../../game-3d-advanced/runtimeContract'
import { prepareGame3dAdvancedAuthoringSession } from '../adapters/game3dAdvancedAuthoringSession'
import { GAME_3D_ADVANCED_PRESENTATION } from '../adapters/game3dAdvancedPresentation'
import {
  installModuleEngineBootstrap,
  type ModuleEngineBootstrapSpec,
  type ModuleEngineMultiplayerPreludeData,
} from './moduleEngineBootstrap'

/** Os mesmos dados preparados dos outros motores. */
export type GameKit3DMultiplayerPreludeData = ModuleEngineMultiplayerPreludeData

const GAME_KIT_3D_BOOTSTRAP: ModuleEngineBootstrapSpec<Game3dAdvancedNativePresentation> = {
  registration: 'registerGameKit3D',
  globalName: 'SZGameKit3D',
  hostApiKeys: GAME_3D_ADVANCED_HOST_API_KEYS,
  prepare: ({ api, events, appearance, controls, hud, ...session }) =>
    prepareGame3dAdvancedAuthoringSession({
      ...session,
      engine: {
        api: api as Game3dAdvancedHostApi,
        events,
        appearance,
        descriptor: GAME_3D_ADVANCED_PRESENTATION,
        controls,
        hud,
      },
    }),
}

/** Devolve só o descarte; a abertura fecha quando o motor entrega a porta. */
export function installGameKit3DMultiplayerBootstrap(
  data: GameKit3DMultiplayerPreludeData,
  scope: Window = window,
) {
  return installModuleEngineBootstrap(GAME_KIT_3D_BOOTSTRAP, data, scope)
}
