'use client'

import type {
  ScholarshipAwardRestrictedView,
  ScholarshipBudgetView,
  ScholarshipHistoryEntry,
} from '@sistemazero/core/scholarships'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { reaisToCents } from '@/lib/format'
import { AwardTerms } from './scholarship-award-terms'
import { loadScholarshipLibraries } from './scholarship-libraries'
import {
  type Award,
  day,
  errorMessage,
  HISTORY_KIND,
  NOTE_KIND,
  type Program,
  programInput,
  SCOPE_PRESETS,
  type ScholarshipLibrary,
  type ScopeChoice,
  scopeLabel,
  shortId,
} from './scholarship-model'

type Requests = ReturnType<typeof useCommunityRequests>
type Keep = (fingerprint: string) => string
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const field = 'block space-y-2 text-sm font-medium'
const select = 'min-h-11 w-full rounded-lg border bg-background p-2'

function Shell({
  title,
  description,
  submitLabel,
  saving,
  error,
  onClose,
  onSubmit,
  children,
}: {
  title: string
  description: string
  submitLabel: string | null
  saving: boolean
  error: string | null
  onClose: () => void
  onSubmit: () => void
  children: ReactNode
}) {
  const id = useId()
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      description={description}
      className="max-w-xl"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {submitLabel ? (
            <Button type="submit" form={`${id}-form`} disabled={saving}>
              {saving ? <Spinner /> : null}
              {submitLabel}
            </Button>
          ) : null}
        </div>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          onSubmit()
        }}
        className="space-y-4"
      >
        {children}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}

function useSave(onDone: () => void) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (work: () => Promise<unknown>) => {
    setSaving(true)
    setError(null)
    try {
      await work()
      onDone()
    } catch (failure) {
      if (!isCanceledCommunityRequest(failure))
        setError(errorMessage(failure, 'Não foi possível salvar. Tente de novo: não duplica.'))
    } finally {
      setSaving(false)
    }
  }
  return { saving, error, setError, run }
}

export function ProgramDialog({
  program,
  send,
  keep,
  onClose,
  onDone,
}: {
  program: Program | null
  send: Requests['send']
  keep: Keep
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const [name, setName] = useState(program?.name ?? '')
  const [criteria, setCriteria] = useState(program?.criteria ?? '')
  const [eligibility, setEligibility] = useState(program?.eligibility ?? '')
  const [preset, setPreset] = useState<ScopeChoice>(program ? 'preserve' : 'plan')
  const [libraryId, setLibraryId] = useState(program?.scope.libraryId ?? '')
  const [libraries, setLibraries] = useState<readonly ScholarshipLibrary[] | null>(null)
  const [librariesFailed, setLibrariesFailed] = useState(false)
  const libraryRequest = useRef<AbortController | null>(null)
  const { get } = useCommunityRequests('kids')
  const [periodMonths, setPeriodMonths] = useState(program?.scope.periodMonths ?? 6)
  const [maxRenewals, setMaxRenewals] = useState(
    program?.renewal.kind === 'review' ? program.renewal.maxRenewals : 0,
  )
  const { saving, error, setError, run } = useSave(onDone)
  const needsLibrary = preset === 'library'
  const reloadLibraries = useCallback(() => {
    libraryRequest.current?.abort()
    const controller = new AbortController()
    libraryRequest.current = controller
    setLibraries(null)
    setLibrariesFailed(false)
    void loadScholarshipLibraries((path) => get<unknown>(path), controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setLibraries(items)
      },
      () => {
        if (!controller.signal.aborted) setLibrariesFailed(true)
      },
    )
  }, [get])
  useEffect(() => {
    if (!needsLibrary) return
    reloadLibraries()
    return () => libraryRequest.current?.abort()
  }, [needsLibrary, reloadLibraries])
  const submit = () => {
    if (name.trim().length < 3 || criteria.trim().length < 10 || eligibility.trim().length < 3)
      return setError('Preencha nome, critérios (10 letras ou mais) e elegibilidade.')
    const library = libraries?.find((item) => item.id === libraryId)
    if (needsLibrary && (!library || librariesFailed))
      return setError('Aguarde o catálogo e selecione uma biblioteca publicada.')
    const input = programInput({
      name,
      criteria,
      eligibility,
      preset,
      library,
      existingScope: program?.scope,
      periodMonths,
      maxRenewals,
    })
    void run(() =>
      program
        ? send(`/api/scholarships/programs/${program.id}`, 'PATCH', {
            operationId: keep(JSON.stringify(['edit', program.id, program.version, input])),
            expectedVersion: program.version,
            program: input,
          })
        : send('/api/scholarships/programs', 'POST', {
            operationId: keep(JSON.stringify(['create', input])),
            owner: { kind: 'platform' },
            program: input,
          }),
    )
  }
  return (
    <Shell
      title={program ? 'Editar programa' : 'Novo programa de bolsas'}
      description="Programa próprio do Sistema Zero. Mudanças valem para as próximas indicações; bolsas já concedidas mantêm os termos."
      submitLabel={program ? 'Salvar' : 'Criar programa'}
      saving={saving}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <label htmlFor={`${id}-name`} className={field}>
        Nome que a família vê
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
        />
      </label>
      <label htmlFor={`${id}-criteria`} className={field}>
        Critérios educacionais
        <Textarea
          id={`${id}-criteria`}
          value={criteria}
          onChange={(e) => setCriteria(e.target.value)}
          maxLength={2000}
        />
      </label>
      <label htmlFor={`${id}-eligibility`} className={field}>
        Quem pode receber
        <Input
          id={`${id}-eligibility`}
          value={eligibility}
          onChange={(e) => setEligibility(e.target.value)}
          maxLength={1000}
        />
      </label>
      <label htmlFor={`${id}-scope`} className={field}>
        O que a bolsa cobre
        <select
          id={`${id}-scope`}
          className={select}
          value={preset}
          onChange={(e) => {
            const choice = e.target.value
            const known = SCOPE_PRESETS.find((item) => item.id === choice)
            if (known) setPreset(known.id)
            else if (choice === 'library' || (choice === 'preserve' && program)) setPreset(choice)
          }}
        >
          {program ? (
            <option value="preserve">Manter cobertura atual: {scopeLabel(program.scope)}</option>
          ) : null}
          {SCOPE_PRESETS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
          <option value="library">Biblioteca publicada, 2 perfis</option>
        </select>
      </label>
      {needsLibrary ? (
        <div className="space-y-2">
          <label htmlFor={`${id}-library`} className={field}>
            Biblioteca publicada
            <select
              id={`${id}-library`}
              className={select}
              value={libraries?.some((item) => item.id === libraryId) ? libraryId : ''}
              disabled={libraries === null || librariesFailed}
              onChange={(event) => setLibraryId(event.target.value)}
            >
              <option value="">Selecione uma biblioteca</option>
              {libraries?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          {librariesFailed ? (
            <div role="alert" className="space-y-2 text-sm">
              <p>Não conseguimos consultar as bibliotecas publicadas.</p>
              <Button type="button" variant="outline" onClick={reloadLibraries}>
                Tentar de novo
              </Button>
            </div>
          ) : libraries === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              Consultando bibliotecas publicadas…
            </p>
          ) : libraries.length === 0 ? (
            <p role="status" className="text-sm text-muted-foreground">
              Nenhuma biblioteca publicada está disponível para novas bolsas.
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label htmlFor={`${id}-months`} className={field}>
          Duração de cada período
          <select
            id={`${id}-months`}
            className={select}
            value={periodMonths}
            onChange={(e) => setPeriodMonths(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, index) => index + 1).map((months) => (
              <option key={months} value={months}>
                {months === 1 ? '1 mês' : `${months} meses`}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-renewals`} className={field}>
          Renovações pela equipe
          <select
            id={`${id}-renewals`}
            className={select}
            value={maxRenewals}
            onChange={(e) => setMaxRenewals(Number(e.target.value))}
          >
            <option value={0}>Sem renovação</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                Até {count} {count === 1 ? 'renovação' : 'renovações'}
              </option>
            ))}
          </select>
        </label>
      </div>
    </Shell>
  )
}

export function BudgetDialog({
  program,
  budget,
  send,
  keep,
  onClose,
  onDone,
}: {
  program: Program
  budget: ScholarshipBudgetView | null
  send: Requests['send']
  keep: Keep
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const [startsOn, setStartsOn] = useState(budget?.startsOn ?? '')
  const [endsOn, setEndsOn] = useState(budget?.endsOn ?? '')
  const [places, setPlaces] = useState(budget?.placesLimit ? String(budget.placesLimit) : '')
  const [amount, setAmount] = useState(
    budget?.amountLimitCents ? String(budget.amountLimitCents / 100) : '',
  )
  const [value, setValue] = useState(
    budget?.awardValueCents ? String(budget.awardValueCents / 100) : '',
  )
  const { saving, error, setError, run } = useSave(onDone)
  const submit = () => {
    const placesLimit = places.trim() ? Number(places) : null
    const amountLimitCents = amount.trim() ? reaisToCents(amount) : null
    const awardValueCents = value.trim() ? reaisToCents(value) : null
    if (placesLimit === null && amountLimitCents === null)
      return setError('Defina vagas, valor ou os dois.')
    if (
      (placesLimit !== null && !(Number.isInteger(placesLimit) && placesLimit > 0)) ||
      (amountLimitCents !== null && !(amountLimitCents > 0)) ||
      (awardValueCents !== null && !(awardValueCents > 0))
    )
      return setError('Use números positivos.')
    if (budget) {
      const body = { expectedVersion: budget.version, placesLimit, amountLimitCents }
      return void run(() =>
        send(`/api/scholarships/budgets/${budget.id}`, 'PATCH', {
          ...body,
          operationId: keep(JSON.stringify(['adjust', budget.id, body])),
        }),
      )
    }
    if (!startsOn || !endsOn || endsOn <= startsOn)
      return setError('Escolha início e fim da janela.')
    if ((amountLimitCents === null) !== (awardValueCents === null))
      return setError('Orçamento em valor precisa do valor de referência de cada período.')
    const body = {
      expectedVersion: program.version,
      budget: { startsOn, endsOn, placesLimit, amountLimitCents, awardValueCents },
    }
    void run(() =>
      send(`/api/scholarships/programs/${program.id}/budgets`, 'POST', {
        ...body,
        operationId: keep(JSON.stringify(['budget', program.id, body])),
      }),
    )
  }
  return (
    <Shell
      title={budget ? 'Ajustar orçamento' : 'Novo orçamento'}
      description="Bolsa não é venda nem receita: o valor é referência para o orçamento do programa. Uma concessão nunca passa do limite."
      submitLabel={budget ? 'Salvar ajuste' : 'Criar orçamento'}
      saving={saving}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      {budget ? null : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label htmlFor={`${id}-start`} className={field}>
            Início da janela
            <Input
              id={`${id}-start`}
              type="date"
              value={startsOn}
              onChange={(e) => setStartsOn(e.target.value)}
            />
          </label>
          <label htmlFor={`${id}-end`} className={field}>
            Fim da janela (dia não incluído)
            <Input
              id={`${id}-end`}
              type="date"
              value={endsOn}
              onChange={(e) => setEndsOn(e.target.value)}
            />
          </label>
        </div>
      )}
      <label htmlFor={`${id}-places`} className={field}>
        Vagas (deixe vazio para não limitar por vagas)
        <Input
          id={`${id}-places`}
          inputMode="numeric"
          value={places}
          onChange={(e) => setPlaces(e.target.value)}
        />
      </label>
      <label htmlFor={`${id}-amount`} className={field}>
        Valor total em reais (vazio para não limitar por valor)
        <Input
          id={`${id}-amount`}
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      {budget ? null : (
        <label htmlFor={`${id}-value`} className={field}>
          Valor de referência de cada período, em reais
          <Input
            id={`${id}-value`}
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
      )}
    </Shell>
  )
}

export function NominateDialog({
  programs,
  send,
  keep,
  onClose,
  onDone,
}: {
  programs: readonly Program[]
  send: Requests['send']
  keep: Keep
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const open = programs.filter((program) => program.state === 'active')
  const [programId, setProgramId] = useState(open[0]?.id ?? '')
  const [profiles, setProfiles] = useState('')
  const [justification, setJustification] = useState('')
  const { saving, error, setError, run } = useSave(onDone)
  const submit = () => {
    const profileIds = [
      ...new Set(
        profiles
          .split(/[\s,;]+/)
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean),
      ),
    ]
    if (!programId) return setError('Abra um programa antes de indicar.')
    if (!profileIds.length || profileIds.some((item) => !UUID.test(item)))
      return setError('Informe os perfis da criança (UUID), um por linha.')
    if (justification.trim().length < 10)
      return setError('Escreva a justificativa (10 letras ou mais).')
    const body = { programId, profileIds, justification: justification.trim() }
    void run(() =>
      send('/api/scholarships/awards', 'POST', {
        ...body,
        operationId: keep(JSON.stringify(['nominate', body])),
      }),
    )
  }
  return (
    <Shell
      title="Indicar criança"
      description="A família é conferida no cadastro antes de gravar. Outra pessoa da administração aprova."
      submitLabel={open.length ? 'Indicar' : null}
      saving={saving}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      {open.length ? (
        <>
          <label htmlFor={`${id}-program`} className={field}>
            Programa
            <select
              id={`${id}-program`}
              className={select}
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
            >
              {open.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={`${id}-profiles`} className={field}>
            Perfis da mesma família
            <Textarea
              id={`${id}-profiles`}
              value={profiles}
              onChange={(e) => setProfiles(e.target.value)}
              className="font-mono"
            />
          </label>
          <label htmlFor={`${id}-justification`} className={field}>
            Justificativa
            <Textarea
              id={`${id}-justification`}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              maxLength={2000}
            />
          </label>
          <p className="text-sm text-muted-foreground">
            Texto restrito: só a administração lê. Não aparece para a família, no resumo financeiro
            nem nos registros do sistema.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhum programa aberto a indicações agora.</p>
      )}
    </Shell>
  )
}

export type Decision = 'approve' | 'reject' | 'cancel' | 'revoke' | 'renew'
const DECISIONS: Record<Decision, { title: string; description: string; label: string }> = {
  approve: {
    title: 'Aprovar bolsa',
    description: 'Reserva o orçamento e libera o acesso pela fonte da bolsa, sem cobrança.',
    label: 'Aprovar',
  },
  reject: {
    title: 'Recusar indicação',
    description: 'A indicação fica encerrada. O motivo é restrito à administração.',
    label: 'Recusar',
  },
  cancel: {
    title: 'Retirar indicação',
    description: 'Para indicação feita por engano. O motivo fica restrito.',
    label: 'Retirar',
  },
  revoke: {
    title: 'Revogar bolsa',
    description:
      'Encerra só a bolsa: compras e outras fontes continuam. O período já iniciado fica consumido; o que não começou volta ao orçamento. A criança conclui por 30 dias e exporta por 90.',
    label: 'Revogar',
  },
  renew: {
    title: 'Renovar bolsa',
    description: 'Reserva o orçamento do próximo período, que começa quando o atual terminar.',
    label: 'Renovar',
  },
}

export function DecisionDialog({
  award,
  decision,
  send,
  keep,
  onClose,
  onDone,
}: {
  award: Award
  decision: Decision
  send: Requests['send']
  keep: Keep
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const [reason, setReason] = useState('')
  const { saving, error, setError, run } = useSave(onDone)
  const copy = DECISIONS[decision]
  const submit = () => {
    if (decision !== 'approve' && reason.trim().length < 10)
      return setError('Escreva o motivo (10 letras ou mais).')
    const body =
      decision === 'approve'
        ? { expectedVersion: award.version }
        : { expectedVersion: award.version, reason: reason.trim() }
    void run(() =>
      send(`/api/scholarships/awards/${award.id}/decisions/${decision}`, 'POST', {
        ...body,
        operationId: keep(JSON.stringify([decision, award.id, body])),
      }),
    )
  }
  return (
    <Shell
      title={copy.title}
      description={copy.description}
      submitLabel={copy.label}
      saving={saving}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <p className="text-sm">
        {award.programName} · família {shortId(award.familyId)} ·{' '}
        {award.profileIds.length === 1 ? '1 perfil' : `${award.profileIds.length} perfis`}
      </p>
      <AwardTerms award={award} />
      {decision === 'approve' ? null : (
        <label htmlFor={`${id}-reason`} className={field}>
          Motivo (restrito à administração)
          <Textarea
            id={`${id}-reason`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
          />
        </label>
      )}
    </Shell>
  )
}

export function DetailsDialog({
  award,
  isAdmin,
  get,
  onClose,
}: {
  award: Award
  isAdmin: boolean
  get: Requests['get']
  onClose: () => void
}) {
  const [history, setHistory] = useState<ScholarshipHistoryEntry[] | null>(null)
  const [notes, setNotes] = useState<ScholarshipAwardRestrictedView['notes'] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const [entries, restricted] = await Promise.all([
          get<ScholarshipHistoryEntry[]>(`/api/scholarships/awards/${award.id}/history`),
          isAdmin
            ? get<ScholarshipAwardRestrictedView>(`/api/scholarships/awards/${award.id}/restricted`)
            : Promise.resolve(null),
        ])
        if (!alive) return
        setHistory(entries)
        setNotes(restricted?.notes ?? null)
      } catch (error) {
        if (alive && !isCanceledCommunityRequest(error))
          setFailed(errorMessage(error, 'Não foi possível ler o histórico desta bolsa.'))
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [award.id, get, isAdmin])
  return (
    <Shell
      title="Histórico da bolsa"
      description={`${award.programName} · família ${shortId(award.familyId)}`}
      submitLabel={null}
      saving={false}
      error={failed}
      onClose={onClose}
      onSubmit={() => {}}
    >
      <AwardTerms award={award} />
      {history === null && !failed ? <Spinner /> : null}
      {history ? (
        <ol className="space-y-2 text-sm" data-history={award.id}>
          {history.map((entry) => (
            <li key={entry.operationId} className="flex flex-wrap justify-between gap-2">
              <span>{HISTORY_KIND[entry.kind] ?? entry.kind}</span>
              <span className="text-muted-foreground">
                {day(entry.at)}
                {entry.actorUserId ? ` · ${shortId(entry.actorUserId)}` : ' · ciclo automático'}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {notes ? (
        <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3" data-restricted>
          <p className="text-sm font-semibold">Texto restrito à administração</p>
          {notes.map((note) => (
            <div key={`${note.kind}-${note.at}`} className="space-y-1 text-sm">
              <p className="font-medium">
                {NOTE_KIND[note.kind] ?? note.kind} · {day(note.at)}
              </p>
              <p className="whitespace-pre-wrap">{note.text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </Shell>
  )
}
