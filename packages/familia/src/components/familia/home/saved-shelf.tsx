'use client'

import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useState } from 'react'
import { Shelf, ShelfItem } from '@/components/familia/learn/shelf'
import { ShelfCourseCard } from '@/components/familia/learn/shelf-course-card'
import type { LearnCourse } from '@/lib/learn-shelves'

/**
 * "Minha lista" no Início (proposta Família 1.8): os cursos guardados, na ordem da lista. Tirar um
 * daqui tira da tela na hora (o botão volta atrás se o servidor recusar). Sem nada guardado, some.
 */
export function SavedShelf({ courses }: { courses: readonly LearnCourse[] }) {
  const [saved, setSaved] = useState(() => new Set(courses.map((course) => course.courseId)))
  const visible = courses.filter((course) => saved.has(course.courseId))
  if (!visible.length) return null
  return (
    <Shelf
      id="inicio-minha-lista"
      title="Minha lista"
      count={visible.length}
      action={
        <Link
          href="/aprender?aba=minha-lista"
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold text-(--link) no-underline hover:underline"
        >
          Ver tudo
        </Link>
      }
    >
      {visible.map((course) => (
        <ShelfItem key={course.courseSlug}>
          <ShelfCourseCard
            course={course}
            saved
            onSavedChange={(courseId, next) =>
              setSaved((current) => {
                const copy = new Set(current)
                if (next) copy.add(courseId)
                else copy.delete(courseId)
                return copy
              })
            }
          />
        </ShelfItem>
      ))}
    </Shelf>
  )
}
