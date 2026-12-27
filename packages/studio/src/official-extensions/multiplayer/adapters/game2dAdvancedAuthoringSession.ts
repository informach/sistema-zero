/**
 * Composição oficial da execução do Jogo 2D Avançado com vínculo nativo (Etapa 3). Só `api` é
 * instalada no documento da criança; o resto é do dono da execução (o bootstrap oficial).
 * Mesmo desenho do Jogo 2D (`game2dAuthoringSession.ts`).
 */
import { multiplayerActionChannel, validateRules } from '@sistemazero/core/multiplayer'
import {
  AuthoringStateError,
  type PreparedAuthoringSessionOptions,
  prepareAuthoringSession,
} from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import type {
  GameKitConfirmedPose,
  GameKitEntity,
  GameKitNativePresentation,
} from '../../game-2d-advanced/runtimeContract'
import { PresentationError } from '../adapter-runtime-contract'
import { createGame2dAdvancedAdapter } from './game2dAdvanced'
import { CAMPAIGN_HERO_DEFINITION } from './game2dAdvancedCampaignIds'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import {
  createGame2dAdvancedRuntimeBridge,
  type Game2dAdvancedBridgeOptions,
  game2dAdvancedAngle,
  game2dAdvancedPosition,
} from './game2dAdvancedRuntimeBridge'
import { createNativeAuthoringPresentation } from './nativeAuthoringPresentation'

export interface Game2dAdvancedAuthoringSessionOptions
  extends Omit<PreparedAuthoringSessionOptions<GameKitEntity>, 'presentation' | 'onConfirmed'> {
  readonly engine: Omit<Game2dAdvancedBridgeOptions, 'presentation'>
  readonly native: GameKitNativePresentation
  /** Liga os controles de toque junto com os controles da partida. */
  readonly onControlsActive?: (active: boolean) => void
}

const applyCaptured = Reflect.apply

function reportPreparationFailure(options: Game2dAdvancedAuthoringSessionOptions, error: unknown) {
  try {
    options.onError(error)
  } catch (reportError) {
    console.error('[multiplayer] não foi possível informar o erro da preparação', reportError)
  }
}

export function prepareGame2dAdvancedAuthoringSession(
  options: Game2dAdvancedAuthoringSessionOptions,
) {
  let sdkOwnsOpening = false
  try {
    return composeSession(options, () => {
      sdkOwnsOpening = true
    })
  } catch (error) {
    if (!sdkOwnsOpening) {
      // Mesmo uma preparação inválida é dona da ponte que está abrindo. Observa pelos
      // intrínsecos capturados; nenhum then da criança recebe esta capacidade.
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

function composeSession(options: Game2dAdvancedAuthoringSessionOptions, claimOpening: () => void) {
  const checked = validateRules(options.rules)
  if (!checked.ok) throw new AuthoringStateError('Confira as regras da partida.')
  const rules = checked.value
  const context = captureBridgeContext(options.context)
  const stageSize = options.native.stageSize.bind(options.native)
  const present = options.native.present.bind(options.native)
  let prepareFrame = () => {}
  let closePresentation = () => {}
  const base = createGame2dAdvancedRuntimeBridge({
    ...options.engine,
    // A aventura na partida (MP-35): a fase da tela é a do kernel, pela porta nativa do motor.
    campaign: options.native.campaign,
    presentation: {
      stageSize,
      render(draw, drawHud) {
        return present(
          () => prepareFrame(),
          draw,
          drawHud,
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
  })
  const appearance = options.engine.appearance.map((entry) => ({ ...entry }))
  const native = (() => {
    try {
      return createNativeAuthoringPresentation<
        'game-2d-advanced',
        GameKitEntity,
        GameKitConfirmedPose
      >({
        engineId: 'game-2d-advanced',
        base,
        native: options.native,
        rules,
        ownSlot: context.playerSlot,
        ...(options.onControlsActive ? { onControlsActive: options.onControlsActive } : {}),
        // A aventura (MP-35): o herói da vaga é o da aventura; as teclas valem sem o vínculo.
        controlsWithoutBinding: rules.entities.some(
          (definition) => definition.id === CAMPAIGN_HERO_DEFINITION,
        ),
        pose(view) {
          const kind = view.presentation.kind
          const size = typeof kind === 'number' ? appearance[kind] : undefined
          if (!size)
            throw new PresentationError(
              'STALE_HANDLE',
              'O personagem não tem uma aparência aprovada.',
            )
          const stage = stageSize()
          if (!stage) return null
          const position = game2dAdvancedPosition(
            GAME_2D_ADVANCED_PRESENTATION,
            stage,
            size,
            view.position,
          )
          return {
            ...position,
            w: size.w,
            h: size.h,
            angle: game2dAdvancedAngle(GAME_2D_ADVANCED_PRESENTATION, view.rotation),
          }
        },
      })
    } catch (error) {
      base.dispose()
      throw error
    }
  })()
  prepareFrame = native.prepareFrame
  closePresentation = native.runtime.dispose
  const adapter = createGame2dAdvancedAdapter(native.runtime)
  try {
    adapter.prepare({ rules, playerSlot: context.playerSlot })
    claimOpening()
    const session = prepareAuthoringSession({
      ...options,
      presentation: native.presentation,
      onConfirmed(snapshot) {
        // A fase antes das réplicas: cada uma vai para a fase dela (a da tela ou escondida).
        base.campaignPhase(snapshot.publicState.phaseId)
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
        // Uma admissão recusada não liga os controles do motor nem as funções da criança.
        session.start()
        native.start()
      },
      /** Chamado pelo dono confiável do relógio, nunca exposto como verbo da criança. */
      flushInput(tick: number) {
        for (const input of adapter.collectInput(tick)) {
          const definition = rules.actions.find((action) => action.id === input.action)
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
