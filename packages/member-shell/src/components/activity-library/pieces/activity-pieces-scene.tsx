'use client'

import type { ActivityPiecesConfig, ActivityPiecesState } from '@sistemazero/core/activity-pieces'
import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useMemo, useRef } from 'react'
import {
  type PieceView,
  pieceDepth,
  pieceFaceKey,
  piecePointOnTable,
  piecesSceneGeometry,
  projectPiecePoint,
  type ScenePoint,
} from './pieces-scene-geometry'

type Props = {
  id: string
  config: ActivityPiecesConfig
  state: ActivityPiecesState
  view: PieceView
  selected: string | null
  disabled: boolean
  /** A peça que está na mão: ela passa por cima das outras. */
  inHand?: string | null
  /** A montagem como fica se a peça for solta agora (o contorno do lugar). */
  landing?: ActivityPiecesState['arrangement'] | null
  onSelect: (id: string) => void
  onKeyAction: (id: string, event: KeyboardEvent<SVGGElement>) => void
  onDrag: (id: string, x: number, y: number) => void
  onDrop: (id: string) => void
}

/** SVG vetorial: o mesmo desenho funciona com ou sem WebGL, mouse ou tela sensível. */
export function ActivityPiecesScene({
  id,
  config,
  state,
  view,
  selected,
  disabled,
  inHand = null,
  landing = null,
  onSelect,
  onKeyAction,
  onDrag,
  onDrop,
}: Props) {
  const scene = useMemo(
    () => piecesSceneGeometry(config.challenge, state.arrangement),
    [config.challenge, state.arrangement],
  )
  const initial = useMemo(
    () => piecesSceneGeometry(config.challenge, config.initialArrangement),
    [config],
  )
  const drag = useRef<{
    id: string
    pointer: number
    delta: ScenePoint
    z: number
    frame: string
  } | null>(null)
  const points = [
    ...scene.target.flat(),
    ...scene.pieces.flatMap((piece) => piece.faces.flat()),
    ...initial.pieces.flatMap((piece) => piece.faces.flat()),
  ].map((point) => projectPiecePoint(point, view))
  const minX = Math.min(0, ...points.map((point) => point[0])) - 1.5
  const minY = Math.min(0, ...points.map((point) => point[1])) - 1.5
  const width = Math.max(5, Math.max(0, ...points.map((point) => point[0])) - minX + 1.5)
  const height = Math.max(5, Math.max(0, ...points.map((point) => point[1])) - minY + 1.5)
  const viewBox = drag.current?.frame ?? `${minX} ${minY} ${width} ${height}`
  const polygon = (face: (typeof scene.target)[number]) =>
    face.map((point) => projectPiecePoint(point, view).join(',')).join(' ')
  const pointFromPointer = (
    event: PointerEvent<SVGSVGElement | SVGGElement>,
  ): ScenePoint | null => {
    const svg =
      event.currentTarget instanceof SVGSVGElement
        ? event.currentTarget
        : event.currentTarget.ownerSVGElement
    const matrix = svg?.getScreenCTM()
    if (!matrix || !svg) return null
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const local = point.matrixTransform(matrix.inverse())
    return [local.x, local.y]
  }
  const finish = (event: PointerEvent<SVGSVGElement>) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    drag.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
    const de = canto(current.id)
    if (de) pouso.current = { id: current.id, de }
    if (!disabled) onDrop(current.id)
  }
  const faceDepth = (face: (typeof scene.target)[number]) =>
    face.reduce((sum, point) => sum + pieceDepth(point, view), 0) / Math.max(1, face.length)
  const ordered = [...scene.pieces].sort(
    (a, b) =>
      (view === 'top' ? Number(a.id === inHand) - Number(b.id === inHand) : 0) ||
      faceDepth(a.faces.flat()) - faceDepth(b.faces.flat()),
  )
  const lugar = landing
    ? piecesSceneGeometry(config.challenge, landing).pieces.find((piece) => piece.id === inHand)
    : undefined
  // A peça solta desliza até o encaixe, em vez de pular.
  const root = useRef<SVGSVGElement>(null)
  const pouso = useRef<{ id: string; de: ScenePoint } | null>(null)
  const canto = (id: string): ScenePoint | null => {
    const point = scene.pieces.find((piece) => piece.id === id)?.faces[0]?.[0]
    return point ? projectPiecePoint(point, view) : null
  }
  useLayoutEffect(() => {
    const solto = pouso.current
    if (!solto || inHand) return
    pouso.current = null
    const para = canto(solto.id)
    const peca = [...(root.current?.querySelectorAll<SVGGElement>('[data-piece]') ?? [])].find(
      (el) => el.dataset.piece === solto.id,
    )
    if (!para || !peca || typeof peca.animate !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const [dx, dy] = [solto.de[0] - para[0], solto.de[1] - para[1]]
    if (Math.hypot(dx, dy) < 0.01) return
    peca.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
      duration: 170,
      easing: 'cubic-bezier(.2,.8,.3,1)',
    })
  })

  return (
    <svg
      ref={root}
      viewBox={viewBox}
      role="group"
      aria-labelledby={`${id}-scene-title ${id}-scene-help`}
      className="aspect-[4/3] min-h-60 w-full select-none rounded-2xl border-2 border-border bg-muted/30"
      style={{ touchAction: disabled ? 'auto' : 'none' }}
      onPointerMove={(event) => {
        const current = drag.current
        if (disabled || !current || current.pointer !== event.pointerId) return
        const point = pointFromPointer(event)
        const position = point && piecePointOnTable(point, view, current.z)
        if (position)
          onDrag(current.id, position[0] + current.delta[0], position[1] + current.delta[1])
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      <title id={`${id}-scene-title`}>{`Mesa de peças: ${config.challenge.nome}`}</title>
      <desc id={`${id}-scene-help`}>
        O contorno tracejado mostra o alvo. Selecione uma peça aqui ou pela lista abaixo e use os
        botões para mover e girar.
      </desc>
      <g
        fill="currentColor"
        fillOpacity={0.035}
        stroke="currentColor"
        className="text-foreground"
        strokeWidth={0.035}
        strokeDasharray="0.1 0.1"
      >
        {scene.target.map((face) => (
          <polygon key={`target-${pieceFaceKey(face)}`} points={polygon(face)} />
        ))}
      </g>
      {lugar ? (
        <g
          data-piece-landing=""
          pointerEvents="none"
          fill="#ffc02e"
          fillOpacity={0.35}
          stroke="#e8a317"
          strokeWidth={0.08}
          strokeLinejoin="round"
        >
          {lugar.faces.map((face) => (
            <polygon key={`landing-${pieceFaceKey(face)}`} points={polygon(face)} />
          ))}
        </g>
      ) : null}
      {ordered.map((piece) => (
        <g
          key={piece.id}
          data-piece={piece.id}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={`Selecionar ${piece.name}`}
          aria-pressed={selected === piece.id}
          aria-disabled={disabled}
          className={disabled ? '' : 'cursor-grab outline-none focus-visible:opacity-75'}
          onFocus={() => {
            if (!disabled) onSelect(piece.id)
          }}
          onKeyDown={(event) => {
            if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault()
              onSelect(piece.id)
            } else onKeyAction(piece.id, event)
          }}
          onPointerDown={(event) => {
            if (disabled || event.button !== 0) return
            onSelect(piece.id)
            const point = pointFromPointer(event)
            const pose = state.arrangement.poses[piece.id]
            if (!point || !pose) return
            const z = 'z' in pose ? pose.z : 0
            const position = piecePointOnTable(point, view, z)
            if (!position) return
            drag.current = {
              id: piece.id,
              pointer: event.pointerId,
              delta: [pose.x - position[0], pose.y - position[1]],
              z,
              frame: viewBox,
            }
            event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId)
            event.preventDefault()
          }}
        >
          {[...piece.faces]
            .sort((a, b) => faceDepth(a) - faceDepth(b))
            .map((face) => (
              <polygon
                key={`${piece.id}-${pieceFaceKey(face)}`}
                points={polygon(face)}
                fill={piece.color}
                fillOpacity={0.85}
                stroke="currentColor"
                className="text-foreground"
                strokeWidth={selected === piece.id ? 0.06 : 0.025}
                strokeLinejoin="round"
              />
            ))}
        </g>
      ))}
    </svg>
  )
}
