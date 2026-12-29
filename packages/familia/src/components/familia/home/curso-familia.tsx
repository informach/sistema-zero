import { BookOpen, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { entradaCurso } from '@/lib/entrada-curso'
import { cursoHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { StudyCourseItem } from '@/lib/home-data'
import type { CapaDeCurso } from '@/lib/inicio'
import { concluido, prazoDoCurso } from '@/lib/inicio-adulto'
import { MarcadorDaCapa } from './marcador-da-capa'

export function Prazo({ item }: { item: StudyCourseItem }) {
  const prazo = prazoDoCurso(item)
  return prazo ? (
    <p className="text-muted-foreground text-xs">Acesso até {prazo} (horário de Brasília)</p>
  ) : null
}

/** A mesma arte da entrada do curso, com o acesso determinado pela lista da própria conta. */
export function CursoFamilia({
  capa,
  item,
  unico,
  sugestao = false,
}: {
  capa: CapaDeCurso
  item?: StudyCourseItem
  unico: boolean
  sugestao?: boolean
}) {
  const curso = entradaCurso(capa.courseSlug)
  const fim = item && concluido(item)
  const retomar = item && !fim && (item.continueLessonId || item.progress.completedLessons > 0)
  const href =
    retomar && item.continueLessonId ? cursoHref(capa.courseSlug, item.continueLessonId) : capa.href
  return (
    <article
      className={`sz-card sz-parte-aprender flex min-w-0 flex-col gap-4 p-5 max-md:p-4 ${unico ? 'lg:flex-row lg:items-center lg:gap-6' : ''}`}
    >
      {curso ? (
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-(--parte-suave) ${unico ? 'lg:w-[32%]' : ''}`}
        >
          <img src={curso.cover} alt="" className="h-36 w-full object-contain p-2 sm:h-40" />
          <div className="absolute top-2 right-2">
            <MarcadorDaCapa
              courseSlug={capa.courseSlug}
              courseTitle={capa.title}
              salvo={capa.salvo}
            />
          </div>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        <span className="sz-kicker flex items-center gap-2 text-(--parte)">
          {fim ? (
            <>
              <CheckCircle2 aria-hidden className="size-4 shrink-0" />
              Curso concluído
            </>
          ) : (
            <>
              <BookOpen aria-hidden className="size-4 shrink-0" />
              {curso ? `Curso com a ${curso.name}` : 'Seu curso'}
            </>
          )}
          {capa.aulas ? ` · ${capa.aulas} ${capa.aulas === 1 ? 'aula' : 'aulas'}` : null}
        </span>
        <h3 className="sz-h2 [overflow-wrap:anywhere]">{capa.title}</h3>
        {curso && !fim && !retomar ? (
          <p className="text-[0.9rem] text-muted-foreground">{curso.intro}</p>
        ) : null}
        {item ? <Prazo item={item} /> : null}
        <div className="mt-auto flex w-full flex-wrap gap-3 pt-2">
          <Link href={href} prefetch={false} className="sz-btn max-sm:w-full">
            {fim
              ? 'Rever o curso'
              : retomar
                ? 'Continuar o curso'
                : sugestao
                  ? 'Ver curso'
                  : 'Começar o curso'}
          </Link>
          {fim ? (
            <Link
              href={FAMILIA_ROUTES.certificados}
              prefetch={false}
              className="sz-btn-outline max-sm:w-full"
            >
              Meus certificados
            </Link>
          ) : null}
          {unico && !fim && !sugestao ? (
            <Link
              href={`${FAMILIA_ROUTES.aprender}#todos-os-cursos`}
              prefetch={false}
              className="sz-btn-quiet max-sm:w-full"
            >
              Conhecer outros cursos
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}
