import { ArrowLeft, Check, FileText, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { StudyCourseDetailView } from '@/lib/types'
import { aulasDoCurso } from '../explorador/explorador-curso'
import { cenaComposta } from '../faisca/cena-art'
import { Orientacao } from './arquiteto-home'
import { ArquitetoVistaAulas } from './arquiteto-vista-aulas'

/**
 * O Curso do Arquiteto (proposta visual de 11/12/2026, prancha P5): o herói com a posição na
 * trilha, o nome, a frase e o progresso; a orientação da faixa; as aulas em LISTA (com o Caminho a
 * um clique) e, ao lado, "Você vai entregar" (o texto do curso no Admin) e os materiais. A aula
 * trancada diz qual aula a abre.
 */
export function ArquitetoCurso({
  course,
  voltar,
  posicao,
  caminho,
  viewerId,
  initialView,
  readOnly,
}: {
  course: StudyCourseDetailView
  voltar: { href: string; label: string }
  /** "Curso 4 de 9" quando a criança veio de uma trilha. */
  posicao: string | null
  /** O caminho de sempre (`CourseTrail`), para a vista Caminho. */
  caminho: ReactNode
  viewerId: string
  initialView: 'path' | 'list' | undefined
  readOnly: boolean
}) {
  const aulas = aulasDoCurso(course)
  const feitas = course.progress.completedLessons
  const total = course.progress.totalLessons
  const raiz = `/cursos/${encodeURIComponent(course.slug)}/aulas/`
  const materiais = course.materialLessonIds ?? []
  const lista = (
    <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
      {aulas.map((aula, index) => {
        const anterior = index > 0 ? aulas[index - 1] : null
        const href = `${raiz}${encodeURIComponent(aula.id)}`
        const agora = aula.estado === 'agora'
        const corpo = (
          <>
            <span
              aria-hidden
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-full font-black',
                aula.estado === 'feito'
                  ? 'bg-[#2fbf71] text-white shadow-[0_3px_0_#0b7a54]'
                  : agora
                    ? 'bg-(--sz-action) text-white shadow-[0_3px_0_var(--sz-action-step)]'
                    : 'bg-(--card) text-(--sz-ink) shadow-[inset_0_0_0_2px_var(--pen-linha)]',
              )}
            >
              {aula.estado === 'feito' ? (
                <Check className="size-4" strokeWidth={3} />
              ) : aula.estado === 'trancada' ? (
                <Lock className="size-4" />
              ) : (
                index + 1
              )}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block font-extrabold">{aula.titulo}</b>
              <span className="font-bold text-(--sz-ink-muted) text-sm">
                {aula.estado === 'trancada' && anterior
                  ? `Abre quando você concluir "${anterior.titulo}"`
                  : aula.minutos
                    ? `${aula.minutos} min`
                    : aula.estado === 'feito'
                      ? 'Concluída'
                      : 'Aula'}
              </span>
            </span>
          </>
        )
        return (
          <li
            key={aula.id}
            aria-current={agora ? 'step' : undefined}
            className={cn(
              'flex items-center gap-3.5 rounded-[0.875rem] px-3 py-2.5',
              agora
                ? 'bg-(--sz-over-action) shadow-[inset_0_0_0_2px_var(--sz-action)]'
                : 'shadow-[0_1.5px_0_var(--pen-linha)]',
            )}
          >
            {aula.estado === 'trancada' ? (
              <span className="flex min-w-0 flex-1 items-center gap-3.5 opacity-80">{corpo}</span>
            ) : (
              <Link
                href={href}
                prefetch={false}
                className="flex min-w-0 flex-1 items-center gap-3.5"
              >
                {corpo}
              </Link>
            )}
            {agora ? (
              <Link
                href={href}
                prefetch={false}
                className="aq-botao aq-botao--verde min-h-11 px-4 text-base"
              >
                <Play className="size-4" fill="currentColor" aria-hidden />
                {feitas > 0 ? 'Continuar' : 'Começar'}
              </Link>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={voltar.href}
        prefetch={false}
        className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
      >
        <ArrowLeft className="size-5" aria-hidden />
        {voltar.label}
      </Link>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21.25rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="aq-carta flex flex-col-reverse overflow-hidden lg:flex-row">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-6">
              <span className="aq-rotulo text-(--sz-action)">{posicao ?? 'Curso'}</span>
              <h1 className="sz-display text-[2.125rem] leading-tight">{course.title}</h1>
              {course.subtitle ? (
                <p className="font-bold text-(--sz-ink-muted)">{course.subtitle}</p>
              ) : null}
              <div className="mt-1 flex items-center gap-3">
                <span className="aq-barra" aria-hidden>
                  <i style={{ width: `${Math.max(3, (feitas / Math.max(1, total)) * 100)}%` }} />
                </span>
                <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
                  {feitas} de {total} {total === 1 ? 'aula' : 'aulas'}
                </b>
              </div>
            </div>
            <div className="h-44 shrink-0 lg:h-auto lg:w-[21.25rem]">
              <img
                src={
                  course.coverImageUrl ??
                  cenaComposta({
                    fundo: 'floresta',
                    pecas: [
                      { id: 'gato', x: 470, y: 430, escala: 2.2 },
                      { id: 'estrela', x: 820, y: 330, escala: 1.5 },
                    ],
                  })
                }
                alt=""
                className="size-full object-cover object-[50%_70%]"
              />
            </div>
          </section>
          <Orientacao compacta />
          <ArquitetoVistaAulas
            viewerId={viewerId}
            initialView={initialView}
            readOnly={readOnly}
            lista={lista}
            caminho={caminho}
          />
        </div>
        {course.deliverable || materiais.length ? (
          <aside aria-label="Sobre o curso" className="flex flex-col gap-5">
            {course.deliverable ? (
              <section aria-labelledby="aq-entregar" className="aq-carta flex flex-col gap-2.5 p-5">
                <h2 id="aq-entregar" className="sz-display text-[1.3125rem]">
                  Você vai entregar
                </h2>
                <p className="font-bold text-[0.9375rem]">{course.deliverable}</p>
              </section>
            ) : null}
            {materiais.length ? (
              <section
                aria-labelledby="aq-materiais"
                className="aq-carta flex flex-col gap-2.5 p-5"
              >
                <h2 id="aq-materiais" className="sz-display text-[1.3125rem]">
                  Materiais
                </h2>
                {materiais.map((id) => {
                  const aula = aulas.find((item) => item.id === id)
                  return aula && aula.estado !== 'trancada' ? (
                    <Link
                      key={id}
                      href={`${raiz}${encodeURIComponent(id)}`}
                      prefetch={false}
                      className="aq-lin bg-(--chao-alt)"
                    >
                      <FileText className="size-5 shrink-0 text-[#c8246f]" aria-hidden />
                      <span className="min-w-0 flex-1 font-extrabold">{aula.titulo}</span>
                    </Link>
                  ) : null
                })}
              </section>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  )
}

/**
 * A aula trancada no Arquiteto (prancha P5b): diz qual aula abre esta e leva até ela. A frase é
 * descritiva (a anterior pode ter um bloco "em breve"; nunca "você precisa").
 */
export function ArquitetoAulaTrancada({
  courseHref,
  courseTitle,
  anterior,
}: {
  courseHref: string
  courseTitle: string
  anterior: { titulo: string; href: string } | null
}) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={courseHref}
        prefetch={false}
        className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
      >
        <ArrowLeft className="size-5" aria-hidden />
        {courseTitle}
      </Link>
      <section className="aq-carta mx-auto flex w-full max-w-[47.5rem] flex-col items-center gap-3 px-6 py-10 text-center">
        <span
          aria-hidden
          className="grid size-[5.25rem] place-items-center rounded-[1.375rem] bg-(--chao-alt) text-(--sz-ink-muted)"
        >
          <Lock className="size-9" strokeWidth={2.25} />
        </span>
        <h1 className="sz-display text-[1.875rem] leading-tight">
          Esta aula abre depois da anterior
        </h1>
        <p className="max-w-[38rem] font-bold text-(--sz-ink-muted)">
          {anterior
            ? `Ela continua o que você faz em "${anterior.titulo}". Termine aquela aula e esta abre sozinha.`
            : 'Ela continua o que você faz na aula anterior. Termine aquela aula e esta abre sozinha.'}
        </p>
        <Link href={anterior?.href ?? courseHref} prefetch={false} className="aq-botao mt-1">
          <ArrowLeft className="size-5" aria-hidden />
          {anterior ? 'Ir para a aula anterior' : 'Voltar ao curso'}
        </Link>
      </section>
    </div>
  )
}
