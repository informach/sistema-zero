import type { FaiscaTrail } from '@sistemazero/core/activity-games'
import type { IlhaVisual } from './faisca-cores'

/**
 * O desenho do mapa das bibliotecas da Faísca (canvas "Biblioteca", Básico e Intermediário, de
 * 15/12/2026, e a Educação financeira, de 16/12/2026): onde fica cada parada, as ilhas atrás delas e
 * o ícone de cada jogo. Dois desenhos por trilha: o largo (computador e tablet deitado, as ilhas lado
 * a lado, como no canvas) e o alto (celular, as ilhas uma embaixo da outra, com a mesma trilha em
 * zigue-zague). Medidas em unidades do desenho; a tela ajusta tudo à largura que tiver.
 */
export type Ponto = Readonly<{ x: number; y: number }>
export type Ilha = Readonly<{ x: number; y: number; rx: number; ry: number; numero: IlhaVisual }>
export type DesenhoDoMapa = Readonly<{
  largura: number
  altura: number
  /** O centro das paradas, na ordem da trilha. */
  paradas: readonly (Ponto & { zappy: Ponto })[]
  /** As ilhas: elipses no largo, cartões arredondados no alto (rx e ry são as metades). */
  ilhas: readonly Ilha[]
  forma: 'elipse' | 'cartao'
  parada: number
  paradaAtual: number
  icone: number
  tamanhoZappy: number
  /** No alto, o nome de cada ilha fica no alto do cartão dela. */
  rotulos: readonly (Ponto & { numero: IlhaVisual })[]
  enfeites: boolean
}>

/** O largo: o canvas (1200 × 800) sem a barra de cima, com as ilhas e as paradas nos mesmos lugares. */
const LARGO: DesenhoDoMapa = {
  largura: 1200,
  altura: 660,
  // Centros fixos no desenho, reservando também o salto do Zappy acima da figura.
  paradas: [
    { x: 110, y: 540, zappy: { x: 220, y: 594 } },
    { x: 230, y: 440, zappy: { x: 344, y: 440 } },
    { x: 130, y: 330, zappy: { x: 108, y: 217 } },
    { x: 270, y: 240, zappy: { x: 156, y: 226 } },
    { x: 440, y: 220, zappy: { x: 560, y: 216 } },
    { x: 560, y: 320, zappy: { x: 680, y: 320 } },
    { x: 520, y: 480, zappy: { x: 404, y: 480 } },
    { x: 680, y: 560, zappy: { x: 660, y: 444 } },
    { x: 840, y: 480, zappy: { x: 728, y: 454 } },
    { x: 960, y: 380, zappy: { x: 1080, y: 380 } },
    { x: 860, y: 260, zappy: { x: 744, y: 260 } },
    { x: 1000, y: 160, zappy: { x: 884, y: 160 } },
    { x: 1110, y: 540, zappy: { x: 990, y: 540 } },
  ],
  ilhas: [
    { x: 200, y: 380, rx: 190, ry: 250, numero: 1 },
    { x: 570, y: 390, rx: 210, ry: 250, numero: 2 },
    { x: 930, y: 320, rx: 170, ry: 250, numero: 3 },
    { x: 1110, y: 550, rx: 78, ry: 70, numero: 'desafio' },
  ],
  forma: 'elipse',
  parada: 88,
  paradaAtual: 112,
  icone: 42,
  tamanhoZappy: 92,
  rotulos: [],
  enfeites: true,
}

/** O alto: cada ilha num cartão, quatro paradas em zigue-zague; o Desafio 3D no fim. */
function alto(): DesenhoDoMapa {
  const largura = 360
  const xs = [96, 258, 110, 262]
  const passo = 100
  const ilhaAltura = 480
  const vao = 28
  const paradas: (Ponto & { zappy: Ponto })[] = []
  const ilhas: Ilha[] = []
  const rotulos: (Ponto & { numero: IlhaVisual })[] = []
  let topo = 8
  for (const numero of [1, 2, 3] as const) {
    ilhas.push({ x: largura / 2, y: topo + ilhaAltura / 2, rx: 168, ry: ilhaAltura / 2, numero })
    rotulos.push({ x: 24, y: topo + 22, numero })
    for (const [k, x] of xs.entries()) {
      const y = topo + 96 + k * passo
      // Na terceira parada, um pouco abaixo para não cobrir as estrelas da segunda.
      const zappy = { x: x < largura / 2 ? x + 90 : x - 84, y: y + (k === 2 ? 30 : 8) }
      paradas.push({ x, y, zappy })
    }
    topo += ilhaAltura + vao
  }
  const desafio = 176
  ilhas.push({
    x: largura / 2,
    y: topo + desafio / 2,
    rx: 168,
    ry: desafio / 2,
    numero: 'desafio',
  })
  rotulos.push({ x: 24, y: topo + 22, numero: 'desafio' })
  paradas.push({ x: 180, y: topo + 96, zappy: { x: 90, y: topo + 100 } })
  return {
    largura,
    altura: topo + desafio + 8,
    paradas,
    ilhas,
    forma: 'cartao',
    parada: 76,
    paradaAtual: 92,
    icone: 36,
    tamanhoZappy: 64,
    rotulos,
    enfeites: false,
  }
}
const ALTO = alto()

/**
 * O largo da Educação financeira: as quatro ilhas (Pagar, Escolher, Guardar, Planejar) lado a lado,
 * duas paradas em cada, e o Desafio da Faísca na ilhota do canto, como o baú da trilha.
 */
const FINANCAS_LARGO: DesenhoDoMapa = {
  largura: 1200,
  altura: 660,
  paradas: [
    { x: 130, y: 540, zappy: { x: 245, y: 540 } },
    { x: 190, y: 340, zappy: { x: 75, y: 340 } },
    { x: 370, y: 250, zappy: { x: 485, y: 250 } },
    { x: 440, y: 470, zappy: { x: 325, y: 470 } },
    { x: 630, y: 520, zappy: { x: 745, y: 520 } },
    { x: 700, y: 300, zappy: { x: 585, y: 300 } },
    { x: 880, y: 200, zappy: { x: 995, y: 200 } },
    { x: 960, y: 420, zappy: { x: 1075, y: 420 } },
    { x: 1110, y: 540, zappy: { x: 1110, y: 410 } },
  ],
  ilhas: [
    { x: 150, y: 420, rx: 115, ry: 200, numero: 1 },
    { x: 410, y: 380, rx: 115, ry: 200, numero: 2 },
    { x: 670, y: 400, rx: 115, ry: 200, numero: 3 },
    { x: 920, y: 320, rx: 115, ry: 200, numero: 4 },
    { x: 1110, y: 550, rx: 78, ry: 70, numero: 'desafio' },
  ],
  forma: 'elipse',
  parada: 88,
  paradaAtual: 112,
  icone: 42,
  tamanhoZappy: 92,
  rotulos: [],
  enfeites: true,
}

/** O alto da Educação financeira: cada ilha num cartão com duas paradas; o desafio no fim. */
function financasAlto(): DesenhoDoMapa {
  const largura = 360
  const xs = [100, 258]
  const passo = 100
  const ilhaAltura = 300
  const vao = 28
  const paradas: (Ponto & { zappy: Ponto })[] = []
  const ilhas: Ilha[] = []
  const rotulos: (Ponto & { numero: IlhaVisual })[] = []
  let topo = 8
  for (const numero of [1, 2, 3, 4] as const) {
    ilhas.push({ x: largura / 2, y: topo + ilhaAltura / 2, rx: 168, ry: ilhaAltura / 2, numero })
    rotulos.push({ x: 24, y: topo + 22, numero })
    for (const [k, x] of xs.entries()) {
      const y = topo + 96 + k * passo
      const zappy = { x: x < largura / 2 ? x + 90 : x - 84, y: y + 8 }
      paradas.push({ x, y, zappy })
    }
    topo += ilhaAltura + vao
  }
  const desafio = 176
  ilhas.push({
    x: largura / 2,
    y: topo + desafio / 2,
    rx: 168,
    ry: desafio / 2,
    numero: 'desafio',
  })
  rotulos.push({ x: 24, y: topo + 22, numero: 'desafio' })
  paradas.push({ x: 180, y: topo + 96, zappy: { x: 90, y: topo + 100 } })
  return {
    largura,
    altura: topo + desafio + 8,
    paradas,
    ilhas,
    forma: 'cartao',
    parada: 76,
    paradaAtual: 92,
    icone: 36,
    tamanhoZappy: 64,
    rotulos,
    enfeites: false,
  }
}
const FINANCAS_ALTO = financasAlto()

/** A partir de que largura o mapa usa o desenho largo (as ilhas lado a lado). */
export const LARGURA_DO_MAPA_LARGO = 720

export function desenhoDoMapa(
  largura: number,
  nivel: FaiscaTrail['level'] = 'basico',
): DesenhoDoMapa {
  const largo = largura >= LARGURA_DO_MAPA_LARGO
  if (
    nivel === 'financas-basico' ||
    nivel === 'financas-intermediario' ||
    nivel === 'financas-avancado'
  )
    return largo ? FINANCAS_LARGO : FINANCAS_ALTO
  return largo ? LARGO : ALTO
}

/**
 * O fundo do mapa: o céu no Básico, o verde-claro no Intermediário, o lilás no Avançado (os canvas)
 * e o amarelo das moedinhas na Educação financeira.
 */
export const FUNDO_DO_MAPA: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: '#bfe3f7',
  intermediario: '#cdeedb',
  avancado: '#e3dcfa',
  'financas-avancado': '#e9eef5',
  'financas-intermediario': '#e9eef5',
  'financas-basico': '#fff0b8',
}

/** O nome de cada nível, para quem lê a tela. */
export const NOME_DO_NIVEL: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  'financas-avancado': 'Avançado',
  'financas-intermediario': 'Intermediário',
  'financas-basico': 'Básico',
}

/** A matéria de cada trilha: o título da barra do mapa. */
export type FaiscaMateria = 'matematica' | 'financas'
export function materiaDoNivel(nivel: FaiscaTrail['level']): FaiscaMateria {
  return nivel === 'financas-basico' ||
    nivel === 'financas-intermediario' ||
    nivel === 'financas-avancado'
    ? 'financas'
    : 'matematica'
}

/** O nome curto de cada ilha, da legenda dos canvas, na ordem da trilha. */
const ILHAS_DA_MATEMATICA: readonly (readonly [IlhaVisual, string])[] = [
  [1, 'Ilha 1 · Contar'],
  [2, 'Ilha 2 · Formas'],
  [3, 'Ilha 3 · Pistas'],
  ['desafio', 'Desafio 3D'],
]
const ILHAS_DA_FINANCAS: readonly (readonly [IlhaVisual, string])[] = [
  [1, 'Ilha 1 · Pagar'],
  [2, 'Ilha 2 · Escolher'],
  [3, 'Ilha 3 · Guardar'],
  [4, 'Ilha 4 · Planejar'],
  ['desafio', 'Desafio da Faísca'],
]
export function ilhasDaLegenda(nivel: FaiscaTrail['level']) {
  return nivel === 'financas-basico' ||
    nivel === 'financas-intermediario' ||
    nivel === 'financas-avancado'
    ? ILHAS_DA_FINANCAS
    : ILHAS_DA_MATEMATICA
}
export function ilhaCurta(nivel: FaiscaTrail['level'], ilha: IlhaVisual): string {
  return ilhasDaLegenda(nivel).find(([numero]) => numero === ilha)?.[1] ?? ''
}

/**
 * O ícone de cada parada, o traço dos canvas (viewBox 24, traço branco), pela ordem da trilha.
 * Cada nível tem desenhos próprios onde o jogo muda (o ônibus, o trem, o espelho, o elevador…).
 */
export const ICONE_DA_PARADA: Readonly<Record<FaiscaTrail['level'], readonly string[]>> = {
  basico: [
    'M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18',
    'M3 14h18l-3 5H6zM12 4v10M12 5l6 6h-6',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M3 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M20 12a8 8 0 1 1-3-6M20 4v5h-5',
    'M4 18h6v-6h6V6M13 9l3-3 3 3',
    'M4 4h16v16H4zM12 4v16',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M12 20v-8M12 12c0-4-4-6-7-6 0 4 3 6 7 6zM12 14c0-3 3-5 6-5 0 3-3 5-6 5',
    'M10 10m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5',
    'M7 8h10l2 12H5zM9 8c0-3 6-3 6 0',
    'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
  intermediario: [
    'M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18',
    'M4 6h16v10H4zM4 11h16M7 19a1.5 1.5 0 1 0 0-.1M17 19a1.5 1.5 0 1 0 0-.1',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M4 7h7v8H4zM13 7h7v8h-7zM4 18h16M6 18v1M18 18v1',
    'M12 3v18M10 6L4 9v6l6 3M14 6l6 3v6l-6 3',
    'M4 18h6v-6h6V6M13 9l3-3 3 3',
    'M4 4h10v6h6v10H4zM14 4h6v6',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M12 3a9 9 0 1 0 .1 0M12 7v5l3 2',
    'M3 11l5-5 5 5v8H3zM13 11l4-4 4 4v8h-8',
    'M3 9h7l1 10H2zM5 9c0-3 3-3 3 0M14 9h7l1 10h-9zM16 9c0-3 3-3 3 0',
    'M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
  avancado: [
    'M3 15h18M5 15l2-6h10l2 6M7 18a1.5 1.5 0 1 0 0-.1M17 18a1.5 1.5 0 1 0 0-.1',
    'M6 3h12v18H6zM12 3v18M9 8l1.5-2 1.5 2M12 16l1.5 2 1.5-2',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M4 20h4v-4H4zM4 16h4v-4H4zM8 20h4v-4H8zM4 12h4V8H4zM12 20h4v-4h-4z',
    'M4 4h16v16H4zM12 4v16M4 12h16',
    'M4 18h6v-6h6V6M13 9l3-3 3 3M6 6l4 4M10 6l-4 4',
    'M4 6h8v12H4zM12 6h8v12h-8zM8 9v0M16 15v0',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M15 4a8 8 0 1 0 5 13 7 7 0 0 1-5-13z',
    'M11 4a7 7 0 1 0 .1 0M16 16l5 5M11 8v4M11 15v.1',
    'M8 3h6v9l4 4a3 3 0 0 1-4 4l-6-6z',
    'M5 21V4M5 4h13v5H5M5 9h13v5H5',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
  'financas-avancado': [
    'M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2',
    'M3 5h18v14H3zM3 10h18M7 15h3',
    'M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8',
    'M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2',
    'M3 9h7v10H3zM14 9h7v10h-7M4 6h5M15 6h5',
    'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
    'M3 9l9-6 9 6zM6 11v7M12 11v7M18 11v7M3 21h18',
    'M3 19V4M3 19h18M6 14l4-6 4 4 7-8',
    'M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4',
  ],
  'financas-intermediario': [
    'M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2',
    'M3 5h18v14H3zM3 10h18M7 15h3',
    'M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8',
    'M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2',
    'M3 9h7v10H3zM14 9h7v10h-7M4 6h5M15 6h5',
    'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
    'M3 9l9-6 9 6zM6 11v7M12 11v7M18 11v7M3 21h18',
    'M3 19V4M3 19h18M6 14l4-6 4 4 7-8',
    'M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4',
  ],
  'financas-basico': [
    'M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3',
    'M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2',
    'M7 8h10a2 2 0 0 1 2 2v10H5V10a2 2 0 0 1 2-2zM9 8V6a3 3 0 0 1 6 0v2M8 14h8',
    'M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8',
    'M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2',
    'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9',
    'M3 9h5v10H3zM9.5 9h5v10h-5zM16 9h5v10h-5zM4 9V7h3v2M10.5 9V7h3v2M17 9V7h3v2',
    'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
    'M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4',
  ],
}
