import { Interruptor } from '@sistemazero/ui/band-controls'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { useId, useState } from 'react'
import type { Vec3 } from '../../../core/model'
import { SCENE_SHELL_COPY } from '../../../core/sceneShellCopy'
import { transformSceneNodes } from '../../../scene/commands'
import { selectSceneSubtrees } from '../../../scene/graph'
import {
  affineMultiply,
  composeTransform,
  identityMatrix,
  quaternionFromEulerXYZ,
  transformPoint,
} from '../../../scene/matrix'
import { sceneMeasurementStepDelta } from '../../../scene/measurementTransform'
import { sceneNodePivot, scenePivotAxisRotation } from '../../../scene/pivot'
import { placeSceneNodesOnGround } from '../../../scene/placement'
import { Button } from '../../ui/Button'
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpFromLine,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from '../../ui/icons'
import { adjustScene, preserveSceneBase } from './sceneAdjustment'
import type { useSceneWorkshop } from './useSceneWorkshop'

const MOVE_ARROWS = [
  [ArrowLeft, ArrowRight],
  [ArrowDown, ArrowUp],
  [ArrowUpRight, ArrowDownLeft],
] as const

function StepIcon({ axis, positive, tool }: { axis: number; positive: boolean; tool: string }) {
  const arrows = tool === 'rotate' ? [RotateCcw, RotateCw] : MOVE_ARROWS[axis]
  const Icon = arrows?.[positive ? 1 : 0] ?? (positive ? Plus : Minus)
  return <Icon aria-hidden="true" />
}

const AXIS_KEYS = ['x', 'y', 'z'] as const
export type RotateStep = 90 | 45
const QUARTO: readonly RotateStep[] = [90]
/** Os giros com oitavos (Construtor): o quarto e o oitavo de volta. */
export const QUARTOS_E_OITAVOS: readonly RotateStep[] = [90, 45]
/** O nome de cada giro como a criança lê no botão. */
const FRACAO: Record<RotateStep, string> = { 90: '¼', 45: '⅛' }
/** "Colocar no chão" e "Colocar em cima": dois cartões iguais lado a lado, o ícone em cima. */
const PLACE_BUTTON =
  'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-mld-border bg-mld-surface px-2 py-2 text-center text-[0.8125rem] font-bold leading-tight text-mld-text transition hover:border-mld-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-mld-accent aria-pressed:bg-mld-accent/10 aria-pressed:text-mld-accent'

export function SceneTransformSteps({
  workshop,
  simples = false,
  rotulo = 'Ajustar por cliques',
  rotateSteps = QUARTO,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  /**
   * Faísca: sem as letras dos eixos (X, Y, Z) e sem "Esticar em uma direção"; ficam os nomes
   * que a criança diz (lado, altura, frente e fundo) e os passos − e +.
   */
  simples?: boolean
  /** O nome do grupo para o leitor de tela (Tamanho, Mover, Girar). */
  rotulo?: string
  /**
   * Os giros de cada toque, em graus. O padrão é o quarto de volta (90°); o Construtor (proposta
   * visual de 11/12/2026, prancha F5) gira também em oitavos (45°), ao lado dos quartos.
   */
  rotateSteps?: readonly RotateStep[]
}) {
  const { selected, run } = workshop
  const tool = workshop.tool
  const [stretch, setStretch] = useState(false)
  const [keepBase, setKeepBase] = useState(false)
  // As duas opções do Tamanho são o Interruptor da faixa (C4, 12/12/2026), sem caixa de marcar.
  const band = useCreatorPresentation()?.band
  const stretchId = useId()
  const keepBaseId = useId()
  const disabled = !selected.length
  if (tool !== 'move' && tool !== 'rotate' && tool !== 'scale') return null
  const axes = ['Lado · X', 'Altura · Y', 'Frente e fundo · Z']
  const toolLabel = { move: 'Mover', rotate: 'Girar', scale: 'Tamanho' }[tool]
  const oitavos = tool === 'rotate' && rotateSteps.includes(45)
  function rotate(values: Vec3) {
    if (workshop.mode !== 'animation') {
      run((source) => adjustScene(source, selected, 'rotate', values))
      return
    }
    const pose = workshop.animationPose.getSnapshot().pose ?? workshop.animation.getSnapshot().pose
    const roots = selectSceneSubtrees(workshop.index.scene, selected).roots
    const points = [...roots].flatMap((id) => {
      const matrix = pose?.worldMatrices.get(id)
      return matrix ? [transformPoint(matrix, [0, 0, 0])] : []
    })
    const center: Vec3 = points.length
      ? ([0, 1, 2].map(
          (axis) => points.reduce((sum, point) => sum + point[axis]!, 0) / points.length,
        ) as Vec3)
      : [0, 0, 0]
    let delta = composeTransform({
      kind: 'trs',
      translation: [0, 0, 0],
      rotation: quaternionFromEulerXYZ(values),
      scale: [1, 1, 1],
    })
    const forward = identityMatrix(),
      backward = identityMatrix()
    for (const axis of [0, 1, 2] as const) {
      forward[12 + axis] = center[axis]
      backward[12 + axis] = -center[axis]
    }
    const pivotNode = selected.length === 1 ? workshop.index.scene.nodes.get(selected[0]!) : null
    const pivotWorld = pivotNode
      ? (pose?.worldMatrices.get(pivotNode.id) ??
        workshop.index.scene.worldMatrices.get(pivotNode.id))
      : null
    delta =
      pivotNode?.pivotAxis && pivotWorld
        ? scenePivotAxisRotation(pivotWorld, sceneNodePivot(pivotNode), pivotNode.pivotAxis, values)
        : affineMultiply(forward, affineMultiply(delta, backward))
    const actions = workshop.animationPose.transformActions(selected)
    if (actions.begin()) {
      const accepted = actions.preview(delta)
      actions.end(accepted)
    }
  }
  function step(axis: number, direction: number, degrees: RotateStep = 90) {
    const values: Vec3 = [0, 0, 0]
    values[axis] = direction * (tool === 'rotate' ? degrees : workshop.measurementStep)
    if (tool === 'rotate') rotate(values)
    else measure(values)
  }
  function measure(increments: Vec3) {
    const mode = tool === 'move' ? 'move' : 'scale'
    if (workshop.mode !== 'animation') {
      run((source) => {
        const delta = sceneMeasurementStepDelta(
          source,
          selected,
          mode,
          increments,
          workshop.measurementStep,
        )
        const next = transformSceneNodes(source, selected, delta)
        return mode === 'scale' && keepBase ? preserveSceneBase(source, next, selected) : next
      })
      return
    }
    const pose = workshop.animationPose.getSnapshot().pose ?? workshop.animation.getSnapshot().pose
    const delta = sceneMeasurementStepDelta(
      workshop.document,
      selected,
      mode,
      increments,
      workshop.measurementStep,
      pose?.worldMatrices,
    )
    const actions = workshop.animationPose.transformActions(selected)
    if (actions.begin()) actions.end(actions.preview(delta))
  }
  function size(direction: number) {
    const step = direction * workshop.measurementStep
    measure([step, step, step])
  }
  return (
    <section aria-label={rotulo} className="space-y-2">
      {tool === 'scale' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Button disabled={disabled} onClick={() => size(-1)}>
              {simples && <Minimize2 aria-hidden="true" className="size-5" />}
              Menor
            </Button>
            <Button disabled={disabled} onClick={() => size(1)}>
              {simples && <Maximize2 aria-hidden="true" className="size-5" />}
              Maior
            </Button>
          </div>
          <div
            className={`mld-interruptor-linha flex min-h-11 items-center justify-between gap-2 text-sm ${simples ? 'hidden' : ''}`}
          >
            <span id={stretchId}>Esticar em uma direção</span>
            <Interruptor ligado={stretch} onMudar={setStretch} rotuloId={stretchId} faixa={band} />
          </div>
          {workshop.mode === 'model' && (
            <div className="mld-interruptor-linha flex min-h-11 items-center justify-between gap-2 text-sm">
              <span id={keepBaseId}>Manter a base no lugar</span>
              <Interruptor
                ligado={keepBase}
                onMudar={setKeepBase}
                rotuloId={keepBaseId}
                faixa={band}
              />
            </div>
          )}
        </>
      )}
      {/*
       * Uma linha por eixo: o selo da letra na MESMA cor da alça do palco e da legenda, o nome
       * como a criança diz ("lado", "altura") e os passos − e +. O nome acessível dos botões
       * segue "Mover Lado · X mais".
       */}
      {(tool !== 'scale' || stretch) &&
        axes.map((label, axis) => (
          <div
            key={label}
            data-step-axis={simples ? AXIS_KEYS[axis] : undefined}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            {simples ? null : (
              <span aria-hidden="true" className="mld-axis" data-axis={AXIS_KEYS[axis]}>
                {AXIS_KEYS[axis]?.toUpperCase()}
              </span>
            )}
            <span className="min-w-0 flex-1 font-semibold text-mld-text">
              {SCENE_SHELL_COPY.axes[axis]}
            </span>
            {oitavos ? (
              // Construtor: os quatro giros por eixo com a fração escrita no botão (¼ e ⅛); os
              // do quarto mantêm o nome acessível de sempre.
              rotateSteps.flatMap((degrees) =>
                ([-1, 1] as const).map((direction) => (
                  <button
                    key={`${degrees}${direction}`}
                    type="button"
                    className="mld-step text-sm font-bold"
                    disabled={disabled}
                    aria-label={`${toolLabel} ${label} ${direction < 0 ? 'menos' : 'mais'}${degrees === 45 ? ' um oitavo' : ''}`}
                    onClick={() => step(axis, direction, degrees)}
                  >
                    {direction < 0 ? '−' : '+'}
                    {FRACAO[degrees]}
                  </button>
                )),
              )
            ) : (
              <>
                <button
                  type="button"
                  className="mld-step"
                  disabled={disabled}
                  aria-label={`${toolLabel} ${label} menos`}
                  onClick={() => step(axis, -1)}
                >
                  {simples ? (
                    <StepIcon axis={axis} positive={false} tool={tool} />
                  ) : (
                    <Minus aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  className="mld-step"
                  disabled={disabled}
                  aria-label={`${toolLabel} ${label} mais`}
                  onClick={() => step(axis, 1)}
                >
                  {simples ? (
                    <StepIcon axis={axis} positive tool={tool} />
                  ) : (
                    <Plus aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        ))}
      {oitavos && (
        <p className="text-sm text-mld-muted">Cada ¼ gira um quarto de volta; cada ⅛, um oitavo.</p>
      )}
      {tool === 'move' && workshop.mode !== 'animation' && (
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            className={PLACE_BUTTON}
            disabled={disabled}
            onClick={() => run((source) => placeSceneNodesOnGround(source, selected))}
          >
            <ArrowDownToLine aria-hidden="true" className="size-4" />
            {SCENE_SHELL_COPY.placeOnGround}
          </button>
          <button
            type="button"
            className={PLACE_BUTTON}
            disabled={disabled}
            onClick={workshop.startPlacement}
            aria-pressed={workshop.placing}
          >
            <ArrowUpFromLine aria-hidden="true" className="size-4" />
            {SCENE_SHELL_COPY.placeOnTop}
          </button>
        </div>
      )}
    </section>
  )
}
