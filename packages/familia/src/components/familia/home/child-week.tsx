'use client'

import { isParentDailyLimit, type ParentControls } from '@sistemazero/core/parent-controls'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  type ChildrenStats,
  statsFor,
  useChildrenStats,
} from '@/app/(app)/minha-familia/_components/use-children-stats'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import { childWeekLine, practicedThisWeek, todayUsage } from '@/lib/child-week'

export interface ChildWeekProfile {
  id: string
  name: string
  photoUrl: string | null
}

/**
 * "A semana do filho" no Início (proposta Família 1.8): um cartão por criança da família, com o que
 * ela fez na semana, as habilidades praticadas (cada uma abre o que conta como registro dela), os
 * cursos em andamento e o tempo de hoje, e o "Abrir o Kids de <nome>" (a entrega do aparelho, 1.7).
 * Cada leitura falha sozinha: some só o pedaço dela. O registro mostra o que a criança fez, e não
 * mede o quanto ela sabe.
 */
export function ChildWeekSection({ profiles }: { profiles: readonly ChildWeekProfile[] }) {
  const stats = useChildrenStats(profiles.length > 0)
  if (!profiles.length) return null
  return (
    <section aria-labelledby="semana-dos-filhos" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="semana-dos-filhos" className="sz-h2">
          {profiles.length === 1 ? 'Seu filho esta semana' : 'Seus filhos esta semana'}
        </h2>
        <Link
          href="/minha-familia"
          prefetch={false}
          className="sz-link inline-flex min-h-[2.4rem] items-center"
        >
          Ir para Minha família
        </Link>
      </div>
      <div className={profiles.length > 1 ? 'grid items-start gap-5 xl:grid-cols-2' : 'grid'}>
        {profiles.map((profile) => (
          <ChildWeekCard key={profile.id} profile={profile} stats={stats} />
        ))}
      </div>
    </section>
  )
}

type Read<T> = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; value: T }

function useChildToday(profileId: string) {
  const [usage, setUsage] = useState<Read<ChildUsageView>>({ state: 'loading' })
  const [limit, setLimit] = useState<Read<number | null>>({ state: 'loading' })
  useEffect(() => {
    let alive = true
    setUsage({ state: 'loading' })
    setLimit({ state: 'loading' })
    const id = encodeURIComponent(profileId)
    fetch(`/api/familia/children/${id}/usage`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`tempo ${res.status}`)
        const body = (await res.json()) as { usage?: ChildUsageView }
        if (alive)
          setUsage(body.usage ? { state: 'ready', value: body.usage } : { state: 'failed' })
      })
      .catch(() => alive && setUsage({ state: 'failed' }))
    fetch(`/api/familia/children/${id}/controls`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`limites ${res.status}`)
        const body = (await res.json()) as { controls?: ParentControls }
        const minutes = body.controls?.dailyLimitMinutes
        if (alive)
          setLimit(
            isParentDailyLimit(minutes) ? { state: 'ready', value: minutes } : { state: 'failed' },
          )
      })
      .catch(() => alive && setLimit({ state: 'failed' }))
    return () => {
      alive = false
    }
  }, [profileId])
  return {
    usage: usage.state === 'ready' ? usage.value : null,
    limit,
    loading: usage.state === 'loading',
  }
}

function ChildWeekCard({ profile, stats }: { profile: ChildWeekProfile; stats: ChildrenStats }) {
  const dashboard = statsFor(stats, profile.id)
  const { usage, limit, loading } = useChildToday(profile.id)
  const line = childWeekLine(dashboard, usage)
  const practiced = practicedThisWeek(dashboard)
  const today = todayUsage(usage, limit.state === 'ready' ? limit.value : null)
  const inProgress = dashboard?.counts.coursesInProgress ?? 0
  const titleId = `semana-${profile.id}`
  return (
    <section
      aria-labelledby={titleId}
      className="sz-card @container flex flex-col gap-5 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
          <UserAvatar firstName={profile.name} avatarUrl={profile.photoUrl} size="lg" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 id={titleId} className="sz-h3">
              A semana de {profile.name}
            </h2>
            <p className="text-muted-foreground">
              {line ??
                (stats.state === 'loading' || loading
                  ? 'Lendo a semana…'
                  : dashboard && usage
                    ? `${profile.name} ainda não praticou nesta semana.`
                    : 'Semana indisponível agora.')}
            </p>
          </div>
        </div>
        <KidsHandoffButton
          profileId={profile.id}
          childName={profile.name}
          className="sz-btn min-h-12 gap-2 px-5"
        />
      </div>
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sz-soft flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
          <span className="sz-kicker">Praticou esta semana</span>
          {practiced.length ? (
            <ul className="flex flex-col gap-2">
              {practiced.map((item) => (
                <li key={item.skill}>
                  <details className="group">
                    <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-[1.25rem] py-1.5 bg-(--sucesso-tint) px-3.5 font-bold text-(--pen-ok-texto) [&::-webkit-details-marker]:hidden">
                      <Check className="size-4 shrink-0" aria-hidden />
                      <span>
                        {item.title} <span className="font-normal">· {item.times}</span>
                      </span>
                      <ChevronRight
                        className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
                        aria-hidden
                      />
                    </summary>
                    <p className="mt-2 pl-1 text-[0.9rem] text-muted-foreground">
                      Conta como registro: {item.records}{' '}
                      <Link
                        href={childHref(profile.id, 'progresso')}
                        prefetch={false}
                        className="font-bold text-(--link)"
                      >
                        Ver no progresso
                      </Link>
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9rem] text-muted-foreground">
              {stats.state === 'loading'
                ? 'Lendo…'
                : dashboard
                  ? 'Nenhuma habilidade marcada nesta semana.'
                  : 'Habilidades indisponíveis agora.'}
            </p>
          )}
          <p className="text-[0.85rem] text-muted-foreground">
            Mostra o que {profile.name} fez, e não mede o quanto sabe.
          </p>
        </div>
        <div className="sz-soft flex flex-col gap-2 rounded-2xl p-4 sm:p-5">
          <span className="sz-kicker">Em andamento</span>
          {dashboard ? (
            <strong className="sz-h4">
              {inProgress === 0
                ? 'Nenhum curso começado'
                : inProgress === 1
                  ? '1 curso em andamento'
                  : `${inProgress} cursos em andamento`}
            </strong>
          ) : (
            <span className="text-muted-foreground">
              {stats.state === 'loading' ? 'Lendo…' : 'Sem leitura agora.'}
            </span>
          )}
          <Link
            href={childHref(profile.id, 'progresso')}
            prefetch={false}
            className="mt-auto inline-flex min-h-10 items-center gap-1 font-bold text-(--link)"
          >
            Ver o progresso
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="sz-soft flex flex-col gap-2 rounded-2xl p-4 sm:p-5">
          <span className="sz-kicker">Tempo hoje</span>
          {today ? (
            <>
              <p className="flex items-baseline gap-1.5">
                <strong className="font-(family-name:--font-display) text-[1.6rem] leading-none">
                  {today.used}
                </strong>
                {today.limit ? (
                  <span className="font-bold text-muted-foreground">de {today.limit}</span>
                ) : null}
              </p>
              {today.fraction !== null ? (
                <div
                  role="progressbar"
                  aria-label={`Tempo de hoje de ${profile.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(today.fraction * 100)}
                  className="h-2.5 overflow-hidden rounded-full bg-card"
                >
                  <span
                    className="block h-full rounded-full bg-(--pen-sucesso)"
                    style={{ width: `${Math.round(today.fraction * 100)}%` }}
                  />
                </div>
              ) : (
                <span className="text-[0.85rem] text-muted-foreground">
                  {limit.state === 'ready'
                    ? 'Sem limite por dia.'
                    : limit.state === 'loading'
                      ? 'Lendo limite…'
                      : 'Limite indisponível agora.'}
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">
              {loading ? 'Lendo…' : 'Sem leitura agora.'}
            </span>
          )}
          <Link
            href={childHref(profile.id, 'limites')}
            prefetch={false}
            className="mt-auto inline-flex min-h-10 items-center gap-1 font-bold text-(--link)"
          >
            Ajustar limites
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
      {dashboard?.skills.highlight ? (
        <div className="flex flex-col gap-1 rounded-[0.75rem] bg-(--acao-tint) px-4 py-3">
          <span className="font-bold text-(--acao-texto) text-xs uppercase tracking-[0.1em]">
            Para conversar hoje
          </span>
          <span>
            Pergunte como foi a aula “{dashboard.skills.highlight.lessonTitle}”: o que{' '}
            {profile.name} testou e o que mudaria na próxima vez.
          </span>
        </div>
      ) : null}
    </section>
  )
}
