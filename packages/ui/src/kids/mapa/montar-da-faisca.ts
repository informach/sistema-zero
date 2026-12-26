import { marcoDoLugar } from './lugares'
import { MARCOS } from './marcos'
import { AREIA, caminho, ilhaDaFaisca, pontilhado, type Terra, terraDoLugar } from './terra'
import type { LugarDoMapa, MapaMontado, ParadaDoMapa, ParadaMontada, PedidoDoMapa } from './tipos'
import { barco, flores, grupo, moita, nuvem, ondas, pinheiro, quadro } from './traco'

/** A largura em que o mapa deitado foi desenhado: tudo nele cresce e encolhe junto. */
const DESENHO = 1360
/** Abaixo disto as ilhas ficam uma embaixo da outra. */
const DEITADO = 1000
/** A menor bola que ainda é fácil de tocar. */
const MENOR_BOLA = 64

type Posta = { parada: ParadaDoMapa; lugar: number; x: number; y: number }
type Ponto = readonly [number, number]

const marco = (lugar: LugarDoMapa | undefined, x: number, y: number, s: number) =>
  lugar ? grupo(x, y, s, MARCOS[marcoDoLugar(lugar.marco)]) : ''

/** A última ilha é a de areia, quando ela tem uma parada só (Desafio 3D, Baú da Faísca). */
const eAreia = (lugares: readonly LugarDoMapa[], i: number) =>
  i > 2 && i === lugares.length - 1 && lugares[i]?.paradas.length === 1
export const terraDaIlha = (lugares: readonly LugarDoMapa[], i: number): Terra =>
  eAreia(lugares, i) ? AREIA : terraDoLugar(i)

/** Matemática deitada: três ilhas de quatro paradas e a de areia embaixo, no meio. */
function matematica(lugares: readonly LugarDoMapa[]) {
  const centros: Ponto[] = [
    [224, 436],
    [680, 270],
    [1136, 436],
  ]
  const subindo: Ponto[] = [
    [-102, 96],
    [-108, -78],
    [98, -74],
    [104, 100],
  ]
  const descendo: Ponto[] = [
    [-108, -78],
    [98, -74],
    [104, 100],
    [-102, 96],
  ]
  const lugarDaParada = (l: number, i: number): Ponto => {
    const [cx, cy] = centros[l] ?? [660, 622]
    if (l > 2) return [cx, cy]
    const [dx, dy] = (l === 2 ? descendo : subindo)[i % 4] ?? [0, 0]
    return [cx + dx, cy + dy]
  }
  const mar =
    centros.map(([x, y], i) => ilhaDaFaisca(x, y, 1.03, 1.66, terraDoLugar(i))).join('') +
    (lugares[3] ? ilhaDaFaisca(680, 648, 0.66, 0.68, AREIA) : '') +
    marco(lugares[0], 224, 296, 0.82) +
    marco(lugares[1], 680, 130, 0.92) +
    marco(lugares[2], 1136, 296, 0.88) +
    marco(lugares[3], 756, 650, 0.5) +
    pinheiro(52, 326, 0.8, 2) +
    pinheiro(396, 326, 0.7) +
    moita(72, 334, 0.6) +
    moita(224, 652, 0.6) +
    flores(222, 462) +
    pinheiro(508, 164, 0.75, 1) +
    pinheiro(858, 166, 0.8, 2) +
    moita(836, 174, 0.55) +
    flores(676, 296) +
    moita(680, 484, 0.55) +
    pinheiro(966, 326, 0.7) +
    pinheiro(1310, 330, 0.85, 2) +
    moita(1290, 338, 0.6) +
    flores(1132, 462) +
    moita(1136, 652, 0.6) +
    barco(478, 690, 0.85) +
    barco(900, 700, 0.62) +
    barco(1290, 96, 0.62) +
    nuvem(890, 60, 0.7) +
    nuvem(396, 120, 0.5) +
    nuvem(1180, 170, 0.5)
  return { altura: 752, bola: 78, letra: 21.5, larguraDaParada: 202, lugarDaParada, mar }
}

/** Educação financeira deitada: quatro ilhas em ziguezague e o baú. */
function financas(lugares: readonly LugarDoMapa[]) {
  const centros: Ponto[] = [
    [232, 420],
    [512, 214],
    [806, 432],
    [1096, 214],
  ]
  const lugarDaParada = (l: number, i: number): Ponto => {
    const centro = centros[l]
    if (!centro) return [1190, 522]
    const [dx, dy] = i % 2 ? [92, 36] : [-98, -4]
    return [centro[0] + dx, centro[1] + dy]
  }
  const mar =
    [1, 3, 0, 2]
      .map((i) => {
        const [x, y] = centros[i] ?? [0, 0]
        return ilhaDaFaisca(x, y, 0.94, 1.1, terraDoLugar(i))
      })
      .join('') +
    (lugares[4] ? ilhaDaFaisca(1186, 556, 0.72, 0.78, AREIA) : '') +
    marco(lugares[0], 236, 340, 0.84) +
    marco(lugares[1], 516, 136, 0.86) +
    marco(lugares[2], 810, 352, 0.84) +
    marco(lugares[3], 1100, 136, 0.84) +
    marco(lugares[4], 1272, 548, 0.56) +
    pinheiro(60, 372, 0.8, 2) +
    moita(82, 380, 0.55) +
    pinheiro(398, 366, 0.7) +
    moita(214, 566, 0.55) +
    pinheiro(344, 168, 0.75, 1) +
    pinheiro(676, 160, 0.7, 2) +
    moita(654, 168, 0.5) +
    moita(500, 362, 0.5) +
    pinheiro(638, 392, 0.72) +
    pinheiro(970, 380, 0.8, 2) +
    moita(948, 388, 0.55) +
    moita(790, 578, 0.5) +
    pinheiro(930, 164, 0.72, 1) +
    pinheiro(1262, 166, 0.85) +
    moita(1240, 174, 0.55) +
    moita(1084, 362, 0.5) +
    barco(492, 560, 0.95) +
    barco(1000, 640, 0.62) +
    barco(1316, 356, 0.55) +
    nuvem(800, 74, 0.6) +
    nuvem(420, 640, 0.45) +
    nuvem(40, 210, 0.5)
  return { altura: 700, bola: 94, letra: 22, larguraDaParada: 200, lugarDaParada, mar }
}

/** Computação deitada: o mar de cada nível já vem desenhado, com o lugar das seis paradas. */
function computacao(lugares: readonly LugarDoMapa[], cena: string) {
  const casas: Ponto[] = [
    [148, 344],
    [330, 384],
    [507, 190],
    [686, 168],
    [864, 363],
    [1062, 328],
  ]
  const antes = lugares.map((_, i) =>
    lugares.slice(0, i).reduce((soma, l) => soma + l.paradas.length, 0),
  )
  const lugarDaParada = (l: number, i: number): Ponto => {
    const [x, y] = casas[(antes[l] ?? 0) + i] ?? [600, 300]
    return [(x * DESENHO) / 1200, (y * DESENHO) / 1200]
  }
  return { altura: 700, bola: 110, letra: 24, larguraDaParada: 210, lugarDaParada, mar: cena }
}

const noAlto = (svg: string, w: number, h: number) =>
  svg.replace(
    '<svg ',
    `<svg style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;overflow:visible" `,
  )

function deitado(pedido: PedidoDoMapa): MapaMontado {
  const { lugares, materia, largura, cena } = pedido
  const f = largura / DESENHO
  const jeito =
    materia === 'computacao' && cena
      ? computacao(lugares, cena)
      : materia === 'financas'
        ? financas(lugares)
        : matematica(lugares)
  const postas = lugares.flatMap((l, lugar) =>
    l.paradas.map((parada, i): Posta => {
      const [x, y] = jeito.lugarDaParada(lugar, i)
      return { parada, lugar, x, y }
    }),
  )
  const altura = Math.round(jeito.altura * f)
  const arte = cena
    ? noAlto(cena, largura, largura / 2)
    : noAlto(
        quadro(
          `0 0 ${DESENHO} ${jeito.altura}`,
          ondas(DESENHO, jeito.altura, 70) +
            jeito.mar +
            pontilhado(caminho(postas, 0.13).join(''), '#fff', 10),
        ),
        largura,
        altura,
      )
  return montada(pedido, arte, altura, postas, f, {
    parada: Math.max(MENOR_BOLA, jeito.bola * f),
    letra: Math.max(16, jeito.letra * f),
    largura: jeito.larguraDaParada * f,
  })
}

/** Tablet em pé e celular: as mesmas ilhas, uma embaixo da outra. */
function emPe(pedido: PedidoDoMapa): MapaMontado {
  const { lugares, largura: W } = pedido
  const largo = W > 500
  const grandes = lugares.filter((_, i) => !eAreia(lugares, i))
  const areia = lugares.find((_, i) => eAreia(lugares, i))
  const quatro = grandes.some((l) => l.paradas.length > 2)
  const larguraDaIlha = largo ? Math.min(600, W * 0.78) : W - 22
  const alturaDaIlha = (quatro ? 460 : 300) + (largo ? 30 : 0)
  const vao = 26
  const centros = grandes.map(
    (_, i): Ponto => [
      largo ? (i % 2 ? W - larguraDaIlha / 2 - 26 : larguraDaIlha / 2 + 26) : W / 2,
      (largo ? 70 : 40) + alturaDaIlha / 2 + i * (alturaDaIlha + vao),
    ],
  )
  const q = larguraDaIlha * 0.25
  let terra = ''
  let enfeite = ''
  const postas: Posta[] = []
  grandes.forEach((l, i) => {
    const [x, y] = centros[i] ?? [0, 0]
    const topo = y - alturaDaIlha / 2
    const m = i % 2 ? -1 : 1
    terra += ilhaDaFaisca(x, y, larguraDaIlha / 446, alturaDaIlha / 296, terraDoLugar(i))
    enfeite +=
      marco(l, x, topo + 74, largo ? 0.86 : 0.66) +
      pinheiro(x - larguraDaIlha * 0.41, topo + 104, 0.62, i % 3) +
      pinheiro(x + larguraDaIlha * 0.4, topo + 112, 0.7, (i + 1) % 3) +
      moita(x + larguraDaIlha * 0.34, topo + 118, 0.45) +
      flores(x - 8, y + (quatro ? 24 : 60)) +
      moita(x - larguraDaIlha * 0.2, y + alturaDaIlha / 2 - 18, 0.5)
    const casas: Ponto[] = quatro
      ? [
          [-q * m, -86],
          [q * m, -78],
          [q * m, 96],
          [-q * m, 88],
        ]
      : [
          [-q * m, -8],
          [q * m, 26],
        ]
    l.paradas.forEach((parada, j) => {
      const [dx, dy] = casas[j % casas.length] ?? [0, 0]
      postas.push({ parada, lugar: i, x: x + dx, y: y + dy })
    })
  })
  const pe = (centros.at(-1)?.[1] ?? 0) + alturaDaIlha / 2
  let altura = pe + 20
  const ultima = areia?.paradas[0]
  if (areia && ultima) {
    const x = largo ? W * (grandes.length % 2 ? 0.7 : 0.3) : W / 2
    const y = pe + (largo ? 90 : 110)
    terra += ilhaDaFaisca(x, y + 24, 0.78, 0.82, AREIA)
    enfeite += marco(areia, x + 88, y + 6, 0.5)
    postas.push({ parada: ultima, lugar: lugares.indexOf(areia), x: x - 12, y: y - 14 })
    altura = y + 150
  }
  enfeite += grandes
    .slice(1)
    .map((_, i) =>
      barco(
        i % 2 ? W - 40 : 44,
        (largo ? 520 : alturaDaIlha + 40) + i * (alturaDaIlha + vao),
        largo ? 0.7 : 0.4,
      ),
    )
    .join('')
  if (largo) enfeite += nuvem(W * 0.78, 70, 0.7) + nuvem(60, 640, 0.6)
  const arte = noAlto(
    quadro(
      `0 0 ${W} ${altura}`,
      ondas(W, altura, Math.round(altura / 26)) +
        terra +
        pontilhado(caminho(postas, 0.13).join(''), '#fff', largo ? 9 : 7) +
        enfeite,
    ),
    W,
    altura,
  )
  return montada(pedido, arte, altura, postas, 1, {
    parada: largo ? 88 : 74,
    letra: largo ? 20 : 17,
    largura: largo ? 230 : 150,
  })
}

function montada(
  { lugares, agora, largura }: PedidoDoMapa,
  arte: string,
  altura: number,
  postas: readonly Posta[],
  f: number,
  medida: { parada: number; letra: number; largura: number },
): MapaMontado {
  const paradas = postas.map(
    ({ parada, lugar, x, y }): ParadaMontada => ({
      lugar,
      parada,
      cor: parada.desafio ? 'noite' : terraDaIlha(lugares, lugar)[2],
      x: x * f - medida.largura / 2,
      y: y * f - medida.parada / 2,
      largura: medida.largura,
      larguraDoNome: medida.largura,
      agora: parada.numero === agora,
    }),
  )
  const aqui = postas.find((p) => p.parada.numero === agora)
  const lado = Math.round(medida.parada * 0.95)
  return {
    largura,
    altura,
    medida: { parada: Math.round(medida.parada), letra: Math.round(medida.letra * 10) / 10 },
    arte,
    placas: [],
    paradas,
    fim: null,
    zappy: aqui
      ? {
          x: Math.max(0, aqui.x * f - medida.parada * 1.36),
          y: aqui.y * f - medida.parada * 0.8,
          lado,
        }
      : null,
  }
}

/**
 * O mapa da Faísca: ilhas grandes, poucas paradas e nenhuma placa por cima. Os nomes das ilhas
 * ficam na legenda, embaixo.
 */
export function montarMapaDaFaisca(pedido: PedidoDoMapa): MapaMontado {
  return pedido.largura >= DEITADO ? deitado(pedido) : emPe(pedido)
}
