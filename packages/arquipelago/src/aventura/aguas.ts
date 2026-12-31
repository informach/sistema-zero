import { ARQUIPELAGO, raioDoContorno } from '../sistemas/geografia-do-arquipelago'

export const MAR = 0.04
export const LAGO = 12.91
export const praia = { x: 23, z: 223 }
export const rio = { x: -52, z: 186, angulo: -0.21, altura: 4.25 }
const cos = Math.cos(rio.angulo)
const sen = Math.sin(rio.angulo)
export function sobrePassarela(x: number, z: number, folga = 0) {
  const dx = x - rio.x,
    dz = z - rio.z
  return (
    Math.abs(dx * cos - dz * sen) <= 21.45 + folga && Math.abs(dx * sen + dz * cos) <= 2.15 + folga
  )
}
export function distanciaDaPassarela(x: number, z: number) {
  return Math.abs((x - rio.x) * sen + (z - rio.z) * cos)
}
export const margemDoLago = { x: -89, z: -739 }
// A bacia faz parte do terreno da Faísca. Posições de nado e efeitos são
// globais. A malha da atração e o casco usam o referencial local do parque.
export const LAGUINHO = { x: 94, z: 43, raio: 6.96, piso: 6.2, linha: 0.16, orbita: 4.45 } as const
export const NIVEL_PARQUE = LAGUINHO.piso + LAGUINHO.linha
export function noLaguinho(x: number, z: number) {
  const dx = x - LAGUINHO.x,
    dz = z - LAGUINHO.z
  return dx * dx + dz * dz <= LAGUINHO.raio ** 2
}
export const nomes = ['Mar da Faísca', 'Lago da Lua', 'Rio das Estrelas', 'Laguinho do parque']
export const centroDoRio = (z: number) => rio.x + 5.6 * Math.sin((z - rio.z) / 16)
export const raioDoLago = (x: number, z: number) => Math.hypot((x + 92) * 0.78, z + 762)
export const nivel = (x: number, z: number) =>
  noLaguinho(x, z) ? NIVEL_PARQUE : z < -730 && raioDoLago(x, z) < 24 ? LAGO : MAR

function rampa(d: number) {
  const t = Math.max(0, Math.min(1, d))
  return t * t * (3 - 2 * t)
}
// A mesma bacia alimenta a malha renderizada, o colisor, a espuma e o calado.
export function leito(x: number, z: number, altura: number) {
  // Declive contínuo, sem um degrau vertical na saída. O solo chega à
  // mesma cota da praça ao longo de toda a margem.
  if (noLaguinho(x, z)) {
    const r = Math.hypot(x - LAGUINHO.x, z - LAGUINHO.z)
    return altura - 1.47 * rampa((LAGUINHO.raio - r) / 3.36)
  }
  if (z >= 101 && z < 253 && x > -86 && x < -18) {
    const d = Math.hypot(x - centroDoRio(z), Math.max(0, 124 - z))
    const base = -2.25 + 6.25 * rampa((d - 4.5) / 13.5)
    const f = (1 - rampa((d - 14) / 6)) * (1 - rampa((z - 235) / 18))
    return altura + f * (Math.min(altura, base) - altura)
  }
  if (z < -717 && z > -808 && x > -151 && x < -34) {
    const r = raioDoLago(x, z)
    if (r < 25) return 10.7 + 3.3 * rampa((r - 16) / 9)
  }
  return altura
}
export function onda(x: number, z: number, t: number, lago = false) {
  return (
    (lago ? 0.48 : 1) *
    (0.068 * Math.sin(0.46 * x + 0.31 * z + 1.37 * t) +
      0.045 * Math.sin(0.62 * z - 0.23 * x - 1.13 * t))
  )
}
export function trecho(x: number, z: number) {
  if (noLaguinho(x, z)) return 3
  if (nivel(x, z) === LAGO) return 1
  return z > 99 && z < 246 && Math.abs(x - centroDoRio(z)) < 17 ? 2 : 0
}
export function dentroDaBoia(x: number, z: number, ilha: number) {
  const v = z + 700 * ilha
  if (Math.abs(x) > 311 || Math.abs(v) > 311) return false
  // Mantém a travessia entre as ilhas exclusiva da ponte. Nunca atravesse a
  // divisória do arquipélago por baixo ou nadando em volta do portão.
  return Math.hypot(x, v) < raioDoContorno(ARQUIPELAGO[ilha]!, Math.atan2(v, x)) + 38
}
// Espaço de giro do casco de 4,33 m, mesmo com a proa virada para a margem.
const contorno = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  return { x: 2.24 * Math.sin(a), z: 2.24 * Math.cos(a) }
})
export function navegavel(
  x: number,
  z: number,
  tipo: number,
  altura: (x: number, z: number) => number,
) {
  if (tipo === 1) return raioDoLago(x, z) < 17.6 && z > -776.8
  if (z < 121.6 || z > 271 || x < -85 || x > 146 || !dentroDaBoia(x, z, 0)) return false
  if ((x > 20 && x < 61 && z > 259) || Math.hypot(x - 11, z - 261) < 12.8) return false
  if (altura(x, z) > MAR - 1) return false
  return contorno.every((p) => altura(x + p.x, z + p.z) < MAR - 0.54)
}
export function passeio(tipo: number, t: number) {
  if (tipo === 1) return { x: -92 + Math.sin(t * 0.22) * 18, z: -762 + Math.cos(t * 0.22) * 13 }
  if (tipo === 2) {
    const a = t * 0.115
    const z = 189 + 60 * Math.cos(a)
    return { x: centroDoRio(z) - 2.9 * Math.sin(a), z }
  }
  const a = t * 0.145
  return { x: 62 + 37 * Math.sin(a), z: 232 + 11 * Math.cos(a) - 11 * Math.sin(a) }
}

// Limiares distintos ao entrar e sair. Uma ondulação pequena não deve
// disparar a animação de entrar na água a cada quadro.
export function superficieDeNado(x: number, z: number, t: number, reduzir: boolean) {
  const agua = nivel(x, z)
  return {
    agua,
    flutuar: alturaDaAgua(perfilDaAgua(x, z), x, z, reduzir ? 0 : t) - 0.82,
  }
}
export function estadoDeNado(y: number, agua: number, molhado: boolean, nadando: boolean) {
  const dentro = y < agua - (molhado ? 0.025 : 0.095)
  return { dentro, fundo: dentro && y < agua - (nadando ? 0.54 : 0.65) }
}

export type Superficie = 'mar' | 'lago' | 'rio' | 'parque'
export function alturaLocalDoParque(x: number, z: number, t: number) {
  return (
    LAGUINHO.linha +
    0.058 * Math.sin(1.3 * x + 0.78 * z + 1.81 * t) +
    0.039 * Math.sin(2.16 * z - 0.54 * x - 1.28 * t)
  )
}
export function alturaDaAgua(tipo: Superficie, x: number, z: number, t: number) {
  if (tipo === 'parque')
    return LAGUINHO.piso + alturaLocalDoParque(x - LAGUINHO.x, z - LAGUINHO.z, t)
  return (tipo === 'lago' ? LAGO : MAR) + onda(x, z, t, tipo === 'lago')
}
export function perfilDaAgua(x: number, z: number): Superficie {
  const i = trecho(x, z)
  return i === 3 ? 'parque' : i === 1 ? 'lago' : i === 2 ? 'rio' : 'mar'
}
export function amostraDaAgua(tipo: Superficie, x: number, z: number, t: number, piso: number) {
  const altura = alturaDaAgua(tipo, x, z, t)
  const h = 0.05
  const dx = alturaDaAgua(tipo, x - h, z, t) - alturaDaAgua(tipo, x + h, z, t)
  const dz = alturaDaAgua(tipo, x, z - h, t) - alturaDaAgua(tipo, x, z + h, t)
  const escala = 1 / Math.hypot(dx, 2 * h, dz)
  // Tangente ao leito. Um vetor de referência para os efeitos visuais.
  // Corrente não empurra crianças paradas, inclusive sob a passarela.
  const declive = tipo === 'rio' ? (5.6 / 16) * Math.cos((z - rio.z) / 16) : 0
  const velocidade = tipo === 'rio' ? 1 / Math.hypot(1, declive) : 0
  return {
    altura,
    profundidade: Math.max(0, altura - piso),
    normal: { x: dx * escala, y: 2 * h * escala, z: dz * escala },
    corrente: { x: declive * velocidade, z: velocidade },
  }
}
