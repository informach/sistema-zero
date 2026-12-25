/**
 * Composição oficial da execução de um motor 3D com vínculo nativo (Etapa 3: Jogo 3D, Jogo 3D
 * Avançado e Mundo 3D). Só `api` é instalada no documento da criança; o resto é do dono da execução (o
 * bootstrap oficial). Mesmo desenho do Jogo 2D Avançado (`game2dAdvancedAuthoringSession.ts`):
 * cada motor entra com a sua ponte de réplicas, o seu adaptador e a pose do objeto vinculado.
 */
import {
  type EngineId,
  multiplayerActionChannel,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  AuthoringStateError,
  type PreparedAuthoringSessionOptions,
  prepareAuthoringSession,
} from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import type { Game3dConfirmedPose } from '../../game-3d/runtimeContract'
import { type AuthorizedEntityView, PresentationError } from '../adapter-runtime-contract'
import { type Game3dReplicaShape, game3dReplicaShapes, rotateVector } from './game3dPresentation'
import {
  createNativeAuthoringPresentation,
  type NativeAuthoringBase,
  type NativeEnginePort,
} from './nativeAuthoringPresentation'
import type { PreparedReplicaAdapter } from './replicaAdapter'

/** A porta nativa de um motor 3D: o vínculo comum mais a fase privada de cada quadro. */
export interface NativeReplicaPort<Entity> extends NativeEnginePort<Entity, Game3dConfirmedPose> {
  present(prepare: () => void, onError: (error: unknown) => void): () => void
}

export interface NativeReplicaSessionOptions<Entity, Port extends NativeReplicaPort<Entity>>
  extends Omit<PreparedAuthoringSessionOptions<Entity>, 'presentation' | 'onConfirmed'> {
  readonly native: Port
  /**
   * Liga a superfície de toque de quem hospeda só enquanto a criança controla um personagem da
   * própria vaga, com a partida rodando (MP-36 a MP-38, como no Jogo 2D).
   */
  readonly onControlsActive?: (active: boolean) => void
}

/** O que muda de um motor para o outro. */
export interface NativeReplicaEngine<E extends EngineId> {
  readonly engineId: E
  /** A ponte de réplicas do motor, com as regras validadas. */
  createBase(rules: RulesArtifact): NativeAuthoringBase<E>
  createAdapter(runtime: NativeAuthoringBase<E>): PreparedReplicaAdapter
  /**
   * As formas das definições, na ordem do `kind` (padrão: as do Jogo 3D, de todas as definições).
   * O Mundo 3D só dá forma às definições das regras: as do mapa publicado vêm depois e não viram
   * personagem.
   */
  shapes?(rules: RulesArtifact): readonly Game3dReplicaShape[]
  /**
   * O ponto da forma que vai ao lugar do objeto da criança (padrão: o centro da forma, o centro do
   * objeto). No Mundo 3D, o personagem tem a origem nos pés: o fundo da forma, no centro dela.
   */
  anchor?(shape: Game3dReplicaShape): readonly [number, number, number]
}

const applyCaptured = Reflect.apply

function reportPreparationFailure(options: { onError(error: unknown): void }, error: unknown) {
  try {
    options.onError(error)
  } catch (reportError) {
    console.error('[multiplayer] não foi possível informar o erro da preparação', reportError)
  }
}

/**
 * A pose nativa da vista confirmada: o centro do objeto da criança vai ao centro da forma das
 * regras (a posição do kernel mais o centro da forma, girado), com o quaternion do kernel. O
 * tamanho continua o do objeto que a criança criou.
 */
export function game3dNativePose(
  view: AuthorizedEntityView,
  center: readonly [number, number, number],
): Game3dConfirmedPose {
  const [rx, ry, rz, rw] = view.rotation
  const [x, y, z] = view.position
  const length = Math.hypot(rx, ry, rz, rw)
  if (![x, y, z, rx, ry, rz, rw].every(Number.isFinite) || !(length > 1e-9))
    throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
  // O giro do vetor supõe um quaternion unitário; o arredondamento do kernel pode tirar um pouco.
  const qx = rx / length,
    qy = ry / length,
    qz = rz / length,
    qw = rw / length
  const offset = rotateVector([qx, qy, qz, qw], center)
  return { x: x + offset[0], y: y + offset[1], z: z + offset[2], qx, qy, qz, qw }
}

export function prepareNativeReplicaSession<
  E extends EngineId,
  Entity extends object,
  Port extends NativeReplicaPort<Entity>,
>(engine: NativeReplicaEngine<E>, options: NativeReplicaSessionOptions<Entity, Port>) {
  let sdkOwnsOpening = false
  try {
    return composeSession(engine, options, () => {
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

function composeSession<
  E extends EngineId,
  Entity extends object,
  Port extends NativeReplicaPort<Entity>,
>(
  engine: NativeReplicaEngine<E>,
  options: NativeReplicaSessionOptions<Entity, Port>,
  claimOpening: () => void,
) {
  const checked = validateRules(options.rules)
  if (!checked.ok || checked.value.dimension !== '3d')
    throw new AuthoringStateError('Confira as regras da partida.')
  const rules = checked.value
  const context = captureBridgeContext(options.context)
  const shapes = engine.shapes ? engine.shapes(rules) : game3dReplicaShapes(rules)
  const anchor = engine.anchor ?? ((shape: Game3dReplicaShape) => shape.center)
  const present = options.native.present.bind(options.native)
  let prepareFrame = () => {}
  let closePresentation = () => {}
  const base = engine.createBase(rules)
  const native = (() => {
    try {
      return createNativeAuthoringPresentation<E, Entity, Game3dConfirmedPose>({
        engineId: engine.engineId,
        base,
        native: options.native,
        rules,
        ownSlot: context.playerSlot,
        ...(options.onControlsActive ? { onControlsActive: options.onControlsActive } : {}),
        pose(view) {
          const kind = view.presentation.kind
          const shape = typeof kind === 'number' ? shapes[kind] : undefined
          if (!shape)
            throw new PresentationError('STALE_HANDLE', 'O objeto não tem uma forma aprovada.')
          return game3dNativePose(view, anchor(shape))
        },
        // O Jogo 3D e o 3D Avançado soltam os vínculos no começo do recomeço (gancho da porta) e
        // só avisam `restart` depois de o programa da criança rodar de novo. No Mundo 3D o
        // programa não roda de novo (o recomeço é o leve, que a ponte não avisa) e o personagem é
        // o mesmo: o `restart` da partida só refaz as réplicas, e o vínculo volta pela
        // reconciliação, em vez de ser retirado.
        restartEndsNativeBindings: true,
      })
    } catch (error) {
      base.dispose()
      throw error
    }
  })()
  prepareFrame = native.prepareFrame
  closePresentation = native.runtime.dispose
  const stopFrame = (() => {
    try {
      return present(
        () => prepareFrame(),
        (error) => {
          try {
            closePresentation()
          } finally {
            reportPreparationFailure(options, error)
          }
        },
      )
    } catch (error) {
      native.runtime.dispose()
      throw error
    }
  })()
  const adapter = engine.createAdapter(native.runtime)
  try {
    adapter.prepare({ rules, playerSlot: context.playerSlot })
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
        try {
          stopFrame()
        } finally {
          adapter.detach()
        }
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
      try {
        stopFrame()
      } finally {
        native.runtime.dispose()
      }
    } finally {
      adapter.detach()
    }
    throw error
  }
}

export type NativeReplicaSession = ReturnType<typeof prepareNativeReplicaSession>
