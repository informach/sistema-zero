import { type AgeBand, compareAgeBands } from '@sistemazero/core/age-bands'
import { type BandNames, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'
import { bnccComponentLabel } from '@sistemazero/core/bncc'
import type {
  SchoolActivityView,
  SchoolBandTrackItemView,
  SchoolClassAgeBand,
  SchoolClassView,
} from '@sistemazero/core/institutions'
import { SCHOOL_CLASS_AGE_BANDS } from '@sistemazero/core/institutions'
import { SOCIOEMOTIONAL_SKILL_DEFINITIONS } from '@sistemazero/core/socioemotional'
import { joinNames, plural } from './escola-format'
import { toClasses } from './teaching'

/**
 * Trilhas por faixa (U3, prancha Esc-Trilhas): as regras puras das Trilhas do professor. As faixas
 * das turmas de quem lê, a frase de cada item (o que a conta fez e o que as turmas fazem), o tempo,
 * a BNCC por componente e os endereços de fazer e de atribuir.
 */

/**
 * O nome da faixa (o da autoria, do catálogo; sem catálogo, o padrão do core). A dos desafios do
 * Visionário é a Realizador.
 */
export function bandName(band: AgeBand, names: BandNames = DEFAULT_BAND_NAMES): string {
  return names.label(band)
}

/** As faixas das turmas, na ordem das faixas, com as turmas de cada uma ("Explorador · 3º A e 3º B"). */
export function classBands(
  classes: readonly Pick<SchoolClassView, 'ageBand' | 'name'>[],
): { band: SchoolClassAgeBand; classNames: string[] }[] {
  const byBand = new Map<SchoolClassAgeBand, string[]>()
  for (const klass of classes)
    byBand.set(klass.ageBand, [...(byBand.get(klass.ageBand) ?? []), klass.name])
  return [...byBand.entries()]
    .sort(([a], [b]) => compareAgeBands(a, b))
    .map(([band, classNames]) => ({ band, classNames }))
}

/** As faixas que não são de nenhuma turma de quem lê ("Outras faixas"). */
export function otherBands(mine: readonly SchoolClassAgeBand[]): SchoolClassAgeBand[] {
  return SCHOOL_CLASS_AGE_BANDS.filter((band) => !mine.includes(band))
}

/**
 * O que as turmas fazem com o item: as turmas que receberam (a atividade da biblioteca ou alguma aula
 * do curso) e as que estão com ela em andamento. Lê as atividades abertas e encerradas.
 */
export function itemUse(
  item: Pick<SchoolBandTrackItemView, 'kind' | 'id' | 'lessons'>,
  activities: readonly SchoolActivityView[],
): { assigned: string[]; running: string[] } {
  const lessons = new Set((item.lessons ?? []).map((lesson) => lesson.lessonId))
  const assigned: string[] = []
  const running: string[] = []
  for (const activity of activities) {
    if (activity.status === 'rascunho') continue
    const mine =
      item.kind === 'course'
        ? activity.content.kind === 'jornada_aula' && lessons.has(activity.content.id)
        : activity.content.kind === 'biblioteca_atividade' && activity.content.id === item.id
    if (!mine) continue
    if (!assigned.includes(activity.className)) assigned.push(activity.className)
    if (activity.status === 'ativa' && !running.includes(activity.className))
      running.push(activity.className)
  }
  return { assigned, running }
}

/**
 * A linha do item: "Curso · 3 aulas · você fez · atribuído ao 3º A e ao 3º B", "Atividade · você
 * fez · atribuída ao 3º A" ou "Curso · 4 aulas · em andamento no 3º B".
 */
export function itemLine(
  item: Pick<SchoolBandTrackItemView, 'kind' | 'lessons' | 'done' | 'schoolLibrary'>,
  use: { assigned: string[]; running: string[] },
): string {
  const course = item.kind === 'course'
  const parts = [
    course ? 'Curso' : item.schoolLibrary ? 'Atividade' : 'Atividade da biblioteca da família',
  ]
  if (course) parts.push(plural(item.lessons?.length ?? 0, 'aula', 'aulas'))
  if (item.done) parts.push('você fez')
  if (use.running.length) parts.push(`em andamento no ${joinNames(use.running)}`)
  else if (use.assigned.length)
    parts.push(`${course ? 'atribuído' : 'atribuída'} ${toClasses(use.assigned)}`)
  return parts.join(' · ')
}

/** O tempo do curso: "4 aulas de 40 min" (todas iguais) ou "3 aulas, cerca de 110 min". */
export function itemTime(item: Pick<SchoolBandTrackItemView, 'lessons'>): string | null {
  const lessons = item.lessons ?? []
  if (!lessons.length) return null
  const minutes = lessons.map((lesson) => lesson.minutes)
  const first = minutes[0]
  if (first && minutes.every((value) => value === first))
    return `${plural(lessons.length, 'aula', 'aulas')} de ${first} min`
  const total = minutes.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  return total > 0
    ? `${plural(lessons.length, 'aula', 'aulas')}, cerca de ${total} min`
    : plural(lessons.length, 'aula', 'aulas')
}

/** A BNCC do item por componente ("BNCC Computação": EF03CO01 · EF03CO02), na ordem da autoria. */
export function bnccGroups(codes: readonly string[]): { label: string; codes: string[] }[] {
  const groups = new Map<string, string[]>()
  for (const code of codes) {
    const label = `BNCC ${bnccComponentLabel(code)}`
    groups.set(label, [...(groups.get(label) ?? []), code])
  }
  return [...groups.entries()].map(([label, list]) => ({ label, codes: list }))
}

/** As competências socioemocionais pelo nome ("Persistir diante do erro"). */
export function socioLabels(item: Pick<SchoolBandTrackItemView, 'socioSkills'>): string[] {
  return item.socioSkills.map((skill) => SOCIOEMOTIONAL_SKILL_DEFINITIONS[skill].label)
}

/** O próximo item que a conta ainda não fez (o cartão ao lado abre nele); senão, o primeiro. */
export function suggestedItem<T extends Pick<SchoolBandTrackItemView, 'done'>>(
  items: readonly T[],
): T | null {
  return items.find((item) => !item.done) ?? items[0] ?? null
}

/** O endereço da página com o filtro de agora (faixa, área, item, turma). */
export function trilhasHref(query: {
  faixa: SchoolClassAgeBand
  area?: string | null
  item?: string | null
  turma?: string | null
  todos?: boolean
}): string {
  const params = new URLSearchParams({ faixa: query.faixa })
  if (query.area) params.set('area', query.area)
  if (query.item) params.set('item', query.item)
  if (query.turma) params.set('turma', query.turma)
  if (query.todos) params.set('todos', '1')
  return `/trilhas?${params}`
}

/**
 * Atribuir uma aula do curso ou a atividade da Biblioteca Escolar (o P5, com a turma escolhida). O
 * desafio vai com `para=alunos`: o P5 abre em "alguns alunos".
 */
export function assignHref(
  content: { lessonId: string } | { activityId: string },
  classId: string | null,
  options: { someStudents?: boolean } = {},
): string {
  const params = new URLSearchParams(
    'lessonId' in content ? { aula: content.lessonId } : { atividade: content.activityId },
  )
  if (classId) params.set('turma', classId)
  if (options.someStudents) params.set('para', 'alunos')
  return `/atividades/atribuir?${params}`
}
