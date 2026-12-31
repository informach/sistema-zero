import { LAGUINHO } from '../aguas'
import { escadaFrontal as escada } from '../escorregador'
import { parametrosDasIlhas } from '../parametros'
import { moverCapsula } from './capsula'
import * as A from './corpo'
import type { Ambiente, Movimento } from './estado'

const { atan2, hypot } = Math
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export function subirEscada(
  mov: Movimento,
  dt: number,
  { body, user }: Pick<Ambiente, 'body' | 'user'>,
  vx: number,
  vz: number,
) {
  // A escada frontal é mais íngreme do que a rampa que a cápsula
  // consegue vencer. Só entra pela frente e com intenção de subir.
  if (
    mov.naEscada ||
    (!mov.salto &&
      mov.onGround &&
      !mov.tapJump &&
      Math.abs(user.x - escada.x) < 0.59 &&
      user.z >= escada.inicio - 0.04 &&
      user.z < escada.inicio + 0.19 &&
      Math.abs(user.y - LAGUINHO.piso) < 0.18 &&
      vz > 0.25 &&
      vz > Math.abs(vx))
  ) {
    const h = clamp(
      user.y - LAGUINHO.piso + clamp(vz, -1, 1) * dt * parametrosDasIlhas.locomocao.subidaMS,
      0,
      escada.altura,
    )
    mov.naEscada = h > 0 && h < escada.altura
    user.x += clamp(escada.x - user.x, -2 * dt, 2 * dt)
    user.y = LAGUINHO.piso + h
    user.z = escada.inicio + h * ((escada.fim - escada.inicio) / escada.altura)
    body.setTranslation({ x: user.x, y: user.y + A.CORPO.doCentroAoPe, z: user.z })
    user.angle = 0
    user.vy = mov.velocity.x = mov.velocity.z = 0
    mov.tapJump = false
    mov.onGround = true
    return true
  }
  return false
}
export function andarNaTorre(
  mov: Movimento,
  dt: number,
  {
    body,
    controller,
    user,
    parque,
    naTorre,
  }: Pick<Ambiente, 'body' | 'controller' | 'user' | 'parque' | 'naTorre'>,
  vx: number,
  vz: number,
) {
  if (naTorre) {
    user.vy = 0
    const movimento = moverCapsula(controller, body, user, mov.velocity, dt, A.CORPO.doCentroAoPe)
    user.x = clamp(user.x + movimento.x, 100.6, 123.4)
    user.z = clamp(user.z + movimento.z, -109.88, -106.12)
    user.y = parque.piso + 9.06
    if (hypot(vx, vz) > 0.07) user.angle = atan2(vx, vz)
    mov.tapJump = false
    return true
  }
  return false
}
