'use client'

import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentDashboardRead } from '@sistemazero/member-shell/server/parent-dashboard'
import { levelInfo } from '@/lib/level-info'
import { SkillsMonthCard } from './child-skills'
import { GuardianGamesCard } from './guardian-games-card'
import { ConversationCard, CurriculumProgress } from './parent-progress-parts'
import { LevelChip, SECONDARY_ACTION } from './parent-ui'

/** Current read_progress result. A missing aggregate or refused source is never a zero report. */
export function GuardedChildProgress({
  name,
  read,
  aside,
  afterSkills,
}: {
  name: string
  read: ParentDashboardRead
  aside?: React.ReactNode
  afterSkills?: React.ReactNode
}) {
  if (read.kind !== 'ok') {
    const message =
      read.kind === 'forbidden' || read.kind === 'unauthorized'
        ? 'Seu vínculo atual não permite abrir este acompanhamento. Volte à Família para conferir suas permissões.'
        : read.kind === 'pending'
          ? 'O acompanhamento desta criança está em preparação. O histórico continua preservado.'
          : 'Não foi possível abrir o acompanhamento agora. Tente novamente.'
    return (
      <div className="space-y-4">
        <section className="kids-carta flex flex-col items-start gap-4 p-6">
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
        {afterSkills}
        {aside}
      </div>
    )
  }
  const view = read.value
  const level = levelInfo(view.journey.level)
  const next = view.journey.nextLevel ? levelInfo(view.journey.nextLevel) : null
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="kids-carta flex flex-col gap-4 p-6" aria-label="Esta semana">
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
        <section className="kids-carta flex flex-col gap-4 p-6" aria-label="Jornada do Criador">
          <h2 className="sz-display text-xl">Jornada do Criador</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-sm">Hoje:</span>
            <LevelChip label={level.label} color={level.colorVar} icon={level.icon} />
            {next ? (
              <>
                <span className="text-muted-foreground text-sm">Próxima conquista:</span>
                <LevelChip label={next.label} color={next.colorVar} icon={next.icon} />
              </>
            ) : null}
          </div>
          {view.journey.curriculum ? (
            <CurriculumProgress view={view.journey.curriculum} />
          ) : view.journey.mode === 'paused' ? (
            <p className="text-muted-foreground text-sm">
              A Jornada está pausada. As conquistas já registradas continuam preservadas.
            </p>
          ) : null}
        </section>
        {afterSkills}
        <ConversationCard />
        <GuardianGamesCard key={view.profileId} profileId={view.profileId} />
      </div>
      <aside className="space-y-4">
        <section className="kids-carta flex min-w-0 flex-col gap-3 p-6" aria-label="No total">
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
    <dl className="flex flex-col divide-y divide-(--linha-carta) text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-2">
          <dt className="min-w-0 text-muted-foreground">{label}</dt>
          <dd className="shrink-0 font-bold tabular-nums">{value.toLocaleString('pt-BR')}</dd>
        </div>
      ))}
    </dl>
  )
}
