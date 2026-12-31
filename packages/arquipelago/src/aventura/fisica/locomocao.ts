import { parametrosDasIlhas } from '../parametros'
import { andarNaTorre, subirEscada } from './alturas'
import { moverCapsula, noChao } from './capsula'
import * as A from './corpo'
import type { Ambiente, Movimento } from './estado'
import { acelerar, aplicarSalto, lerIntencao } from './intencao'
import { resolverNado } from './nado'

export { criarMovimento } from './estado'

const { sin, cos, atan2, min, max, abs, hypot } = Math
const clamp = (n: number, a: number, b: number) => max(a, min(b, n))

// Apenas o integrador do passo altera a pose de jogo.
export function locomover(mov: Movimento, dt: number, ambiente: Ambiente) {
  const { x: vx, z: vz } = lerIntencao(mov, dt, ambiente)
  if (subirEscada(mov, dt, ambiente, vx, vz)) return
  acelerar(mov, dt, ambiente, vx, vz)
  if (andarNaTorre(mov, dt, ambiente, vx, vz)) return
  aplicarSalto(mov, dt, ambiente)
  const {
    user,
    controller,
    body,
    apoio,
    aberta,
    bz,
    ez,
    permitido,
    time,
    toast,
    visitandoObra,
    lotX,
    lotZ,
    editI,
    terrain,
  } = ambiente
  let delta = moverCapsula(controller, body, user, mov.velocity, dt, A.CORPO.doCentroAoPe, apoio),
    nx = user.x + delta.x,
    nz = user.z + delta.z
  if (aberta && nz < bz && nz > ez && abs(user.x) <= 2.18) nx = clamp(nx, -2.17, 2.17)
  if (!permitido(nx, nz)) {
    if (mov.molhado && time - mov.ultimoLimite > 5) {
      toast('Fim da área de nado. Vire ou volte à margem.')
      mov.ultimoLimite = time
    }

    if (permitido(user.x, nz)) nx = user.x
    else if (permitido(nx, user.z)) nz = user.z
    else {
      nx = user.x
      nz = user.z
    }
  }
  if (mov.molhado) {
    // Encostar em um casco ou no limite interrompe a braçada e a esteira.
    if (Math.abs(nx - user.x) < 0.0001) mov.velocity.x = 0
    if (Math.abs(nz - user.z) < 0.0001) mov.velocity.z = 0
  }
  if (visitandoObra) {
    if (abs(nx - lotX) > 17 || nz - lotZ(editI) < -17 || nz - lotZ(editI) > 13.8) {
      mov.goal = null
      nx = user.x
      nz = user.z
    }
  }
  user.x = nx
  user.z = nz
  user.y += delta.y

  const piso = terrain(nx, nz)
  recuperarAltura(user, piso, ambiente.corrigirQueda)
  resolverNado(mov, ambiente, piso)
  mov.onGround = noChao(controller, user, piso, mov.onGround)
  if (mov.salto && ((mov.onGround && mov.salto.tempo > 0.18) || mov.salto.tempo > 2)) {
    mov.salto = null
    mov.velocity = { x: 0, z: 0 }
  }
  if (mov.onGround && user.vy < 0) user.vy = 0
  if (hypot(vx, vz) > 0.07) {
    const diff = atan2(vx, vz) - user.angle
    user.angle += atan2(sin(diff), cos(diff)) * min(1, dt * 15)
  }
}

export function recuperarAltura(
  user: Ambiente['user'],
  piso: number,
  registrar?: Ambiente['corrigirQueda'],
) {
  const { quedaM, folgaM } = parametrosDasIlhas.recuperacao
  if (user.y < piso - quedaM) {
    registrar?.(user, piso)
    user.y = piso + folgaM
  }
}
