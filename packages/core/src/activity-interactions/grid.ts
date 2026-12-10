/**
 * Adaptado de traceRoute/shortestRoute do Missão Saber (proveniência no README deste módulo).
 * Mantém a sequência de comandos e confere cada movimento. Sem DOM, relógio, sorteio ou I/O.
 */
export const ACTIVITY_GRID_COMMANDS = ['N', 'E', 'S', 'W'] as const
export type ActivityGridCommand = (typeof ACTIVITY_GRID_COMMANDS)[number]
export type ActivityGridPoint = Readonly<{ x: number; y: number }>
export type ActivityGridBounds = Readonly<{
  minX: number
  maxX: number
  minY: number
  maxY: number
}>
export type ActivityGridMap = Readonly<{
  bounds: ActivityGridBounds
  start: ActivityGridPoint
  target: ActivityGridPoint
  obstacles: readonly ActivityGridPoint[]
  allowedCommands: readonly ActivityGridCommand[]
  maxCommands: number
}>

const directions: Readonly<Record<ActivityGridCommand, ActivityGridPoint>> = {
  N: { x: 0, y: 1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: -1 },
  W: { x: -1, y: 0 },
}

export function sameActivityGridPoint(a: ActivityGridPoint, b: ActivityGridPoint): boolean {
  return a.x === b.x && a.y === b.y
}

export function activityGridPointInside(point: ActivityGridPoint, bounds: ActivityGridBounds) {
  return (
    point.x >= bounds.minX &&
    point.x <= bounds.maxX &&
    point.y >= bounds.minY &&
    point.y <= bounds.maxY
  )
}

/** Defesa também para chamadas diretas, fora dos schemas de autoria. No máximo 121 casas. */
function assertBoundedMap(map: ActivityGridMap) {
  const { minX, maxX, minY, maxY } = map.bounds
  if (
    ![minX, maxX, minY, maxY].every(Number.isInteger) ||
    [minX, maxX, minY, maxY].some((value) => Math.abs(value) > 10) ||
    maxX < minX ||
    maxY < minY ||
    maxX - minX > 10 ||
    maxY - minY > 10 ||
    map.obstacles.length > 40 ||
    map.allowedCommands.length < 1 ||
    map.allowedCommands.length > 4 ||
    map.allowedCommands.some((command) => !ACTIVITY_GRID_COMMANDS.includes(command)) ||
    !Number.isInteger(map.maxCommands) ||
    map.maxCommands < 1 ||
    map.maxCommands > 60 ||
    [map.start, map.target, ...map.obstacles].some(
      (point) =>
        !Number.isInteger(point.x) ||
        !Number.isInteger(point.y) ||
        !activityGridPointInside(point, map.bounds),
    )
  )
    throw new Error('O mapa da atividade excede os limites permitidos.')
}

export type ActivityGridTrace = Readonly<{
  valid: boolean
  point: ActivityGridPoint
  points: readonly ActivityGridPoint[]
  steps: number
  reached: boolean
  blockedAt: number | null
  blockedReason: 'boundary' | 'obstacle' | null
}>

/** O índice blockedAt começa em zero. Um comando que esbarra não move o personagem. */
export function traceActivityGridPath(
  map: ActivityGridMap,
  commands: readonly ActivityGridCommand[],
): ActivityGridTrace {
  assertBoundedMap(map)
  if (
    commands.length > map.maxCommands ||
    commands.some((command) => !map.allowedCommands.includes(command))
  )
    throw new Error('A sequência contém um comando não permitido ou está longa demais.')
  let point = { ...map.start }
  const points = [{ ...point }]
  for (const [index, command] of commands.entries()) {
    const delta = directions[command]
    const next = { x: point.x + delta.x, y: point.y + delta.y }
    const blockedReason = !activityGridPointInside(next, map.bounds)
      ? 'boundary'
      : map.obstacles.some((obstacle) => sameActivityGridPoint(next, obstacle))
        ? 'obstacle'
        : null
    if (blockedReason)
      return {
        valid: false,
        point,
        points,
        steps: index,
        reached: false,
        blockedAt: index,
        blockedReason,
      }
    point = next
    points.push({ ...point })
  }
  return {
    valid: true,
    point,
    points,
    steps: commands.length,
    reached: sameActivityGridPoint(point, map.target),
    blockedAt: null,
    blockedReason: null,
  }
}

/** Busca limitada às casas do mapa e aos comandos liberados pela configuração fixada. */
export function shortestActivityGridPath(map: ActivityGridMap): number | null {
  assertBoundedMap(map)
  if (
    map.obstacles.some(
      (point) =>
        sameActivityGridPoint(point, map.start) || sameActivityGridPoint(point, map.target),
    )
  )
    return null
  const queue = [{ point: map.start, distance: 0 }]
  const visited = new Set([`${map.start.x},${map.start.y}`])
  for (let index = 0; index < queue.length; index++) {
    const entry = queue[index]
    if (!entry) continue
    if (sameActivityGridPoint(entry.point, map.target)) return entry.distance
    if (entry.distance >= map.maxCommands) continue
    for (const command of map.allowedCommands) {
      const delta = directions[command]
      const point = { x: entry.point.x + delta.x, y: entry.point.y + delta.y }
      const key = `${point.x},${point.y}`
      if (
        !activityGridPointInside(point, map.bounds) ||
        visited.has(key) ||
        map.obstacles.some((obstacle) => sameActivityGridPoint(point, obstacle))
      )
        continue
      visited.add(key)
      queue.push({ point, distance: entry.distance + 1 })
    }
  }
  return null
}
