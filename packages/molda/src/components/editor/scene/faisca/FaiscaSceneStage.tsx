/**
 * O palco da Faísca (16/12/2026): o 3D de sempre (`useSceneViewport`) na mesa presa em quatro
 * paradas, com o Zappy no alto à esquerda e as duas cartas embaixo (girar a mesa e levar a
 * peça). Tocar escolhe; arrastar a peça escolhida a leva pela mesa de casa em casa (o gesto do
 * corpo do palco com o passo de um bloco: prévia ao vivo e UM desfazer ao soltar).
 *
 * O Explorador (17/12/2026) usa o mesmo palco com as casas da mesa (`setGroundLabels`), o Mexer e
 * Olhar no alto (`top`) e as vistas: Mesa = a parada (`setTurntableStop`), Frente/Lado/Cima =
 * `setView` com a mesa ainda presa. No Olhar (`locked`) as peças não são tocadas nem arrastadas
 * e o contorno da escolhida some. Sem as cartas de baixo: girar fica no Olhar e levar, na coluna.
 *
 * O Construtor (17/12/2026) usa o palco do Explorador: a mesa SEMPRE presa, com as casas, nas
 * quatro paradas (nunca `setTurntableStop(null)`); as vistas valem também no Mexer. `beside` é o
 * desenho 2D das "2 vistas", ao lado do 3D.
 *
 * O Inventor (17/12/2026) usa o mesmo palco: a mesa presa na diagonal (Perspectiva) ou reta
 * (Frente, Lado, Cima), as "4 vistas" (`setQuadView`), as casas só com o apoio ligado, a barra de
 * vistas embaixo (`bottom`) e o movimento das peças tocando (`animation`). O Zappy dele mora no
 * rodapé da oficina, não no palco.
 */
import { type JSX, type ReactNode, useEffect } from 'react'
import { COPY } from '../../../../core/copy'
import { FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { SCENE_STACK_STEP } from '../../../../scene/placement'
import type { SceneSection } from '../../../../viewport/planoDoCorte'
import type {
  SceneTransformActions,
  SceneViewportFactory,
  SceneViewportPort,
} from '../../../../viewport/sceneViewportTypes'
import { SCENE_TURNTABLE_STOPS, type SceneTurntableStop } from '../../../../viewport/viewportCamera'
import type { MoldaPlatformListen } from '../../../appContext'
import { useSceneViewport } from '../useSceneViewport'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import type { ExploradorView } from './exploradorScene'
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
  band = 'faisca',
  beside,
  view = 'mesa',
  locked = false,
  onSelect,
  label,
  top,
  overlay,
  quad = false,
  bottom,
  groundLabels,
  isolation = null,
  projection,
  section,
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
  band?: 'faisca' | 'explorador' | 'construtor' | 'inventor' | 'arquiteto' | 'visionario'
  /** "Ver só a peça escolhida" do Visionário: o isolamento de sessão da oficina (`null` = tudo). */
  isolation?: readonly string[] | null
  /** A Cônica do Visionário (`setProjection`); ausente = o palco não pede nada (ortográfico). */
  projection?: 'perspective' | 'orthographic'
  /**
   * O Corte do Visionário (`setSection`, só na tela); `null` tira o corte; ausente = o palco não
   * pede nada (as outras faixas).
   */
  section?: SceneSection | null
  /** As "4 vistas" do Inventor (`setQuadView`). */
  quad?: boolean
  /** O que fica embaixo do palco (a barra de vistas do Inventor). */
  bottom?: ReactNode
  /** As casas da mesa (padrão: no Explorador e no Construtor; no Inventor, pelo apoio). */
  groundLabels?: boolean
  /** O que fica ao lado do 3D (o desenho das "2 vistas" do Construtor). */
  beside?: ReactNode
  /** De onde olhar (Explorador); a Faísca fica sempre na mesa. */
  view?: ExploradorView
  /** Olhar do Explorador: tocar e arrastar não mexem nas peças. */
  locked?: boolean
  /** Quem escolhe a peça tocada (padrão: a oficina). */
  onSelect?: (id: string | null, additive: boolean) => void
  /** O nome do palco para quem lê a tela (padrão: o da Faísca). */
  label?: string
  /** O que fica no alto do palco (o Mexer e Olhar do Explorador). */
  top?: ReactNode
  /** O que fica por cima do 3D (a carta do "Ver de 3 jeitos"). */
  overlay?: ReactNode
}): JSX.Element {
  const construtor = band === 'construtor'
  // O Arquiteto (17/12/2026) e o Visionário (18/12/2026) usam o palco do Inventor.
  const inventor = band === 'inventor' || band === 'arquiteto' || band === 'visionario'
  // O Construtor e o Inventor desenham como o Explorador (cartas e avisos dentro do palco).
  const explorador = band === 'explorador' || construtor || inventor
  const chosen = workshop.selected.length > 0
  const stage = useSceneViewport({
    document: workshop.document,
    selection: locked ? [] : workshop.selected,
    isolation,
    select: (id, additive) => {
      if (locked) return
      if (onSelect) onSelect(id, additive)
      else workshop.select(id, additive)
    },
    factory,
    transform,
    tool: 'move',
    areaTool: 'point',
    through: false,
    componentSelection: null,
    paintTarget: null,
    paintMode: 'off',
    flipbook: workshop.flipbook,
    // O Animar do Inventor: o "Ver mexer" mostra o movimento no palco.
    ...(inventor ? { animation: workshop.animation } : {}),
    onThumb: (thumb) => workshop.editor.getState().setThumb(thumb),
  })
  const { viewport } = stage
  useEffect(() => {
    onViewport(viewport)
    return () => onViewport(null)
  }, [viewport, onViewport])
  useEffect(() => {
    // As casas da mesa (letras e números) no Explorador e no Construtor.
    viewport?.setGroundLabels?.(groundLabels ?? explorador)
    viewport?.setMovementStep?.(SCENE_STACK_STEP)
  }, [viewport, explorador, groundLabels])
  useEffect(() => {
    if (inventor) viewport?.setQuadView?.(quad)
  }, [viewport, inventor, quad])
  useEffect(() => {
    // A parada liga a mesa presa; a vista reta olha a mesma mesa (a ordem importa: primeiro a mesa).
    if (view === 'mesa') viewport?.setTurntableStop?.(stop)
    else viewport?.setView(view)
  }, [viewport, stop, view])
  useEffect(() => {
    // Só quem pede (o Visionário) troca a projeção; as outras faixas seguem ortográficas.
    if (projection) viewport?.setProjection?.(projection)
  }, [viewport, projection])
  useEffect(() => {
    // Só quem pede (o Visionário, nas Vistas) corta; as outras faixas nunca chamam.
    if (section !== undefined) viewport?.setSection?.(section)
  }, [viewport, section])
  const zappy = <FaiscaZappy text={phrase} listen={listen} />
  const aviso = workshop.message ? (
    <p role="alert" className="mld-fx-aviso">
      {workshop.message}
    </p>
  ) : null
  // Por cima do 3D (Explorador e Construtor): as cartas, o Zappy e o aviso. No Construtor, por
  // cima das duas vistas.
  const layers = explorador ? (
    <>
      {overlay}
      {inventor ? null : zappy}
      {aviso}
    </>
  ) : null
  const canvasArea = (
    <div className="mld-fx-stage__canvas">
      <canvas
        ref={stage.canvas}
        aria-label={label ?? copy.stage}
        tabIndex={0}
        className="absolute inset-0 size-full touch-none"
      />
      {!stage.viewport && !stage.error && (
        <p role="status" className="mld-fx-stage__status">
          {COPY.scene.loading3d}
        </p>
      )}
      {(stage.error || stage.lost) && (
        <p role="alert" className="mld-fx-stage__status">
          {stage.error ?? COPY.scene.lost3d}
        </p>
      )}
      {construtor ? null : layers}
    </div>
  )
  return (
    <div className="mld-fx-stage">
      {top}
      {construtor ? (
        // Sempre o mesmo invólucro no Construtor: ligar as "2 vistas" não remonta o canvas do 3D.
        <div className="mld-fx-stage__duas">
          {canvasArea}
          {beside ? <span className="mld-fx-stage__divisa" aria-hidden="true" /> : null}
          {beside}
          {layers}
        </div>
      ) : (
        canvasArea
      )}
      {bottom}
      {explorador ? null : zappy}
      {explorador ? null : aviso}
      {explorador ? null : (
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
      )}
    </div>
  )
}
