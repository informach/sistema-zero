'use client'

import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentDashboardRead } from '@sistemazero/member-shell/server/parent-dashboard'
import { useBandNames } from '@/components/familia/band-names-provider'
import { childBandMissingLine } from '@/lib/child-band'
import { SkillsMonthCard } from './child-skills'
import { GuardianGamesCard } from './guardian-games-card'
import { GuardianInvestigationsCard } from './guardian-investigations-card'
import { GuardianLessonNotesCard } from './guardian-lesson-notes-card'
import { GuardianMuralPedidosCard } from './guardian-mural-pedidos-card'
import { ConversationCard } from './parent-progress-parts'
import { SECONDARY_ACTION } from './parent-ui'

/** Current read_progress result. A missing aggregate or refused source is never a zero report. */
export function GuardedChildProgress({
  name,
  read,
  aside,
  canEditDetails,
  decidePedidosDoMural = false,
}: {
  name: string
  read: ParentDashboardRead
  aside?: React.ReactNode
  /** Quem vê pode editar o perfil (a data de nascimento)? Só então a tela pede para informá-la. */
  canEditDetails: boolean
  /**
   * Quem vê decide o que a criança mostra no Mural (`manage_consents`)? Só então os pedidos do
   * Mural do Explorador aparecem para aprovar ou recusar.
   */
  decidePedidosDoMural?: boolean
}) {
  if (read.kind !== 'ok') {
    const message =
      read.kind === 'forbidden' || read.kind === 'unauthorized'
        ? 'Seu vínculo atual não permite abrir este acompanhamento. Volte à Família para conferir suas permissões.'
        : read.kind === 'pending'
          ? 'O acompanhamento está em preparação. Se há um perfil novo na família, abra o Kids com ele e tente de novo. O histórico continua preservado.'
          : 'Não foi possível abrir o acompanhamento agora. Tente novamente.'
    return (
      <div className="space-y-4">
        <section className="sz-card flex flex-col items-start gap-4 p-6">
          <p role="status" className="text-muted-foreground text-sm">
            {message}
          </p>
          {read.kind === 'unavailable' || read.kind === 'pending' ? (
            <button
              type="button"
              className={SECONDARY_ACTION}
              onClick={() => window.location.reload()}
            >
              Tentar de novo
            </button>
          ) : null}
        </section>
        {aside}
      </div>
    )
  }
  const view = read.value
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="sz-card flex flex-col gap-4 p-6" aria-label="Esta semana">
          <h2 className="sz-display text-xl">Esta semana</h2>
          <ReportCounts
            rows={[
              ['Aulas concluídas', view.week.lessonsCompleted],
              ['Quizzes aprovados', view.week.quizzesPassed],
              ['Entregas enviadas', view.week.submissionsSubmitted],
              ['XP recebido', view.week.xpEarned],
              ['Medalhas novas', view.week.badgesUnlocked],
            ]}
          />
          {view.learningTopics.length ? (
            <div className="rounded-2xl bg-background p-4 text-sm">
              <h3 className="font-extrabold">O que explorou nas aulas</h3>
              <ul className="mt-3 flex flex-col gap-3">
                {view.learningTopics.map((lesson) => (
                  <li key={lesson.lessonId}>
                    <strong>{lesson.lessonTitle}</strong>
                    <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                      {[...new Set(lesson.topics)].map((topic) => (
                        <li key={topic}>{topic}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {view.limits.topics ? (
            <p className="text-muted-foreground text-xs">
              Esta lista mostra um recorte das aulas exploradas na semana.
            </p>
          ) : null}
        </section>
        <SkillsMonthCard child={{ profileId: view.profileId, name, skills: view.skills }} />
        {view.limits.skills ? (
          <p className="text-muted-foreground text-xs">
            O mapa de habilidades mostra um recorte dos registros de prática disponíveis.
          </p>
        ) : null}
        <ChildTracks name={name} view={view} canEditDetails={canEditDetails} />
        <ConversationCard />
        {/* Os pedidos do Mural do Explorador: o que espera a decisão do responsável. */}
        {decidePedidosDoMural ? (
          <GuardianMuralPedidosCard key={`mural:${view.profileId}`} profileId={view.profileId} />
        ) : null}
        <GuardianGamesCard key={view.profileId} profileId={view.profileId} />
        <GuardianLessonNotesCard key={`notas:${view.profileId}`} profileId={view.profileId} />
        <GuardianInvestigationsCard key={`testes:${view.profileId}`} profileId={view.profileId} />
      </div>
      <aside className="space-y-4">
        <section className="sz-card flex min-w-0 flex-col gap-3 p-6" aria-label="No total">
          <h2 className="sz-display text-xl">No total</h2>
          <RecordedGamification view={view} />
          <ReportCounts
            rows={[
              ['Medalhas', view.counts.badges],
              ['Cursos concluídos', view.counts.coursesCompleted],
              ['Cursos em andamento', view.counts.coursesInProgress],
              ['Entregas', view.counts.submissions],
            ]}
          />
        </section>
        <p className="text-sm text-muted-foreground">
          Ferramentas, ranking e publicações pendentes não foram consultados neste resumo.
        </p>
        {aside}
      </aside>
    </div>
  )
}

function RecordedGamification({ view }: { view: ParentDashboard }) {
  if (view.gamification.state === 'not_recorded')
    return (
      <p className="text-muted-foreground text-sm">
        XP e dias seguidos ainda não têm registro neste perfil.
      </p>
    )
  return (
    <ReportCounts
      rows={[
        ['XP', view.gamification.xp],
        ['Dias seguidos', view.gamification.streak.current],
        ['Recorde de dias seguidos', view.gamification.streak.best],
      ]}
    />
  )
}

function ReportCounts({ rows }: { rows: readonly (readonly [string, number])[] }) {
  return (
    <dl className="flex flex-col divide-y divide-(--border) text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-2">
          <dt className="min-w-0 text-muted-foreground">{label}</dt>
          <dd className="shrink-0 font-bold tabular-nums">{value.toLocaleString('pt-BR')}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * As trilhas do filho (trilhas por faixa, U2: prancha Fam-Progresso): cada trilha da faixa com a
 * barra e o próximo item, e a trilha desafio, que é opcional ("fica para quando ele quiser ir além").
 */
function ChildTracks({
  name,
  view,
  canEditDetails,
}: {
  name: string
  view: ParentDashboard
  canEditDetails: boolean
}) {
  const names = useBandNames()
  const tracks = view.tracks
  if (tracks.state === 'unavailable' || view.band.band === null)
    return (
      <section className="sz-card flex flex-col gap-3 p-6" aria-label={`Trilhas de ${name}`}>
        <h2 className="sz-display text-xl">Trilhas de {name}</h2>
        <p className="text-muted-foreground text-sm">
          {tracks.state === 'unavailable'
            ? `Não deu para ler as trilhas de ${name} agora. O resto do acompanhamento está aqui; as trilhas voltam quando você abrir de novo.`
            : childBandMissingLine(name, view.band, { canEditDetails })}
        </p>
      </section>
    )
  return (
    <section className="sz-card flex flex-col gap-2 p-6" aria-label={`Trilhas de ${name}`}>
      <h2 className="sz-display text-xl">Trilhas de {name}</h2>
      {tracks.items.length === 0 && !tracks.challenges ? (
        <p className="text-muted-foreground text-sm">
          A faixa {names.label(view.band.band)} ainda não tem trilha publicada.
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-col p-0">
        {tracks.items.map((track) => {
          const percent = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0
          return (
            <li
              key={track.id}
              className="flex flex-wrap items-center justify-between gap-4 border-(--border) border-t py-4 first:border-t-0"
            >
              <span className="flex min-w-0 flex-col">
                <strong className="font-extrabold">{track.name}</strong>
                <span className="text-muted-foreground text-sm">
                  {track.done} de {track.total}
                  {track.next ? ` · agora: ${track.next}` : ' · completa'}
                </span>
              </span>
              <span
                role="progressbar"
                aria-label={`${track.name}: ${track.done} de ${track.total}`}
                aria-valuemin={0}
                aria-valuemax={Math.max(track.total, 1)}
                aria-valuenow={Math.min(track.done, Math.max(track.total, 1))}
                className="h-2.5 w-40 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-(--pen-ok-texto)"
                  style={{ width: `${percent}%` }}
                />
              </span>
            </li>
          )
        })}
        {tracks.challenges ? (
          <li className="flex flex-wrap items-center justify-between gap-4 border-(--border) border-t py-4">
            <span className="flex min-w-0 flex-col">
              <strong className="font-extrabold">
                Desafio · faixa {names.label(tracks.challenges.band)}
              </strong>
              <span className="text-muted-foreground text-sm">
                {tracks.challenges.done > 0
                  ? `${tracks.challenges.done} de ${tracks.challenges.total} feitos.`
                  : 'Ainda não começou.'}{' '}
                Desafio é opcional: fica para quando {name} quiser ir além.
              </span>
            </span>
            <span className="rounded-full bg-(--sz-kids-amarelo,#ffc02e) px-3 py-1 font-extrabold text-[#0f1a33] text-xs">
              Desafio
            </span>
          </li>
        ) : null}
      </ul>
    </section>
  )
}
