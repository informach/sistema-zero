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
