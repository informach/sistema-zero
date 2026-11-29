import { type InstitutionGrade, wallGradeLabel } from '@sistemazero/core/institutions'
import type { HubThreadSort } from '@/lib/types'

/**
 * Os filtros do Mural (telas-modelo de 11/09/2026), cada um uma ORDEM de verdade no
 * hub: "Todos os jogos" é a de sempre (fixados primeiro, depois atividade), "Mais
 * jogados" ordena pelas jogadas do link público e "Novidades" pela publicação. O
 * "Da minha turma" da imagem ficou de fora: não existe turma no sistema.
 */
export type MuralSort = 'activity' | HubThreadSort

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
  return sort === 'activity' ? '' : `${join}sort=${sort}`
}

/**
 * Os filtros do mural de uma instituição (lote 17, tela C4): "Todos os jogos", um por ano (só
 * na escola, os anos com jogo no canal da criança) e "Os meus". No lugar da ordem: o mural da
 * instituição não tem "Mais jogados" (não há classificação nem liga).
 */
export type WallFilter =
  | { kind: 'all' }
  | { kind: 'grade'; grade: InstitutionGrade }
  | { kind: 'mine' }

export const WALL_FILTER_ALL: WallFilter = { kind: 'all' }

/** Os chips da C4, na ordem da tela. */
export function wallFilterOptions(
  grades: readonly InstitutionGrade[],
): { filter: WallFilter; label: string }[] {
  return [
    { filter: WALL_FILTER_ALL, label: 'Todos os jogos' },
    ...grades.map((grade) => ({
      filter: { kind: 'grade', grade } as const,
      label: wallGradeLabel(grade),
    })),
    { filter: { kind: 'mine' }, label: 'Os meus' },
  ]
}

export function sameWallFilter(a: WallFilter, b: WallFilter): boolean {
  if (a.kind !== b.kind) return false
  return a.kind !== 'grade' || (b.kind === 'grade' && a.grade === b.grade)
}

/** O pedaço do filtro na URL de tópicos (`&grade=ef6`, `&mine=1`); sem filtro, nada. */
export function wallFilterQuery(filter: WallFilter | null): string {
  if (!filter || filter.kind === 'all') return ''
  return filter.kind === 'mine' ? '&mine=1' : `&grade=${filter.grade}`
}

/** A consulta inteira da primeira página: ordem e filtro, ou nada. */
export function threadsQuery(sort: MuralSort, filter: WallFilter | null): string {
  const query = `${sortQuery(sort, '&')}${wallFilterQuery(filter)}`
  return query ? `?${query.slice(1)}` : ''
}
