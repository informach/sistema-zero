import { ShapeUtils, Vector2 } from 'three'
export function triangularRecorte(
  r: { minX: number; maxX: number; minZ: number; maxZ: number },
  passo: number,
  abertura: readonly { x: number; z: number }[],
) {
  const borda: Vector2[] = []
  for (let x = r.minX; x < r.maxX; x += passo) borda.push(new Vector2(x, r.minZ))
  for (let z = r.minZ; z < r.maxZ; z += passo) borda.push(new Vector2(r.maxX, z))
  for (let x = r.maxX; x > r.minX; x -= passo) borda.push(new Vector2(x, r.maxZ))
  for (let z = r.maxZ; z > r.minZ; z -= passo) borda.push(new Vector2(r.minX, z))
  const furo = abertura.map((p) => new Vector2(p.x, p.z))
  const faces = ShapeUtils.triangulateShape(borda, [furo]),
    pontos = [...borda, ...furo]
  return { faces, pontos }
}
