import { BookOpen, CheckCircle2, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { Barra } from '@/components/familia/aprender/cursos/aprender-blocos'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { useActiveTrial } from '@/components/familia/home/trial-source'
import {
  andamentoDoCurso,
  aulasDoCurso,
  aulasRotulo,
  type CursoEmAndamento,
  linhaDaNota,
} from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { lockedCourseLink } from '@/lib/continuity'
import { entradaCurso } from '@/lib/entrada-curso'
import { cursoHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { LearnCourse } from '@/lib/learn-shelves'
import { fimDaSemana } from '@/lib/semana-em-familia'
import { SaveCourseButton } from './save-course-button'

export type Cartoes = {
  emAndamento: readonly CursoEmAndamento[]
  agora: Date
  salvos: ReadonlySet<string> | null
  onSavedChange: (id: string, next: boolean) => void
}

export function CursosEmCartoes({
  cursos,
  dados,
}: {
  cursos: readonly LearnCourse[]
  dados: Cartoes
}) {
  const trial = useActiveTrial()
  const { emAndamento, agora, salvos, onSavedChange } = dados
  return (
    <div className={cn('grid gap-5', cursos.length > 1 && 'lg:grid-cols-2')}>
      {cursos.map((curso) => {
        const item = emAndamento.find((e) => e.course.courseId === curso.courseId)
        const nota = item?.nota.state === 'ok' ? item.nota.value : null
        const entrada = entradaCurso(curso.courseSlug)
        const estado = andamentoDoCurso(curso)
        const fechado = estado.kind === 'travado'
        const fim = estado.kind === 'concluido'
        const continuar = estado.kind === 'andamento'
        const total = aulasDoCurso(curso)
        const imagem = entrada?.cover ?? curso.coverImageUrl
        const pessoa = entrada?.name ?? curso.presenterName
        const destino = cursoHref(curso.courseSlug)
        const proxima = item?.proxima
        const aula = continuar ? (proxima?.lessonId ?? curso.continueLessonId) : null
        const href = fechado ? lockedCourseLink(curso).href : cursoHref(curso.courseSlug, aula)
        const Icon = fechado ? Lock : fim ? CheckCircle2 : BookOpen
        const texto = fim
          ? 'Que ideia você já experimentou? Relembre uma aula para escolher o próximo passo.'
          : (entrada?.chamada ?? curso.subtitle)
        return (
          <article
            key={curso.courseId}
            aria-label={curso.title}
            className={cn(
              'sz-card sz-parte-aprender flex min-w-0 flex-col gap-4 p-5 max-md:p-4',
              cursos.length === 1 && 'md:flex-row md:items-center md:gap-6',
            )}
          >
            <div
              className={cn(
                'relative flex shrink-0 items-center justify-center rounded-2xl bg-(--parte-suave)',
                cursos.length === 1 && 'md:w-[32%]',
              )}
            >
              {imagem ? (
                <img
                  alt=""
                  src={imagem}
                  className="h-36 w-full rounded-2xl object-contain px-9 py-2 sm:h-40"
                />
              ) : (
                <BookOpen aria-hidden className="my-9 size-14 text-(--parte)" />
              )}
              {salvos ? (
                <div className="absolute top-2 right-2">
                  <SaveCourseButton
                    variant="capa"
                    courseSlug={curso.courseSlug}
                    courseTitle={curso.title}
                    saved={salvos.has(curso.courseId)}
                    onChange={(next) => onSavedChange(curso.courseId, next)}
                  />
                </div>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3 [overflow-wrap:anywhere]">
              <div
                className={cn(
                  'sz-kicker flex items-center gap-2',
                  fechado ? 'text-muted-foreground' : 'text-(--parte)',
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span>
                  {[
                    fechado
                      ? 'Conheça o curso'
                      : fim
                        ? 'Curso concluído'
                        : curso.compraAvulsa
                          ? 'Curso avulso'
                          : continuar
                            ? 'Em andamento'
                            : 'Seu curso',
                    pessoa,
                    total ? aulasRotulo(total) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <h3 className="sz-h2">{curso.title}</h3>
              {estado.kind === 'andamento' ? (
                <>
                  {proxima?.title ? (
                    <p>
                      <b>Aula {proxima.number}</b> · {proxima.title}
                    </p>
                  ) : null}
                  {nota ? (
                    <div className="sz-flat flex flex-col gap-1 p-3 text-[0.9rem]">
                      <b>{linhaDaNota(nota, agora)}</b>
                      <p>“{nota.text}”</p>
                    </div>
                  ) : null}
                  {item?.nota.state === 'falhou' ? (
                    <FalhaParcial parte="a sua anotação" compacta />
                  ) : null}
                  {estado.total > 0 ? (
                    <div className="flex flex-col gap-2 text-[0.85rem] text-muted-foreground">
                      <span>
                        {estado.feitas} de {aulasRotulo(estado.total)}{' '}
                        {estado.feitas === 1 ? 'concluída' : 'concluídas'}
                      </span>
                      <Barra percent={estado.percent} label={`Progresso em ${curso.title}`} />
                    </div>
                  ) : null}
                </>
              ) : texto ? (
                <p className="text-[0.94rem] text-muted-foreground">{texto}</p>
              ) : null}
              {!fechado &&
              trial &&
              curso.fimDoPacote &&
              Date.parse(curso.fimDoPacote) === Date.parse(trial.endsAt) ? (
                <p className="text-sm font-bold text-(--parte)">
                  Incluído nos 7 dias até {fimDaSemana(trial.endsAt)} (Brasília)
                </p>
              ) : null}
              {!fechado && curso.prazo ? (
                <p className="text-[0.85rem] text-muted-foreground">
                  Acesso até {curso.prazo} (horário de Brasília)
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <Link
                  href={href}
                  prefetch={false}
                  className={cn(fechado ? 'sz-btn-outline' : 'sz-btn', 'max-sm:w-full')}
                >
                  {continuar ? <Play aria-hidden className="size-4 fill-current" /> : null}
                  {fechado
                    ? 'Ver opções de acesso'
                    : fim
                      ? 'Rever o curso'
                      : continuar
                        ? proxima
                          ? `Continuar a aula ${proxima.number}`
                          : 'Continuar o curso'
                        : 'Começar o curso'}
                  <span className="sr-only"> · {curso.title}</span>
                </Link>
                {fim || aula ? (
                  <Link
                    href={fim ? FAMILIA_ROUTES.certificados : destino}
                    prefetch={false}
                    className="sz-btn-outline max-sm:w-full"
                  >
                    {fim ? 'Meus certificados' : 'Ver aulas'}
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
