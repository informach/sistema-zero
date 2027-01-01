import type { Jogador } from '../contratos'
import { descer, pista } from '../escorregador'
import { RECUO_OBSTACULO } from '../fisica/corpo'
import type { Movimento } from '../fisica/estado'
import { piso } from './terreno'
import type { Espaco } from './tipos'

// O corredor transversal entre a última grade e o primeiro degrau tem 2 m.
export const x = -76.55,
  z = -182.5,
  topo = piso + 3,
  pe = z + 9.5
export const curva = pista(x + 3.5, z, Math.PI / 2, topo, 3, 9)
export const pouso = { x: curva(1)[0] + 0.7, z }
export const naEstrutura = (a: number, b: number) =>
  (Math.abs(a - x) < 4 && b > z - 4 && b < pe + 0.45) ||
  (a > x + 3 && a < x + 12.8 && Math.abs(b - z) < 1.4)

export function construir(solid: Espaco['solid']) {
  const volume = (a: number, b: number, w: number, d: number, h: number, y = piso) =>
    solid(a, b, w, d, 0, false, y + RECUO_OBSTACULO, h)
  volume(x, z, 7, 7, 3)
  volume(x, z, 1, 1, 1.25, topo)
  const ang = Math.atan2(3, 6)
  // A face superior da caixa acompanha o plano dos degraus, inclusive nas emendas.
  const rampa = volume(
    x,
    pe - 3 - Math.sin(ang),
    3.6,
    Math.hypot(3, 6),
    2,
    piso + 0.5 - Math.cos(ang),
  )
  rampa.setRotation({ x: Math.sin(ang / 2), y: 0, z: 0, w: Math.cos(ang / 2) })
  const cercas: Array<[number, number, number, number]> = [
    [x, z - 3.4, 7, 0.2],
    [x - 3.4, z, 0.2, 7],
    ...[-1, 1].flatMap((lado): [number, number, number, number][] => [
      [x + lado * 2.65, z + 3.4, 1.7, 0.2],
      [x + 3.4, z + lado * 2.25, 0.2, 2.5],
    ]),
  ]
  for (const [a, b, w, d] of cercas) volume(a, b, w, d, 1.35, topo)
  const lados = []
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = x + lado * 1.85,
        b = pe - i - 0.5,
        h = Math.max(2.4, 1.85 + i * 0.5)
      volume(a, b, 0.28, 1, h)
      lados.push({ x: a, z: b, h })
    }
  }
  const grade = volume(x, pe, 3.6, 0.22, 2.4)
  // Fechar também as diagonais de quem sobe a pista ao contrário.
  const protecoes = [
    [x + 8, z, 0.2, 2.2],
    [x + 5.7, z - 1, 4.6, 0.2],
    [x + 5.7, z + 1, 4.6, 0.2],
  ] as const
  const trancas = [grade, ...protecoes.map(([a, b, w, d]) => volume(a, b, w, d, 4.2))]
  // Banco no embarque. Passar perto nunca dispara a descida.
  volume(x + 3.45, z, 0.3, 2, 0.52, topo)
  const secoes = []
  for (let i = 0; i < 18; i++) {
    const [a, h] = curva(i / 18),
      [b, k] = curva((i + 1) / 18)
    const meio = (a + b) / 2,
      y = (h + k) / 2,
      giro = Math.atan2(k - h, b - a),
      largura = Math.hypot(b - a, k - h)
    const corpo = volume(
      meio + Math.sin(giro) * 0.14,
      z,
      largura,
      1.9,
      0.28,
      y - 0.14 - Math.cos(giro) * 0.14,
    )
    corpo.setRotation({ x: 0, y: 0, z: Math.sin(giro / 2), w: Math.cos(giro / 2) })
    secoes.push({ meio, y, giro, largura })
  }
  return {
    cercas,
    lados,
    secoes,
    grade,
    protecoes,
    raios: 0,
    trancar(fechado: boolean) {
      for (const col of trancas) col.setEnabled(fechado)
    },
  }
}

interface Viagem {
  user: Jogador
  mov: Movimento
  place: (x: number, z: number, yaw?: number) => void
  reduzir: () => boolean
  livre: () => boolean
  neutro: () => boolean
  destinoLivre: () => boolean
}
export function descida({ user, mov, place, reduzir, livre, neutro, destinoLivre }: Viagem) {
  let tempo = -1,
    espera = false,
    curta = false,
    origemX = 0,
    origemZ = 0
  let ultimoX = 0,
    ultimoZ = 0
  function voltar() {
    tempo = -1
    espera = true
    place(x, z + 1.75, mov.yaw)
    user.y = topo + 0.05
  }
  function perto() {
    return (
      tempo < 0 &&
      !espera &&
      mov.onGround &&
      !mov.salto &&
      user.x > x + 1.85 &&
      user.x < x + 3.4 &&
      Math.abs(user.z - z) < 0.87 &&
      Math.abs(user.y - topo) < 0.2
    )
  }
  return {
    voltar,
    perto,
    get ativa() {
      return tempo >= 0
    },
    get sentada() {
      return tempo >= 0.32 && !curta
    },
    get bloqueada() {
      return tempo >= 0 || espera
    },
    cancelar() {
      tempo = -1
      espera = false
    },
    interromper() {
      if (tempo >= 0) voltar()
    },
    iniciar() {
      if (!perto() || !livre() || !destinoLivre()) return false
      origemX = ultimoX = user.x
      origemZ = ultimoZ = user.z
      mov.goal = null
      mov.velocity.x = mov.velocity.z = user.vy = 0
      curta = reduzir()
      tempo = 0
      return true
    },
    passo(dt: number) {
      if (espera && neutro()) {
        espera = false
        mov.tapJump = false
        mov.goal = null
      }
      if (tempo < 0) return
      // Um destino escolhido pelo mapa prevalece sobre o passeio anterior.
      if (user.x !== ultimoX || user.z !== ultimoZ) {
        tempo = -1
        return
      }
      if (!livre()) return
      tempo += dt
      if (tempo >= (curta ? 0.16 : 2.12)) {
        if (!destinoLivre()) return voltar()
        tempo = -1
        espera = true
        place(pouso.x, z, mov.yaw)
        return
      }
      if (curta) return
      if (tempo < 0.32) {
        user.x = origemX + ((x + 3.5 - origemX) * tempo) / 0.32
        user.z = origemZ + ((z - origemZ) * tempo) / 0.32
        user.y = topo + 0.05 + 0.48 * Math.sin((Math.PI * tempo) / 0.32)
      } else {
        const [a, h, b] = descer(curva, (tempo - 0.32) / 1.8)
        user.x = a
        user.y = h
        user.z = b
      }
      user.angle = Math.PI / 2
      ultimoX = user.x
      ultimoZ = user.z
    },
  }
}
