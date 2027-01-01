import { direcao } from '../interacoes'
import { parametrosDasIlhas } from '../parametros'
import * as A from './corpo'
import type { Ambiente, Movimento } from './estado'

const { hypot, cos, sin, min, max } = Math
export function lerIntencao(
  mov: Movimento,
  dt: number,
  { io, joy, controle, user, toast }: Pick<Ambiente, 'io' | 'joy' | 'controle' | 'user' | 'toast'>,
) {
  const eixos = direcao(io, joy[0] + controle.x, joy[1] + controle.z)
  const { x, z } = eixos
  mov.yaw += dt * (controle.giro + (io.q || 0) - (io.r || 0)) * 2
  let vx = x * cos(mov.yaw) + z * sin(mov.yaw),
    vz = z * cos(mov.yaw) - x * sin(mov.yaw)
  if (mov.salto) mov.goal = null
  if (mov.goal) {
    const p = mov.goal.path[0]!,
      rx = p.x - user.x,
      rz = p.z - user.z,
      r = hypot(rx, rz)
    if (r < mov.goal.best - 0.035) {
      mov.goal.best = r
      mov.goal.stall = 0
    } else mov.goal.stall += dt
    if (r < 0.22 || mov.goal.stall > 0.72) {
      if (mov.goal.stall > 0.72) {
        toast('Há um obstáculo aqui. Escolha outro ponto.')
        mov.goal = null
      } else {
        mov.goal.path.shift()
        mov.goal.best = Infinity
        if (!mov.goal.path.length) mov.goal = null
      }
      vx = vz = 0
      mov.velocity = { x: 0, z: 0 }
    } else {
      const f = min(1, r * 1.65) / r
      vx = rx * f
      vz = rz * f
    }
  }
  eixos.x = vx
  eixos.z = vz
  return eixos
}
export function acelerar(
  mov: Movimento,
  dt: number,
  { correr }: Pick<Ambiente, 'correr'>,
  vx: number,
  vz: number,
) {
  const d = max(1, hypot(vx, vz)),
    speed = mov.molhado
      ? parametrosDasIlhas.locomocao.nadoMS
      : correr()
        ? A.MUNDO.correr * parametrosDasIlhas.locomocao.corrida
        : A.MUNDO.andar
  A.aproximarVelocidade(
    mov.velocity,
    (vx / d) * speed,
    (vz / d) * speed,
    mov.onGround || mov.molhado ? A.PERFIS.chao : A.PERFIS.ar,
    dt,
  )
}
export function aplicarSalto(mov: Movimento, dt: number, { user }: Pick<Ambiente, 'user'>) {
  if (mov.salto) {
    // Mesmo impulso, gravidade e colisores do pulo livre. Só a direção é guiada.
    mov.velocity.x = mov.salto.vx + (mov.salto.aceleracao ?? 0) * mov.salto.tempo
    mov.velocity.z = mov.salto.vz
    mov.salto.tempo += dt
  }
  if (A.passoDoPulo(mov.jump, mov.onGround && !mov.molhado, mov.tapJump && !mov.molhado, dt))
    user.vy = mov.salto?.impulso ?? A.MUNDO.pulo
  mov.tapJump = false
  user.vy -= A.MUNDO.gravidade * dt
}
