import { buildProjectRunContextRuntime } from '#extensions'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { composeGameKitEngineSource, type GameKitNativeHostHooks } from './runtime'
import {
  gameKitMultiplayerCampaignDraw,
  gameKitMultiplayerCharacterCreated,
  gameKitMultiplayerDeclarations,
  gameKitMultiplayerEntityVisible,
  gameKitMultiplayerFramePaint,
  gameKitMultiplayerFramePaintHud,
  gameKitMultiplayerFramePrepare,
  gameKitMultiplayerHostRuntime,
} from './runtime/multiplayerHost'

/** Os ganchos privados que só a variante Multiplayer recebe. */
export const GAME_KIT_MULTIPLAYER_HOOKS: GameKitNativeHostHooks = Object.freeze({
  declarations: gameKitMultiplayerDeclarations,
  characterCreated: gameKitMultiplayerCharacterCreated,
  entityVisible: gameKitMultiplayerEntityVisible,
  framePrepare: gameKitMultiplayerFramePrepare,
  framePaint: gameKitMultiplayerFramePaint,
  framePaintHud: gameKitMultiplayerFramePaintHud,
  campaignDraw: gameKitMultiplayerCampaignDraw,
})

/** Carregado só pelo executor Multiplayer, separado do chunk dos jogos individuais. */
export const gameKitMultiplayerRuntimeSource = composeGameKitEngineSource(
  gameKitMultiplayerHostRuntime,
  GAME_KIT_MULTIPLAYER_HOOKS,
)
export const gameKitMultiplayerRuntime =
  buildProjectRunContextRuntime() +
  '\n' +
  compactOfficialRuntimeSource(gameKitMultiplayerRuntimeSource, { trimIndent: true })
