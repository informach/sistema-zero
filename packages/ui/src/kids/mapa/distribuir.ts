import type { LugarDoMapa } from './tipos'

/** Abaixo disto as ilhas com placa abrem por toque. A largura é a do mapa. */
export const MAPA_DE_CELULAR = 640

export interface Casa {
  indice: number
  x: number
  largura: number
  descer: number
  volta: boolean
}

/**
 * A unidade de distribuição é a ilha inteira, com margem para a espuma.
 * O mesmo cálculo serve à ilha de uma parada, à de um grupo e ao fim.
 * Linhas incompletas ficam centradas e a leitura continua em serpentina.
 */
export function distribuir(
  lugares: readonly LugarDoMapa[],
  fim: boolean,
  largura: number,
  bola: number,
) {
  const margem = Math.min(44, Math.max(16, largura * 0.033))
  const mar = Math.min(64, Math.max(38, largura * 0.045))
  const util = largura - 2 * margem
  const itens = lugares.map((l) => l.paradas.length)
  if (fim) itens.push(1)
  const fileiras: Casa[][] = []
  const minimo = (n: number) => {
    if (n === 1) return Math.max(212, bola + 126)
    if (n <= 4) return Math.max(294, 2 * (bola + 64))
    return n <= 8 ? 416 : 570
  }
  const ideal = (n: number) => [296, 296, 392, 650, 452][n] ?? 780
  for (let inicio = 0; inicio < itens.length; ) {
    const fila: number[] = []
    let livre = util
    for (const n of itens.slice(inicio)) {
      if (fila.length && largura < MAPA_DE_CELULAR) break
      const precisa = minimo(n)
      if (
        fila.length &&
        (precisa > livre || fila.length >= (n === 1 && fila.every((v) => v === 1) ? 4 : 3))
      )
        break
      fila.push(n)
      livre -= precisa + mar
    }
    const volta = fileiras.length % 2 === 1
    const extra = Math.max(0, livre + mar)
    const pesos = fila.map((n) => Math.max(1, ideal(n) - minimo(n)))
    const soma = pesos.reduce((a, b) => a + b, 0)
    const tamanhos = fila.map((n, i) =>
      Math.min(util, ideal(n), minimo(n) + extra * ((pesos[i] ?? 0) / soma)),
    )
    const total = tamanhos.reduce((a, b) => a + b, 0) + mar * (fila.length - 1)
    let x = (largura - total) / 2
    const arco = fila.length === 3 && fila.every((n) => n === 2)
    fileiras.push(
      tamanhos.map((w, i) => {
        const meio = x + w / 2
        x += w + mar
        const descer = arco
          ? Math.abs(i - 1) * Math.round(w * 0.36)
          : (i % 2) * Math.min(64, Math.round(w * 0.14))
        return { indice: inicio + i, x: volta ? largura - meio : meio, largura: w, descer, volta }
      }),
    )
    inicio += fila.length
  }
  return fileiras
}

interface Vaga {
  x: number
  y: number
  largura: number
}

/** Uma linha só quando cabe. Nas demais, o caminho volta pelo lado de onde veio. */
export function vagasDaIlha(
  lugar: LugarDoMapa,
  casa: Casa,
  bola: number,
  altura: (i: number, largura: number) => number,
) {
  const n = lugar.paradas.length
  const w = casa.largura
  const larguraMinima = Math.max(130, bola + 44)
  const colunas = Math.max(1, Math.min(n, n === 4 ? 2 : 4, Math.floor((w - 26) / larguraMinima)))
  const linhas = Math.ceil(n / colunas)
  const vagas: Vaga[] = []
  let y = 0
  for (let linha = 0; linha < linhas; linha++) {
    const falta = n - vagas.length
    const quantas = Math.ceil(falta / (linhas - linha))
    const volta = (linha % 2 === 1) !== casa.volta
    const passo = (w - 46) / quantas
    const largura = Math.min(224, passo - 10)
    let h = 0
    for (let i = 0; i < quantas; i++) {
      const dy = quantas > 1 && linhas === 1 && i % 2 ? 12 : 0
      const x = (volta ? -1 : 1) * (i - (quantas - 1) / 2) * passo
      h = Math.max(h, altura(vagas.length, largura) + dy)
      vagas.push({ x, y: y + dy, largura })
    }
    y += h + (linha + 1 < linhas ? 32 : 0)
  }
  return { vagas, altura: y }
}
