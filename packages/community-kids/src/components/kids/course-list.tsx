import Link from 'next/link'
import type { CourseDetailView } from '@/lib/types'
import { buildTrail } from './trail-layout'

/** Mesmos nós e travas do mapa; a visualização não recalcula conclusão. */
export function CourseList({ course }: { course: CourseDetailView }) {
  const units = buildTrail(course)
  if (!units.length)
    return (
      <p>As aulas estão sendo preparadas. Você pode voltar a Aprender e escolher outra proposta.</p>
    )
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {units.map((unit) => (
        <section key={unit.module.id} className="kids-carta p-5 md:p-7">
          <h2 className="sz-display text-2xl">{unit.module.title}</h2>
          <ol className="mt-4 divide-y">
            {unit.nodes.map((node) => (
              <li
                key={node.lesson.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <h3 className="font-bold text-lg">{node.lesson.title}</h3>
                  <p className="text-muted-foreground">
                    {node.state === 'done'
                      ? 'Concluída'
                      : node.state === 'locked'
                        ? 'Abre quando a aula anterior for concluída'
                        : node.state === 'current'
                          ? 'Próxima aula disponível'
                          : 'Disponível'}
                    {node.lesson.estimatedMinutes ? ` · ${node.lesson.estimatedMinutes} min` : ''}
                  </p>
                </div>
                {node.state !== 'locked' ? (
                  <Link
                    href={`/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(node.lesson.id)}`}
                    prefetch={false}
                    className="sz-btn-gradient inline-flex min-h-11 items-center px-5"
                    aria-label={`${node.state === 'done' ? 'Rever' : 'Abrir'}: ${node.lesson.title}`}
                  >
                    {node.state === 'done' ? 'Rever' : 'Abrir'}
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
          {/* Marco B (B4): sem baú na página do curso; ele abre pela trilha. */}
        </section>
      ))}
    </div>
  )
}
