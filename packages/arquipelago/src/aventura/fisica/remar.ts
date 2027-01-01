import { alturaDaAgua, passeio, perfilDaAgua } from '../aguas'
import type * as C from '../contratos'
import { direcao } from '../interacoes'
import { trajetoLivre } from './casco'

const limitar = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export function iniciar(i: number, reduzir: boolean): C.Barca {
  // O passeio do rio começa junto ao ponto de visita, acima da passarela.
  const fase = i === 2 ? 19.9 : 0
  const inicio = passeio(i, fase)
  const proximo = passeio(i, fase + 0.06)
  const rumo = Math.atan2(proximo.x - inicio.x, proximo.z - inicio.z)
  return {
    type: 'sail',
    i,
    fase,
    rumo,
    vel: 0,
    guiado: !reduzir,
    bloqueado: false,
    volta: [],
    camera: reduzir ? 0 : rumo + 0.54 + Math.PI,
    altura: reduzir ? 5.4 : 3.85,
  }
}

export function passoManual(
  ride: Readonly<C.Barca>,
  u: C.Ponto,
  dt: number,
  x: number,
  z: number,
  reduzir: boolean,
  land: C.Terreno,
) {
  const d = Math.hypot(x, z)
  let velocidade = ride.vel,
    rumo = ride.rumo
  // A direção das setas acompanha a tela também durante a transição da câmera.
  const vel = d > 0.06 ? Math.min(1, d) * 5.4 : 0
  velocidade += (vel - velocidade) * Math.min(1, dt * 6)
  if (d > 0.06) {
    const giro = Math.atan2(x, z) + (reduzir ? 0 : ride.camera) - rumo
    rumo += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 9)
  }
  const nx = u.x + Math.sin(rumo) * velocidade * dt,
    nz = u.z + Math.cos(rumo) * velocidade * dt

  if (velocidade < 0.001) return { x: u.x, z: u.z, vel: 0, rumo, bloqueado: ride.bloqueado }
  if (!trajetoLivre(u, nx, nz, ride.i, land))
    return { x: u.x, z: u.z, vel: 0, rumo, bloqueado: true }
  return { x: nx, z: nz, vel: velocidade, rumo, bloqueado: false }
}
export function caminhoDeVolta(ride: Readonly<C.Barca>, origem: C.Ponto, dt: number) {
  const u = { x: origem.x, z: origem.z }
  let restantes = ride.volta.length,
    rumo = ride.rumo
  let restante = dt * 5
  const inicioX = u.x,
    inicioZ = u.z
  while (restante > 0 && restantes) {
    const p = ride.volta[restantes - 1]
    if (!p) break
    const distancia = Math.hypot(p.x - u.x, p.z - u.z)
    if (distancia <= restante) {
      u.x = p.x
      u.z = p.z
      restante -= distancia
      restantes--
    } else {
      u.x += ((p.x - u.x) * restante) / distancia
      u.z += ((p.z - u.z) * restante) / distancia
      restante = 0
    }
  }
  const vel = Math.hypot(u.x - inicioX, u.z - inicioZ) / Math.max(dt, 0.001)
  if (vel > 0.01) {
    const dif = Math.atan2(u.x - inicioX, u.z - inicioZ) - rumo
    rumo += Math.atan2(Math.sin(dif), Math.cos(dif)) * Math.min(1, dt * 9)
  }
  return { x: u.x, z: u.z, vel, rumo, restantes }
}
// Guarda o caminho realmente percorrido. Ao ligar o guia, volta pela água
// conhecida até o ponto de pausa, inclusive nas curvas estreitas do rio.
function registrar(ride: C.Barca, u: C.Jogador) {
  const caminho = ride.volta
  const ultimo = caminho.at(-1)
  if (ultimo && Math.hypot(ultimo.x - u.x, ultimo.z - u.z) < 0.5) return
  const chave = Math.round(u.x) * 1000 + Math.round(u.z)
  const indice = caminho.findIndex((p) => p.chave === chave)
  if (indice >= 0) caminho.length = indice + 1
  else caminho.push({ x: u.x, z: u.z, chave })
}

export function simuladorDeCanoa(land: C.Terreno) {
  function simular({
    u,
    ride,
    t,
    dt,
    reduzir,
    io,
    joy,
    aviso,
  }: {
    u: C.Jogador
    ride: C.Barca
    t: number
    dt: number
    reduzir: boolean
    io: Record<string, number>
    joy: [number, number]
    aviso: (s: string) => void
  }) {
    const { i } = ride
    const { x, z } = direcao(io, joy[0], joy[1])
    const anterior = ride.rumo
    if (ride.guiado && ride.volta.length) {
      const proximo = caminhoDeVolta(ride, u, dt)
      ride.volta.length = proximo.restantes
      ride.vel = proximo.vel
      ride.rumo = proximo.rumo
      u.x = proximo.x
      u.z = proximo.z
    } else if (ride.guiado) {
      const antes = passeio(i, ride.fase)
      ride.fase += dt
      const alvo = passeio(i, ride.fase)
      const frente = passeio(i, ride.fase + 0.06)
      const alvoRumo = Math.atan2(frente.x - alvo.x, frente.z - alvo.z) - ride.rumo
      ride.rumo += limitar(Math.atan2(Math.sin(alvoRumo), Math.cos(alvoRumo)), -dt * 5, dt * 5)
      ride.vel = Math.hypot(alvo.x - antes.x, alvo.z - antes.z) / Math.max(0.001, dt)
      u.x = alvo.x
      u.z = alvo.z
    } else {
      registrar(ride, u)
      const proximo = passoManual(ride, u, dt, x, z, reduzir, land)
      if (proximo.bloqueado && !ride.bloqueado)
        aviso('Vire a canoa para continuar em águas livres.')
      ride.bloqueado = proximo.bloqueado
      ride.vel = proximo.vel
      ride.rumo = proximo.rumo
      u.x = proximo.x
      u.z = proximo.z
    }
    const tempo = reduzir ? 0 : t
    u.y = alturaDaAgua(perfilDaAgua(u.x, u.z), u.x, u.z, tempo)
    u.angle = ride.rumo
    ride.curva = Math.sin(ride.rumo - anterior)
    // Contorna as curvas fechadas do rio sem giro brusco da câmera.
    const dif = (ride.guiado ? ride.rumo + 0.54 + Math.PI : 0) - ride.camera
    ride.camera += limitar(Math.atan2(Math.sin(dif), Math.cos(dif)) * dt * 4, -1.55 * dt, 1.55 * dt)
    if (reduzir) ride.camera = 0
    ride.altura += ((ride.guiado && !reduzir ? 3.85 : 5.4) - ride.altura) * Math.min(1, dt * 5)
  }
  return simular
}
