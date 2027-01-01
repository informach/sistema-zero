import R from '@dimforge/rapier3d-compat'

let inicio: Promise<void> | undefined
export async function percurso(
  centro: { x: number; z: number },
  altura: number,
  volumes: number[][],
  sinal: AbortSignal,
) {
  inicio ??= R.init()
  await inicio
  sinal.throwIfAborted()
  const mundo = new R.World({ x: 0, y: -9.81, z: 0 })
  const corpo = mundo.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(centro.x, altura + 0.92, centro.z + 12),
  )
  const capsula = mundo.createCollider(R.ColliderDesc.capsule(0.58, 0.32), corpo)
  const controle = mundo.createCharacterController(0.015)
  mundo.timestep = 1 / 60
  mundo.createCollider(
    R.ColliderDesc.cuboid(25, 0.5, 25).setTranslation(centro.x, altura - 0.5, centro.z),
  )
  for (const v of volumes) {
    const a = v[4]! / 2
    mundo.createCollider(
      R.ColliderDesc.cuboid(v[2]! / 2, v[7]! / 2, v[3]! / 2)
        .setTranslation(v[0]!, v[6]! + v[7]! / 2, v[1]!)
        .setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }),
    )
  }
  mundo.step()
  sinal.addEventListener('abort', () => mundo.free(), { once: true })
  return (x: number, z: number) => {
    sinal.throwIfAborted()
    const p = corpo.translation(),
      passo = 0.1 / Math.max(1, Math.hypot(x, z))
    const limite = (v: number) => Math.min(23, Math.max(-23, v))
    controle.computeColliderMovement(capsula, {
      x: limite(p.x - centro.x + x * passo) + centro.x - p.x,
      y: -0.02,
      z: limite(p.z - centro.z + z * passo) + centro.z - p.z,
    })
    const d = controle.computedMovement()
    corpo.setNextKinematicTranslation({ x: p.x + d.x, y: p.y + d.y, z: p.z + d.z })
    mundo.step()
    return corpo.translation()
  }
}
