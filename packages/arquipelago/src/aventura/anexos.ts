import { planta } from '../sistemas/construcao/comodos'
import type { Lote } from '../sistemas/construcao/lote'
import { chaveDaCelula } from '../sistemas/construcao/lote'
import { esticarParede, porAbertura, trocarPiso } from '../sistemas/construcao/obra'
import type { Casa, Movel } from './construcao/catalogo'

// Uma única transação do editor. A planta continua editável, inclusive as aberturas.
export function projetarAnexo(
  obra: Casa['obra'],
  lote: Lote,
  x0: number,
  z0: number,
  estufa: boolean,
) {
  const x1 = x0 + 8,
    z1 = z0 + 12
  const ret = lote.area
  if (x0 < ret.x0 || x1 > ret.x1 || z0 < ret.z0 || z1 > ret.z1) return null
  const base = planta(obra, lote)
  for (let x = x0; x < x1; x++)
    for (let z = z0; z < z1; z++) if (base.dentro.has(chaveDaCelula({ x, z }))) return null
  const pontos = [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ]
  let o = obra
  for (let i = 0; i < 4; i++) {
    const r = esticarParede(o, lote, pontos[i]!, pontos[(i + 1) % 4]!)
    if (!r.ok) return null
    o = r.obra
  }
  for (const [tipo, x, z, eixo] of [
    ['porta', x0 + 3, z1, 'x'],
    ['janela-grande', x0 + 3, z0, 'x'],
    ['janela-grande', x0, z0 + 4, 'z'],
    ['janela-grande', x1, z0 + 4, 'z'],
  ] as const) {
    const r = porAbertura(o, lote, tipo, { x, z, eixo })
    if (!r.ok || r.aviso) return null
    o = r.obra
  }
  const piso = trocarPiso(o, lote, { x: x0 + 3, z: z0 + 5 }, estufa ? 'azulejo' : 'ladrilho')
  const decor: [Movel, number, number][] = estufa
    ? [
        ['pot', 2, 2],
        ['pot', 4, 2],
        ['pot', 6, 2],
        ['bench', 4, 6],
      ]
    : [
        ['desk', 4, 2],
        ['stool', 4, 4],
        ['floorlamp', 6, 2],
        ['chair', 2, 7],
      ]
  return {
    obra: piso.ok ? piso.obra : o,
    decor: decor.map<Casa['decor'][number]>(([id, x, z]) => [id, x0 + x, z0 + z, 0]),
  }
}
