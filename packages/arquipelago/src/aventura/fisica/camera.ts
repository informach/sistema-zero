import type R from '@dimforge/rapier3d-compat'
import type { PerspectiveCamera } from 'three'
import { parametrosDasIlhas } from '../parametros'
import type { Pose } from '../simulacao'
import { camada, grupo, solidos } from './camadas'

const ajuste = parametrosDasIlhas.consultaCamera
const identidade = { x: 0, y: 0, z: 0, w: 1 }
export function bracoCamera(Rapier: typeof R, world: R.World, body: R.Collider) {
  const esfera = new Rapier.Ball(ajuste.raioM)
  let distancia = Infinity
  const origem = { x: 0, y: 0, z: 0 },
    vetor = { x: 0, y: 0, z: 0 }
  return {
    reset() {
      distancia = Infinity
    },
    ajustar(camera: PerspectiveCamera, u: Pose, altura: number, dt: number) {
      const p = camera.position
      origem.x = u.x
      origem.y = u.y + altura
      origem.z = u.z
      vetor.x = p.x - origem.x
      vetor.y = p.y - origem.y
      vetor.z = p.z - origem.z
      const desejada = Math.hypot(vetor.x, vetor.y, vetor.z)
      if (desejada < 0.001) return
      const hit = world.castShape(
        origem,
        identidade,
        vetor,
        esfera,
        ajuste.folgaM,
        1,
        false,
        Rapier.QueryFilterFlags.EXCLUDE_SENSORS,
        grupo(camada.camera, solidos),
        body,
      )
      const teto = hit
        ? Math.max(ajuste.distanciaMinimaM, hit.time_of_impact * desejada - ajuste.margemM)
        : desejada
      distancia =
        distancia >= teto
          ? teto
          : distancia + (teto - distancia) * -Math.expm1(-ajuste.retornoPorS * dt)
      if (desejada - distancia > 0.001) {
        p.set(
          origem.x + (vetor.x * distancia) / desejada,
          origem.y + (vetor.y * distancia) / desejada,
          origem.z + (vetor.z * distancia) / desejada,
        )
        camera.lookAt(origem.x, origem.y, origem.z)
      }
      return distancia
    },
  }
}
