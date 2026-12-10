/** Official execution composition. Only api is installed in the authored document. */
import { multiplayerActionChannel, validateRules } from '@sistemazero/core/multiplayer'
import {
  AuthoringStateError,
  type PreparedAuthoringSessionOptions,
  prepareAuthoringSession,
} from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import type { GameTwoDNativePresentation, GameTwoDSprite } from '../../game-2d/runtimeContract'
import { createGame2dAdapter } from './game2d'
import { createGame2dAuthoringPresentation } from './game2dAuthoringPresentation'
import { createGame2dRuntimeBridge, type Game2dBridgeOptions } from './game2dRuntimeBridge'

export interface Game2dAuthoringSessionOptions
  extends Omit<PreparedAuthoringSessionOptions<GameTwoDSprite>, 'presentation' | 'onConfirmed'> {
  readonly engine: Game2dBridgeOptions
  readonly native: GameTwoDNativePresentation
}

export function prepareGame2dAuthoringSession(options: Game2dAuthoringSessionOptions) {
  let sdkOwnsOpening = false
  try {
    return composeGame2dAuthoringSession(options, () => {
      sdkOwnsOpening = true
    })
  } catch (error) {
    if (!sdkOwnsOpening) {
      // Even an invalid engine/rules preparation owns the bridge that is physically opening.
      // Observe through captured intrinsics; no child then-hook receives this capability.
      void observeBridgePromise(
        options.connection,
        (connection) => {
          try {
            applyCaptured(connection.dispose, connection, [])
          } catch (releaseError) {
            reportPreparationFailure(options, releaseError)
          }
        },
        (openingError) => {
          reportPreparationFailure(options, openingError)
        },
      )
    }
    throw error
  }
}

const applyCaptured = Reflect.apply

function reportPreparationFailure(options: Game2dAuthoringSessionOptions, error: unknown) {
  try {
    options.onError(error)
  } catch (reportError) {
    console.error('[multiplayer] não foi possível informar o erro da preparação', reportError)
  }
}

function composeGame2dAuthoringSession(
  options: Game2dAuthoringSessionOptions,
  claimOpening: () => void,
) {
  const checked = validateRules(options.rules)
  if (!checked.ok) throw new AuthoringStateError('Confira as regras da partida.')
  const context = captureBridgeContext(options.context)
  const stageSize = options.native.stageSize.bind(options.native)
  const present = options.native.present.bind(options.native)
  let prepareFrame = () => {}
  let closePresentation = () => {}
  const engine: Game2dBridgeOptions = {
    ...options.engine,
    presentation: {
      stageSize,
      render(draw) {
        return present(
          () => prepareFrame(),
          draw,
          (error) => {
            try {
              closePresentation()
            } finally {
              reportPreparationFailure(options, error)
            }
          },
        )
      },
    },
  }
  const base = createGame2dRuntimeBridge(engine)
  const native = (() => {
    try {
      return createGame2dAuthoringPresentation(
        base,
        options.native,
        { ...engine, rules: checked.value },
        context.playerSlot,
      )
    } catch (error) {
      base.dispose()
      throw error
    }
  })()
  prepareFrame = native.prepareFrame
  closePresentation = native.runtime.dispose
  const adapter = createGame2dAdapter(native.runtime)
  try {
    adapter.prepare({ rules: checked.value, playerSlot: context.playerSlot })
    claimOpening()
    const session = prepareAuthoringSession({
      ...options,
      presentation: native.presentation,
      onConfirmed(snapshot) {
        adapter.applyParticipant(snapshot, snapshot.effects)
      },
    })
    function dispose() {
      try {
        session.dispose()
      } finally {
        adapter.detach()
      }
    }
    closePresentation = dispose
    const sendAction = session.api.requestAction
    return {
      api: session.api,
      ready: session.ready,
      start() {
        // A failed admission must not start the engine's controls or author handlers.
        session.start()
        native.start()
      },
      /** Called by the trusted tick owner, never exposed as an author verb. */
      flushInput(tick: number) {
        for (const input of adapter.collectInput(tick)) {
          const definition = checked.value.actions.find((action) => action.id === input.action)
          if (definition && multiplayerActionChannel(definition) === 'command') {
            void observeBridgePromise(
              sendAction(input.action, input.values),
              () => {},
              (error) => {
                reportPreparationFailure(options, error)
              },
            )
          } else session.sendInput({ action: input.action, values: input.values })
        }
      },
      stop: native.runtime.stop,
      resume: native.runtime.resume,
      restart: native.runtime.restart,
      dispose,
    }
  } catch (error) {
    try {
      native.runtime.dispose()
    } finally {
      adapter.detach()
    }
    throw error
  }
}
