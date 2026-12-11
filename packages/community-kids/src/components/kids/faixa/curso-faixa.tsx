import { Check, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import type { StudyCourseDetailView } from '@/lib/types'
import { aulasDoCurso } from '../explorador/explorador-curso'
import { corDa } from '../faisca/faisca-parts'

/**
 * As aulas do curso da Faísca abaixo do herói (redesenho por faixa, 11/12/2026): um bloco de cor
 * por aula, com o número grande, o nome e "Agora" na de agora. A feita ganha o check; a que abre
 * depois da anterior fica apagada com o cadeado, como na trilha do curso.
 */
export function FaiscaAulasDoCurso({ course }: { course: StudyCourseDetailView }) {
  const aulas = aulasDoCurso(course)
  const root = `/cursos/${encodeURIComponent(course.slug)}`
  return (
    <section aria-labelledby="faisca-aulas" className="flex flex-col gap-5">
      <h2 id="faisca-aulas" className="sz-display text-4xl">
        As aulas
      </h2>
      <ol className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {aulas.map((aula, index) => {
          const conteudo = (
            <>
              <span className="flex items-center gap-3">
                <span
                  className="fx-peca size-16 rounded-[1.2rem] font-black text-3xl"
                  style={{ color: 'var(--fx-cor)' }}
                >
                  {aula.estado === 'feito' ? (
                    <Check className="size-9" strokeWidth={3} aria-hidden />
                  ) : aula.estado === 'trancada' ? (
                    <Lock className="size-8" aria-hidden />
                  ) : (
                    index + 1
                  )}
                </span>
                {aula.estado === 'agora' ? (
                  <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 font-black text-(--sz-ink) text-sm uppercase tracking-[0.06em]">
                    <Play className="size-4" fill="currentColor" aria-hidden />
                    Agora
                  </span>
                ) : aula.estado === 'feito' ? (
                  <span className="ml-auto rounded-full bg-white/25 px-4 py-1.5 font-black text-sm uppercase tracking-[0.06em]">
                    Feita
                  </span>
                ) : null}
              </span>
              <span className="sz-display text-3xl leading-tight [overflow-wrap:anywhere]">
                {aula.titulo}
              </span>
            </>
          )
          const estilo = corDa(
            aula.estado === 'feito' ? 'aprender' : aula.estado === 'agora' ? 'inicio' : 'criar',
          )
          return (
            <li key={aula.id} aria-current={aula.estado === 'agora' ? 'step' : undefined}>
              {aula.estado === 'trancada' ? (
                <div className="fx-bloco min-h-48 gap-4 p-6 opacity-60" style={estilo}>
                  {conteudo}
                  <span className="sr-only">Abre depois da aula anterior.</span>
                </div>
              ) : (
                <Link
                  href={`${root}/aulas/${encodeURIComponent(aula.id)}`}
                  prefetch={false}
                  className="fx-bloco min-h-48 gap-4 p-6"
                  style={estilo}
                >
                  {conteudo}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
