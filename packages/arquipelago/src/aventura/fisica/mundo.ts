import R from '@dimforge/rapier3d-compat'
import { parametrosDasIlhas } from '../parametros'
import { camada, grupo } from './camadas'
import { CORPO, MUNDO, RECUO_OBSTACULO } from './corpo'

// As ilhas usam colisores avulsos e o controlador de cápsula. Em Rapier
// 0.19 a árvore de consultas é atualizada pela pipeline de física. Não
// integrar um corpo dinâmico ao reconstruir o índice de um cenário.
export class MundoDasIlhas extends R.World {
  constructor() {
    super({ x: 0, y: -MUNDO.gravidade, z: 0 })
  }
  medirConsulta?: (ms: number) => void
  sincronizar() {
    if (this.bodies.len() !== 0) throw new Error('Um corpo dinâmico exige integração no passo fixo')
    const inicio = this.medirConsulta ? performance.now() : 0
    const anterior = this.timestep
    try {
      this.timestep = 0
      super.step()
    } finally {
      this.timestep = anterior
      this.medirConsulta?.(performance.now() - inicio)
    }
  }
  criarAvatar() {
    const controller = this.createCharacterController(CORPO.folga)
    controller.setMaxSlopeClimbAngle((MUNDO.sobeAte * Math.PI) / 180)
    controller.enableAutostep(MUNDO.degrau, parametrosDasIlhas.corpo.larguraMinimaDegrauM, false)
    controller.enableSnapToGround(parametrosDasIlhas.corpo.aderenciaM)
    const body = this.createCollider(
      R.ColliderDesc.capsule(CORPO.meiaAltura, CORPO.raio).setCollisionGroups(grupo(camada.corpo)),
    )
    return { controller, body }
  }
  criarObstaculo(
    x: number,
    z: number,
    w: number,
    d: number,
    ang: number,
    home: boolean,
    base: number,
    height: number,
    circular: boolean,
  ) {
    if (![x, z, w, d, ang, base, height].every(Number.isFinite) || w <= 0 || d <= 0 || height <= 0)
      throw new Error('Dimensões inválidas no cenário')
    const c = circular
      ? R.ColliderDesc.cylinder(height / 2, w / 2)
      : R.ColliderDesc.cuboid(w / 2, height / 2, d / 2)
    return this.createCollider(
      c
        .setTranslation(x, base + height / 2 - RECUO_OBSTACULO, z)
        .setRotation({ x: 0, y: Math.sin(ang / 2), z: 0, w: Math.cos(ang / 2) })
        .setCollisionGroups(grupo(home ? camada.casa : camada.mundo)),
    )
  }
}
