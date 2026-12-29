'use client'

import { TEAM_DEADLINE_LABELS, type TeamAbsenceView } from '@sistemazero/core/team-operations'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Badge } from '@sistemazero/ui/badge'
import { buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Skeleton } from '@sistemazero/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { CalendarClock, CircleAlert } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { greetingFor, TodayMeetings } from '@/components/admin/today-meetings'
import { WeekHours } from '@/components/admin/week-hours'
import { apiGet } from '@/lib/api'
import type { CaixaItem, CaixaResponse } from '@/lib/caixa'
import { formatCents } from '@/lib/format'
import {
  absenceNotice,
  absentToday,
  chargeProblems,
  dueForMe,
  queueOwnerToday,
  yesterdayWindow,
} from '@/lib/hoje'
import type { DailyPaymentStats, PaymentStats, SubscriptionStatsView } from '@/lib/types'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function useLoad<T>(path: string | null): [Load<T>, () => void] {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<T>(path, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [path, tick])
  return [load, () => setTick((value) => value + 1)]
}

const WEEKDAY = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * Hoje (proposta de melhoria do admin, 03/12/2026): quem está fora e quem cobre, o que vence
 * para a pessoa hoje ou amanhã, as filas da equipe, os encontros do dia e como foi ontem. Tudo
 * vem das telas que já existem (a Caixa, a agenda e os números de vendas): o Hoje só junta.
 */
/** O instante de agora, renovado a cada minuto e ao voltar para a aba (a virada do dia muda tudo). */
function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const tick = () =>
      setNow((current) => {
        const next = new Date()
        return current && saoPauloDayKey(current) === saoPauloDayKey(next) ? current : next
      })
    tick()
    const timer = setInterval(tick, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}

export function HojeClient({ firstName, userId }: { firstName: string; userId: string }) {
  const now = useNow()
  const greeting = now === null ? 'Olá' : greetingFor(now.getHours())
  const today = now ? WEEKDAY.format(now) : ''
  const day = now ? saoPauloDayKey(now) : null
  const [caixa, retryCaixa] = useLoad<CaixaResponse>('/api/admin/caixa')
  const [absences, retryAbsences] = useLoad<{ absences: TeamAbsenceView[] }>('/api/team/absences')
  const failed =
    caixa.state === 'ready'
      ? caixa.data.sources.filter((source) => source.state === 'error').map((s) => s.label)
      : []
  const partial = caixa.state === 'ready' && (failed.length > 0 || caixa.data.teamConfigPartial)
  return (
    <div className="space-y-8">
      <AdminHeader
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description={
          today
            ? `${today.charAt(0).toUpperCase()}${today.slice(1)}. O que vence para você, as filas da equipe e como foi ontem.`
            : 'O que vence para você, as filas da equipe e como foi ontem.'
        }
        community={false}
      />
      {absences.state === 'error' ? (
        <div className="flex flex-wrap items-center gap-3 text-[15px] text-muted-foreground">
          <p>As ausências de hoje não carregaram: pode haver alguém fora sem aviso aqui.</p>
          <button
            type="button"
            onClick={retryAbsences}
            className="inline-flex min-h-11 items-center font-bold text-primary"
          >
            Tentar de novo
          </button>
        </div>
      ) : absences.state === 'ready' && now && day ? (
        absentToday(absences.data.absences, now).map((absence) => (
          <p
            key={absence.id}
            role="status"
            className="flex items-start gap-2 rounded-2xl bg-warning-tint px-4 py-3 text-[15px] text-warning"
          >
            <CalendarClock className="mt-0.5 size-[18px] shrink-0" aria-hidden />
            {absenceNotice(absence, day)}
          </p>
        ))
      ) : null}
      {partial ? (
        <p role="status" className="rounded-2xl bg-warning-tint px-4 py-3 text-[15px] text-warning">
          {failed.length > 0
            ? `Não carregou: ${failed.join(', ')}. O que vence para você e as filas podem estar incompletos.`
            : 'A configuração das filas não carregou: dono e prazo seguem o padrão, então o que é seu pode não aparecer aqui.'}
        </p>
      ) : null}
      <DueForMe caixa={caixa} userId={userId} partial={partial} onRetry={retryCaixa} />
      <Queues
        caixa={caixa}
        absences={absences.state === 'ready' ? absences.data.absences : []}
        day={day}
      />
      <TodayMeetings />
      <WeekHours />
      {now ? <Yesterday now={now} /> : null}
    </div>
  )
}

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-display text-xl font-bold">
      {children}
    </h2>
  )
}

const TONE: Record<CaixaItem['deadlineState'], 'destructive' | 'warning' | 'muted'> = {
  vencido: 'destructive',
  hoje: 'warning',
  amanha: 'warning',
  semana: 'muted',
  depois: 'muted',
}

function DueForMe({
  caixa,
  userId,
  partial,
  onRetry,
}: {
  caixa: Load<CaixaResponse>
  userId: string
  /** Fonte fora ou configuração das filas fora: "nada vence" não pode ser dito com certeza. */
  partial: boolean
  onRetry: () => void
}) {
  return (
    <section aria-labelledby="hoje-vence" className="space-y-3">
      <SectionTitle id="hoje-vence">Vence hoje ou amanhã para você</SectionTitle>
      {caixa.state === 'loading' ? (
        <Skeleton className="h-24 w-full rounded-[18px]" />
      ) : caixa.state === 'error' ? (
        <LoadError what="a Caixa" onRetry={onRetry} />
      ) : (
        (() => {
          const mine = dueForMe(caixa.data.items, userId)
          if (mine.length === 0)
            return (
              <p className="text-[15px] text-muted-foreground">
                {partial
                  ? 'Nada vence com você até amanhã no que carregou.'
                  : 'Nada vence com você até amanhã.'}{' '}
                <Link href="/admin/caixa" className="font-bold text-primary">
                  Abrir a Caixa
                </Link>
              </p>
            )
          return (
            <ul className="space-y-2">
              {mine.map((item) => (
                <li key={item.key}>
                  <Card className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {item.queueLabel} · {item.originLabel}
                      </p>
                      <p className="break-words font-semibold">{item.title}</p>
                      {item.who ? (
                        <p className="text-sm text-muted-foreground">{item.who}</p>
                      ) : null}
                    </div>
                    <Badge variant={TONE[item.deadlineState]}>
                      {TEAM_DEADLINE_LABELS[item.deadlineState]}
                    </Badge>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Responder no Atendimento
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (item.audience) setPlatform(item.audience)
                        }}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Abrir
                      </Link>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )
        })()
      )}
    </section>
  )
}

function Queues({
  caixa,
  absences,
  day,
}: {
  caixa: Load<CaixaResponse>
  absences: TeamAbsenceView[]
  day: string | null
}) {
  if (caixa.state !== 'ready') return null
  const overdue = (queue: string) =>
    caixa.data.items.filter((item) => item.queue === queue && item.deadlineState === 'vencido')
      .length
  return (
    <section aria-labelledby="hoje-filas" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <SectionTitle id="hoje-filas">Filas da equipe</SectionTitle>
        <Link href="/admin/caixa" className="text-[15px] font-bold text-primary">
          Abrir a Caixa
        </Link>
      </div>
      <Card className="p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fila</TableHead>
              <TableHead>Itens</TableHead>
              <TableHead>Vencidos</TableHead>
              <TableHead>Dono (substituto)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {caixa.data.queues.map((queue) => (
              <TableRow key={queue.key}>
                <TableCell className="font-semibold">{queue.label}</TableCell>
                <TableCell className="font-mono">
                  {queue.count}
                  {queue.partial ? '+' : ''}
                </TableCell>
                <TableCell className="font-mono">
                  {overdue(queue.key) > 0 ? (
                    <span className="inline-flex items-center gap-1 font-bold text-destructive">
                      <CircleAlert className="size-4" aria-hidden />
                      {overdue(queue.key)}
                      {queue.partial ? '+' : ''}
                    </span>
                  ) : queue.partial ? (
                    <span title="A fila pode ter mais itens do que os listados">0+</span>
                  ) : (
                    '0'
                  )}
                </TableCell>
                <TableCell>{day ? queueOwnerToday(queue, absences, day) : '…'}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-bold">Total</TableCell>
              <TableCell className="font-mono font-bold">
                {caixa.data.total}
                {caixa.data.totalPartial ? '+' : ''}
              </TableCell>
              <TableCell />
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

/** Um número do dia anterior: carregando, não carregou ou o valor. */
function Stat<T>({
  label,
  load,
  render,
}: {
  label: string
  load: Load<T>
  render: (data: T) => string
}) {
  return (
    <Card className="space-y-1 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-mono text-2xl font-bold">
        {load.state === 'ready' ? render(load.data) : load.state === 'error' ? 'não carregou' : '…'}
      </p>
    </Card>
  )
}

function Yesterday({ now }: { now: Date }) {
  const window = yesterdayWindow(now)
  const range = `from=${encodeURIComponent(window.from)}&to=${encodeURIComponent(window.to)}`
  const [subs] = useLoad<SubscriptionStatsView>(`/api/payments/stats/subscriptions?${range}`)
  const [daily] = useLoad<DailyPaymentStats>(`/api/payments/stats/daily?${range}`)
  const [sales] = useLoad<PaymentStats>(`/api/payments/stats?${range}`)
  return (
    <section aria-labelledby="hoje-ontem" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <SectionTitle id="hoje-ontem">Ontem</SectionTitle>
          <p className="text-sm text-muted-foreground">
            Família e Kids juntos. Em Vendas, o filtro de público separa as duas.
          </p>
        </div>
        <Link href="/admin/pagamentos/resumo" className="text-[15px] font-bold text-primary">
          Abrir Vendas
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Assinaturas novas" load={subs} render={(data) => String(data.newInWindow)} />
        <Stat label="Saídas" load={subs} render={(data) => String(data.canceledInWindow)} />
        <Stat
          label="Recebido"
          load={daily}
          render={(data) => formatCents(Number(data.totals.grossAmountInCents))}
        />
        <Stat
          label="Cobranças criadas que falharam"
          load={sales}
          render={(data) => String(chargeProblems(data))}
        />
      </div>
    </section>
  )
}
