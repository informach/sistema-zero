/**
 * Contas puras dos brinquedos do Avançado da Faísca: molduras na malha, dominós, moldes do cubo,
 * a volta de uma figura e a vista de cima. Públicas (só dependem da configuração): a tela usa as
 * mesmas contas para responder na hora, e o servidor as usa para conferir.
 */
export type FaiscaGridCell = readonly [number, number]
export type FaiscaRect = Readonly<{ x: number; y: number; w: number; h: number }>

const key = ([x, y]: readonly number[]) => `${x},${y}`

/** Todas as posições de cada moldura (largura × altura) dentro de um retângulo colunas × linhas. */
export function faiscaFramePlacements(
  columns: number,
  rows: number,
  frames: readonly (readonly [number, number])[],
): FaiscaRect[] {
  const out: FaiscaRect[] = []
  for (const [w, h] of frames)
    for (let y = 0; y + h <= rows; y++)
      for (let x = 0; x + w <= columns; x++) out.push({ x, y, w, h })
  return out
}

export const faiscaRectKey = (rect: FaiscaRect) => `${rect.x},${rect.y},${rect.w},${rect.h}`

/** Um dominó: duas casas vizinhas, em ordem (a de menor chave primeiro). */
export function faiscaDominoKey(a: FaiscaGridCell, b: FaiscaGridCell): string {
  const [first, second] = [key(a), key(b)].sort()
  return `${first}|${second}`
}

export const faiscaCellsAdjacent = (a: FaiscaGridCell, b: FaiscaGridCell) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1

/** A figura pode ser coberta inteira por dominós? (busca pequena; figuras de até 16 casas) */
export function faiscaDominoTileable(cells: readonly FaiscaGridCell[]): boolean {
  if (cells.length % 2 !== 0) return false
  const free = new Set(cells.map(key))
  const sorted = [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(key)
  const fill = (): boolean => {
    const first = sorted.find((item) => free.has(item))
    if (!first) return true
    const [x, y] = first.split(',').map(Number) as [number, number]
    free.delete(first)
    for (const next of [`${x + 1},${y}`, `${x},${y + 1}`]) {
      if (!free.has(next)) continue
      free.delete(next)
      if (fill()) return true
      free.add(next)
    }
    free.add(first)
    return false
  }
  return fill()
}

/** Casas livres que ainda formam um dominó (vizinhas e as duas livres). */
export function faiscaFreeDominoCells(
  cells: readonly FaiscaGridCell[],
  pieces: readonly (readonly [FaiscaGridCell, FaiscaGridCell])[],
): string[] {
  const covered = new Set(pieces.flatMap(([a, b]) => [key(a), key(b)]))
  const free = cells.filter((cell) => !covered.has(key(cell)))
  const out = new Set<string>()
  for (const a of free)
    for (const b of free)
      if (faiscaCellsAdjacent(a, b)) {
        out.add(key(a))
        out.add(key(b))
      }
  return [...out]
}

/**
 * O molde de seis quadrados fecha um cubo? Rola um dado imaginário pelo molde: cada quadrado
 * recebe uma face; o molde fecha quando as seis faces aparecem uma vez cada.
 */
export function faiscaNetFoldsCube(cells: readonly FaiscaGridCell[]): boolean {
  if (cells.length !== 6) return false
  const all = new Set(cells.map(key))
  if (all.size !== 6) return false
  // Orientação: [embaixo, em cima, norte, sul, leste, oeste] (o que toca o papel é "embaixo").
  type Die = readonly [number, number, number, number, number, number]
  const roll = (die: Die, dx: number, dy: number): Die => {
    const [bottom, top, north, south, east, west] = die
    if (dx === 1) return [east, west, north, south, top, bottom]
    if (dx === -1) return [west, east, north, south, bottom, top]
    if (dy === 1) return [south, north, bottom, top, east, west]
    return [north, south, top, bottom, east, west]
  }
  const start = cells[0] as FaiscaGridCell
  const seen = new Map<string, Die>([[key(start), [0, 1, 2, 3, 4, 5]]])
  const queue: FaiscaGridCell[] = [start]
  while (queue.length) {
    const cell = queue.shift() as FaiscaGridCell
    const die = seen.get(key(cell)) as Die
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next: FaiscaGridCell = [cell[0] + dx, cell[1] + dy]
      if (!all.has(key(next)) || seen.has(key(next))) continue
      seen.set(key(next), roll(die, dx, dy))
      queue.push(next)
    }
  }
  if (seen.size !== 6) return false
  return new Set([...seen.values()].map((die) => die[0])).size === 6
}

/**
 * Os lados da borda de uma figura (a volta da formiga): cada lado é `x,y,lado` com lado
 * 0 = em cima, 1 = à direita, 2 = embaixo, 3 = à esquerda.
 */
export function faiscaBorderSides(cells: readonly FaiscaGridCell[]): string[] {
  const all = new Set(cells.map(key))
  const out: string[] = []
  for (const [x, y] of cells) {
    const around = [
      [x, y - 1],
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
    ] as const
    around.forEach((other, side) => {
      if (!all.has(key(other))) out.push(`${x},${y},${side}`)
    })
  }
  return out
}

/** A vista de cima de uma construção [x, altura, fundo]: as casas [x, fundo] com cubinho. */
export function faiscaTopView(cubes: readonly (readonly [number, number, number])[]): string[] {
  return [...new Set(cubes.map(([x, , z]) => `${x},${z}`))].sort()
}

/** As seis ordens de três (as fotos em fila): cada uma é a posição de cada bicho na fila. */
export const FAISCA_THREE_ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const

/**
 * A mesma figura em outro lugar da malha: as casas transladadas para começar em (0, 0).
 * Serve para comparar figuras pintadas em qualquer posição.
 */
export function faiscaShapeKey(cells: readonly FaiscaGridCell[]): string[] {
  if (!cells.length) return []
  const minX = Math.min(...cells.map(([x]) => x))
  const minY = Math.min(...cells.map(([, y]) => y))
  return cells.map(([x, y]) => `${x - minX},${y - minY}`).sort()
}
