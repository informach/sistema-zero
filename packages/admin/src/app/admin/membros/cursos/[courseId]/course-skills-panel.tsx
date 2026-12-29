'use client'

import { SKILL_IDS, SKILLS } from '@sistemazero/core/skills'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LoadError } from '@/components/admin/empty-state'
import { apiGet } from '@/lib/api'
import type { SkillsCoverageCourseView } from '@/lib/types'

type Load =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'ready'; data: SkillsCoverageCourseView | null }

/**
 * Editor do curso › Habilidades (proposta de melhoria do admin, Lote 11): a marcação das seis
 * habilidades neste curso, a mesma leitura do Mapa de habilidades, sem sair do curso.
 */
export function CourseSkillsPanel({
  courseId,
  audience,
}: {
  courseId: string
  audience: 'kids' | 'adult'
}) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [tick, setTick] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<{ courses: SkillsCoverageCourseView[] }>(
      `/api/members/skills/marcacao?audience=${audience}`,
      { signal: controller.signal },
    )
      .then((data) =>
        setLoad({
          state: 'ready',
          data: data.courses.find((course) => course.courseId === courseId) ?? null,
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [courseId, audience, tick])

  if (load.state === 'loading')
    return (
      <Card className="py-10 text-center text-muted-foreground">
        <Spinner className="mx-auto" />
      </Card>
    )
  if (load.state === 'error')
    return (
      <Card>
        <LoadError what="as habilidades do curso" onRetry={() => setTick((v) => v + 1)} />
      </Card>
    )
  const course = load.data
  return (
    <Card className="space-y-4 p-4">
      {!course ? (
        <p className="text-sm text-muted-foreground">
          Este curso ainda não aparece no Mapa de habilidades.
        </p>
      ) : (
        <>
          <ul className="grid gap-2 text-sm sm:grid-cols-3">
            <li>
              Partes marcadas: {course.markedSections} de {course.sections}
            </li>
            <li>
              Objetivos marcados: {course.markedObjectives} de {course.objectives}
            </li>
            <li>
              Questões marcadas: {course.markedQuestions} de {course.questions}
            </li>
          </ul>
          <section aria-labelledby="habilidades-curso" className="space-y-1">
            <h2 id="habilidades-curso" className="text-sm font-semibold">
              Quantas marcações de cada habilidade
            </h2>
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {SKILL_IDS.map((skill) => (
                <li key={skill}>
                  {SKILLS[skill].title}: {course.bySkill[skill] ?? 0}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <Link href="/admin/mapa-de-habilidades" className="text-sm text-primary underline">
        Abrir o Mapa de habilidades
      </Link>
    </Card>
  )
}
