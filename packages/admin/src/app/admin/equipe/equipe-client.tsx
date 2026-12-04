'use client'

import type {
  TeamAbsenceView,
  TeamMemberView,
  TeamPerson,
  TeamQueueView,
  TeamSettingsView,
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
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  absenceRangeLabel,
  deadlineLabel,
  hoursError,
  parseRateCents,
  rateLabel,
  suggestedQueueName,
  teamCapacity,
  todaySaoPaulo,
} from '@/lib/team-format'
import { canWriteRole } from '@/lib/types'

interface CurrentUser {
  id: string
  role: string
}

interface Candidate {
  userId: string
  name: string
  role: string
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

/**
 * Configuração › Equipe e filas (proposta de melhoria do admin, 03/12/2026). Três blocos: as
 * filas da Caixa com dono, substituto e prazo; as ausências, com quem cobre; e o cadastro da
 * equipe com as horas planejadas por semana. A administração muda tudo; quem é da equipe vê e
 * registra a própria ausência. O Helpdesk confere cada regra de novo.
 */
export function EquipeClient({ currentUser }: { currentUser: CurrentUser }) {
  const admin = canWriteRole(currentUser.role)
  const [members, reloadMembers] = useLoad<{ members: TeamMemberView[] }>('/api/team/members')
  const [queues, reloadQueues] = useLoad<{ queues: TeamQueueView[] }>('/api/team/queues')
  const [absences, reloadAbsences] = useLoad<{ absences: TeamAbsenceView[] }>('/api/team/absences')
  const [settings, reloadSettings] = useLoad<TeamSettingsView>('/api/team/settings')
  const allMembers = members.state === 'ready' ? members.data.members : null
  const activeMembers = allMembers?.filter((member) => member.active) ?? []

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Equipe e filas"
        description="Quem cuida de cada fila da Caixa, quem cobre quando alguém sai e as horas planejadas da equipe."
      />
      {admin ? null : (
        <ReadOnlyNotice who="a administração">
          Você registra e retira a sua própria ausência aqui.
        </ReadOnlyNotice>
      )}
      <QueuesSection
        queues={queues}
        members={allMembers}
        admin={admin}
        onRetry={reloadQueues}
        onSaved={reloadQueues}
      />
      <AbsencesSection
        absences={absences}
        members={activeMembers}
        currentUser={currentUser}
        admin={admin}
        onRetry={reloadAbsences}
        onChanged={reloadAbsences}
      />
      <MembersSection
        members={members}
        admin={admin}
        onRetry={reloadMembers}
        onSaved={() => {
          reloadMembers()
          reloadQueues()
        }}
      />
      <SettingsSection
        settings={settings}
        admin={admin}
        onRetry={reloadSettings}
        onSaved={reloadSettings}
      />
    </div>
  )
}

/**
 * A cotação do dólar que converte o custo de uso de IA (guardado em dólar) em reais nos
 * Indicadores (melhoria do admin, Lote 13). A equipe vê; a administração muda.
 */
function SettingsSection({
  settings,
  admin,
  onRetry,
  onSaved,
}: {
  settings: Load<TeamSettingsView>
  admin: boolean
  onRetry: () => void
  onSaved: () => void
}) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const current = settings.state === 'ready' ? settings.data : null

  async function save() {
    const cents = parseRateCents(text)
    if (cents === null) {
      setError('Digite um valor entre R$ 1,00 e R$ 50,00, como 5,40.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await apiSend('/api/team/settings', 'PUT', { usdBrlRateCents: cents })
      toast.success('Cotação salva.')
      setText('')
      onSaved()
    } catch (err) {
      setError(message(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Cotação do dólar</h2>
        <p className="text-[15px] text-muted-foreground">
          O custo de uso da IA é cobrado em dólar. Esta cotação converte o custo em reais nos
          Indicadores, para comparar com a referência de R$ 6 por família.
        </p>
      </div>
      {settings.state === 'loading' ? (
        <Spinner />
      ) : settings.state === 'error' ? (
        <LoadError what="a cotação do dólar" onRetry={onRetry} />
      ) : (
        <p className="text-[15px]">
          {current?.usdBrlRateCents ? (
            <>
              <span className="font-semibold">{rateLabel(current.usdBrlRateCents)} por US$ 1.</span>{' '}
              {current.updatedBy && current.updatedAt
                ? `Mudou ${current.updatedBy.name} em ${new Date(current.updatedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.`
                : null}
            </>
          ) : (
            'Ainda sem cotação: o custo em reais não aparece nos Indicadores.'
          )}
        </p>
      )}
      {admin ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <Field
            label="Nova cotação (R$ por US$ 1)"
            htmlFor="cotacao-dolar"
            error={error ?? undefined}
          >
            <Input
              id="cotacao-dolar"
              inputMode="decimal"
              placeholder="5,40"
              value={text}
              disabled={saving || settings.state !== 'ready'}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={saving || !text.trim() || settings.state !== 'ready'}>
            {saving ? 'Salvando…' : 'Salvar cotação'}
          </Button>
        </form>
      ) : null}
    </Card>
  )
}

function personLabel(person: TeamPerson | null): string {
  return person ? person.name : 'Sem dono'
}

function QueuesSection({
  queues,
  members,
  admin,
  onRetry,
  onSaved,
}: {
  queues: Load<{ queues: TeamQueueView[] }>
  /** `null` enquanto o cadastro carrega ou se falhou: sem ele, nada de editar fila. */
  members: TeamMemberView[] | null
  admin: boolean
  onRetry: () => void
  onSaved: () => void
}) {
  const [editing, setEditing] = useState<TeamQueueView | null>(null)
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Filas da Caixa</h2>
        <p className="text-[15px] text-muted-foreground">
          O dono responde pela fila. Quando ele sai, cuida quem cobre a ausência e, sem cobertura, o
          substituto. Fila sem ninguém aparece como "Sem dono" na Caixa.
        </p>
      </div>
      {queues.state === 'loading' ? (
        <Spinner />
      ) : queues.state === 'error' ? (
        <LoadError what="as filas" onRetry={onRetry} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fila</TableHead>
              <TableHead>Dono</TableHead>
              <TableHead>Substituto</TableHead>
              <TableHead>Prazo</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {queues.data.queues.map((queue) => (
              <TableRow key={queue.key}>
                <TableCell className="font-semibold">{queue.label}</TableCell>
                <TableCell>
                  {queue.owner ? (
                    queue.owner.name
                  ) : (
                    <Badge variant="warning">{personLabel(null)}</Badge>
                  )}
                </TableCell>
                <TableCell>{queue.substitute?.name ?? 'Ninguém'}</TableCell>
                <TableCell>{deadlineLabel(queue.deadlineHours)}</TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!admin || !members}
                    title={members ? undefined : 'Espere o cadastro da equipe carregar.'}
                    onClick={() => setEditing(queue)}
                  >
                    Mudar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing && members ? (
        <QueueDialog
          queue={editing}
          members={members}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onSaved()
          }}
        />
      ) : null}
    </Card>
  )
}

function QueueDialog({
  queue,
  members,
  onClose,
  onSaved,
}: {
  queue: TeamQueueView
  members: TeamMemberView[]
  onClose: () => void
  onSaved: () => void
}) {
  const [owner, setOwner] = useState(queue.owner?.userId ?? '')
  const [substitute, setSubstitute] = useState(queue.substitute?.userId ?? '')
  const [hours, setHours] = useState(String(queue.deadlineHours))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hoursProblem = hoursError(hours, { min: 1, max: 720, what: 'O prazo' })
  // As opções: quem está ativo no cadastro e, se não estiver, quem já é dono ou substituto
  // (mudar só o prazo nunca apaga as pessoas da fila).
  const current = [queue.owner, queue.substitute].filter(
    (person): person is TeamPerson => person !== null,
  )
  const options = [
    ...members.filter((member) => member.active).map((member) => ({ ...member, away: false })),
    ...current
      .filter(
        (person) => !members.some((member) => member.active && member.userId === person.userId),
      )
      .map((person) => ({ userId: person.userId, name: person.name, away: true })),
  ]
  const pick = (userId: string): TeamPerson | null => {
    const found = options.find((option) => option.userId === userId)
    return found ? { userId: found.userId, name: found.name } : null
  }
  const optionLabel = (option: { name: string; away: boolean }) =>
    option.away ? `${option.name} (fora das filas)` : option.name
  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/team/queues/${queue.key}`, 'PUT', {
        owner: pick(owner),
        substitute: pick(substitute),
        deadlineHours: Number(hours),
      })
      toast.success(`${queue.label}: configuração salva.`)
      onSaved()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={queue.label}
      description="Quem responde por esta fila e em quanto tempo cada item precisa de resposta."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy || hoursProblem !== null}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Dono" htmlFor="fila-dono">
          <Select
            id="fila-dono"
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value)
              if (e.target.value && e.target.value === substitute) setSubstitute('')
            }}
          >
            <option value="">Sem dono</option>
            {options.map((option) => (
              <option key={option.userId} value={option.userId}>
                {optionLabel(option)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Substituto" htmlFor="fila-substituto">
          <Select
            id="fila-substituto"
            value={substitute}
            onChange={(e) => setSubstitute(e.target.value)}
          >
            <option value="">Ninguém</option>
            {options
              .filter((option) => option.userId !== owner)
              .map((option) => (
                <option key={option.userId} value={option.userId}>
                  {optionLabel(option)}
                </option>
              ))}
          </Select>
        </Field>
        <Field
          label="Prazo, em horas"
          htmlFor="fila-prazo"
          error={hoursProblem ?? undefined}
          hint={hoursProblem ? undefined : `Hoje: ${deadlineLabel(Number(hours))}.`}
        >
          <Input
            id="fila-prazo"
            type="number"
            min={1}
            max={720}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

function AbsencesSection({
  absences,
  members,
  currentUser,
  admin,
  onRetry,
  onChanged,
}: {
  absences: Load<{ absences: TeamAbsenceView[] }>
  members: TeamMemberView[]
  currentUser: CurrentUser
  admin: boolean
  onRetry: () => void
  onChanged: () => void
}) {
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const inTeam = members.some((member) => member.userId === currentUser.id)
  const canAdd = admin || inTeam
  const remove = async (absence: TeamAbsenceView) => {
    setRemoving(absence.id)
    try {
      await apiSend(`/api/team/absences/${absence.id}`, 'DELETE')
      toast.success('Ausência retirada.')
      onChanged()
    } catch (err) {
      toast.error(message(err))
    } finally {
      setRemoving(null)
    }
  }
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold">Ausências</h2>
          <p className="text-[15px] text-muted-foreground">
            Folgas, férias e consultas de agora em diante. Quem cobre recebe os itens da pessoa
            nesses dias.
          </p>
        </div>
        {canAdd ? (
          <Button onClick={() => setAdding(true)} disabled={members.length === 0}>
            Registrar ausência
          </Button>
        ) : null}
      </div>
      {absences.state === 'loading' ? (
        <Spinner />
      ) : absences.state === 'error' ? (
        <LoadError what="as ausências" onRetry={onRetry} />
      ) : absences.data.absences.length === 0 ? (
        <EmptyState title="Ninguém fora nos próximos dias." zappy="happy" />
      ) : (
        <ul className="divide-y divide-border">
          {absences.data.absences.map((absence) => {
            const mine = absence.person.userId === currentUser.id
            return (
              <li key={absence.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold">
                    {absence.person.name}{' '}
                    <span className="font-normal text-muted-foreground">
                      {absenceRangeLabel(absence.startsOn, absence.endsOn)}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {absence.coveredBy
                      ? `Quem cobre: ${absence.coveredBy.name}`
                      : 'Sem cobertura: os itens vão para o substituto de cada fila.'}
                  </p>
                  {absence.note ? <p className="text-sm">{absence.note}</p> : null}
                </div>
                {admin || mine ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={removing === absence.id}
                    onClick={() => remove(absence)}
                  >
                    Retirar
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      {adding ? (
        <AbsenceDialog
          members={members}
          currentUser={currentUser}
          admin={admin}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            onChanged()
          }}
        />
      ) : null}
    </Card>
  )
}

function AbsenceDialog({
  members,
  currentUser,
  admin,
  onClose,
  onSaved,
}: {
  members: TeamMemberView[]
  currentUser: CurrentUser
  admin: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const choices = admin ? members : members.filter((member) => member.userId === currentUser.id)
  const [personId, setPersonId] = useState(
    choices.find((member) => member.userId === currentUser.id)?.userId ?? choices[0]?.userId ?? '',
  )
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')
  const [coverId, setCoverId] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const today = todaySaoPaulo()
  const lastDay = endsOn || startsOn
  const dateProblem =
    startsOn && lastDay < today
      ? 'A ausência já terminou. Escolha datas de hoje em diante.'
      : startsOn && endsOn && endsOn < startsOn
        ? 'O último dia fora não pode ser antes da saída.'
        : null
  const person = (userId: string) => {
    const found = members.find((member) => member.userId === userId)
    return found ? { userId: found.userId, name: found.name } : null
  }
  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await apiSend('/api/team/absences', 'POST', {
        person: person(personId),
        startsOn,
        endsOn: endsOn || startsOn,
        coveredBy: person(coverId),
        note: note.trim() || null,
      })
      toast.success('Ausência registrada.')
      onSaved()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Registrar ausência"
      description="A volta é o último dia fora. Num dia só, deixe a volta igual à saída."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy || !personId || !startsOn || dateProblem !== null}>
            Registrar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Quem sai" htmlFor="ausencia-pessoa">
          <Select
            id="ausencia-pessoa"
            value={personId}
            onChange={(e) => {
              setPersonId(e.target.value)
              if (e.target.value === coverId) setCoverId('')
            }}
            disabled={!admin}
          >
            {choices.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sai em" htmlFor="ausencia-inicio">
            <Input
              id="ausencia-inicio"
              type="date"
              value={startsOn}
              min={today}
              onChange={(e) => setStartsOn(e.target.value)}
            />
          </Field>
          <Field label="Último dia fora" htmlFor="ausencia-fim">
            <Input
              id="ausencia-fim"
              type="date"
              value={endsOn}
              min={startsOn || today}
              onChange={(e) => setEndsOn(e.target.value)}
            />
          </Field>
        </div>
        {dateProblem ? (
          <p role="alert" className="text-sm text-destructive">
            {dateProblem}
          </p>
        ) : null}
        <Field label="Quem cobre" htmlFor="ausencia-cobre">
          <Select id="ausencia-cobre" value={coverId} onChange={(e) => setCoverId(e.target.value)}>
            <option value="">Ninguém (vai para o substituto de cada fila)</option>
            {members
              .filter((member) => member.userId !== personId)
              .map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Nota" htmlFor="ausencia-nota" hint="Só a administração e você veem a nota.">
          <Textarea
            id="ausencia-nota"
            rows={2}
            maxLength={280}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

function MembersSection({
  members,
  admin,
  onRetry,
  onSaved,
}: {
  members: Load<{ members: TeamMemberView[] }>
  admin: boolean
  onRetry: () => void
  onSaved: () => void
}) {
  const [editing, setEditing] = useState<TeamMemberView | 'new' | null>(null)
  const capacity = members.state === 'ready' ? teamCapacity(members.data.members) : null
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold">Cadastro da equipe</h2>
          <p className="text-[15px] text-muted-foreground">
            Quem trabalha nas filas e as horas planejadas por semana. Só quem está aqui pode ser
            dono, substituto, cobrir uma ausência ou receber um item.
          </p>
          {capacity ? (
            <p className="text-[15px] font-semibold">
              Planejado: {capacity.planned} horas por semana, mais {capacity.reserve} de reserva.
            </p>
          ) : null}
        </div>
        <Button onClick={() => setEditing('new')} disabled={!admin || members.state !== 'ready'}>
          Adicionar pessoa
        </Button>
      </div>
      {members.state === 'loading' ? (
        <Spinner />
      ) : members.state === 'error' ? (
        <LoadError what="o cadastro da equipe" onRetry={onRetry} />
      ) : members.data.members.length === 0 ? (
        <EmptyState
          title="Ninguém no cadastro ainda."
          description="Adicione as pessoas da equipe para escolher donos e substitutos das filas."
          zappy="happy"
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pessoa</TableHead>
              <TableHead>Horas planejadas</TableHead>
              <TableHead>Reserva</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.data.members.map((member) => (
              <TableRow key={member.userId}>
                <TableCell className="font-semibold">{member.name}</TableCell>
                <TableCell>{member.plannedHours} h</TableCell>
                <TableCell>{member.reserveHours} h</TableCell>
                <TableCell>
                  {member.active ? (
                    <Badge variant="success">Ativa</Badge>
                  ) : (
                    <Badge variant="muted">Fora das filas</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!admin}
                    onClick={() => setEditing(member)}
                  >
                    Mudar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing && members.state === 'ready' ? (
        <MemberDialog
          member={editing === 'new' ? null : editing}
          existing={members.data.members}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onSaved()
          }}
        />
      ) : null}
    </Card>
  )
}

function MemberDialog({
  member,
  existing,
  onClose,
  onSaved,
}: {
  member: TeamMemberView | null
  existing: TeamMemberView[]
  onClose: () => void
  onSaved: () => void
}) {
  const [candidates, setCandidates] = useState<Load<{ candidates: Candidate[] }>>(
    member ? { state: 'ready', data: { candidates: [] } } : { state: 'loading' },
  )
  const [userId, setUserId] = useState(member?.userId ?? '')
  const [name, setName] = useState(member?.name ?? '')
  const [planned, setPlanned] = useState(String(member?.plannedHours ?? 0))
  const [reserve, setReserve] = useState(String(member?.reserveHours ?? 0))
  const [active, setActive] = useState(member?.active ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const plannedProblem = hoursError(planned, { min: 0, max: 60, what: 'As horas planejadas' })
  const reserveProblem = hoursError(reserve, { min: 0, max: 60, what: 'As horas de reserva' })

  useEffect(() => {
    if (member) return
    const controller = new AbortController()
    apiGet<{ candidates: Candidate[] }>('/api/team/candidates', { signal: controller.signal })
      .then((data) => setCandidates({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setCandidates({ state: 'error' })
      })
    return () => controller.abort()
  }, [member])

  const available =
    candidates.state === 'ready'
      ? candidates.data.candidates.filter(
          (candidate) => !existing.some((entry) => entry.userId === candidate.userId),
        )
      : []

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/team/members/${userId}`, 'PUT', {
        name: name.trim(),
        active,
        plannedHours: Number(planned),
        reserveHours: Number(reserve),
      })
      toast.success(`${name.trim()}: cadastro salvo.`)
      onSaved()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={member ? member.name : 'Adicionar pessoa'}
      description="As horas são por semana e entram na capacidade da equipe."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button
            onClick={save}
            disabled={
              busy || !userId || !name.trim() || plannedProblem !== null || reserveProblem !== null
            }
          >
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {member ? null : candidates.state === 'loading' ? (
          <Spinner />
        ) : candidates.state === 'error' ? (
          <p role="alert" className="text-sm text-destructive">
            A lista de contas da equipe não carregou. Feche e tente de novo.
          </p>
        ) : (
          <Field label="Conta da equipe" htmlFor="membro-conta">
            <Select
              id="membro-conta"
              value={userId}
              onChange={(e) => {
                const chosen = available.find((candidate) => candidate.userId === e.target.value)
                setUserId(e.target.value)
                if (chosen) setName(suggestedQueueName(chosen.name))
              }}
            >
              <option value="">Escolha a conta</option>
              {available.map((candidate) => (
                <option key={candidate.userId} value={candidate.userId}>
                  {candidate.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Nome nas filas" htmlFor="membro-nome" hint="Como aparece na Caixa.">
          <Input
            id="membro-nome"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Horas planejadas por semana"
            htmlFor="membro-horas"
            error={plannedProblem ?? undefined}
          >
            <Input
              id="membro-horas"
              type="number"
              min={0}
              max={60}
              value={planned}
              onChange={(e) => setPlanned(e.target.value)}
            />
          </Field>
          <Field
            label="Horas de reserva por semana"
            htmlFor="membro-reserva"
            error={reserveProblem ?? undefined}
          >
            <Input
              id="membro-reserva"
              type="number"
              min={0}
              max={60}
              value={reserve}
              onChange={(e) => setReserve(e.target.value)}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-[15px]">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="size-4"
          />
          Trabalha nas filas agora
        </label>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
