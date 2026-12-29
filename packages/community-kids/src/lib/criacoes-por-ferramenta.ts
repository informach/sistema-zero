import type { z } from 'zod'
import type { PaginaDoAcervo } from './acervo-explorador'
import { creationThumb } from './creation-thumb'
import type { FerramentaComCriacoes } from './ferramentas-do-criar'

export type CriacaoCurta = { id: string; nome: string; capa: string | null }

export type ParteDaFerramenta = {
  id: FerramentaComCriacoes
  /** `null`: a leitura falhou. */
  itens: readonly CriacaoCurta[] | null
  cursor: string | null
  /** A ferramenta abre para esta pessoa. */
  abre: boolean
}

export type CriacoesPorFerramenta = {
  viewerId: string
  partes: readonly ParteDaFerramenta[]
  /** `undefined`: a faixa não tem planos. `null`: a leitura falhou. */
  planos?: readonly { id: string; nome: string; feitas: number; total: number }[] | null
}

export const criacoesDaPagina = ({ items }: z.infer<typeof PaginaDoAcervo>): CriacaoCurta[] =>
  items.flatMap((item) =>
    'name' in item && !item.deletedAt
      ? [{ id: item.itemId, nome: item.name, capa: creationThumb(item.thumb) }]
      : [],
  )

/** Soma a página nova à lista, sem repetir. `recomecou`: o índice mudou por baixo. */
export const somarCriacoes = (
  atuais: readonly CriacaoCurta[],
  novas: readonly CriacaoCurta[],
  recomecou = false,
): CriacaoCurta[] => [
  ...new Map([...(recomecou ? [] : atuais), ...novas].map((item) => [item.id, item])).values(),
]
