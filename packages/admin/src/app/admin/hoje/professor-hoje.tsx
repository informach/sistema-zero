'use client'

import {
  EDITORIAL_STAGE_LABELS,
  type EditorialItemView,
  type TeachingCourses,
} from '@sistemazero/core/editorial'
import type { LessonQuestionLesson } from '@sistemazero/core/lesson-questions'
import { Badge } from '@sistemazero/ui/badge'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { OwnWeekHours } from '@/components/admin/week-hours'
import { apiGet } from '@/lib/api'
import { myTeachingItems } from '@/lib/teaching'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function useLoad<T>(path: string): [Load<T>, () => void] {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<T>(path, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [path, tick])
  return [load, useCallback(() => setTick((value) => value + 1), [])]
}

/**
 * O Hoje da professora (melhoria do admin, Lote 16): as dúvidas abertas das aulas dos cursos
 * dela, o que espera por ela na Publicação (o que ela faz e o que ela revisa) e os cursos.
 */
export function ProfessorHoje({ firstName, userId }: { firstName: string; userId: string }) {
  const [lessons, retryLessons] = useLoad<{ lessons: LessonQuestionLesson[] }>(
    '/api/lesson-questions/lessons',
  )
  const [items, retryItems] = useLoad<{ items: EditorialItemView[] }>('/api/editorial/items')
  const [courses, retryCourses] = useLoad<TeachingCourses>('/api/teaching/courses')
  const open =
    lessons.state === 'ready' ? lessons.data.lessons.filter((lesson) => lesson.open > 0) : []
  const mine = items.state === 'ready' ? myTeachingItems(items.data.items, userId) : null

  return (
    <div className="space-y-8">
      <AdminHeader
        title={firstName ? `Olá, ${firstName}` : 'Olá'}
        description="As dúvidas das suas aulas, o que espera por você na Publicação e os seus cursos."
        community={false}
      />
      <OwnWeekHours />
      <section aria-labelledby="prof-duvidas" className="space-y-3">
        <h2 id="prof-duvidas" className="font-display text-xl font-bold">
          Dúvidas das suas aulas
        </h2>
        {lessons.state === 'loading' ? (
          <Spinner />
        ) : lessons.state === 'error' ? (
          <LoadError what="as dúvidas" onRetry={retryLessons} />
        ) : open.length === 0 ? (
          <EmptyState title="Nenhuma dúvida esperando nas suas aulas." zappy="celebrating" />
        ) : (
          <ul className="space-y-2">
            {open.map((lesson) => (
              <li key={lesson.lessonId}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{lesson.lessonTitle}</p>
                    <p className="text-sm text-muted-foreground">{lesson.courseTitle}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="warning">
                      {lesson.open === 1 ? '1 sem grupo' : `${lesson.open} sem grupo`}
                    </Badge>
                    <Link
                      className="text-sm font-bold text-primary"
                      href={`/admin/duvidas?aula=${lesson.lessonId}`}
                    >
                      Fazer a triagem
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="prof-publicacao" className="space-y-3">
        <h2 id="prof-publicacao" className="font-display text-xl font-bold">
          Na Publicação
        </h2>
        {items.state === 'loading' ? (
          <Spinner />
        ) : items.state === 'error' || !mine ? (
          <LoadError what="a Publicação" onRetry={retryItems} />
        ) : mine.length === 0 ? (
          <EmptyState title="Nada esperando por você na Publicação." zappy="celebrating" />
        ) : (
          <ul className="space-y-2">
            {mine.map(({ item, why }) => (
              <li key={item.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {EDITORIAL_STAGE_LABELS[item.stage]}. {why}
                      {item.dueOn
                        ? ` Prazo: ${item.dueOn.slice(8, 10)}/${item.dueOn.slice(5, 7)}.`
                        : ''}
                    </p>
                  </div>
                  <Link className="text-sm font-bold text-primary" href="/admin/publicacao">
                    Abrir
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="prof-cursos" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="prof-cursos" className="font-display text-xl font-bold">
            Seus cursos
          </h2>
          <Link href="/admin/meus-cursos" className="text-[15px] font-bold text-primary">
            Abrir Meus cursos
          </Link>
        </div>
        {courses.state === 'loading' ? (
          <Spinner />
        ) : courses.state === 'error' ? (
          <LoadError what="os seus cursos" onRetry={retryCourses} />
        ) : courses.data.courses.length === 0 ? (
          <EmptyState
            title="Você ainda não está em nenhum curso."
            description="A administração coloca você como autor ou revisor de um curso na Publicação."
          />
        ) : (
          <p className="text-[15px]">
            {courses.data.courses.map((course) => course.title).join(', ')}.
          </p>
        )}
      </section>
    </div>
  )
}
