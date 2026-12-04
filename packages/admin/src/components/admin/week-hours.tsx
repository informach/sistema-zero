'use client'

import {
  TEAM_HOUR_FRONT_LABELS,
  TEAM_HOUR_FRONTS,
  type TeamHourFront,
  type TeamHoursView,
  type TeamOwnHoursView,
  teamCapacity,
  teamHoursLimit,
  weekStartOf,
} from '@sistemazero/core/team-operations'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { hoursLabel, parseHours, REINFORCEMENT_TEXT } from '@/lib/team-hours'
import { weekRangeLabel } from '@/lib/weekly-review'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

/**
 * Semana em horas (melhoria do admin, Lote 15): o total da equipe contra 80% da capacidade
 * planejada, o aviso de reforço e o formulário "Minhas horas" da semana atual.
 */
export function WeekHours() {
  const [load, setLoad] = useState<Load<TeamHoursView>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((value) => value + 1), [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<TeamHoursView>('/api/team/hours', { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])

  return (
    <section aria-labelledby="hoje-horas" className="space-y-3">
      <div className="space-y-0.5">
        <h2 id="hoje-horas" className="font-display text-xl font-bold">
          Semana em horas
        </h2>
        <p className="text-sm text-muted-foreground">
          As horas registradas contra a capacidade capturada na primeira submissão da semana. Duas
          semanas seguidas acima de 80% pedem reforço; registros incompletos não confirmam carga
          baixa.
        </p>
      </div>
      {load.state === 'loading' ? (
        <Spinner />
      ) : load.state === 'error' ? (
        <LoadError what="as horas da equipe" onRetry={reload} />
      ) : (
        <HoursBody view={load.data} onSaved={reload} />
      )}
    </section>
  )
}

function HoursBody({ view, onSaved }: { view: TeamHoursView; onSaved: () => void }) {
  const current = view.weeks.at(-1)
  const planned = current?.planned ?? null
  const limit = planned === null ? null : teamHoursLimit(planned)
  const reinforcement = REINFORCEMENT_TEXT[view.reinforcement]
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_2fr]">
      <Card className="space-y-2 p-4">
        <p className="text-sm text-muted-foreground">Nesta semana</p>
        <p className="font-mono text-2xl font-bold">
          {current?.recorded ? hoursLabel(current.hours) : 'Sem registro'}
        </p>
        <p className="text-sm text-muted-foreground">
          {limit === null || planned === null
            ? 'Capacidade ainda não qualificada para esta semana.'
            : `Limite de ${hoursLabel(limit)} (80% de ${hoursLabel(teamCapacity(planned))} planejadas).`}
        </p>
        <Badge variant={reinforcement.variant}>{reinforcement.label}</Badge>
      </Card>
      <MyHours view={view} onSaved={onSaved} />
    </div>
  )
}

export function OwnWeekHours() {
  const [load, setLoad] = useState<Load<TeamOwnHoursView>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((value) => value + 1), [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega a leitura pessoal
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<TeamOwnHoursView>('/api/team/hours/mine', { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])
  if (load.state === 'loading') return <Spinner />
  if (load.state === 'error') return <LoadError what="as suas horas" onRetry={reload} />
  return (
    <section aria-label="Minhas horas">
      <p className="text-sm text-muted-foreground">
        {load.data.plannedHours === null
          ? 'Sua capacidade semanal ainda não foi capturada.'
          : `${hoursLabel(load.data.plannedHours)} planejadas e ${hoursLabel(load.data.reserveHours ?? 0)} de reserva nesta semana.`}
      </p>
      <MyHours key={load.data.weekStart} view={load.data} onSaved={reload} personal />
    </section>
  )
}

function MyHours({
  view,
  onSaved,
  personal = false,
}: {
  view: Pick<TeamHoursView, 'weekStart' | 'mine' | 'canLog'>
  onSaved: () => void
  personal?: boolean
}) {
  const initial = Object.fromEntries(
    TEAM_HOUR_FRONTS.map((front) => {
      const found = view.mine.find((entry) => entry.front === front)
      return [front, found ? String(found.hours).replace('.', ',') : '']
    }),
  ) as Record<TeamHourFront, string>
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    // A página pode ter ficado aberta na virada de domingo: as horas novas não vão para a semana
    // que já passou sem a pessoa ver.
    if (weekStartOf(new Date()) !== view.weekStart) {
      toast.info('A semana virou: a página recarregou. Confira e salve de novo.')
      onSaved()
      return
    }
    const entries: { front: TeamHourFront; hours: number }[] = []
    for (const front of TEAM_HOUR_FRONTS) {
      const text = values[front].trim()
      if (!text) continue
      const hours = parseHours(text)
      if (hours === null) {
        setError(`Confira as horas de "${TEAM_HOUR_FRONT_LABELS[front]}": de 0 a 60, como 2,5.`)
        return
      }
      entries.push({ front, hours })
    }
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/team/hours/${personal ? 'mine/' : ''}${view.weekStart}`, 'PUT', {
        entries,
      })
      toast.success('Horas salvas.')
      onSaved()
    } catch (err) {
      setError((err as ApiError | null)?.message ?? 'Algo deu errado.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-3 p-4">
      <p className="font-semibold">Minhas horas na semana de {weekRangeLabel(view.weekStart)}</p>
      {view.canLog ? null : (
        <p role="note" className="text-sm text-muted-foreground">
          Para registrar horas, a administração precisa colocar você no cadastro da equipe, em
          Equipe e filas.
        </p>
      )}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM_HOUR_FRONTS.map((front) => (
            <label key={front} className="space-y-1 text-sm">
              <span className="block text-muted-foreground">{TEAM_HOUR_FRONT_LABELS[front]}</span>
              <Input
                id={`horas-${front}`}
                inputMode="decimal"
                placeholder="0"
                value={values[front]}
                disabled={busy || !view.canLog}
                onChange={(event) => setValues({ ...values, [front]: event.target.value })}
              />
            </label>
          ))}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy || !view.canLog}>
          {busy ? 'Salvando…' : 'Salvar minhas horas'}
        </Button>
      </form>
    </Card>
  )
}
