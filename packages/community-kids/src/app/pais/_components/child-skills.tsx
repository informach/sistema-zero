'use client'

import {
  SKILLS,
  type SkillCount,
  skillHighlightSentence,
  skillPracticeText,
  skillTimesLabel,
} from '@sistemazero/core/skills'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ProfileView } from '@/lib/types'
import { parentCourseHref } from '../parent-routes'
import { type ChildrenStats, statsFor } from './use-children-stats'

/**
 * O Mapa de habilidades na área dos pais (Famílias e Escolas, lote 6). Conta as partes de aula
 * concluídas e os objetivos cumpridos que as aulas marcam com cada habilidade. Mostra o que a
 * criança fez, e não mede o quanto ela sabe. Sem nada marcado praticado, os blocos somem.
 */

/**
 * Tela B6, aba Progresso: as habilidades do mês, da mais praticada para a menos, em barras.
 */
export function SkillsMonthCard({
  child,
}: {
  child: { profileId: string; name: string; skills?: { month: readonly SkillCount[] } | null }
}) {
  const month = child.skills?.month ?? []
  if (!month.length) return null
  const most = month[0]?.count ?? 1
  const top = skillPracticeText(month)
  return (
    <section
      aria-labelledby={`skills-${child.profileId}`}
      className="kids-carta flex flex-col gap-4 p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`skills-${child.profileId}`} className="sz-display text-xl">
          O que {child.name} praticou neste mês
        </h2>
        <p className="text-muted-foreground text-sm">
          Cada barra conta as vezes em que {child.name} concluiu uma parte de aula ou cumpriu um
          objetivo ligado àquela habilidade.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {month.map((item) => (
          <li key={item.skill} className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between gap-3 text-sm">
              <strong>{SKILLS[item.skill].title}</strong>
              <span className="text-muted-foreground tabular-nums">
                {skillTimesLabel(item.count)}
              </span>
            </span>
            <span
              className="h-2.5 overflow-hidden rounded-full bg-(--band-lilas)"
              aria-hidden="true"
            >
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${Math.max(6, Math.round((item.count / most) * 100))}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-sm">
        {top ? `${child.name} tem praticado mais ${top}. ` : ''}Este registro mostra o que{' '}
        {child.name} fez, e não mede o quanto sabe.
      </p>
    </section>
  )
}

/**
 * Tela B5, Início: a habilidade da semana do primeiro filho (na ordem da família) que tem um fato
 * para contar, com a dica de apoio e a aula do curso para pais sobre o assunto.
 */
export function SkillOfTheWeekCard({
  profiles,
  stats,
  ownedParentCourseSlugs,
  parentLessonIds = {},
}: {
  profiles: ProfileView[]
  stats: ChildrenStats
  /** Os cursos para pais que a família já tem (a aula vira "do seu curso"). */
  ownedParentCourseSlugs: readonly string[]
  /** O id de cada aula, por `<slug do curso>:<número>` (só dos cursos que a família tem). */
  parentLessonIds?: Readonly<Record<string, string>>
}) {
  const found = profiles
    .map((profile) => ({ profile, child: statsFor(stats, profile.id) }))
    .find(({ child }) => child?.skills?.highlight)
  const highlight = found?.child?.skills?.highlight
  if (!found || !highlight) return null
  const skill = SKILLS[highlight.skill]
  const lesson = skill.parentLesson
  const owned = ownedParentCourseSlugs.includes(lesson.courseSlug)
  return (
    <section
      aria-labelledby="skill-of-the-week"
      className="kids-carta flex flex-col gap-2 p-5 sm:p-6"
    >
      <p className="font-bold text-muted-foreground text-sm">
        Habilidade da semana de {found.profile.name}
      </p>
      <h2 id="skill-of-the-week" className="sz-display text-[1.375rem]">
        {skill.title}
      </h2>
      <p>{skillHighlightSentence(found.profile.name, highlight)}</p>
      <p>
        <strong>Como apoiar:</strong> {skill.support}
      </p>
      <Link
        href={parentCourseHref(
          lesson.courseSlug,
          parentLessonIds[`${lesson.courseSlug}:${lesson.number}`],
        )}
        className="inline-flex min-h-11 items-center gap-1 font-bold text-primary text-sm"
      >
        Ver a aula {lesson.number} {owned ? 'do seu curso' : `de ${lesson.courseTitle}`}:{' '}
        {lesson.title}
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
      </Link>
    </section>
  )
}
