import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { Check, Info } from 'lucide-react'
import { notFound } from 'next/navigation'
import { PageBand, PageBody } from '@/components/community/page'
import { ChildrenTrackCard } from '@/components/familia/learn/children-band-cards'
import { cn } from '@/lib/cn'
import { lockedCourseLink } from '@/lib/continuity'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { studyCatalogCourses, trackItemsNoun } from '@/lib/learn-shelves'
import { readFamilyChildren } from '@/server/family-children'
import { listMyCourses, listPublishedCatalogMetadataReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

const COVER_COLORS = ['#d97a00', '#1b5cf3', '#6b3fd1', '#0b7a3e', '#0e7c86'] as const

/** Quantos itens a sequência mostra antes do "E mais N cursos" (a prancha mostra cinco). */
const SHOWN = 5

type Action = 'Revisar' | 'Continuar' | 'Começar' | 'Ver na Biblioteca'

function itemLine(item: LearnerTrackItemView): { line: string; action: Action } {
  // A atividade mora na Biblioteca (o adulto a experimenta pelo contexto de um filho).
  if (item.kind === 'activity')
    return item.done
      ? { line: 'Atividade da Biblioteca · você já fez', action: 'Ver na Biblioteca' }
      : { line: 'Atividade da Biblioteca', action: 'Ver na Biblioteca' }
  const lessons = item.lessons ?? { done: 0, total: 0 }
  const aulas = lessons.total === 1 ? '1 aula' : `${lessons.total} aulas`
  if (item.done) return { line: `Curso · ${aulas} · você concluiu`, action: 'Revisar' }
  if (lessons.done > 0)
    return { line: `Curso · ${lessons.done} de ${lessons.total} aulas`, action: 'Continuar' }
  return { line: `Curso · ${aulas}`, action: 'Começar' }
}

/**
 * Uma trilha por dentro no Família (trilhas por faixa, U2: prancha Fam-Trilha): o nome e o
 * objetivo, "Cursos concluídos X de Y" com a barra, a sequência sugerida (feitos com o visto, o
 * próximo em destaque, o resto numerado; a ordem é sugestão, dá para começar por qualquer um) e, ao
 * lado, o caminho para Criar e o aviso de que o progresso de cada pessoa é só dela. A trilha é a da
 * leitura de trilhas do members (a faixa Realizador e as livres); fora dela, 404. O curso sem acesso
 * leva à página do pacote, como no resto do Aprender.
 */
export async function BandTrackPage({ trackId }: { trackId: string }) {
  // A prévia de conteúdo (equipe) mostra a coleção sem ler fato nenhum de quem aprende: nem a
  // trilha com o feito de cada item.
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.status === 200 && collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const [track, catalog, family] = await Promise.all([
    shell.members.bandTrackReadonly(trackId),
    listPublishedCatalogMetadataReadonly().catch(() => null),
    // Os filhos da família (só os nomes): "A trilha dos seus filhos" na mesma área.
    getSession().then((session) => readFamilyChildren(session, { photos: false })),
  ])
  if (track === 'not-found') notFound()
  if (track === null)
    return (
      <>
        <PageBand back={{ href: FAMILIA_ROUTES.aprender, label: 'Aprender' }} title="Trilha" />
        <PageBody>
          <p role="status" className="sz-card p-6 text-muted-foreground">
            Trilha indisponível agora. Tente novamente mais tarde.
          </p>
        </PageBody>
      </>
    )
  const access = new Map(
    studyCatalogCourses(catalog ?? [], requireStudyCourses(collection.body)).map((course) => [
      course.courseId,
      course,
    ]),
  )
  const currentIndex = track.items.findIndex((item) => !item.done)
  const shown = track.items.slice(0, Math.max(SHOWN, currentIndex + 1))
  const rest = track.items.slice(shown.length)
  const percent = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0
  const kinds = track.items.map((item) => item.kind)
  const noun = trackItemsNoun(kinds, 2)

  return (
    <>
      <PageBand
        back={{ href: FAMILIA_ROUTES.aprender, label: 'Aprender' }}
        title={track.name}
        lead={
          track.objective
            ? `${track.objective} Siga a sequência sugerida ou comece pelo curso que interessa.`
            : 'Siga a sequência sugerida ou comece pelo curso que interessa.'
        }
        actions={
          track.ageBand === 'realizador' ? (
            <span className="sz-chip">Faixa Realizador</span>
          ) : track.ageBand === null ? (
            <span className="sz-chip">Para todas as idades</span>
          ) : null
        }
      />
      <PageBody className="pt-7">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="sequencia" className="sz-card flex flex-col gap-5 p-6 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="sz-kicker">
                  {noun.charAt(0).toUpperCase() + noun.slice(1)} concluídos
                </span>
                <p className="mt-1 font-extrabold text-[1.15rem]">
                  {track.done} de {track.total}
                </p>
              </div>
              <div
                role="progressbar"
                aria-label={`${track.done} de ${track.total} concluídos`}
                aria-valuemin={0}
                aria-valuemax={Math.max(track.total, 1)}
                aria-valuenow={Math.min(track.done, Math.max(track.total, 1))}
                className="h-2.5 w-60 max-w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-(--pen-ok-texto)"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
            <h2 id="sequencia" className="sz-kicker">
              Sequência sugerida
            </h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {shown.map((item, index) => {
                const { line, action } = itemLine(item)
                const isCurrent = index === currentIndex
                const course = item.kind === 'course' ? access.get(item.id) : undefined
                const locked = item.kind === 'course' && course?.hasAccess !== true
                const href =
                  item.kind === 'activity'
                    ? FAMILIA_ROUTES.bibliotecas
                    : item.slug
                      ? locked
                        ? course
                          ? lockedCourseLink(course).href
                          : FAMILIA_ROUTES.aprender
                        : `/cursos/${encodeURIComponent(item.slug)}`
                      : null
                return (
                  <li
                    key={`${item.kind}:${item.id}`}
                    className="flex items-center gap-4 border-border border-t py-4"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full font-extrabold text-sm',
                        item.done
                          ? 'bg-(--pen-ok-texto) text-white'
                          : isCurrent
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {item.done ? <Check className="size-4" /> : index + 1}
                    </span>
                    {item.coverImageUrl ? (
                      <img
                        src={item.coverImageUrl}
                        alt=""
                        className="h-[4.75rem] w-[8.125rem] shrink-0 rounded-[0.9rem] object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-[4.75rem] w-[8.125rem] shrink-0 items-end rounded-[0.9rem] p-2.5 font-extrabold text-[0.8rem] text-white leading-tight"
                        style={{ backgroundColor: COVER_COLORS[index % COVER_COLORS.length] }}
                      >
                        {item.title}
                      </span>
                    )}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <strong className="font-extrabold">{item.title}</strong>
                      <span className="text-[0.9rem] text-muted-foreground">
                        {item.done ? <span className="sr-only">Feito. </span> : null}
                        {line}
                      </span>
                    </span>
                    {href ? (
                      <Link
                        href={href}
                        prefetch={false}
                        aria-label={`${locked ? 'Ver o acesso' : action}: ${item.title}`}
                        className={cn('shrink-0', isCurrent ? 'sz-btn' : 'sz-btn-outline')}
                      >
                        {locked ? 'Ver o acesso' : action}
                      </Link>
                    ) : null}
                  </li>
                )
              })}
            </ol>
            {rest.length > 0 ? (
              <p className="text-[0.9rem] text-muted-foreground">
                E mais {rest.length}{' '}
                {trackItemsNoun(
                  rest.map((item) => item.kind),
                  rest.length,
                )}
                , até {rest.at(-1)?.title}.
              </p>
            ) : null}
          </section>
          <div className="flex flex-col gap-5">
            <section aria-labelledby="para-criar" className="sz-card flex flex-col gap-3 p-6">
              <h2 id="para-criar" className="sz-h3">
                Para criar à vontade
              </h2>
              <p className="text-[0.9rem] text-muted-foreground">
                Pensa, Pinta, Molda e Estúdio ficam em Criar, com tudo o que você já fez.
              </p>
              <Link href={FAMILIA_ROUTES.criar} prefetch={false} className="sz-link font-bold">
                Ir para Criar
              </Link>
            </section>
            <ChildrenTrackCard
              family={family.map((child) => ({ id: child.id, name: child.name }))}
              areaSlug={track.areaSlug}
            />
            <p className="sz-soft flex items-start gap-3 px-5 py-4 font-bold text-[0.9rem]">
              <Info aria-hidden className="mt-0.5 size-[1.1rem] shrink-0" />
              Seu progresso é só seu. Fazer um curso que também está na trilha do seu filho não
              conta nada para ele.
            </p>
          </div>
        </div>
      </PageBody>
    </>
  )
}
