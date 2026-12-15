/**
 * Geometria pura dos jogos da Faísca: células de peças na malha e traços desenhados.
 * Sem DOM, relógio, sorteio ou I/O. Serve ao avaliador do servidor e ao retorno imediato da tela.
 */
export type FaiscaCell = readonly [number, number]
export type FaiscaPoint = readonly [number, number]

/** Gira 90° no sentido horário, `turns` vezes, e leva a peça ao canto (0,0). */
export function faiscaRotateCells(cells: readonly FaiscaCell[], turns: number): FaiscaCell[] {
  let out: FaiscaCell[] = cells.map(([x, y]) => [x, y] as const)
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) out = out.map(([x, y]) => [-y, x] as const)
  return faiscaNormalizeCells(out)
}

export function faiscaNormalizeCells(cells: readonly FaiscaCell[]): FaiscaCell[] {
  const minX = Math.min(...cells.map(([x]) => x))
  const minY = Math.min(...cells.map(([, y]) => y))
  return cells
    .map(([x, y]) => [x - minX, y - minY] as const)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

export function faiscaSameShape(a: readonly FaiscaCell[], b: readonly FaiscaCell[]): boolean {
  const na = faiscaNormalizeCells(a)
  const nb = faiscaNormalizeCells(b)
  return na.length === nb.length && na.every(([x, y], i) => nb[i]?.[0] === x && nb[i]?.[1] === y)
}

/** Rotações (0–3) em que a peça tem exatamente a forma do buraco. */
export function faiscaFittingTurns(
  piece: readonly FaiscaCell[],
  hole: readonly FaiscaCell[],
): number[] {
  return [0, 1, 2, 3].filter((turns) => faiscaSameShape(faiscaRotateCells(piece, turns), hole))
}

export function faiscaMirrorCells(cells: readonly FaiscaCell[]): FaiscaCell[] {
  return faiscaNormalizeCells(cells.map(([x, y]) => [-x, y] as const))
}

/** Células ocupadas por uma peça posta em (x,y) depois de `turns` giros. */
export function faiscaPlacedCells(
  cells: readonly FaiscaCell[],
  pose: Readonly<{ x: number; y: number; turns: number }>,
): FaiscaCell[] {
  return faiscaRotateCells(cells, pose.turns).map(([cx, cy]) => [cx + pose.x, cy + pose.y] as const)
}

/** Raio: o traço é fechado entre o último e o primeiro ponto. */
export function faiscaPointInStroke(point: FaiscaPoint, stroke: readonly FaiscaPoint[]): boolean {
  const [x, y] = point
  let inside = false
  for (let i = 0, j = stroke.length - 1; i < stroke.length; j = i++) {
    const [xi, yi] = stroke[i] as FaiscaPoint
    const [xj, yj] = stroke[j] as FaiscaPoint
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Índice do item mais perto de um ponto, dentro de `reach`; -1 se nenhum. */
export function faiscaNearestItem(
  point: FaiscaPoint,
  items: readonly Readonly<{ x: number; y: number }>[],
  reach: number,
): number {
  let best = -1
  let bestDistance = reach
  items.forEach((item, index) => {
    const distance = Math.hypot(point[0] - item.x, point[1] - item.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = index
    }
  })
  return best
}
