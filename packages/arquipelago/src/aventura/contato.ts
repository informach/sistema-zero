import type R from '@dimforge/rapier3d-compat'
import type { PerspectiveCamera } from 'three'
import type { Pose } from './simulacao'

type Ponto = Pick<Pose, 'x' | 'z'>
type Personagem = Pose & { vy: number }

import { camada, grupo } from './fisica/camadas'

export { camada, grupo }

const solidos = camada.mundo | camada.casa | camada.apoio | camada.veiculo
const identidade = { x: 0, y: 0, z: 0, w: 1 }
export function moverCapsula(
  controller: R.KinematicCharacterController,
  body: R.Collider,
  user: Personagem,
  velocity: Ponto,
  dt: number,
  altura: number,
  apoio?: ReturnType<typeof apoioMovel>,
) {
  body.setTranslation({ x: user.x, y: user.y + altura, z: user.z })
  const transporte = apoio?.deslocar(user)
  if (transporte) user.angle += transporte.angulo
  controller.computeColliderMovement(
    body,
    {
      x: velocity.x * dt + (transporte?.x ?? 0),
      y: user.vy * dt + (transporte?.y ?? 0),
      z: velocity.z * dt + (transporte?.z ?? 0),
    },
    undefined,
    grupo(camada.corpo, solidos | camada.agua),
  )
  const delta = controller.computedMovement()
  if (user.vy > 0 && delta.y < user.vy * dt - 0.0001) {
    for (let i = 0; i < controller.numComputedCollisions(); i++) {
      if (controller.computedCollision(i)!.normal1.y < -0.35) {
        user.vy = 0
        break
      }
    }
  }
  apoio?.registrar(controller)
  return delta
}
export function noChao(
  controller: R.KinematicCharacterController,
  u: Personagem,
  piso: number,
  antes: boolean,
) {
  if (u.vy > 0) return false
  return controller.computedGrounded() || u.y - piso < (antes ? 0.045 : 0.022)
}
export function bracoCamera(Rapier: typeof R, world: R.World, body: R.Collider) {
  const esfera = new Rapier.Ball(0.2)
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
        0.025,
        1,
        false,
        Rapier.QueryFilterFlags.EXCLUDE_SENSORS,
        grupo(camada.camera, solidos),
        body,
      )
      const teto = hit ? Math.max(0.32, hit.time_of_impact * desejada - 0.035) : desejada
      distancia = distancia >= teto ? teto : distancia + (teto - distancia) * -Math.expm1(-9 * dt)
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
export function acessoMovel(
  Rapier: typeof R,
  world: R.World,
  body: R.Collider,
  user: Pose,
  ponto: R.Vector,
) {
  const origem = { x: user.x, y: user.y + 1.22, z: user.z }
  const delta = { x: ponto.x - origem.x, y: ponto.y - origem.y, z: ponto.z - origem.z }
  const d = Math.hypot(delta.x, delta.y, delta.z)
  if (d > 4.5) return false
  if (d < 0.1) return true
  const hit = world.castRay(
    new Rapier.Ray(origem, delta),
    1,
    true,
    Rapier.QueryFilterFlags.EXCLUDE_SENSORS,
    grupo(camada.corpo, solidos),
    body,
    undefined,
    (c) => c.collisionGroups() === grupo(camada.casa) && c.halfExtents().y > 1.2,
  )
  return !hit
}

// O apoio registrado vale só enquanto houver contato pela face de cima.
// Transporta o ponto dos pés, sem somar duas vezes a velocidade da plataforma.
export function apoioMovel() {
  let contato: R.Collider | null = null,
    anterior: R.Vector,
    angulo: number
  return {
    reset() {
      contato = null
    },
    registrar(motor: R.KinematicCharacterController) {
      contato = null
      for (let j = 0; j < motor.numComputedCollisions(); j++) {
        const c = motor.computedCollision(j)
        if (
          !c?.collider ||
          c.normal1.y < 0.62 ||
          (c.collider as R.Collider & { funcao?: string }).funcao !== 'apoio'
        )
          continue
        contato = c.collider
        anterior = contato.translation()
        const q = contato.rotation()
        angulo = 2 * Math.atan2(q.y, q.w)
        break
      }
    },
    deslocar(u: Ponto) {
      if (!contato || (contato.isValid && !contato.isValid()) || !contato.isEnabled()) {
        contato = null
        return
      }
      const p = contato.translation(),
        q = contato.rotation()
      const a = 2 * Math.atan2(q.y, q.w) - angulo
      const x = u.x - anterior.x,
        z = u.z - anterior.z
      contato = null
      if (Math.hypot(p.x - anterior.x, p.y - anterior.y, p.z - anterior.z) > 0.75) return
      return {
        x: p.x - anterior.x + x * (Math.cos(a) - 1) + z * Math.sin(a),
        y: p.y - anterior.y,
        z: p.z - anterior.z + z * (Math.cos(a) - 1) - x * Math.sin(a),
        angulo: a,
      }
    },
  }
}
