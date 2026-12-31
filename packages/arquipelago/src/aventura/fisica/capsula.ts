import type R from '@dimforge/rapier3d-compat'
import type { Pose } from '../simulacao'
import type { apoioMovel } from './apoio'
import { camada, grupo, solidos } from './camadas'

type Ponto = Pick<Pose, 'x' | 'z'>
type Personagem = Pose & { vy: number }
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
  controller: Pick<R.KinematicCharacterController, 'computedGrounded'>,
  u: Pick<Personagem, 'vy' | 'y'>,
  piso: number,
  antes: boolean,
) {
  if (u.vy > 0) return false
  return controller.computedGrounded() || u.y - piso < (antes ? 0.045 : 0.022)
}
