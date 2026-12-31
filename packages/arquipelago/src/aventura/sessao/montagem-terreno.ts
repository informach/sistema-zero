import { montarIlha } from '../ilhas/montagem'
import type { TrilhaDaMissao } from './estado-da-cena'

export function* montarTerreno(
  i: 0 | 1,
  terreno: Parameters<typeof montarIlha>[1],
  trilha: Pick<TrilhaDaMissao, 'trunk' | 'alternate'>,
) {
  const ilha = yield* montarIlha(i, terreno)
  if (i === 1) ({ trunk: trilha.trunk, alternate: trilha.alternate } = ilha)
}
