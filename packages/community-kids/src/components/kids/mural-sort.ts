import type { MuralOrigin } from '@sistemazero/member-shell/components/mural-origin'
import type { HubThreadSort } from '@/lib/types'

/**
 * Os filtros do Mural (telas-modelo de 11/09/2026), cada um uma ORDEM de verdade no
 * hub: "Todos os jogos" é a de sempre (fixados primeiro, depois atividade), "Mais
 * jogados" ordena pelas jogadas do link público e "Novidades" pela publicação. O
 * "Da minha turma" da imagem ficou de fora: não existe turma no sistema.
 */
export type MuralSort = 'activity' | HubThreadSort | 'turma'

export const MURAL_SORTS: readonly { value: MuralSort; label: string }[] = [
  { value: 'activity', label: 'Todos os jogos' },
  { value: 'plays', label: 'Mais jogados' },
  { value: 'recent', label: 'Novidades' },
]

/**
 * O pedaço `sort=` da URL de tópicos. A ordem padrão é a AUSÊNCIA do parâmetro (o Clube
 * nunca o manda), e o cursor que o hub devolve já carrega a ordem: trocar de filtro é
 * recomeçar a lista, nunca continuar a de outro.
 */
export function sortQuery(sort: MuralSort, join: '?' | '&'): string {
  // "Minha turma" (Arquiteto, prancha C1) não é ordem: é o filtro dos autores da turma ao vivo.
  if (sort === 'turma') return `${join}turma=1`
  return sort === 'activity' ? '' : `${join}sort=${sort}`
}

/**
 * Os filtros do Mural no Arquiteto com turma (prancha C1): "Minha turma" primeiro (a tela começa
 * nela) e "Toda a faixa" no lugar de "Todos os jogos". Sem turma, os de sempre.
 */
export function muralSortsFor(turma: boolean): readonly { value: MuralSort; label: string }[] {
  if (!turma) return MURAL_SORTS
  return [
    { value: 'turma', label: 'Minha turma' },
    { value: 'activity', label: 'Toda a faixa' },
    ...MURAL_SORTS.filter((option) => option.value !== 'activity'),
  ]
}

/**
 * A busca da lista de tópicos: a ordem e, no Mural do Construtor (proposta visual de 11/12/2026,
 * prancha P9), o pedido do primeiro comentário de cada post, que o hub devolve na mesma leitura.
 */
export function listaQuery(
  sort: MuralSort,
  primeiroComentario: boolean,
  join: '?' | '&',
  origin: MuralOrigin = 'all',
): string {
  const ordem = sortQuery(sort, join)
  const params = []
  if (primeiroComentario) params.push('primeiroComentario=1')
  if (origin !== 'all') params.push(`origin=${origin}`)
  return params.length ? `${ordem || join}${ordem ? '&' : ''}${params.join('&')}` : ordem
}
