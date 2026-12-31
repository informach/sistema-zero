import type { Jogador } from '../contratos'
import { criarPulo } from './corpo'
import type { Movimento } from './estado'

// O destino já vem da busca de espaço livre ou da âncora da atividade.
// Nunca aproveitar impulso, apoio ou interpolação da posição anterior.
export function posicionar(
  user: Jogador,
  mov: Movimento,
  x: number,
  z: number,
  piso: number,
  view: number,
  sincronizar: () => void,
) {
  if (![x, z, piso, view].every(Number.isFinite)) return false
  sincronizar()
  mov.naEscada = false
  mov.margemSegura = null
  mov.entradaGuiada = null
  mov.molhado = mov.nadando = false
  mov.trocaAgua = -1
  mov.mudouAgua = true
  mov.salto = null
  mov.onGround = true
  mov.jump = criarPulo()
  user.x = x
  user.z = z
  user.y = piso + 0.12
  user.vy = 0
  mov.goal = null
  mov.velocity = { x: 0, z: 0 }
  user.angle = view + 0.22
  mov.yaw = view
  mov.tapJump = false
  return true
}
