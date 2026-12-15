'use client'

import { apiSend } from '@sistemazero/member-shell/lib/api'
import type { GamificationMeView, MissionsMeView } from '@sistemazero/member-shell/lib/types'
import { Input } from '@sistemazero/ui/input'
import {
  Armchair,
  ChevronRight,
  Coins,
  Flame,
  type LucideIcon,
  Monitor,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { useAdultGamification } from '@/components/community/gamification-provider'
import { AdultMissions } from '@/components/community/missions'
import { PageBand, PageBody } from '@/components/community/page'
import { FIELD_CONTROL, ProfileField } from '@/components/community/profile/field'
import { adultBadgeInfo } from '@/lib/adult-badges'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { BandTrackCard } from '@/lib/learn-shelves'

const numberPt = new Intl.NumberFormat('pt-BR')

function civilDate(value: string): string {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

export function ProgressClient({
  readOnly,
  missions,
  monthPosition,
  tracks,
}: {
  readOnly: boolean
  missions: MissionsMeView | null
  /** A posição no ranking do mês (lida pelo servidor); `null` sem posição. */
  monthPosition: number | null | 'not-in-plan' | 'unavailable'
  /** As trilhas da pessoa (`bandTrackCards`); `null` sem a leitura. */
  tracks: readonly BandTrackCard[] | null
}) {
  const state = useAdultGamification()
  const progress = state?.progress

  return (
    <>
      <PageBand title="Seu progresso" lead="Atividade, conquistas e personalização na comunidade.">
        {progress ? (
          <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-4">
            <StatTile
              icon={Sparkles}
              label="Experiência"
              tone="var(--menta)"
              value={`${numberPt.format(progress.xp)} XP`}
            />
            <StatTile
              icon={Flame}
              label="Sequência"
              tone="var(--laranja)"
              value={`${progress.streak.current} ${progress.streak.current === 1 ? 'dia' : 'dias'}`}
            />
            {progress.coins ? (
              <StatTile
                icon={Coins}
                label="Moedas"
                tone="var(--dourado)"
                value={progress.coins.unlimited ? '∞' : numberPt.format(progress.coins.balance)}
              />
            ) : null}
            <div className="sz-card-sm flex flex-col gap-1.5 p-5">
              <TileLabel icon={Trophy} label="Ranking do mês" tone="var(--rosa)" />
              <strong className="sz-display text-[1.5rem] leading-[1.1] md:text-[2rem]">
                {monthPosition === 'not-in-plan'
                  ? 'Fora do seu plano'
                  : monthPosition === 'unavailable'
                    ? 'Posição indisponível'
                    : monthPosition
                      ? `${monthPosition}º lugar`
                      : 'Sem posição ainda'}
              </strong>
              <Link href="/ranking" prefetch={false} className="sz-link mt-1 font-bold">
                Ver ranking e liga
              </Link>
            </div>
          </div>
        ) : (
          <p role="status" className="mt-3 text-muted-foreground">
            Seu progresso está indisponível agora. Tente atualizar a página.
          </p>
        )}
        {progress && state?.unavailable ? (
          <p role="status" className="text-[0.9rem] text-muted-foreground">
            Não foi possível atualizar. Exibindo o último progresso recebido.
          </p>
        ) : null}
      </PageBand>

      <PageBody className="gap-10">
        {tracks && tracks.length > 0 ? <TracksSection tracks={tracks} /> : null}
        <AdultMissions initial={missions} readOnly={readOnly} />
        {progress ? <BadgesSection badges={progress.badges} /> : null}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {progress ? <StreakSection streak={progress.streak} readOnly={readOnly} /> : null}
          <MoreLinks />
        </div>
      </PageBody>
    </>
  )
}

/** "Suas trilhas" (prancha GF-Adulto): a barra de cada trilha e o que completar dá. */
function TracksSection({ tracks }: { tracks: readonly BandTrackCard[] }) {
  return (
    <section aria-labelledby="suas-trilhas" className="sz-card flex flex-col gap-4 p-6 md:p-7">
      <h2 id="suas-trilhas" className="sz-h2">
        Suas trilhas
      </h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {tracks.map((track) => {
          const percent = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0
          return (
            <li
              key={track.id}
              className="flex flex-wrap items-center justify-between gap-4 border-border border-t py-4 first:border-t-0"
            >
              <span className="flex min-w-0 flex-col">
                <strong className="font-extrabold">{track.name}</strong>
                <span className="text-[0.9rem] text-muted-foreground">
                  {track.done} de {track.total} {track.total === 1 ? 'curso' : 'cursos'}
                  {/* As moedas sem número: passam pelo teto diário. A trilha completa não paga de novo. */}
                  {track.done < track.total ? ' · completar dá 100 XP e moedas' : ''}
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
      </ul>
      <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className="sz-link font-bold">
        Ver em Aprender
      </Link>
    </section>
  )
}

/** O rótulo do número do palco: em pixel, numa cor por número (o texto diz o que é; a cor só
 *  separa um do outro de longe). */
function TileLabel({ icon: Icon, label, tone }: { icon: LucideIcon; label: string; tone: string }) {
  return (
    <span
      className="flex items-center gap-2 font-(family-name:--font-rotulo) text-[0.85rem] uppercase tracking-[0.06em]"
      style={{ color: tone }}
    >
      <Icon className="size-[1.1rem]" aria-hidden />
      {label}
    </span>
  )
}

function StatTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  tone: string
}) {
  return (
    <div className="sz-card-sm flex flex-col gap-1.5 p-5">
      <TileLabel icon={icon} label={label} tone={tone} />
      <strong className="sz-display text-[1.5rem] leading-[1.1] md:text-[2rem]">{value}</strong>
    </div>
  )
}

function BadgesSection({ badges }: { badges: GamificationMeView['badges'] }) {
  // O catálogo vem na ordem do members; as conquistadas sobem, sem mudar a ordem entre elas.
  const known = badges
    .map((badge) => ({ badge, info: adultBadgeInfo(badge.slug) }))
    .filter((entry) => entry.info !== null && entry.info !== undefined)
  const sorted = [
    ...known.filter((entry) => entry.badge.unlockedAt),
    ...known.filter((entry) => !entry.badge.unlockedAt),
  ]
  const unlocked = known.filter((entry) => entry.badge.unlockedAt).length
  return (
    <section aria-labelledby="progresso-conquistas" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="progresso-conquistas" className="sz-h2">
          Conquistas
        </h2>
        <span className="text-[0.9rem] text-muted-foreground">
          {unlocked} de {known.length}
        </span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 sm:gap-4">
        {sorted.map(({ badge, info }) => {
          if (!info) return null
          const Icon = info.icon
          return (
            <li
              key={badge.slug}
              className={cn(
                'sz-card-sm flex min-w-0 flex-col gap-1.5 p-4 wrap-anywhere sm:p-5',
                badge.unlockedAt && 'shadow-[inset_0_0_0_2px_var(--primary)]',
              )}
            >
              <Icon
                className={cn(
                  'size-[1.3rem]',
                  badge.unlockedAt ? 'text-primary' : 'text-muted-foreground',
                )}
                aria-hidden
              />
              <strong className={badge.unlockedAt ? undefined : 'text-muted-foreground'}>
                {info.title}
              </strong>
              <span className="text-[0.9rem] text-muted-foreground">
                {badge.unlockedAt
                  ? `Conquistada em ${new Date(badge.unlockedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                  : 'Ainda não conquistada'}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function StreakSection({
  streak,
  readOnly,
}: {
  streak: GamificationMeView['streak']
  readOnly: boolean
}) {
  const state = useAdultGamification()
  const [busy, setBusy] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  async function mutate(path: string, method: 'POST' | 'PUT', body?: unknown) {
    setBusy(true)
    try {
      await apiSend(path, method, body)
      state?.refresh()
      toast.success('Preferência atualizada.')
    } catch (error) {
      toast.error(
        error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof error.message === 'string'
          ? error.message
          : 'Não foi possível atualizar. Tente novamente.',
      )
    } finally {
      setBusy(false)
    }
  }
  function vacation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void mutate('/api/members/gamification/vacation', 'PUT', { from, to })
  }

  return (
    <section
      aria-labelledby="progresso-sequencia"
      className="sz-card flex min-w-0 flex-col gap-4 p-6 md:p-8"
    >
      <h2 id="progresso-sequencia" className="sz-h3">
        Sua sequência
      </h2>
      <p>
        Melhor sequência:{' '}
        <b>
          {streak.best} {streak.best === 1 ? 'dia' : 'dias'}
        </b>
        . Protetores disponíveis: <b>{streak.freezesAvailable ?? 0}</b>.
      </p>
      <form onSubmit={vacation} className="flex flex-col gap-3 border-border border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <strong>Programar uma pausa</strong>
          {streak.onVacation ? (
            <span className="sz-chip sz-chip-acao">
              {streak.vacationUntil
                ? `Em pausa até ${civilDate(streak.vacationUntil)}`
                : 'Em pausa'}
            </span>
          ) : null}
        </div>
        <p className="text-[0.9rem] text-muted-foreground">
          Viagem ou semana corrida: na pausa, a sequência não se perde.
        </p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
          <ProfileField id="vacation-from" label="Início da pausa">
            <Input
              id="vacation-from"
              required
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className={FIELD_CONTROL}
            />
          </ProfileField>
          <ProfileField id="vacation-to" label="Fim da pausa">
            <Input
              id="vacation-to"
              required
              type="date"
              min={from}
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className={FIELD_CONTROL}
            />
          </ProfileField>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="sz-btn" disabled={busy || readOnly}>
            Programar pausa
          </button>
          <button
            type="button"
            className="sz-btn-quiet"
            disabled={busy || readOnly}
            onClick={() =>
              void mutate('/api/members/gamification/vacation', 'PUT', { from: null, to: null })
            }
          >
            Encerrar pausa
          </button>
        </div>
      </form>
    </section>
  )
}

const MORE_LINKS: readonly { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/ranking', label: 'Ranking e liga', icon: Trophy },
  { href: '/meu-avatar', label: 'Meu avatar 3D', icon: UserRound },
  { href: '/quarto', label: 'Meu espaço 3D', icon: Armchair },
  { href: '/criar', label: 'Criar', icon: Monitor },
]

function MoreLinks() {
  return (
    <section
      aria-labelledby="progresso-mais"
      className="sz-card flex min-w-0 flex-col gap-3 p-6 md:p-8"
    >
      <h2 id="progresso-mais" className="sz-h3">
        Mais da sua conta
      </h2>
      {MORE_LINKS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          className="sz-soft flex min-h-[3.2rem] items-center gap-3.5 px-4 text-foreground no-underline transition-colors hover:bg-muted"
        >
          <Icon className="size-5 flex-none" aria-hidden />
          <strong className="flex-1">{label}</strong>
          <ChevronRight className="size-5 flex-none" aria-hidden />
        </Link>
      ))}
    </section>
  )
}
