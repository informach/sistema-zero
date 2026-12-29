import { MOLDA_LIMITS } from '../core/limits'
import type { Vec3 } from '../core/model'
import type { Bounds } from '../model/transform'

/**
 * As CASAS da mesa no jeito do Explorador e do Construtor (propostas visuais de 11/12/2026): as
 * linhas em letra (A, B, C…, pelo eixo da frente e do fundo, z) e as colunas em número (1, 2,
 * 3…, pelo eixo do lado, x), como no mapa do Pinta ("Linha D, coluna 5"). A casa é o QUADRADO
 * entre duas linhas da grade do chão (as linhas ficam nos inteiros, uma unidade por casa): a
 * casa `k` vai de `k` a `k + 1`, e a mesa vai de `-gridHalf` a `gridHalf` em x e z. Assim a
 * caixa nova (lado 2, centro no 0) ocupa exatamente as duas casas que a criança vê embaixo dela.
 * Só mostra: nada disto entra no documento.
 */
export const MESA_META = MOLDA_LIMITS.gridHalf
/** Casas em cada lado da mesa (de `-gridHalf` a `gridHalf`, uma por unidade). */
export const MESA_CASAS = MESA_META * 2

/** A letra da linha (0 → A, 25 → Z, 26 → AA), como numa tabela; o mesmo jeito do Pinta. */
export function letraDaLinha(row: number): string {
  let n = Math.max(0, Math.floor(row))
  let letra = ''
  do {
    letra = String.fromCharCode(65 + (n % 26)) + letra
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return letra
}

/**
 * A casa (0 até `MESA_CASAS - 1`) de uma coordenada da mesa, presa às bordas. Um ponto em cima
 * da linha fica com a casa da frente dele (a folga absorve o erro de conta do ponto flutuante).
 */
export function casaDaCoordenada(value: number): number {
  return Math.min(Math.max(Math.floor(value + 1e-6), -MESA_META), MESA_META - 1) + MESA_META
}

/** O centro da casa `index` (0 até `MESA_CASAS - 1`) na coordenada da mesa. */
export function centroDaCasa(index: number): number {
  return index - MESA_META + 0.5
}

/** O número da coluna (1, 2, 3…) de uma coordenada x. */
export function colunaDaMesa(x: number): number {
  return casaDaCoordenada(x) + 1
}

/** A letra da linha (A, B, C…) de uma coordenada z. */
export function linhaDaMesa(z: number): string {
  return letraDaLinha(casaDaCoordenada(z))
}

/** O nome da casa como a criança lê no chão: a letra da linha e o número da coluna ("B2"). */
export function nomeDaCasa(x: number, z: number): string {
  return `${linhaDaMesa(z)}${colunaDaMesa(x)}`
}

/**
 * Onde a peça está no chão, pelo contorno dela visto de cima: "Na casa B2" quando cabe numa casa
 * só e "Da casa B2 à D4" quando ocupa várias (prancha F4 do Explorador). A folga tira a borda que
 * só encosta na casa vizinha (a caixa de lado 2 com centro no 0 ocupa duas casas, não quatro).
 */
export function ondeEstaNaMesa(bounds: Bounds | null, fallback?: Vec3): string | null {
  const min = bounds?.min ?? fallback
  const max = bounds?.max ?? fallback
  if (!min || !max) return null
  const folga = 0.02
  const ini = [Math.min(min[0] + folga, max[0]), Math.min(min[2] + folga, max[2])] as const
  const fim = [Math.max(max[0] - folga, min[0]), Math.max(max[2] - folga, min[2])] as const
  const de = nomeDaCasa(ini[0], ini[1])
  const ate = nomeDaCasa(fim[0], fim[1])
  return de === ate ? `Na casa ${de}` : `Da casa ${de} à ${ate}`
}

/**
 * ⭐ A MESA PRESA do Explorador (17/12/2026, prancha 3 do canvas do Explorador): a mesa da Faísca
 * (`turntableTable`, casas de 2 com as linhas nos ímpares) com nome em cada casa, como num
 * tabuleiro: a LETRA pela coluna (eixo x, A na ponta −x) e o NÚMERO pela fileira (eixo z, 1 na
 * ponta −z, o fundo da mesa na parada 0). É outra grade da de cima (casas de 1 na mesa toda, do
 * Construtor e da oficina de sempre): a mesa presa tem 5 casas de lado e cresce com a criação.
 * `half` é a meia-largura da mesa (`turntableTable(...).half`, sempre ímpar). Só mostra.
 */
export const CASA_DA_MESA_PRESA = 2

/** Quantas casas a mesa presa tem de cada lado. */
export function casasDaMesaPresa(half: number): number {
  return Math.max(1, Math.round((half * 2) / CASA_DA_MESA_PRESA))
}

/** A casa (0 até `casasDaMesaPresa(half) - 1`) de uma coordenada, presa às bordas. */
export function casaDaMesaPresa(value: number, half: number): number {
  const casa = Math.floor((value + half) / CASA_DA_MESA_PRESA + 1e-6)
  return Math.min(Math.max(casa, 0), casasDaMesaPresa(half) - 1)
}

/** O centro da casa `index` na coordenada da mesa presa. */
export function centroDaCasaPresa(index: number, half: number): number {
  return -half + CASA_DA_MESA_PRESA * (index + 0.5)
}

/** O nome da casa da mesa presa: a letra da coluna (x) e o número da fileira (z), "B3". */
export function nomeDaCasaPresa(x: number, z: number, half: number): string {
  return `${letraDaLinha(casaDaMesaPresa(x, half))}${casaDaMesaPresa(z, half) + 1}`
}

/**
 * As casas que o contorno da peça (visto de cima) cobre na mesa presa: `de` e `ate` iguais quando
 * cabe numa casa só. A folga tira a borda que só encosta na casa vizinha.
 */
export function casasDaPecaNaMesaPresa(bounds: Bounds, half: number): { de: string; ate: string } {
  const folga = 0.02
  const ini = [
    Math.min(bounds.min[0] + folga, bounds.max[0]),
    Math.min(bounds.min[2] + folga, bounds.max[2]),
  ] as const
  const fim = [
    Math.max(bounds.max[0] - folga, bounds.min[0]),
    Math.max(bounds.max[2] - folga, bounds.min[2]),
  ] as const
  return {
    de: nomeDaCasaPresa(ini[0], ini[1], half),
    ate: nomeDaCasaPresa(fim[0], fim[1], half),
  }
}
