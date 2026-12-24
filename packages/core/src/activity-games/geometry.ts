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

/** Quanto a peça pode estar fora do lugar e ainda deslizar até ele, em casas da malha. */
export const FAISCA_IMA_DA_MALHA = 0.85

/**
 * O canto da peça na malha quando ela é solta em (x, y), que são casas com fração. Vale a casa mais
 * perto em que a peça cabe, até `FAISCA_IMA_DA_MALHA`; se ela não cabe em nenhuma, a mais perto de
 * todas, e o erro da criança continua aparecendo.
 */
export function faiscaCantoMaisPerto(
  x: number,
  y: number,
  cabe: (x: number, y: number) => boolean,
): FaiscaCell {
  const perto: { casa: FaiscaCell; longe: number }[] = []
  for (let cy = Math.floor(y); cy <= Math.floor(y) + 1; cy++)
    for (let cx = Math.floor(x); cx <= Math.floor(x) + 1; cx++)
      perto.push({ casa: [cx, cy], longe: Math.hypot(cx - x, cy - y) })
  perto.sort((a, b) => a.longe - b.longe)
  const certa = perto.find(
    ({ casa, longe }) => longe <= FAISCA_IMA_DA_MALHA && cabe(casa[0], casa[1]),
  )
  return certa?.casa ?? [Math.round(x), Math.round(y)]
}

/**
 * O canto da peça quando a criança toca numa casa com a peça escolhida: a casa tocada fica coberta.
 * Entre os jeitos de cobri-la, vale o primeiro em que a peça cabe.
 */
export function faiscaCantoPelaCasa(
  cells: readonly FaiscaCell[],
  casa: FaiscaCell,
  cabe: (x: number, y: number) => boolean,
): FaiscaCell {
  const cantos = cells.map(([x, y]) => [casa[0] - x, casa[1] - y] as const)
  return cantos.find(([x, y]) => cabe(x, y)) ?? cantos[0] ?? casa
}

/** As casas de um retângulo de `w` × `h` com o canto em (x, y). */
export function faiscaCasasDoRetangulo(x: number, y: number, w: number, h: number): FaiscaCell[] {
  return Array.from({ length: w * h }, (_, k) => [x + (k % w), y + Math.floor(k / w)] as const)
}
