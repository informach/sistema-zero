import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { areaColor } from '@/components/kids/band-tracks/track-parts'
import { cn } from '@/lib/cn'
import type { GamificationMeView } from '@/lib/types'
import { badgeInfo, isStreakBadge } from './badges'

const UNLOCK_DATE = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

/** As cores dos círculos das medalhas ganhas (as da prancha), na ordem. */
const MEDAL_COLORS = ['#c98c00', '#1b5cf3', '#c0392b', '#6b3fd1', '#0b7a3e', '#0e7c86'] as const

/** As próximas medalhas, apagadas, depois das ganhas (a prancha mostra duas). */
const NEXT_MEDALS = 2

/** As iniciais do selo ("Criação de Jogos" → "CJ"), sem as palavras pequenas. */
function initials(name: string): string {
  const area = name.split('·')[0] ?? name
  return area
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * "Minhas conquistas" do perfil (prancha GK-Perfil da proposta de gamificação de 06/12/2026):
 * - os SELOS DE TRILHA: cada trilha que a criança completou (o selo que a trilha completa dá), na
 *   cor da área;
 * - as MEDALHAS: as ganhas, cada uma num círculo colorido com o ícone, e as próximas apagadas.
 *   Slug desconhecido (servidor mais novo) é ignorado; com a sequência escondida pelos pais, as
 *   medalhas de dias seguidos também saem.
 */
export function BadgeShowcase({
  gamification,
  completedTracks,
}: {
  gamification: GamificationMeView
  completedTracks: readonly LearnerTrackView[]
}) {
  const showStreak = parentShowsStreak(gamification)
  const badges = gamification.badges
    .filter((b) => showStreak || !isStreakBadge(b.slug))
    .map((b) => ({ ...b, info: badgeInfo(b.slug) }))
    .filter((b): b is typeof b & { info: NonNullable<ReturnType<typeof badgeInfo>> } =>
      Boolean(b.info),
    )
  const unlocked = badges
    .filter((b) => b.unlockedAt !== null)
    .sort((a, b) => (a.unlockedAt ?? '').localeCompare(b.unlockedAt ?? ''))
  const next = badges.filter((b) => b.unlockedAt === null).slice(0, NEXT_MEDALS)

  return (
    <section aria-labelledby="minhas-conquistas" className="rounded-[1.75rem] bg-card p-5 md:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="minhas-conquistas" className="sz-display text-xl md:text-[1.375rem]">
          Minhas conquistas
        </h2>
        <p className="font-medium text-muted-foreground text-sm">
          Continue criando para desbloquear todas!
        </p>
      </div>

      {completedTracks.length > 0 ? (
        <>
          <h3 className="mt-5 font-extrabold text-muted-foreground text-xs uppercase tracking-[0.14em]">
            Selos de trilha
          </h3>
          <ul className="mt-3 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr))]">
            {completedTracks.map((track) => (
              <li
                key={track.id}
                className="flex flex-col items-center gap-2 rounded-[1.25rem] bg-background px-4 py-4 text-center"
              >
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full font-extrabold text-white"
                  style={{ backgroundColor: areaColor(track.areaSlug) }}
                >
                  {initials(track.name)}
                </span>
                <span className="font-extrabold text-sm">{track.name}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h3 className="mt-5 font-extrabold text-muted-foreground text-xs uppercase tracking-[0.14em]">
        Medalhas
      </h3>
      {unlocked.length === 0 && next.length === 0 ? (
        <p className="mt-3 font-medium text-muted-foreground text-sm">
          Conclua uma aula para ganhar a sua primeira medalha.
        </p>
      ) : (
        <ul className="mt-3 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-6">
          {[...unlocked, ...next].map(({ slug, unlockedAt, info }, index) => {
            const Icon = info.icon
            const locked = unlockedAt === null
            return (
              <li
                key={slug}
                title={info.description}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-[1.25rem] bg-background px-3 py-4 text-center',
                  locked && 'opacity-55',
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full text-white"
                  style={{
                    backgroundColor: locked ? '#9aa9bf' : MEDAL_COLORS[index % MEDAL_COLORS.length],
                  }}
                >
                  <Icon className="size-6" />
                </span>
                <span className="font-extrabold text-sm leading-tight">{info.title}</span>
                <span className="sr-only">
                  {locked
                    ? `Ainda não ganhou. ${info.description}`
                    : `Conquistada em ${UNLOCK_DATE.format(new Date(unlockedAt))}.`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
