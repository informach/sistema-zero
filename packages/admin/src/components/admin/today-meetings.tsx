'use client'

import { Badge } from '@sistemazero/ui/badge'
import { buttonVariants } from '@sistemazero/ui/button'
import { Skeleton } from '@sistemazero/ui/skeleton'
import Link from 'next/link'
import { STATE_BADGE } from '@/app/admin/professor/ao-vivo/agenda-client'
import { useLiveAgenda } from '@/app/admin/professor/ao-vivo/use-live-agenda'
import { cn } from '@/lib/cn'
import {
  AGENDA_STATE_LABEL,
  type AgendaItem,
  agendaActionLabel,
  agendaTime,
  agendaZoneNote,
  roomHref,
} from '@/lib/live-agenda'

/**
 * Os encontros de hoje das turmas, das duas comunidades (a MESMA leitura da página Encontros),
 * e a saudação pela hora de quem olha. Mora aqui para o Hoje (e o Hoje do Professor) usarem.
 */

/** "Bom dia" até meio-dia, "Boa tarde" até as 18h, "Boa noite" depois, pela hora de quem olha. */
export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-display text-xl font-bold">
      {children}
    </h2>
  )
}

export function TodayMeetings() {
  const { groups, error, retry } = useLiveAgenda()
  return (
    <section aria-labelledby="hoje-encontros" className="space-y-3">
      <div className="space-y-0.5">
        <SectionTitle id="hoje-encontros">Encontros de hoje</SectionTitle>
        <p className="text-sm text-muted-foreground">Das duas comunidades.</p>
      </div>
      {error ? (
        <div className="flex flex-wrap items-center gap-3 text-[15px] text-muted-foreground">
          <p>A agenda não carregou.</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex min-h-11 items-center font-bold text-primary"
          >
            Tentar de novo
          </button>
        </div>
      ) : !groups ? (
        <div className="grid gap-3 md:grid-cols-2" role="status" aria-label="Carregando a agenda">
          <Skeleton className="h-36 w-full rounded-[18px]" />
          <Skeleton className="h-36 w-full rounded-[18px]" />
        </div>
      ) : groups.today.length === 0 ? (
        <p className="text-[15px] text-muted-foreground">
          Nenhum encontro hoje.{' '}
          <Link href="/admin/professor/ao-vivo" className="font-bold text-primary">
            Ver agenda
          </Link>
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {groups.today.map((item) => (
            <TodayMeetingCard key={item.session.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}

function TodayMeetingCard({ item }: { item: AgendaItem }) {
  const badge = STATE_BADGE[item.state]
  const Icon = badge.icon
  const timeZone = item.cohort?.timeZone ?? 'America/Sao_Paulo'
  const open = item.state === 'live' || item.state === 'lobby'
  const zone = agendaZoneNote(item.cohort?.timeZone)
  return (
    <li
      data-session={item.session.id}
      className={cn(
        'flex flex-col gap-4 rounded-[18px] border bg-card p-5',
        open ? 'border-primary' : 'border-border',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[32px] font-bold leading-none tabular-nums">
          {agendaTime(item.startsAt, timeZone)}
        </p>
        <Badge variant={badge.variant}>
          <Icon className="size-3.5" aria-hidden />
          {AGENDA_STATE_LABEL[item.state]}
        </Badge>
      </div>
      <div className="min-w-0 space-y-0.5">
        <h3 className="truncate font-bold">{item.session.title}</h3>
        <p className="truncate text-sm text-muted-foreground">{item.cohort?.title ?? 'Turma'}</p>
        {zone ? <p className="text-xs text-muted-foreground">{zone}</p> : null}
      </div>
      {/* ⚠️ `<a href>`, não `<Link>`: a sala precisa de navegação completa (ver `roomHref`). */}
      <a
        href={roomHref(item.session.id)}
        className={`${buttonVariants({ variant: open ? 'default' : 'outline' })} min-h-11 px-4`}
      >
        {agendaActionLabel(item, 'today')}
      </a>
    </li>
  )
}
