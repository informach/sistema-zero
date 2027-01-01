import { estadoDeNado, superficieDeNado } from '../aguas'
import type { Ambiente, Movimento } from './estado'
export function resolverNado(
  mov: Movimento,
  { user, time, opts, onDeck }: Pick<Ambiente, 'user' | 'time' | 'opts' | 'onDeck'>,
  piso: number,
) {
  const { x: nx, z: nz } = user
  const { agua, flutuar } = superficieDeNado(nx, nz, time, opts.reduce)
  if (piso < flutuar && (user.y < flutuar || (mov.nadando && user.vy < 0))) {
    user.y = flutuar
    user.vy = 0
  }
  const { dentro, fundo } = estadoDeNado(user.y, agua, mov.molhado, mov.nadando)
  if (!dentro && mov.molhado) mov.entradaGuiada = null
  if (
    !dentro &&
    piso > agua + 0.34 &&
    mov.onGround &&
    Math.abs(piso - user.y) < 0.22 &&
    !onDeck(nx, nz)
  ) {
    if (
      mov.entradaGuiada === null &&
      (!mov.margemSegura || Math.hypot(mov.margemSegura.x - nx, mov.margemSegura.z - nz) > 0.8)
    )
      mov.margemSegura = { x: nx, z: nz, yaw: mov.yaw }
  }
  if (dentro !== mov.molhado || fundo !== mov.nadando) {
    if (dentro !== mov.molhado) mov.trocaAgua = time
    mov.molhado = dentro
    mov.nadando = fundo
    mov.mudouAgua = true
  }
}
