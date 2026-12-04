'use client'

import type { TeachingCourses } from '@sistemazero/core/editorial'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { apiGet } from '@/lib/api'
import { BOTH_COMMUNITIES_LABEL } from '@/lib/platform'
import { CourseHealthPanel } from '../membros/cursos/[courseId]/course-health-panel'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

const ROLE_TEXT = { autor: 'Autor', revisor: 'Revisor' } as const
const AUDIENCE_TEXT = { kids: 'Kids', adult: 'Família' } as const

/**
 * Meus cursos (melhoria do admin, Lote 16): os cursos em que a pessoa é autora ou revisora, com a
 * Saúde de cada um e o atalho para a Publicação e para as dúvidas. É a tela "Cursos e trilhas" do
 * professor; quem é da equipe também a abre para ver os cursos em que trabalha.
 */
export function MeusCursosClient() {
  const [load, setLoad] = useState<Load<TeachingCourses>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const reload = useCallback(() => setTick((value) => value + 1), [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<TeachingCourses>('/api/teaching/courses', { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Meus cursos"
        description="Os cursos em que você é autor ou revisor, com a saúde de cada um."
        community={BOTH_COMMUNITIES_LABEL}
      />
      {load.state === 'loading' ? (
        <Spinner />
      ) : load.state === 'error' ? (
        <LoadError what="os seus cursos" onRetry={reload} />
      ) : load.data.courses.length === 0 ? (
        <EmptyState
          title="Você ainda não está em nenhum curso."
          description="A administração coloca você como autor ou revisor de um curso na Publicação."
          zappy="happy"
        />
      ) : (
        <ul className="space-y-3">
          {load.data.courses.map((course) => (
            <li key={course.courseId}>
              <Card className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-display text-lg font-bold">{course.title}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">{AUDIENCE_TEXT[course.audience]}</Badge>
                      {course.roles.map((role) => (
                        <Badge key={role} variant="default">
                          {ROLE_TEXT[role]}
                        </Badge>
                      ))}
                      <Badge variant="muted">
                        {course.status === 'published' ? 'Publicado' : 'Em preparação'}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      className="inline-flex min-h-9 items-center text-sm font-bold text-primary"
                      href="/admin/publicacao"
                    >
                      Abrir a Publicação
                    </Link>
                    <Link
                      className="inline-flex min-h-9 items-center text-sm font-bold text-primary"
                      href="/admin/duvidas"
                    >
                      Abrir as dúvidas
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-expanded={open === course.courseId}
                      onClick={() => setOpen(open === course.courseId ? null : course.courseId)}
                    >
                      {open === course.courseId ? 'Fechar a saúde' : 'Ver a saúde'}
                    </Button>
                  </div>
                </div>
                {open === course.courseId ? <CourseHealthPanel courseId={course.courseId} /> : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
