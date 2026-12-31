import type R from '@dimforge/rapier3d-compat'
import type { Pose } from '../simulacao'
import { camada, grupo, solidos } from './camadas'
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
  if (!Number.isFinite(d) || d > 4.5) return false
  if (d < 0.1) return true
  const hit = world.castRay(
    new Rapier.Ray(origem, delta),
    1,
    true,
    Rapier.QueryFilterFlags.EXCLUDE_SENSORS,
    grupo(camada.corpo, solidos),
    body,
    undefined,
    (c) =>
      c.collisionGroups() === grupo(camada.casa) &&
      (c.shapeType() === Rapier.ShapeType.Cylinder ? c.halfHeight() : c.halfExtents().y) > 1.2,
  )
  return !hit
}
