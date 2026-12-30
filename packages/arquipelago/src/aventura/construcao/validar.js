import * as A from '../motor'
import { furniture } from './catalogo'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2
export function validacaoDoLote(files) {
  function boxOf([id, x, z, a]) {
    const [w, h, d] = files[id].d,
      k = furniture[id][0] / h,
      c = abs(cos((a * PI) / 2)),
      s = abs(sin((a * PI) / 2))
    return { x, z, w: (w * c + d * s) * k, d: (d * c + w * s) * k }
  }
  function overlapBox(a, b, m = 0) {
    return abs(a.x - b.x) < (a.w + b.w) / 2 + m && abs(a.z - b.z) < (a.d + b.d) / 2 + m
  }
  function conflict(entry, design, plan, ignore = -1, structureOnly = false) {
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
  function accessible(design, plan) {
    const o = design.obra,
      blocks = new Set([...plan.paredes, ...A.chavesDosTrechos(o.cercas)])
    for (const a of o.aberturas)
      if (a.tipo === 'porta')
        for (const k of A.arestasDaAbertura(a)) blocks.delete(A.chaveDaAresta(k))
    const seen = new Set(),
      rooms = new Set(),
      queue = [[-17, 12]],
      boxes = design.decor.map(boxOf)
    for (let j = 0; j < queue.length; j++) {
      const [x, z] = queue[j],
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
      ])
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
