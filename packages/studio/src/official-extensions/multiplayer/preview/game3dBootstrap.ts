/**
 * Início oficial da partida do Jogo 3D (Etapa 3.2): o início comum dos motores em módulo
 * (`moduleEngineBootstrap.ts`) com a porta `registerGame3d`, o global `SZGame3D` e a sessão do
 * Jogo 3D.
 */

import type { Game3dNativePresentation } from '../../game-3d/runtimeContract'
import { GAME_3D_HOST_API_KEYS, type Game3dHostApi } from '../../game-3d/runtimeContract'
import { prepareGame3dAuthoringSession } from '../adapters/game3dAuthoringSession'
import { GAME_3D_PRESENTATION } from '../adapters/game3dPresentation'
import {
  installModuleEngineBootstrap,
  type ModuleEngineBootstrapSpec,
  type ModuleEngineMultiplayerPreludeData,
} from './moduleEngineBootstrap'

/** Os mesmos dados preparados dos outros motores. */
export type Game3dMultiplayerPreludeData = ModuleEngineMultiplayerPreludeData

const GAME_3D_BOOTSTRAP: ModuleEngineBootstrapSpec<Game3dNativePresentation> = {
  registration: 'registerGame3d',
  globalName: 'SZGame3D',
  hostApiKeys: GAME_3D_HOST_API_KEYS,
  prepare: ({ api, events, appearance, controls, hud, ...session }) =>
    prepareGame3dAuthoringSession({
      ...session,
      engine: {
        api: api as Game3dHostApi,
        events,
        appearance,
        descriptor: GAME_3D_PRESENTATION,
        controls,
        approvedAsset: () => false,
        hud,
      },
    }),
}

/** Devolve só o descarte; a abertura fecha quando o motor entrega a porta. */
export function installGame3dMultiplayerBootstrap(
  data: Game3dMultiplayerPreludeData,
  scope: Window = window,
) {
  return installModuleEngineBootstrap(GAME_3D_BOOTSTRAP, data, scope)
}
