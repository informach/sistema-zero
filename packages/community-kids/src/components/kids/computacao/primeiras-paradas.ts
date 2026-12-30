import type { ContaDoJogo } from '../bibliotecas/quadro/contrato'
import type { Nivel } from './catalogo'

export type RoteiroDoMapa = {
  nivel: Nivel
  paradas: readonly { nome: string; rodadas?: string[]; serve?: string }[]
}

/** Somente depois de conectar ao histórico atual. Quem valida os formatos dos
 * rascunhos é o próprio jogo, portanto uma retomada aguarda o quadro. */
export function primeirasParadas(
  roteiro: RoteiroDoMapa | undefined,
  nivel: Nivel,
  items: readonly { title: string }[],
  stars: readonly number[],
  last: number,
  drafts: object,
  jogo: number | null,
): ContaDoJogo | undefined {
  if (
    !roteiro ||
    roteiro.nivel !== nivel ||
    jogo !== null ||
    Object.keys(drafts).length ||
    !items.length ||
    roteiro.paradas.length !== items.length ||
    stars.length !== items.length ||
    !Number.isInteger(last) ||
    !items[last] ||
    items.some((item, i) => item.title !== roteiro.paradas[i]?.nome) ||
    !stars.every((s) => Number.isInteger(s) && s >= 0 && s <= 3)
  )
    return
  return {
    ultima: stars[last] ? last + 1 : null,
    paradas: roteiro.paradas.map((p, i) => {
      const estrelas = stars[i]!
      return { ...p, estrelas, rodada: estrelas % 3 ? estrelas + 1 : null }
    }),
  }
}
