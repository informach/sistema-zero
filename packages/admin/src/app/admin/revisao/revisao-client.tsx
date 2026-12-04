'use client'

import {
  type TeamMemberView,
  WEEKLY_AGREEMENT_STATE_LABELS,
  type WeeklyAgreementState,
  type WeeklyAgreementView,
  type WeeklyReviewView,
  type WeeklySignals,
} from '@sistemazero/core/team-operations'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { BOTH_COMMUNITIES_LABEL } from '@/lib/platform'
import {
  formatSignal,
  missingSentence,
  recentWeeks,
  SIGNAL_ROWS,
  signalChange,
  weekRangeLabel,
} from '@/lib/weekly-review'

interface SignalsPage {
  live: WeeklySignals | null
  previous: WeeklySignals | null
  previousClosed: boolean
}

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

function useLoad<T>(path: string): [Load<T>, () => void] {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<T>(path, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [path, tick])
  return [load, useCallback(() => setTick((value) => value + 1), [])]
}

function dateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function dayLabel(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`
}

/**
 * Revisão da semana (proposta de melhoria do admin, Lote 14). Os sinais da semana com o que mudou
 * desde a anterior, os assuntos das dúvidas, os combinados (os de semanas anteriores seguem até
 * serem feitos) e os aprendizados. "Fechar a semana" guarda os sinais como estão e só aparece
 * depois que a semana termina; depois disso ela não recebe mais combinados nem aprendizados. Os
 * sinais carregam à parte: registrar um combinado recarrega só a semana.
 */
export function RevisaoClient({ currentWeek }: { currentWeek: string }) {
  const weeks = recentWeeks(currentWeek, 8)
  const [week, setWeek] = useState(currentWeek)
  const [review, reloadReview] = useLoad<WeeklyReviewView>(`/api/admin/weekly-review/${week}`)
  const [signals, reloadSignals] = useLoad<SignalsPage>(`/api/admin/weekly-review/${week}/signals`)
  const [members] = useLoad<{ members: TeamMemberView[] }>('/api/team/members')
  const [closing, setClosing] = useState(false)
  const active = members.state === 'ready' ? members.data.members.filter((m) => m.active) : []
  const ended = week < currentWeek
  const previousWeek = weeks[1]?.weekStart

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Revisão da semana"
        description="Os sinais da semana, o que mudou, os combinados e o que aprendemos. Fechar a semana guarda os números como estão."
        community={BOTH_COMMUNITIES_LABEL}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Semana</span>
          <Select value={week} onChange={(event) => setWeek(event.target.value)}>
            {weeks.map((item) => (
              <option key={item.weekStart} value={item.weekStart}>
                {item.label}
              </option>
            ))}
          </Select>
        </label>
        {review.state === 'ready' ? (
          review.data.state === 'aberta' ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="warning">Aberta</Badge>
              {ended ? (
                <Button onClick={() => setClosing(true)}>Fechar a semana</Button>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Esta semana fecha a partir de segunda-feira.
                </span>
              )}
            </div>
          ) : (
            <Badge variant="success">
              Fechada
              {review.data.closedBy && review.data.closedAt
                ? ` por ${review.data.closedBy.name} em ${dateTime(review.data.closedAt)}`
                : ''}
            </Badge>
          )
        ) : null}
      </div>
      {week === currentWeek &&
      previousWeek &&
      signals.state === 'ready' &&
      !signals.data.previousClosed ? (
        <p role="note" className="rounded-lg border border-border bg-muted p-3 text-sm">
          A semana passada ({weekRangeLabel(previousWeek)}) ainda não foi fechada.{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => setWeek(previousWeek)}
          >
            Abrir a semana passada
          </button>
        </p>
      ) : null}
      {review.state === 'loading' ? (
        <Spinner />
      ) : review.state === 'error' ? (
        <LoadError what="a revisão da semana" onRetry={reloadReview} />
      ) : (
        <>
          <SignalsCard
            review={review.data}
            signals={signals}
            inProgress={week === currentWeek}
            onRetry={reloadSignals}
          />
          <TopicsCard
            signals={review.data.signals ?? (signals.state === 'ready' ? signals.data.live : null)}
          />
          <AgreementsCard
            review={review.data}
            members={active}
            membersFailed={members.state === 'error'}
            onChanged={reloadReview}
          />
          <LearningsCard review={review.data} onChanged={reloadReview} />
        </>
      )}
      {closing && review.state === 'ready' ? (
        <CloseDialog
          week={week}
          onClose={() => setClosing(false)}
          onClosed={() => {
            setClosing(false)
            reloadReview()
            reloadSignals()
          }}
        />
      ) : null}
    </div>
  )
}

function SignalsCard({
  review,
  signals: load,
  inProgress,
  onRetry,
}: {
  review: WeeklyReviewView
  signals: Load<SignalsPage>
  inProgress: boolean
  onRetry: () => void
}) {
  const header = (
    <div className="space-y-1">
      <h2 className="font-display text-xl font-bold">Sinais da semana</h2>
      <p className="text-[15px] text-muted-foreground">
        {review.state === 'aberta'
          ? 'Lidos agora. Ao fechar a semana, eles ficam guardados como estão.'
          : 'Guardados quando a semana foi fechada.'}{' '}
        A comparação é com a semana anterior fechada.
        {inProgress
          ? ' Com a semana em andamento, o que soma ao longo dela (saídas, minutos, perguntas) ainda vai crescer e fica sem comparação.'
          : ''}
      </p>
    </div>
  )
  if (load.state !== 'ready' && !review.signals)
    return (
      <Card className="space-y-4 p-5 md:p-6">
        {header}
        {load.state === 'loading' ? (
          <Spinner />
        ) : (
          <LoadError what="os sinais da semana" onRetry={onRetry} />
        )}
      </Card>
    )
  const page = load.state === 'ready' ? load.data : null
  const signals = review.signals ?? page?.live ?? null
  const previousSignals = page?.previous ?? null
  const missing = signals ? missingSentence(signals.missing) : null
  return (
    <Card className="space-y-4 p-5 md:p-6">
      {header}
      {missing ? (
        <p role="note" className="text-sm">
          {missing}
        </p>
      ) : null}
      {signals ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sinal</TableHead>
              <TableHead className="text-right">Nesta semana</TableHead>
              <TableHead className="text-right">Semana anterior</TableHead>
              <TableHead>O que mudou</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SIGNAL_ROWS.map((row) => {
              const current = signals[row.key]
              const previous = previousSignals ? previousSignals[row.key] : null
              const change = signalChange(row, current, previous, inProgress)
              return (
                <TableRow key={row.key}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatSignal(row, current)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {previousSignals ? formatSignal(row, previous) : 'Não fechada'}
                  </TableCell>
                  <TableCell>
                    {change.tone === 'melhor' ? (
                      <Badge variant="success">{change.text}, melhor</Badge>
                    ) : change.tone === 'pior' ? (
                      <Badge variant="warning">{change.text}, pior</Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">{change.text}</span>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      ) : (
        <EmptyState title="Sem sinais guardados para esta semana." />
      )}
    </Card>
  )
}

function TopicsCard({ signals }: { signals: WeeklySignals | null }) {
  const topics = signals?.topics ?? []
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Assuntos das dúvidas</h2>
        <p className="text-[15px] text-muted-foreground">
          Os assuntos que a triagem agrupou com mais perguntas na semana.
        </p>
      </div>
      {topics.length === 0 ? (
        <EmptyState title="Nenhum assunto agrupado na semana." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Assunto</TableHead>
              <TableHead>Aula</TableHead>
              <TableHead className="text-right">Perguntas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topics.map((topic) => (
              <TableRow key={topic.groupId}>
                <TableCell>{topic.subject}</TableCell>
                <TableCell>{topic.lessonTitle}</TableCell>
                <TableCell className="text-right tabular-nums">{topic.questions}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}

function AgreementRow({
  agreement,
  onChanged,
}: {
  agreement: WeeklyAgreementView
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  async function set(state: WeeklyAgreementState) {
    setBusy(true)
    try {
      await apiSend(`/api/admin/weekly-agreements/${agreement.id}`, 'PATCH', { state })
      onChanged()
    } catch (error) {
      toast.error(message(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <TableRow>
      <TableCell>
        <p className="font-medium">{agreement.text}</p>
        <p className="text-xs text-muted-foreground">
          Combinado na semana de {weekRangeLabel(agreement.weekStart)}
        </p>
      </TableCell>
      <TableCell>{agreement.owner.name}</TableCell>
      <TableCell>{agreement.dueOn ? dayLabel(agreement.dueOn) : 'Sem data'}</TableCell>
      <TableCell>
        <Badge
          variant={
            agreement.state === 'feito'
              ? 'success'
              : agreement.state === 'cancelado'
                ? 'muted'
                : 'warning'
          }
        >
          {WEEKLY_AGREEMENT_STATE_LABELS[agreement.state]}
        </Badge>
      </TableCell>
      <TableCell className="whitespace-nowrap text-right">
        {agreement.state === 'aberto' ? (
          <>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void set('feito')}>
              Feito
            </Button>{' '}
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void set('cancelado')}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void set('aberto')}>
            Reabrir
          </Button>
        )}
      </TableCell>
    </TableRow>
  )
}

function AgreementsCard({
  review,
  members,
  membersFailed,
  onChanged,
}: {
  review: WeeklyReviewView
  members: TeamMemberView[]
  membersFailed: boolean
  onChanged: () => void
}) {
  const [text, setText] = useState('')
  const [owner, setOwner] = useState('')
  const [dueOn, setDueOn] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rows = [...review.carried, ...review.agreements]

  async function save() {
    const person = members.find((member) => member.userId === owner)
    if (!person) {
      setError('Escolha quem cuida do combinado.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/admin/weekly-review/${review.weekStart}/agreements`, 'POST', {
        text,
        owner: { userId: person.userId, name: person.name },
        dueOn: dueOn || null,
      })
      toast.success('Combinado registrado.')
      setText('')
      setDueOn('')
      onChanged()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Combinados</h2>
        <p className="text-[15px] text-muted-foreground">
          O que a equipe combinou, com quem cuida e até quando. Os combinados de semanas anteriores
          seguem aqui até serem feitos ou cancelados.
        </p>
      </div>
      {review.carriedTruncated ? (
        <p role="note" className="text-sm">
          Há mais combinados em aberto de semanas anteriores do que cabem aqui: a lista mostra os
          {` ${review.carried.length}`} mais antigos. Feche ou cancele os que já passaram para ver
          os outros.
        </p>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="Nenhum combinado em aberto." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Combinado</TableHead>
              <TableHead>Quem cuida</TableHead>
              <TableHead>Até</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((agreement) => (
              <AgreementRow key={agreement.id} agreement={agreement} onChanged={onChanged} />
            ))}
          </TableBody>
        </Table>
      )}
      {review.state === 'aberta' ? (
        <form
          className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <Field label="Novo combinado" htmlFor="combinado-texto" error={error ?? undefined}>
            <Input
              id="combinado-texto"
              value={text}
              maxLength={300}
              disabled={busy}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          <Field label="Quem cuida" htmlFor="combinado-dono">
            <Select
              id="combinado-dono"
              value={owner}
              disabled={busy || members.length === 0}
              onChange={(event) => setOwner(event.target.value)}
            >
              <option value="">{membersFailed ? 'Equipe não carregou' : 'Escolha'}</option>
              {members.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Até (opcional)" htmlFor="combinado-data">
            <Input
              id="combinado-data"
              type="date"
              value={dueOn}
              disabled={busy}
              onChange={(event) => setDueOn(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy || text.trim().length < 3 || !owner}>
            Registrar combinado
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          A semana está fechada: combinados novos entram na semana atual.
        </p>
      )}
    </Card>
  )
}

function LearningsCard({ review, onChanged }: { review: WeeklyReviewView; onChanged: () => void }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/admin/weekly-review/${review.weekStart}/learnings`, 'POST', { text })
      toast.success('Aprendizado registrado.')
      setText('')
      onChanged()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Aprendizados</h2>
        <p className="text-[15px] text-muted-foreground">
          O que a semana ensinou, para não esquecer na próxima.
        </p>
      </div>
      {review.learnings.length === 0 ? (
        <EmptyState title="Nenhum aprendizado registrado nesta semana." />
      ) : (
        <ul className="space-y-2">
          {review.learnings.map((learning) => (
            <li key={learning.id} className="rounded-lg border border-border p-3 text-[15px]">
              <p>{learning.text}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {learning.createdBy.name}, {dateTime(learning.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {review.state === 'aberta' ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <Field label="Novo aprendizado" htmlFor="aprendizado-texto" error={error ?? undefined}>
            <Textarea
              id="aprendizado-texto"
              value={text}
              maxLength={500}
              disabled={busy}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy || text.trim().length < 3}>
            Registrar aprendizado
          </Button>
        </form>
      ) : null}
    </Card>
  )
}

function CloseDialog({
  week,
  onClose,
  onClosed,
}: {
  week: string
  onClose: () => void
  onClosed: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function close() {
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/admin/weekly-review/${week}/close`, 'POST')
      toast.success('Semana fechada.')
      onClosed()
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Fechar a semana"
      description={`Os sinais da semana de ${weekRangeLabel(week)} ficam guardados como estão agora. Depois disso, a semana não recebe combinados nem aprendizados.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Voltar
          </Button>
          <Button onClick={() => void close()} disabled={busy}>
            {busy ? 'Fechando…' : 'Fechar a semana'}
          </Button>
        </>
      }
    >
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </Dialog>
  )
}
