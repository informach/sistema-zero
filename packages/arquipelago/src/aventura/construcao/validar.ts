import * as A from '../motor'
import type { Casa } from './catalogo'
import { furniture } from './catalogo'

const { sin, cos, PI, max, abs } = Math
type Entrada = Casa['decor'][number]
type Caixa = { x: number; z: number; w: number; d: number }
type Planta = ReturnType<typeof A.planta>
export function validacaoDoLote(files: Record<string, { d: number[] }>) {
  function boxOf([id, x, z, a]: Entrada) {
    const modelo = files[id]
    if (!modelo) throw Error('Modelo ausente: ' + id)
    const [w, h, d] = modelo.d
    if (w === undefined || !h || d === undefined) throw Error('Dimensões inválidas: ' + id)
    const k = furniture[id][0] / h,
      c = abs(cos((a * PI) / 2)),
      s = abs(sin((a * PI) / 2))
    return { x, z, w: (w * c + d * s) * k, d: (d * c + w * s) * k }
  }
  function overlapBox(a: Caixa, b: Caixa, m = 0) {
    return abs(a.x - b.x) < (a.w + b.w) / 2 + m && abs(a.z - b.z) < (a.d + b.d) / 2 + m
  }
  function conflict(
    entry: Entrada,
    design: Casa,
    plan: Planta,
    ignore = -1,
    structureOnly = false,
  ) {
    const p = boxOf(entry),
      o = design.obra
    if (!structureOnly) {
      if (abs(p.x) + p.w / 2 > 16 || abs(p.z + 2) + p.d / 2 > 14)
        return 'O objeto precisa caber na grade inteira.'
      if (design.decor.some((d, j) => j !== ignore && overlapBox(p, boxOf(d))))
        return 'Esse espaço já tem outro objeto.'
    }
    if (
      ['orchard', 'tent', 'sakura', 'parasol', 'post'].includes(entry[0]) &&
      plan.dentro.has(A.chaveDaCelula(A.celulaEm(p.x, p.z)))
    )
      return 'Deixe esse objeto no quintal.'
    for (const a of o.aberturas)
      if (a.tipo === 'porta') {
        const v = a.eixo === 'z'
        if (
          overlapBox(p, {
            x: a.x + (v ? 0 : 1.5),
            z: a.z + (v ? 1.5 : 0),
            w: v ? 2 : 3,
            d: v ? 3 : 2,
          })
        )
          return 'Deixe a passagem da porta livre.'
      }
    for (const k of [...plan.paredes, ...A.chavesDosTrechos(o.cercas)]) {
      const a = A.arestaDaChave(k),
        v = a.eixo === 'z'
      if (
        overlapBox(p, {
          x: a.x + (v ? 0 : 0.5),
          z: a.z + (v ? 0.5 : 0),
          w: v ? 0.24 : 1,
          d: v ? 1 : 0.24,
        })
      )
        return 'O objeto encosta na parede ou na cerca.'
    }
  }
  function accessible(design: Casa, plan: Planta) {
    const o = design.obra,
      blocks = new Set([...plan.paredes, ...A.chavesDosTrechos(o.cercas)])
    for (const a of o.aberturas)
      if (a.tipo === 'porta')
        for (const k of A.arestasDaAbertura(a)) blocks.delete(A.chaveDaAresta(k))
    const seen = new Set<string>(),
      rooms = new Set<ReturnType<Planta['comodoDe']['get']>>(),
      queue: [number, number][] = [[-17, 12]],
      boxes = design.decor.map(boxOf)
    for (let j = 0; j < queue.length; j++) {
      const [x, z] = queue[j]!,
        k = A.chaveDaCelula({ x, z })
      if (x < -17 || x > 16 || z < -17 || z > 12 || seen.has(k)) continue
      seen.add(k)
      if (
        boxes.some((b) =>
          overlapBox(b, { x: x + 0.5, z: z + 0.5, w: A.diametroLivre, d: A.diametroLivre }),
        )
      )
        continue
      if (plan.dentro.has(k)) rooms.add(plan.comodoDe.get(k))
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (
          !blocks.has(
            A.chaveDaAresta({ x: x + max(0, dx), z: z + max(0, dz), eixo: dx ? 'z' : 'x' }),
          )
        )
          queue.push([x + dx, z + dz])
    }
    return rooms.size === plan.comodos.length
  }

  return { boxOf, overlapBox, conflict, accessible }
}
