'use client'
import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  LEARNING_DIFFICULTIES,
  LEARNING_DIFFICULTY_LABELS,
  LearningDifficultySchema,
} from '@sistemazero/core/learning-difficulty'
import {
  currentPedagogicalObservations,
  PEDAGOGICAL_OBSERVATION_STATES,
  PEDAGOGICAL_SUPPORT_KINDS,
  type PedagogicalObservation,
  PedagogicalObservationHistorySchema,
  type PedagogicalObservationRevision,
  PedagogicalObservationSaveSchema,
  PedagogicalSupportKindSchema,
} from '@sistemazero/core/pedagogical-observations'
import {
  type GuideReferenceCatalog,
  GuideReferenceCatalogSchema,
} from '@sistemazero/core/pedagogical-planning'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { useEffect, useId, useState } from 'react'
import { Button } from './button'
import { Input } from './input'
import { Select } from './select'
import { Textarea } from './textarea'

type Draft = Omit<PedagogicalObservation, 'decisionBy' | 'operationBy' | 'state'> & {
  decisionBy: string
  operationBy: string
  state: string
}
const fields = [
  ['objective', 'Objetivo observado'],
  ['situation', 'Situação e tarefa'],
  ['supports', 'Apoios oferecidos, inclusive acessibilidade'],
  ['action', 'O que você viu ou ouviu o aluno fazer'],
  ['nextStep', 'Próximo passo'],
] as const
const who = [
  ['learner', 'Aluno'],
  ['shared', 'Aluno em colaboração'],
  ['other', 'Outra pessoa'],
] as const
function PedagogicalObservationPanel({
  endpoint,
  appearance = 'console',
  allowEvidence = false,
  evidenceOptions = [],
}: {
  endpoint: string
  appearance?: 'console' | 'school'
  allowEvidence?: boolean
  evidenceOptions?: readonly { id: string; label: string }[]
}) {
  const id = useId(),
    school = appearance === 'school'
  const [open, setOpen] = useState(false),
    [history, setHistory] = useState<PedagogicalObservationRevision[] | null>(null),
    [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0)
  const [band, setBand] = useState<AgeBand | ''>(''),
    [query, setQuery] = useState(''),
    [catalog, setCatalog] = useState<GuideReferenceCatalog | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null),
    [editing, setEditing] = useState<{ id: string; revision: number } | null>(null),
    [reason, setReason] = useState('')
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    void attempt
    setHistory(null)
    setError('')
    fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw Error('Não foi possível ler as observações neste contexto.')
        const result = PedagogicalObservationHistorySchema.parse(await response.json())
        if (!controller.signal.aborted) {
          setHistory(result.history)
          setHasMore(result.hasMore)
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(error instanceof Error ? error.message : 'Leitura indisponível.')
      })
    return () => controller.abort()
  }, [endpoint, open, attempt])
  const selected = draft?.objectiveRef ?? ''
  useEffect(() => {
    setCatalog(null)
    if (!band) return
    const controller = new AbortController(),
      timer = setTimeout(() => {
        const params = new URLSearchParams({ band, q: query, selected })
        fetch(`/api/pedagogical-guide?${params}`, { signal: controller.signal, cache: 'no-store' })
          .then(async (response) => {
            if (!response.ok) throw Error('Guia indisponível')
            const catalog = GuideReferenceCatalogSchema.parse(await response.json())
            if (catalog.ageBand !== band) throw Error('Faixa divergente')
            if (!controller.signal.aborted) setCatalog(catalog)
          })
          .catch(() => {
            if (!controller.signal.aborted)
              setError('Não foi possível consultar as referências do guia. Tente novamente.')
          })
      }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [band, query, selected])
  const control = school ? 'escola-input min-w-0' : 'w-full min-w-0',
    field = school ? 'escola-field min-w-0' : 'grid min-w-0 gap-2'
  const update = (patch: Partial<Draft>) =>
    setDraft((value) => (value ? { ...value, ...patch } : value))
  function start() {
    if (!catalog) return
    setDraft({
      ageBand: catalog.ageBand,
      guideEdition: catalog.guideEdition,
      sourceSha256: catalog.sourceSha256,
      objectiveRef: '',
      objective: '',
      observedOn: saoPauloDayKey(new Date()),
      state: '',
      situation: '',
      supports: '',
      action: '',
      nextStep: '',
      decisionBy: '',
      operationBy: '',
      evidenceId: null,
      transfer: null,
    })
    setEditing({ id: crypto.randomUUID(), revision: 0 })
    setReason('')
    setError('')
  }
  async function save() {
    if (!editing || !history || !draft) return
    const parsed = PedagogicalObservationSaveSchema.safeParse({
      id: editing.id,
      expectedRevision: editing.revision,
      observation: draft,
      correctionReason: reason,
    })
    if (!parsed.success) {
      setError(
        parsed.error.issues.some((issue) => issue.path.includes('correctionReason'))
          ? 'Explique a correção com pelo menos 10 caracteres.'
          : 'Escolha a referência, o estado e quem participou. Descreva cada campo com pelo menos 10 caracteres.',
      )
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      const raw = await response.json().catch(() => null)
      if (!response.ok)
        throw Error(
          response.status === 409
            ? 'A observação mudou. Recarregue a versão salva antes de corrigir.'
            : (raw?.error?.message ?? 'A observação não foi salva. Tente novamente.'),
        )
      const result = PedagogicalObservationHistorySchema.parse(raw)
      setHistory(result.history)
      setHasMore(result.hasMore)
      setDraft(null)
      setEditing(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }
  const current = history ? currentPedagogicalObservations(history) : []
  return (
    <section
      className={school ? 'escola-card' : 'grid gap-4 rounded-xl border border-border p-4'}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className={school ? 'escola-cap' : 'font-semibold'}>
        Observações pedagógicas
      </h2>
      <p className={school ? 'escola-sm escola-sub' : 'text-sm text-muted-foreground'}>
        Registro humano desta situação, sem nota global. Separe compreensão, comunicação, decisão e
        operação do aparelho. Usar apoio de acessibilidade não reduz a autonomia.
      </p>
      <Button
        type="button"
        variant="outline"
        className={school ? 'escola-btn2' : undefined}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Fechar observações' : 'Abrir observações'}
      </Button>
      {open ? (
        <>
          {error ? <p role="alert">{error}</p> : null}
          {history === null ? (
            <p role="status">{error ? 'Observações indisponíveis.' : 'Lendo observações…'}</p>
          ) : (
            <>
              {current.length === 0 ? (
                <p>Nenhuma observação registrada. Isso não indica ausência de aprendizagem.</p>
              ) : null}
              {current.map((row) => (
                <article key={row.id} className="grid gap-2 rounded-xl border border-border p-3">
                  <h3 className="font-medium">{row.observation.objective}</h3>
                  <p>{row.observation.state}</p>
                  <p>
                    {row.observation.observedOn.split('-').reverse().join('/')} ·{' '}
                    {AGE_BAND_DEFINITIONS[row.observation.ageBand].defaultName} como referência da
                    tarefa · guia {row.observation.guideEdition}
                  </p>
                  <p>{row.observation.action}</p>
                  <p>Próximo passo: {row.observation.nextStep}</p>
                  <details>
                    <summary>Contexto, autoria e correções</summary>
                    {history
                      .filter((r) => r.id === row.id)
                      .map((version) => (
                        <div key={version.revision} className="grid gap-2 py-3">
                          <p>
                            Versão {version.revision} ·{' '}
                            {new Date(version.createdAt).toLocaleString('pt-BR')} · autor{' '}
                            <span title={`Identificador do autor: ${version.createdBy}`}>
                              {version.createdByName || 'Equipe'}
                            </span>
                          </p>
                          {fields.map(([key, label]) => (
                            <p key={key}>
                              {label}: {version.observation[key]}
                            </p>
                          ))}
                          <p>
                            Quem decidiu:{' '}
                            {who.find(([key]) => key === version.observation.decisionBy)?.[1]}; quem
                            operou:{' '}
                            {who.find(([key]) => key === version.observation.operationBy)?.[1]}.
                          </p>
                          <p>
                            Dificuldade da tarefa:{' '}
                            {version.observation.taskDifficulty
                              ? LEARNING_DIFFICULTY_LABELS[version.observation.taskDifficulty]
                              : 'não registrada'}
                            . Ferramenta:{' '}
                            {version.observation.tool
                              ? {
                                  pensa: 'Pensa',
                                  molda: 'Molda',
                                  studio: 'Estúdio',
                                  pinta: 'Pinta',
                                }[version.observation.tool]
                              : 'não registrada'}
                            .
                          </p>
                          <p>
                            Categorias de apoio:{' '}
                            {version.observation.supportKinds?.length
                              ? version.observation.supportKinds
                                  .map((k) => PEDAGOGICAL_SUPPORT_KINDS[k])
                                  .join(', ')
                              : 'não registradas'}
                            .
                          </p>
                          <p className="break-all text-xs text-muted-foreground">
                            Versão do conteúdo: {version.contentRevision} · planejamento{' '}
                            {version.planningRevision || 'não registrado'}
                          </p>
                          {version.correctionReason ? (
                            <p>Correção: {version.correctionReason}</p>
                          ) : null}
                          {version.observation.transfer ? (
                            <p>
                              Outra situação: {version.observation.transfer.changedSituation}. Ação
                              observada: {version.observation.transfer.observedAction}
                            </p>
                          ) : null}
                        </div>
                      ))}
                  </details>
                  <Button
                    type="button"
                    variant="outline"
                    className={school ? 'escola-btn2' : undefined}
                    disabled={busy || draft !== null}
                    onClick={() => {
                      setBand(row.observation.ageBand)
                      setDraft({ ...row.observation })
                      setEditing({ id: row.id, revision: row.revision })
                      setReason('')
                      setError('')
                    }}
                  >
                    Corrigir com histórico
                  </Button>
                </article>
              ))}
              {hasMore ? (
                <p>
                  Exibindo até 100 versões. Há registros anteriores fora deste recorte; o recorte
                  não representa toda a história do aluno.
                </p>
              ) : null}
              {!draft ? (
                <>
                  <div className={field}>
                    <label htmlFor={`${id}-band`}>Faixa de referência da tarefa</label>
                    <Select
                      id={`${id}-band`}
                      value={band}
                      className={control}
                      onChange={(event) => {
                        setBand(event.target.value as AgeBand | '')
                        setQuery('')
                      }}
                    >
                      <option value="">Escolha a faixa</option>
                      {AGE_BANDS.map((b) => (
                        <option value={b} key={b}>
                          {AGE_BAND_DEFINITIONS[b].defaultName}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button
                    type="button"
                    className={school ? 'escola-btn' : undefined}
                    disabled={!catalog || busy}
                    onClick={start}
                  >
                    Nova observação
                  </Button>
                </>
              ) : (
                <form
                  className="grid gap-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void save()
                  }}
                >
                  <div className={field}>
                    <label htmlFor={`${id}-q`}>Buscar referência no guia</label>
                    <Input
                      id={`${id}-q`}
                      className={control}
                      value={query}
                      maxLength={200}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                  <div className={field}>
                    <label htmlFor={`${id}-reference`}>Referência do guia</label>
                    <Select
                      id={`${id}-reference`}
                      className={control}
                      value={draft.objectiveRef}
                      disabled={!catalog || busy}
                      onChange={(event) => update({ objectiveRef: event.target.value })}
                    >
                      <option value="">Escolha uma referência</option>
                      {[
                        ...new Map(
                          [...(catalog?.selected ?? []), ...(catalog?.items ?? [])].map((row) => [
                            row.id,
                            row,
                          ]),
                        ).values(),
                      ].map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.sectionTitle} · {row.text}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Até 20 referências por busca. Refine os termos para encontrar outra referência.
                  </p>
                  <div className={field}>
                    <label htmlFor={`${id}-day`}>Dia da observação</label>
                    <Input
                      id={`${id}-day`}
                      type="date"
                      className={control}
                      max={saoPauloDayKey(new Date())}
                      value={draft.observedOn}
                      disabled={busy}
                      onChange={(event) => update({ observedOn: event.target.value })}
                    />
                  </div>
                  <div className={field}>
                    <label htmlFor={`${id}-state`}>Nesta situação</label>
                    <Select
                      id={`${id}-state`}
                      className={control}
                      value={draft.state}
                      disabled={busy}
                      onChange={(event) => update({ state: event.target.value })}
                    >
                      <option value="">Escolha o estado observado</option>
                      {PEDAGOGICAL_OBSERVATION_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <details className="grid gap-3 rounded-xl border border-border p-3">
                    <summary className="cursor-pointer font-medium">
                      Classificações da tarefa para acompanhamento (opcionais)
                    </summary>
                    <p className="my-3 text-sm text-muted-foreground">
                      Classifique o contexto desta tarefa. Dados não preenchidos ficam
                      desconhecidos. Acessibilidade e ajuda para operar o aparelho não alteram
                      automaticamente o estado observado.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className={field}>
                        <label htmlFor={`${id}-difficulty`}>
                          Dificuldade da tarefa nesta faixa e tema
                        </label>
                        <Select
                          id={`${id}-difficulty`}
                          className={control}
                          disabled={busy}
                          value={draft.taskDifficulty ?? ''}
                          onChange={(e) =>
                            update({
                              taskDifficulty: e.target.value
                                ? LearningDifficultySchema.parse(e.target.value)
                                : null,
                            })
                          }
                        >
                          <option value="">Não registrada</option>
                          {LEARNING_DIFFICULTIES.map((v) => (
                            <option key={v} value={v}>
                              {LEARNING_DIFFICULTY_LABELS[v]}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className={field}>
                        <label htmlFor={`${id}-tool`}>Ferramenta usada nesta tarefa</label>
                        <Select
                          id={`${id}-tool`}
                          className={control}
                          disabled={busy}
                          value={draft.tool ?? ''}
                          onChange={(e) =>
                            update({
                              tool: (e.target.value || null) as PedagogicalObservation['tool'],
                            })
                          }
                        >
                          <option value="">Não registrada</option>
                          {Object.entries({
                            pensa: 'Pensa',
                            molda: 'Molda',
                            studio: 'Estúdio',
                            pinta: 'Pinta',
                          }).map(([v, label]) => (
                            <option key={v} value={v}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                    <fieldset className="mt-4 grid gap-2" disabled={busy}>
                      <legend className="mb-2 font-medium">Categorias dos apoios oferecidos</legend>
                      {Object.entries(PEDAGOGICAL_SUPPORT_KINDS).map(([key, label]) => (
                        <label key={key} className="flex min-h-9 items-start gap-2 text-sm">
                          <input
                            className="mt-1 accent-primary"
                            type="checkbox"
                            checked={draft.supportKinds?.some((v) => v === key) ?? false}
                            onChange={(e) => {
                              const kind = PedagogicalSupportKindSchema.parse(key)
                              update({
                                supportKinds: e.target.checked
                                  ? kind === 'none'
                                    ? ['none']
                                    : [
                                        ...(draft.supportKinds ?? []).filter((v) => v !== 'none'),
                                        kind,
                                      ]
                                  : (draft.supportKinds ?? []).filter((v) => v !== kind),
                              })
                            }}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </fieldset>
                  </details>
                  {fields.map(([key, label]) => (
                    <div className={field} key={key}>
                      <label htmlFor={`${id}-${key}`}>{label}</label>
                      <Textarea
                        id={`${id}-${key}`}
                        rows={3}
                        className={control}
                        value={draft[key]}
                        maxLength={2000}
                        disabled={busy}
                        onChange={(event) => update({ [key]: event.target.value })}
                      />
                    </div>
                  ))}
                  {(
                    [
                      ['decisionBy', 'Quem decidiu'],
                      ['operationBy', 'Quem operou o aparelho'],
                    ] as const
                  ).map(([key, label]) => (
                    <div className={field} key={key}>
                      <label htmlFor={`${id}-${key}`}>{label}</label>
                      <Select
                        id={`${id}-${key}`}
                        className={control}
                        value={draft[key]}
                        disabled={busy}
                        onChange={(event) => update({ [key]: event.target.value })}
                      >
                        <option value="">Escolha quem participou</option>
                        {who.map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ))}
                  {allowEvidence ? (
                    <div className={field}>
                      <label htmlFor={`${id}-evidence`}>Evidência desta aula (opcional)</label>
                      <Select
                        id={`${id}-evidence`}
                        className={control}
                        value={draft.evidenceId ?? ''}
                        disabled={busy}
                        onChange={(event) => update({ evidenceId: event.target.value || null })}
                      >
                        <option value="">Sem evidência vinculada</option>
                        {draft.evidenceId &&
                        !evidenceOptions.some((option) => option.id === draft.evidenceId) ? (
                          <option value={draft.evidenceId}>
                            Evidência vinculada anteriormente
                          </option>
                        ) : null}
                        {evidenceOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                  <div className={field}>
                    <label htmlFor={`${id}-prior`}>Comparar com uma observação anterior</label>
                    <Select
                      id={`${id}-prior`}
                      className={control}
                      value={draft.transfer?.priorObservationId ?? ''}
                      disabled={busy}
                      onChange={(event) =>
                        update({
                          transfer: event.target.value
                            ? {
                                priorObservationId: event.target.value,
                                changedSituation: draft.transfer?.changedSituation ?? '',
                                observedAction: draft.transfer?.observedAction ?? '',
                              }
                            : null,
                        })
                      }
                    >
                      <option value="">Sem comparação de situações</option>
                      {current
                        .filter((row) => row.id !== editing?.id)
                        .map((row) => (
                          <option key={row.id} value={row.id}>
                            {row.observation.observedOn} · {row.observation.objective}
                          </option>
                        ))}
                    </Select>
                  </div>
                  {draft.transfer
                    ? (['changedSituation', 'observedAction'] as const).map((key) => (
                        <div className={field} key={key}>
                          <label htmlFor={`${id}-${key}`}>
                            {key === 'changedSituation'
                              ? 'O que mudou na outra situação'
                              : 'Ação observada na outra situação'}
                          </label>
                          <Textarea
                            id={`${id}-${key}`}
                            className={control}
                            maxLength={2000}
                            value={draft.transfer?.[key]}
                            disabled={busy}
                            onChange={(event) => {
                              if (draft.transfer)
                                update({
                                  transfer: { ...draft.transfer, [key]: event.target.value },
                                })
                            }}
                          />
                        </div>
                      ))
                    : null}
                  {editing && editing.revision > 0 ? (
                    <div className={field}>
                      <label htmlFor={`${id}-reason`}>Motivo da correção</label>
                      <Textarea
                        id={`${id}-reason`}
                        className={control}
                        value={reason}
                        maxLength={2000}
                        disabled={busy}
                        onChange={(event) => setReason(event.target.value)}
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="submit"
                      className={school ? 'escola-btn' : undefined}
                      disabled={busy || !catalog}
                    >
                      {busy
                        ? 'Salvando…'
                        : editing?.revision
                          ? 'Salvar correção assinada'
                          : 'Registrar observação assinada'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className={school ? 'escola-btn2' : undefined}
                      disabled={busy}
                      onClick={() => {
                        setDraft(null)
                        setEditing(null)
                        setError('')
                      }}
                    >
                      Cancelar edição
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
          {error ? (
            <Button
              type="button"
              variant="outline"
              className={school ? 'escola-btn2' : undefined}
              disabled={busy}
              onClick={() => {
                setDraft(null)
                setEditing(null)
                setAttempt((v) => v + 1)
              }}
            >
              Recarregar versões salvas
            </Button>
          ) : null}
        </>
      ) : null}
    </section>
  )
}

export function PedagogicalObservations(props: Parameters<typeof PedagogicalObservationPanel>[0]) {
  return <PedagogicalObservationPanel key={props.endpoint} {...props} />
}
