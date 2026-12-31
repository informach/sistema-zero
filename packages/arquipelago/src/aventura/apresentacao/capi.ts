import type { Mesh } from 'three'
import type { Corrida, Terreno } from '../contratos'
import { faseCapi } from '../regras/atividades'

const partida = [
  [10, 25],
  [10, 24],
]
export function atoresDaMissao(
  capi: Mesh,
  pup: Mesh,
  alturaCapi: number,
  alturaPup: number,
  land: Terreno,
  animar: (o: Mesh, movendo: boolean) => void,
) {
  function posicionar(o: Mesh, k: number, a: Corrida | null, t: number, reduzir: boolean) {
    const pontos = a?.pts ?? partida
    const f = Math.max(0, Math.min(t * (pontos.length - 1) - k * 0.24, pontos.length - 1))
    const j = Math.min(pontos.length - 2, Math.floor(f))
    const origem = pontos[j]!,
      destino = pontos[j + 1]!
    const dx = destino[0]! - origem[0]!,
      dz = destino[1]! - origem[1]!
    const x = origem[0]! + dx * (f - j) + k * 1.3,
      z = origem[1]! + dz * (f - j) - 700
    o.position.set(x, land(x, z), z)
    o.rotation.y = a ? Math.atan2(dx, dz) : 0
    animar(o, !!a && !reduzir)
  }
  return (
    ativa: boolean,
    atravessou: boolean,
    corrida: Corrida | null,
    tempo: number,
    reduzir: boolean,
  ) => {
    capi.scale.setScalar((ativa ? 3.54 : 1.67) / alturaCapi)
    pup.scale.setScalar((ativa ? 2.03 : 0.8) / alturaPup)
    if (!ativa) {
      capi.rotation.y = pup.rotation.y = 0
      const z = atravessou ? -709 : -675
      capi.position.set(9, land(9, z), z)
      pup.position.set(11, land(11, z), z)
      animar(capi, false)
      animar(pup, false)
      return
    }
    const t = corrida ? faseCapi(corrida, tempo, reduzir) : 0
    posicionar(capi, 0, corrida, t, reduzir)
    posicionar(pup, 1, corrida, t, reduzir)
  }
}
