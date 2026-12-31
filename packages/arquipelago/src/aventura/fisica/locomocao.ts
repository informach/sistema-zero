import type R from '@dimforge/rapier3d-compat'
import { estadoDeNado, LAGUINHO, superficieDeNado } from '../aguas'
import { type apoioMovel, moverCapsula, noChao } from '../contato'
import { escadaFrontal as escada } from '../escorregador'
import { direcao } from '../interacoes'
import * as A from '../motor'
import type { Pose } from '../simulacao'

const { sin, cos, atan2, min, max, abs, hypot } = Math
const clamp = (n: number, a: number, b: number) => max(a, min(b, n))
type Ponto = Pick<Pose, 'x' | 'z'>
type Consulta<T> = (x: number, z: number) => T
interface Destino {
  path: Ponto[]
  best: number
  stall: number
  x?: number
  z?: number
}
interface Salto {
  vx: number
  vz: number
  tempo: number
  aceleracao?: number
  impulso?: number
}
interface Ambiente {
  io: Readonly<Record<string, number>>
  joy: [number, number]
  controle: { x: number; z: number; giro: number }
  user: Pose & { vy: number }
  toast: (s: string) => void
  correr: () => boolean
  naTorre: boolean
  controller: R.KinematicCharacterController
  body: R.Collider
  parque: { piso: number }
  apoio: ReturnType<typeof apoioMovel>
  aberta: boolean
  bz: number
  ez: number
  permitido: Consulta<boolean>
  time: number
  visitandoObra: boolean
  lotX: number
  lotZ: (i: number) => number
  editI: number
  terrain: Consulta<number>
  opts: { reduce: boolean }
  onDeck: Consulta<boolean>
}
export function criarMovimento() {
  return {
    yaw: -0.22,
    naEscada: false,
    goal: null as Destino | null,
    tapJump: false,
    velocity: { x: 0, z: 0 },
    jump: A.criarPulo(),
    onGround: true,
    salto: null as Salto | null,
    margemSegura: null as (Ponto & { yaw: number }) | null,
    entradaGuiada: null as number | null,
    ultimoLimite: -10,
    molhado: false,
    nadando: false,
    mudouAgua: false,
    trocaAgua: -1,
  }
}
export function locomover(
  mov: ReturnType<typeof criarMovimento>,
  dt: number,
  {
    io,
    joy,
    controle,
    user,
    toast,
    correr,
    naTorre,
    controller,
    body,
    parque,
    apoio,
    bz,
    ez,
    permitido,
    time,
    visitandoObra,
    lotX,
    lotZ,
    editI,
    terrain,
    opts,
    onDeck,
    aberta,
  }: Ambiente,
) {
  const { x, z } = direcao(io, joy[0] + controle.x, joy[1] + controle.z)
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
    const h = clamp(user.y - LAGUINHO.piso + clamp(vz, -1, 1) * dt * 1.85, 0, escada.altura)
    mov.naEscada = h > 0 && h < escada.altura
    user.x += clamp(escada.x - user.x, -2 * dt, 2 * dt)
    user.y = LAGUINHO.piso + h
    user.z = escada.inicio + h * ((escada.fim - escada.inicio) / escada.altura)
    body.setTranslation({ x: user.x, y: user.y + A.CORPO.doCentroAoPe, z: user.z })
    user.angle = 0
    user.vy = mov.velocity.x = mov.velocity.z = 0
    mov.tapJump = false
    mov.onGround = true
    return
  }
  const d = max(1, hypot(vx, vz)),
    speed = mov.molhado ? 3.65 : correr() ? A.MUNDO.correr * 1.68 : A.MUNDO.andar
  A.aproximarVelocidade(
    mov.velocity,
    (vx / d) * speed,
    (vz / d) * speed,
    mov.onGround || mov.molhado ? A.PERFIS.chao : A.PERFIS.ar,
    dt,
  )
  if (naTorre) {
    user.vy = 0
    const movimento = moverCapsula(controller, body, user, mov.velocity, dt, A.CORPO.doCentroAoPe)
    user.x = clamp(user.x + movimento.x, 100.6, 123.4)
    user.z = clamp(user.z + movimento.z, -109.88, -106.12)
    user.y = parque.piso + 9.06
    if (hypot(vx, vz) > 0.07) user.angle = atan2(vx, vz)
    mov.tapJump = false
    return
  }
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
  const { agua, flutuar } = superficieDeNado(nx, nz, time, opts.reduce)
  if (user.y < piso - 0.34) user.y = piso + 0.08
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
      (!mov.margemSegura || hypot(mov.margemSegura.x - nx, mov.margemSegura.z - nz) > 0.8)
    )
      mov.margemSegura = { x: nx, z: nz, yaw: mov.yaw }
  }
  if (dentro !== mov.molhado || fundo !== mov.nadando) {
    if (dentro !== mov.molhado) mov.trocaAgua = time
    mov.molhado = dentro
    mov.nadando = fundo
    mov.mudouAgua = true
  }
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
