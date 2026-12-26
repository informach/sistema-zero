import type { ActivityAttemptCard, LearnerLibraryCard } from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { Sparkles } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { schoolActivityMeta, schoolActivityTitle } from '@/lib/school-tablet'

export const ACTIVITY_TABS = ['para-fazer', 'bibliotecas', 'continuar'] as const
export type ActivityTab = (typeof ACTIVITY_TABS)[number]

export function activityTabOf(raw: unknown): ActivityTab {
  return ACTIVITY_TABS.includes(raw as ActivityTab) ? (raw as ActivityTab) : 'para-fazer'
}

/**
 * As partes da tela. `null` = a parte não existe aqui (não aparece): no tablet da escola só há o
 * "Da escola"; em casa, o "Da escola" e o "De casa" dependem da frente Família (ver os limites do
 * lote K), e as bibliotecas e o "Continuar" são os da família.
 */
export interface ActivitiesSections {
  school: SchoolStudentActivityView[] | null
  /** A leitura do "Da escola" falhou (diz em texto, nunca vira lista vazia). */
  schoolFailed?: boolean
  /** "De casa" (sugestão dos responsáveis): da frente Família; enquanto não existir, `null`. */
  home: null
  libraries: LearnerLibraryCard[] | null
  /**
   * Mais bibliotecas do que o primeiro lote do Members (a página é de 20): o endereço da lista
   * inteira, que tem a própria paginação. Sem ele, a lista é completa.
   */
  librariesMoreHref?: string | null
  continuing: ActivityAttemptCard[] | null
}

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm'
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

function SchoolCard({
  activity,
  href,
  atHome,
}: {
  activity: SchoolStudentActivityView
  href: string
  atHome: boolean
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={`${CARD} border-(--band-menta) border-2 sm:flex-row sm:items-center sm:gap-5`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="font-bold text-lg">{schoolActivityTitle(activity.content)}</p>
        <p className="text-muted-foreground text-sm">{schoolActivityMeta(activity)}</p>
        <p className="text-sm">
          {atHome
            ? 'Continua daqui do mesmo ponto. A professora vê só este trabalho.'
            : 'A professora vê só este trabalho.'}
        </p>
        {activity.unreadMessages > 0 ? (
          <p className="font-bold text-sm">
            {activity.unreadMessages === 1
              ? '1 recado novo da professora'
              : `${activity.unreadMessages} recados novos da professora`}
          </p>
        ) : null}
      </div>
      <span className="kids-marca inline-flex min-h-12 items-center justify-center rounded-2xl px-5 font-bold">
        Continuar
      </span>
    </Link>
  )
}

/**
 * Lote K (K7): Atividades, com Para fazer, Minhas bibliotecas e Continuar, e o "Da escola"
 * separado. A mesma tela serve o tablet da escola (`/escola/atividades`, só o "Da escola") e a casa
 * (`/atividades`, as bibliotecas e o "Continuar" da família).
 */
export function ActivitiesView({
  sections,
  tab,
  basePath,
  schoolHref,
  institutionName = null,
  atHome,
}: {
  sections: ActivitiesSections
  tab: ActivityTab
  basePath: string
  schoolHref: (activityId: string) => string
  institutionName?: string | null
  atHome: boolean
}) {
  const continuing = (sections.continuing ?? []).filter((attempt) => OPEN.has(attempt.state))
  const toDo = sections.school?.length ?? 0
  const tabs: { key: ActivityTab; label: string }[] = [
    { key: 'para-fazer', label: toDo ? `Para fazer · ${toDo}` : 'Para fazer' },
    ...(sections.libraries ? [{ key: 'bibliotecas' as const, label: 'Minhas bibliotecas' }] : []),
    ...(sections.continuing ? [{ key: 'continuar' as const, label: 'Continuar' }] : []),
  ]
  const current = tabs.some((item) => item.key === tab) ? tab : 'para-fazer'
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">Atividades</h1>
        <p className="text-muted-foreground text-xl">
          {atHome
            ? 'O que pediram para você, as suas bibliotecas e o que ficou pela metade.'
            : 'O que a sua professora pediu para você.'}
        </p>
      </div>
      <nav aria-label="Atividades" className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={item.key === 'para-fazer' ? basePath : `${basePath}?parte=${item.key}`}
            prefetch={false}
            aria-current={current === item.key ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full border-2 px-4 font-bold',
              current === item.key ? 'kids-marca border-transparent' : 'border-border bg-card',
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {current === 'para-fazer' ? (
        <div className="flex flex-col gap-6">
          {sections.schoolFailed ? (
            <p role="status" className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
              As atividades da escola não carregaram agora.
            </p>
          ) : null}
          {sections.school?.length ? (
            <section aria-labelledby="k7-da-escola" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="k7-da-escola" className="sz-display text-2xl">
                  Da escola
                </h2>
                {institutionName ? (
                  <span className="rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
                    {institutionName}
                  </span>
                ) : null}
              </div>
              {sections.school.map((activity) => (
                <SchoolCard
                  key={activity.id}
                  activity={activity}
                  href={schoolHref(activity.id)}
                  atHome={atHome}
                />
              ))}
            </section>
          ) : null}
          {!sections.school?.length && !sections.schoolFailed ? (
            <div className={CARD}>
              <p className="font-bold text-lg">Nada para fazer agora</p>
              <p className="text-muted-foreground">
                {atHome
                  ? 'Quando a escola ou a sua família pedirem uma atividade, ela aparece aqui.'
                  : 'Quando a professora pedir uma atividade, ela aparece aqui.'}
              </p>
            </div>
          ) : null}
          {atHome ? (
            <div className={`${CARD} sm:flex-row sm:items-center`}>
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-(--band-ceu)"
              >
                <Sparkles className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">Cada coisa no seu lugar</p>
                <p className="text-muted-foreground text-sm">
                  O que é da escola volta para a escola. O que você cria por conta própria em casa é
                  só seu e da sua família.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      ) : current === 'bibliotecas' ? (
        <section aria-label="Minhas bibliotecas" className="flex flex-col gap-3">
          {sections.libraries?.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sections.libraries.map((library) => (
                <li key={library.libraryId}>
                  <Link
                    href={`/bibliotecas/${library.libraryId}`}
                    prefetch={false}
                    className={`${CARD} min-h-11`}
                  >
                    {library.label ? (
                      <span className="text-muted-foreground text-sm">{library.label}</span>
                    ) : null}
                    <span className="font-bold">{library.title}</span>
                    {library.description ? (
                      <span className="text-muted-foreground text-sm">{library.description}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className={CARD}>
              <p className="font-bold text-lg">Ainda não há biblioteca por aqui</p>
              <p className="text-muted-foreground">
                Quando a família tiver uma biblioteca de atividades, ela aparece nesta parte.
              </p>
            </div>
          )}
          {sections.libraries?.length && sections.librariesMoreHref ? (
            <Link
              href={sections.librariesMoreHref}
              prefetch={false}
              className="inline-flex min-h-11 w-fit items-center self-start font-extrabold text-primary hover:underline"
            >
              Ver todas as bibliotecas
            </Link>
          ) : null}
        </section>
      ) : (
        <section aria-label="Continuar" className="flex flex-col gap-3">
          {continuing.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {continuing.map((attempt) => (
                <li key={attempt.attemptId}>
                  <Link
                    href={`/bibliotecas/tentativa/${attempt.attemptId}`}
                    prefetch={false}
                    className={`${CARD} min-h-11`}
                  >
                    <span className="font-bold">{activityLearnerTitle(attempt.activityTitle)}</span>
                    <span className="text-muted-foreground text-sm">
                      {attempt.state === 'paused' ? 'Em pausa' : 'Em construção'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className={CARD}>
              <p className="font-bold text-lg">Nada pela metade</p>
              <p className="text-muted-foreground">
                Quando você começar uma atividade e parar no meio, ela aparece aqui.
              </p>
            </div>
          )}
        </section>
      )}
    </>
  )
}
