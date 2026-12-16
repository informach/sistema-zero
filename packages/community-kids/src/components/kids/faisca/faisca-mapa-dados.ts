import type { FaiscaTrail } from '@sistemazero/core/activity-games'

/**
 * O desenho do mapa das bibliotecas da Faísca (canvas "Biblioteca", Básico e Intermediário, de
 * 15/12/2026): onde fica cada parada, as ilhas atrás delas e o ícone de cada jogo. Dois desenhos:
 * o largo (computador e tablet deitado, as três ilhas lado a lado, como no canvas) e o alto
 * (celular, as ilhas uma embaixo da outra, com a mesma trilha em zigue-zague). Medidas em unidades
 * do desenho; a tela ajusta tudo à largura que tiver.
 */
export type Ponto = Readonly<{ x: number; y: number }>
export type Ilha = Readonly<{ x: number; y: number; rx: number; ry: number; numero: 1 | 2 | 3 | 4 }>
export type DesenhoDoMapa = Readonly<{
  largura: number
  altura: number
  /** O centro das 13 paradas, na ordem da trilha. */
  paradas: readonly (Ponto & { zappy: Ponto })[]
  /** As ilhas: elipses no largo, cartões arredondados no alto (rx e ry são as metades). */
  ilhas: readonly Ilha[]
  forma: 'elipse' | 'cartao'
  parada: number
  paradaAtual: number
  icone: number
  tamanhoZappy: number
  /** No alto, o nome de cada ilha fica no alto do cartão dela. */
  rotulos: readonly (Ponto & { numero: 1 | 2 | 3 | 4 })[]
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
    { x: 1110, y: 550, rx: 78, ry: 70, numero: 4 },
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
  const rotulos: (Ponto & { numero: 1 | 2 | 3 | 4 })[] = []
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
  ilhas.push({ x: largura / 2, y: topo + desafio / 2, rx: 168, ry: desafio / 2, numero: 4 })
  rotulos.push({ x: 24, y: topo + 22, numero: 4 })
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

/** A partir de que largura o mapa usa o desenho largo (as três ilhas lado a lado). */
export const LARGURA_DO_MAPA_LARGO = 720

export function desenhoDoMapa(largura: number): DesenhoDoMapa {
  return largura >= LARGURA_DO_MAPA_LARGO ? LARGO : ALTO
}

/** O fundo do mapa: o céu no Básico, o verde-claro no Intermediário e o lilás no Avançado (os canvas). */
export const FUNDO_DO_MAPA: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: '#bfe3f7',
  intermediario: '#cdeedb',
  avancado: '#e3dcfa',
}

/** O nome de cada nível, para quem lê a tela. */
export const NOME_DO_NIVEL: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

/** O nome curto de cada ilha, da legenda dos canvas. */
export const ILHA_CURTA: Readonly<Record<1 | 2 | 3 | 4, string>> = {
  1: 'Ilha 1 · Contar',
  2: 'Ilha 2 · Formas',
  3: 'Ilha 3 · Pistas',
  4: 'Desafio 3D',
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
}
