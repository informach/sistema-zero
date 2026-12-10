/**
 * Comparações da MP-39 entre o kernel e o que cada tela Turtle mostra. O desenho esperado sai só do
 * estado confirmado (os pontos e os campos deles); o da tela, da camada da partida do renderizador.
 */
import type { EntityStateView, PlayerSlot } from '@sistemazero/core/multiplayer'
import { PYTHON_TURTLE_PRESENTATION } from '../../pythonTurtlePresentation'
import { TURTLE_PALETTE } from './layout'
import type { TurtleRoom } from './room'

const SCALE = PYTHON_TURTLE_PRESENTATION.unitsPerKernelUnit

const fieldOf = (entity: EntityStateView, fieldId: string) =>
  entity.fields.find((item) => item.fieldId === fieldId)?.value

/** Kernel → tela: x igual, y invertido (o canvas do Turtle desce). */
export const toCanvas = (position: readonly number[]) =>
  [position[0]! * SCALE + 0, -position[1]! * SCALE + 0] as const

/** O desenho que o kernel manda mostrar: uma lista de pontos por linha, na ordem da partida. */
export function kernelDrawing(points: readonly EntityStateView[]) {
  const lines = new Map<number, EntityStateView[]>()
  for (const point of points) {
    const line = fieldOf(point, 'linha') as number
    lines.set(line, [...(lines.get(line) ?? []), point])
  }
  return [...lines.entries()]
    .sort(([a], [b]) => a - b)
    .map(([line, members]) => ({
      line,
      color: TURTLE_PALETTE[fieldOf(members[0]!, 'cor') as number],
      points: members
        .sort(
          (a, b) =>
            (fieldOf(a, 'ordem') as number) - (fieldOf(b, 'ordem') as number) ||
            a.entityId - b.entityId,
        )
        .map((point) => toCanvas(point.position)),
    }))
}

/** O desenho da partida numa tela, na mesma forma (as linhas ordenadas pelo primeiro ponto). */
export function screenDrawing(match: TurtleRoom, slot: PlayerSlot) {
  return match
    .seat(slot)
    .screen.renderer.presentation.inspect()
    .strokes.map((stroke) => ({ color: stroke.color, points: stroke.points.map((p) => [...p]) }))
}

/** Confere que as quatro telas mostram exatamente o desenho do kernel, sem segmento a mais. */
export function drawingMatches(match: TurtleRoom, slots: readonly PlayerSlot[] = [1, 2, 3, 4]) {
  const expected = kernelDrawing(match.entities(1, 'ponto'))
    .map(({ color, points }) => ({ color, points: points.map((p) => [...p]) }))
    .sort(byFirstPoint)
  return slots.every((slot) => {
    const shown = screenDrawing(match, slot).sort(byFirstPoint)
    return JSON.stringify(shown) === JSON.stringify(expected)
  })
}

function byFirstPoint(
  a: { points: number[][]; color: string | undefined },
  b: { points: number[][]; color: string | undefined },
) {
  return JSON.stringify(a).localeCompare(JSON.stringify(b))
}

/** As tartarugas da tela: rótulo → posição no canvas. */
export function screenTurtles(match: TurtleRoom, slot: PlayerSlot) {
  const shown = new Map<string, readonly [number, number]>()
  for (const sprite of match.seat(slot).screen.renderer.presentation.inspect().sprites)
    if (sprite.shape === 'turtle' && sprite.label) shown.set(sprite.label, [sprite.x, sprite.y])
  return shown
}

/** Confere a pose das tartarugas dos OUTROS (a própria pode estar à frente pela previsão). */
export function othersMatchKernel(match: TurtleRoom, slot: PlayerSlot) {
  const shown = screenTurtles(match, slot)
  return match
    .entities(slot, 'tartaruga')
    .filter((turtle) => turtle.ownerSlot !== slot)
    .every((turtle) => {
      const at = shown.get(`Jogador ${turtle.ownerSlot}`)
      const [x, y] = toCanvas(turtle.position)
      return !!at && Math.abs(at[0] - x) < 1e-6 && Math.abs(at[1] - y) < 1e-6
    })
}
