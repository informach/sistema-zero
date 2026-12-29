/**
 * O CHÃO do Mundo 3D no kernel com a precisão do motor individual (lote D do passo 3, MP-38).
 *
 * O motor anda, pousa e põe a natureza sobre a GRADE VISUAL do terreno (`sampledTerrainHeight`,
 * `world-3d/runtime.ts`): `seg × seg` células quadradas, cada uma cortada pela diagonal que vai de
 * (x0, z1) a (x1, z0), como o `PlaneGeometry` do three. A foto do mundo traz essa grade inteira
 * (`field`, medida pelo `groundHeight` público, `multiplayerField.ts`), e aqui ela vira PLACAS de
 * heightfield do kernel:
 *
 * - cada placa cobre um retângulo de células do motor com um passo `k` (k células do motor por
 *   célula do kernel, o mesmo nos dois eixos) e no máximo 64 células do kernel por lado (o teto de
 *   65 amostras do kernel);
 * - a diagonal das células do kernel é a mesma do motor (medido no kernel qualificado), e a
 *   diagonal de uma célula de passo k passa pelos vértices do motor: a diferença entre o chão do
 *   kernel e o do motor é linear em cada triângulo do motor, então o pior caso está num vértice do
 *   motor, e a conta abaixo confere TODOS eles (não é amostragem);
 * - o passo só cresce onde o chão é plano o bastante (até `WORLD_3D_TERRAIN_COARSE_TOLERANCE`);
 *   onde há morro, a placa leva a grade do motor inteira (passo 1).
 *
 * O total (amostras, placas, bytes) é conferido contra os limites do kernel por quem junta o mapa
 * às regras (`multiplayerMap.ts`), que recusa com o lugar quando não cabe.
 */

/** A grade do motor como a foto a traz: `(seg + 1)²` alturas, linha = z, coluna = x, em metros. */
export interface World3dTerrainField {
  readonly seg: number
  readonly heights: readonly number[]
}

/** Uma placa: células do motor `[x0, x0 + w] × [z0, z0 + h]`, com passo `k`. */
export interface World3dTerrainTile {
  readonly x0: number
  readonly z0: number
  readonly w: number
  readonly h: number
  readonly k: number
}

/**
 * Quanto o passo largo pode se afastar da grade do motor: 5 mm. A foto arredonda ao milímetro
 * (meio milímetro) e o kernel guarda em f32 (menos de 0,1 mm nas alturas do Mundo 3D): o chão do
 * kernel fica a menos de 6 mm do chão do motor, dentro do 1 cm decidido para a paridade.
 */
export const WORLD_3D_TERRAIN_COARSE_TOLERANCE = 0.005
/** Células do kernel por lado de uma placa (65 amostras, o teto do kernel). */
export const WORLD_3D_TILE_CELLS = 64
/** O custo de uma placa a mais, em amostras: o colisor e a definição pesam como ~48 alturas. */
const TILE_OVERHEAD = 48

/** A altura do motor em (x, z), pela mesma conta do `sampledTerrainHeight`. */
export function world3dFieldHeight(
  field: World3dTerrainField,
  world: number,
  x: number,
  z: number,
): number {
  const { seg, heights } = field
  const clamp = (v: number) => (v < 0 ? 0 : v > seg ? seg : v)
  const gx = clamp((x / world + 0.5) * seg)
  const gz = clamp((z / world + 0.5) * seg)
  const ix = Math.min(seg - 1, Math.floor(gx))
  const iz = Math.min(seg - 1, Math.floor(gz))
  const u = gx - ix
  const v = gz - iz
  const stride = seg + 1
  const a = heights[iz * stride + ix]!
  const b = heights[(iz + 1) * stride + ix]!
  const c = heights[(iz + 1) * stride + ix + 1]!
  const d = heights[iz * stride + ix + 1]!
  if (u + v <= 1) return a + (d - a) * u + (b - a) * v
  return c + (b - c) * (1 - u) + (d - c) * (1 - v)
}

/** O maior afastamento entre a placa (com o passo dela) e a grade do motor, nos vértices. */
export function world3dTileError(
  field: World3dTerrainField,
  tile: World3dTerrainTile,
  stopAbove = Number.POSITIVE_INFINITY,
): number {
  const { x0, z0, w, h, k } = tile
  if (k === 1) return 0
  const stride = field.seg + 1
  const at = (col: number, row: number) => field.heights[row * stride + col]!
  let worst = 0
  for (let row = z0; row <= z0 + h; row++)
    for (let col = x0; col <= x0 + w; col++) {
      const ci = x0 + Math.min(w / k - 1, Math.floor((col - x0) / k)) * k
      const cj = z0 + Math.min(h / k - 1, Math.floor((row - z0) / k)) * k
      const u = (col - ci) / k
      const v = (row - cj) / k
      const a = at(ci, cj)
      const b = at(ci, cj + k)
      const c = at(ci + k, cj + k)
      const d = at(ci + k, cj)
      const kernel =
        u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v)
      const diff = Math.abs(kernel - at(col, row))
      if (diff > worst) {
        worst = diff
        if (worst > stopAbove) return worst
      }
    }
  return worst
}

const gcd = (a: number, b: number): number => {
  let x = a
  let y = b
  while (y) [x, y] = [y, x % y]
  return x
}

/** Amostras de uma placa. */
export const world3dTileSamples = (tile: World3dTerrainTile) =>
  (tile.w / tile.k + 1) * (tile.h / tile.k + 1)

type Plan = { cost: number; tiles: World3dTerrainTile[] }

function plan(field: World3dTerrainField, x0: number, z0: number, w: number, h: number): Plan {
  let single: Plan | null = null
  const common = gcd(w, h)
  for (let k = common; k >= 1; k--) {
    if (common % k || w / k > WORLD_3D_TILE_CELLS || h / k > WORLD_3D_TILE_CELLS) continue
    const tile = { x0, z0, w, h, k }
    if (
      world3dTileError(field, tile, WORLD_3D_TERRAIN_COARSE_TOLERANCE) <=
      WORLD_3D_TERRAIN_COARSE_TOLERANCE
    ) {
      single = { cost: world3dTileSamples(tile) + TILE_OVERHEAD, tiles: [tile] }
      break
    }
  }
  // Pedaços pequenos demais não compensam a placa a mais.
  if (single && (w <= 4 || h <= 4)) return single
  // Um passo largo já barato não melhora partindo.
  if (single && single.tiles[0]!.k > 1 && single.cost <= 4 * TILE_OVERHEAD + 9) return single
  const wa = Math.ceil(w / 2)
  const ha = Math.ceil(h / 2)
  const parts: [number, number, number, number][] = [
    [x0, z0, wa, ha],
    [x0 + wa, z0, w - wa, ha],
    [x0, z0 + ha, wa, h - ha],
    [x0 + wa, z0 + ha, w - wa, h - ha],
  ]
  const split: Plan = { cost: 0, tiles: [] }
  for (const [px, pz, pw, ph] of parts) {
    if (pw === 0 || ph === 0) continue
    const part = plan(field, px, pz, pw, ph)
    split.cost += part.cost
    split.tiles.push(...part.tiles)
    if (single && split.cost >= single.cost) return single
  }
  return single && single.cost <= split.cost ? single : split
}

/**
 * As placas do chão inteiro: blocos de até 64 células, do mesmo tamanho (100 células viram 50 + 50,
 * não 64 + 36: lados iguais dividem por mais passos), cada um no passo mais largo que cabe.
 */
export function world3dTerrainTiles(field: World3dTerrainField): World3dTerrainTile[] {
  const tiles: World3dTerrainTile[] = []
  const starts: [number, number][] = []
  const count = Math.ceil(field.seg / WORLD_3D_TILE_CELLS)
  for (let index = 0, start = 0; index < count; index++) {
    const size = Math.floor(field.seg / count) + (index < field.seg % count ? 1 : 0)
    starts.push([start, size])
    start += size
  }
  for (const [z0, h] of starts)
    for (const [x0, w] of starts) tiles.push(...plan(field, x0, z0, w, h).tiles)
  return tiles
}

/**
 * As alturas de uma placa na ordem do kernel: coluna por coluna (x), cada coluna ao longo de z. O
 * heightfield do kernel tem `rows` = amostras em z e `columns` = amostras em x; numa placa que não
 * é quadrada, trocar os dois põe o chão no lugar errado (medido no kernel qualificado no lote D).
 */
export function world3dTileHeights(field: World3dTerrainField, tile: World3dTerrainTile): number[] {
  const stride = field.seg + 1
  const out: number[] = []
  for (let col = tile.x0; col <= tile.x0 + tile.w; col += tile.k)
    for (let row = tile.z0; row <= tile.z0 + tile.h; row += tile.k)
      out.push(field.heights[row * stride + col]!)
  return out
}
