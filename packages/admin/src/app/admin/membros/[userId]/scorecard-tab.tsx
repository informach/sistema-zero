'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView } from '@sistemazero/core/band-authoring'
import { BADGE_INFO } from '@sistemazero/member-shell/lib/badge-info'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { useEffect, useState } from 'react'
import { type ApiError, apiGet } from '@/lib/api'
import { divisionLabel, monthLabel, type ScorecardView } from '@/lib/band-scoreboard'
import { bandName } from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'

const TAG = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold'
const LABEL = 'text-muted-foreground text-xs font-bold uppercase tracking-[0.12em]'

type Load =
  | { state: 'loading' }
  | { state: 'ready'; data: ScorecardView }
  | { state: 'error'; message: string }

/** O título da conquista como a criança vê (o catálogo de apresentação do member-shell). */
function badgeTitle(slug: string): string {
  return (BADGE_INFO as Record<string, { title: string } | undefined>)[slug]?.title ?? slug
}

function plural(n: number, one: string, many: string) {
  return `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`
}

/**
 * De onde vem a escolha do ranking: a família ou o padrão pela IDADE (desligado na Faísca e sem data
 * de nascimento; a faixa da turma não liga, decisão de 07/12/2026). A faixa da idade não vem: o
 * members manda só ligado ou desligado.
 */
function rankingLine(view: ScorecardView): string {
  const { ranking } = view
  if (!ranking.bandKnown)
    return 'Não deu para ler a faixa agora; o ranking aparece quando ela voltar.'
  if (ranking.choice === true) return 'Ranking ligado pela família'
  if (ranking.choice === false) return 'Ranking desligado pela família'
  return ranking.bandDefault
    ? 'Ranking ligado pelo padrão da idade'
    : 'Ranking desligado pelo padrão da idade (Faísca ou sem data de nascimento)'
}

function leagueTag(view: ScorecardView): { text: string; tone: 'on' | 'off' } {
  const { league } = view
  if (league.state === 'member')
    return { text: `${divisionLabel(league.division)} · ${league.position}º`, tone: 'on' }
  if (league.state === 'outside_ranking') return { text: 'Fora da liga', tone: 'off' }
  if (league.state === 'not_eligible')
    return { text: 'Fora da liga (conta sem acesso)', tone: 'off' }
  return { text: 'Ainda não entrou nesta semana', tone: 'off' }
}

/**
 * A ficha da criança, aba "Trilhas e conquistas" (trilhas por faixa, U4, prancha GA-Ficha): XP,
 * moedas, sequência, liga e a escolha do ranking, as trilhas como a criança vê e as conquistas. Só
 * leitura: a equipe não concede nada por aqui.
 */
export function ScorecardTab({ profileId }: { profileId: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [bands, setBands] = useState<AgeBandSettingsView[] | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<ScorecardView>(`/api/members/${encodeURIComponent(profileId)}/scorecard`, {
      signal: controller.signal,
    })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch((error) => {
        if (!controller.signal.aborted)
          setLoad({
            state: 'error',
            message: (error as ApiError).message ?? 'Não conseguimos carregar a ficha.',
          })
      })
    return () => controller.abort()
  }, [profileId])

  // Os nomes das faixas como a autoria editou (sem eles, os nomes padrão).
  useEffect(() => {
    const controller = new AbortController()
    apiGet<{ bands: AgeBandSettingsView[] }>('/api/members/faixas', { signal: controller.signal })
      .then((catalog) => setBands(catalog.bands))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  if (load.state === 'loading')
    return (
      <Card className="py-10 text-center text-muted-foreground">
        <Spinner className="mx-auto" />
      </Card>
    )
  if (load.state === 'error')
    return <Card className="py-8 text-center text-destructive text-sm">{load.message}</Card>

  const view = load.data
  const name = (band: AgeBand) => bandName(bands, band)
  const band = view.ageBand.band ? name(view.ageBand.band) : null
  const month = monthLabel(view.xp.monthKey)?.toLowerCase() ?? 'este mês'
  const league = leagueTag(view)
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">
        {band
          ? `Faixa ${band}${view.ageBand.source === 'class' || view.ageBand.source === 'class-floor' ? ', pela turma da escola' : ''}.`
          : view.ageBand.stale
            ? 'Não deu para ler a faixa agora.'
            : 'Sem faixa: falta a data de nascimento. A criança vê só as trilhas livres.'}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="space-y-2 p-5">
          <div className={LABEL}>XP</div>
          <div className="font-display text-[28px] font-bold tabular-nums leading-tight">
            {view.xp.total.toLocaleString('pt-BR')}
          </div>
          <div className="text-muted-foreground text-xs">
            {view.xp.month.toLocaleString('pt-BR')} em {month}
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <div className={LABEL}>Moedas Zappy</div>
          <div className="font-display text-[28px] font-bold tabular-nums leading-tight">
            {view.coins.balance.toLocaleString('pt-BR')}
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <div className={LABEL}>Sequência de dias</div>
          <div className="font-display text-[28px] font-bold tabular-nums leading-tight">
            {view.streak.current.toLocaleString('pt-BR')}
          </div>
          <div className="text-muted-foreground text-xs">
            recorde {view.streak.best.toLocaleString('pt-BR')} ·{' '}
            {plural(view.streak.freezesAvailable, 'protetor', 'protetores')}
            {view.streak.onVacation ? ' · de férias' : ''}
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <div className={LABEL}>Liga</div>
          <span
            className={cn(
              TAG,
              league.tone === 'on'
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {league.text}
          </span>
          <div className="text-muted-foreground text-xs">{rankingLine(view)}</div>
          {view.ranking.shown && view.ranking.position !== null ? (
            <div className="text-muted-foreground text-xs">
              {view.ranking.position}º no ranking de {month} da faixa
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="space-y-3 p-5">
          <h3 className="font-display font-bold text-xl">Trilhas</h3>
          {view.tracks.state === 'unavailable' ? (
            <p className="text-muted-foreground text-sm">
              Não deu para ler as trilhas agora. Tente de novo em instantes.
            </p>
          ) : view.tracks.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhuma trilha no ar para esta criança ainda.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {view.tracks.items.map((track) => {
                const complete = track.total > 0 && track.done >= track.total
                const title =
                  track.section === 'challenge'
                    ? `Desafio · ${track.name}${track.ageBand ? ` (da faixa ${name(track.ageBand)})` : ''}`
                    : `${track.name} · ${track.ageBand ? name(track.ageBand) : 'livre'}`
                return (
                  <li
                    key={`${track.section}:${track.id}`}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span>{title}</span>
                    <span
                      className={cn(
                        'shrink-0 font-bold tabular-nums',
                        complete && 'text-success-foreground',
                      )}
                    >
                      {complete ? 'completa' : `${track.done} de ${track.total}`}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display font-bold text-xl">Conquistas</h3>
            <span className="font-bold text-sm tabular-nums">
              {view.badges.unlocked} de {view.badges.total}
            </span>
          </div>
          {view.badges.recent.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhuma conquista ainda.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {view.badges.recent.map((badge, index) => (
                <span
                  key={badge.slug}
                  title={new Date(badge.unlockedAt).toLocaleDateString('pt-BR')}
                  className={cn(
                    TAG,
                    index === 0
                      ? 'bg-amber-200 text-amber-950 dark:bg-amber-900/60 dark:text-amber-100'
                      : 'bg-success/15 text-success-foreground',
                  )}
                >
                  {badgeTitle(badge.slug)}
                </span>
              ))}
            </div>
          )}
          <p className="text-muted-foreground text-xs">
            Só leitura. A equipe não concede XP, moedas nem conquistas por aqui.
          </p>
        </Card>
      </div>
    </div>
  )
}
