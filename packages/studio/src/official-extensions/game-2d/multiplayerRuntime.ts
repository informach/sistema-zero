import { buildProjectRunContextRuntime } from '#extensions'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { composeGameTwoDEngineSource } from './runtime'
import { gameTwoDMultiplayerHostRuntime } from './runtime/multiplayerHost'

/** Carregado só pelo executor Multiplayer, separado do chunk dos jogos individuais. */
export const gameTwoDMultiplayerRuntimeSource =
  buildProjectRunContextRuntime() +
  '\n' +
  composeGameTwoDEngineSource(gameTwoDMultiplayerHostRuntime)
export const gameTwoDMultiplayerRuntime =
  buildProjectRunContextRuntime() +
  '\n' +
  compactOfficialRuntimeSource(composeGameTwoDEngineSource(gameTwoDMultiplayerHostRuntime), {
    trimIndent: true,
    stripBlockComments: true,
  })
