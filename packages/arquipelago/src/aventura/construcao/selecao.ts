import type * as T from 'three'
import type { Ponto } from '../contratos'
import type { Casa } from './catalogo'
import type { validacaoDoLote } from './validar'

type Testes = Pick<ReturnType<typeof validacaoDoLote>, 'overlapBox' | 'boxOf'>
export function selecionarMovel(
  caster: T.Raycaster,
  grupo: T.Group,
  decor: Casa['decor'],
  q: Ponto,
  { boxOf, overlapBox }: Testes,
) {
  grupo.updateMatrixWorld(true)
  const indice: unknown = caster
    .intersectObject(grupo, true)
    .find((h) => h.object.userData.decorIndex != null)?.object.userData.decorIndex
  if (typeof indice === 'number' && Number.isInteger(indice) && decor[indice]) return indice
  return decor.findIndex((d) => overlapBox(boxOf(d), { x: q.x, z: q.z, w: 0.05, d: 0.05 }))
}
