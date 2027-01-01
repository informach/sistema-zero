import { ARQUIPELAGO } from '../motor'

// Os índices são parte dos salvamentos antigos. O corte marítimo não é o
// ponto médio dos centros e pertence à transição histórica da ponte.
const registros = [
  { id: 'sua-ilha', indice: 0, lote: 40, limite: -323 },
  { id: 'bosque', indice: 1, lote: 50, limite: Number.NEGATIVE_INFINITY },
] as const
export const geografiaAtiva = registros.map((r) => {
  const geo = ARQUIPELAGO.find((a) => a.id === r.id)
  if (!geo) throw Error('Geografia não encontrada')
  return geo
})
export function setorEm(z: number) {
  // A última zona cobre o restante do mar. A consulta ocorre durante a simulação.
  let i = 0
  while (i < registros.length - 1 && z < registros[i]!.limite) i++
  return registros[i]!.indice
}
export const origemZ = (i: number) => geografiaAtiva[i]!.centro.z
export const centroDoLote = (i: number) => origemZ(i) + registros[i]!.lote
