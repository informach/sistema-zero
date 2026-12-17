/**
 * O palco da Faísca (16/12/2026): o 3D de sempre (`useSceneViewport`) na mesa presa em quatro
 * paradas, com o Zappy no alto à esquerda e as duas cartas embaixo (girar a mesa e levar a
 * peça). Tocar escolhe; arrastar a peça escolhida a leva pela mesa de casa em casa (o gesto do
 * corpo do palco com o passo de um bloco: prévia ao vivo e UM desfazer ao soltar).
 */
import { type JSX, useEffect } from 'react'
import { COPY } from '../../../../core/copy'
import { FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { SCENE_STACK_STEP } from '../../../../scene/placement'
import type {
  SceneTransformActions,
  SceneViewportFactory,
  SceneViewportPort,
} from '../../../../viewport/sceneViewportTypes'
import { SCENE_TURNTABLE_STOPS, type SceneTurntableStop } from '../../../../viewport/viewportCamera'
import type { MoldaPlatformListen } from '../../../appContext'
import { useSceneViewport } from '../useSceneViewport'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import { FaiscaIcon } from './FaiscaIcons'
import { FaiscaZappy } from './FaiscaZappy'
import type { FaiscaArrow } from './faiscaScene'

const copy = FAISCA_SCENE_COPY

export function FaiscaSceneStage({
  workshop,
  transform,
  factory,
  stop,
  phrase,
  listen,
  onViewport,
  onTurn,
  onMove,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  /** As ações do arrasto na mesa (as da oficina, com o assentar ao soltar). */
  transform: SceneTransformActions
  factory?: SceneViewportFactory
  stop: SceneTurntableStop
  phrase: string
  listen?: MoldaPlatformListen
  onViewport(viewport: SceneViewportPort | null): void
  onTurn(direction: -1 | 1): void
  onMove(arrow: FaiscaArrow): void
}): JSX.Element {
  const chosen = workshop.selected.length > 0
  const view = useSceneViewport({
    document: workshop.document,
    selection: workshop.selected,
    isolation: null,
    select: (id, additive) => workshop.select(id, additive),
    factory,
    transform,
    tool: 'move',
    areaTool: 'point',
    through: false,
    componentSelection: null,
    paintTarget: null,
    paintMode: 'off',
    flipbook: workshop.flipbook,
    onThumb: (thumb) => workshop.editor.getState().setThumb(thumb),
  })
  const { viewport } = view
  useEffect(() => {
    onViewport(viewport)
    return () => onViewport(null)
  }, [viewport, onViewport])
  useEffect(() => {
    viewport?.setGroundLabels?.(false)
    viewport?.setMovementStep?.(SCENE_STACK_STEP)
  }, [viewport])
  useEffect(() => {
    viewport?.setTurntableStop?.(stop)
  }, [viewport, stop])
  return (
    <div className="mld-fx-stage">
      <div className="mld-fx-stage__canvas">
        <canvas
          ref={view.canvas}
          aria-label={copy.stage}
          tabIndex={0}
          className="absolute inset-0 size-full touch-none"
        />
        {!view.viewport && !view.error && (
          <p role="status" className="mld-fx-stage__status">
            {COPY.scene.loading3d}
          </p>
        )}
        {(view.error || view.lost) && (
          <p role="alert" className="mld-fx-stage__status">
            {view.error ?? COPY.scene.lost3d}
          </p>
        )}
      </div>
      <FaiscaZappy text={phrase} listen={listen} />
      {workshop.message ? (
        <p role="alert" className="mld-fx-aviso">
          {workshop.message}
        </p>
      ) : null}
      <div className="mld-fx-cards">
        <div className="mld-fx-carta">
          <button
            type="button"
            className="mld-fx-ib mld-fx-ib--mesa"
            aria-label={copy.turn.left}
            onClick={() => onTurn(-1)}
          >
            <FaiscaIcon.turnLeft />
          </button>
          <span role="img" aria-label={copy.turn.stops[stop]} className="mld-fx-pontos">
            {SCENE_TURNTABLE_STOPS.map((entry) => (
              <span key={entry} data-on={entry === stop || undefined} className="mld-fx-ponto" />
            ))}
          </span>
          <button
            type="button"
            className="mld-fx-ib mld-fx-ib--mesa"
            aria-label={copy.turn.right}
            onClick={() => onTurn(1)}
          >
            <FaiscaIcon.turnRight />
          </button>
        </div>
        <fieldset aria-label={copy.move.group} className="mld-fx-carta">
          <button
            type="button"
            className="mld-fx-ib"
            aria-label={copy.move.left}
            disabled={!chosen}
            onClick={() => onMove('left')}
          >
            <FaiscaIcon.left />
          </button>
          <button
            type="button"
            className="mld-fx-ib"
            aria-label={copy.move.back}
            disabled={!chosen}
            onClick={() => onMove('back')}
          >
            <FaiscaIcon.up />
          </button>
          <button
            type="button"
            className="mld-fx-ib"
            aria-label={copy.move.front}
            disabled={!chosen}
            onClick={() => onMove('front')}
          >
            <FaiscaIcon.down />
          </button>
          <button
            type="button"
            className="mld-fx-ib"
            aria-label={copy.move.right}
            disabled={!chosen}
            onClick={() => onMove('right')}
          >
            <FaiscaIcon.right />
          </button>
        </fieldset>
      </div>
    </div>
  )
}
