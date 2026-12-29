'use client'
import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  type GuidePlanning,
  GuidePlanningHistorySchema,
  type GuidePlanningRevision,
  GuidePlanningSaveSchema,
} from '@sistemazero/core/pedagogical-planning'
import { PedagogicalPlanningEditor } from '@sistemazero/ui/pedagogical-planning'
import { useEffect, useId, useState } from 'react'
export function PedagogicalPlan({
  activityId,
  editable,
}: {
  activityId: string
  editable: boolean
}) {
  const id = useId()
  const [history, setHistory] = useState<GuidePlanningRevision[] | null>(null)
  const [plan, setPlan] = useState<GuidePlanning>()
  const [band, setBand] = useState<AgeBand | ''>('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    // A tentativa explícita também revalida a versão depois de um conflito.
    void attempt
    setHistory(null)
    setPlan(undefined)
    setError('')
    fetch(`/api/escola/atividades/${activityId}/planejamento`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw Error('Não foi possível ler o planejamento.')
        const result = GuidePlanningHistorySchema.parse(await response.json())
        if (controller.signal.aborted) return
        setHistory(result.history)
        setPlan(result.history[0]?.plan)
        if (result.history[0]) setBand(result.history[0].plan.ageBand)
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(error instanceof Error ? error.message : 'Não foi possível ler o planejamento.')
      })
    return () => controller.abort()
  }, [activityId, attempt])
  async function save() {
    const parsed = GuidePlanningSaveSchema.safeParse({
      plan,
      expectedRevision: history?.[0]?.revision ?? 0,
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revise o planejamento.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/escola/atividades/${activityId}/planejamento`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      if (!response.ok)
        throw Error(
          response.status === 409
            ? 'O planejamento mudou ou a atividade foi encerrada. Recarregue antes de salvar.'
            : 'O planejamento não foi salvo. Tente novamente.',
        )
      const result = GuidePlanningHistorySchema.parse(await response.json())
      setHistory(result.history)
      setPlan(result.history[0]?.plan)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="escola-card" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="escola-cap">
        Planejamento pedagógico
      </h2>
      <p className="escola-sm escola-sub">
        Referências da tarefa e apoios para a aula. Este planejamento é da equipe; a faixa escolhida
        aqui não muda a faixa dos alunos.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      {history === null ? (
        <>
          <p role="status">{error ? 'Planejamento indisponível.' : 'Lendo planejamento…'}</p>
          {error ? (
            <button type="button" className="escola-btn2" onClick={() => setAttempt((a) => a + 1)}>
              Tentar novamente
            </button>
          ) : null}
        </>
      ) : (
        <>
          <label className="escola-field" htmlFor={`${id}-band`}>
            Faixa de referência
            <select
              id={`${id}-band`}
              className="escola-input"
              value={band}
              disabled={!editable || busy}
              onChange={(event) => setBand(event.target.value as AgeBand | '')}
            >
              {<option value="">Escolha uma faixa</option>}
              {AGE_BANDS.map((b) => (
                <option key={b} value={b}>
                  {AGE_BAND_DEFINITIONS[b].defaultName}
                </option>
              ))}
            </select>
          </label>
          {band ? (
            <PedagogicalPlanningEditor
              band={band}
              value={plan}
              onChange={setPlan}
              disabled={!editable || busy}
              appearance="school"
            />
          ) : null}
          {editable && plan ? (
            <button
              type="button"
              className="escola-btn"
              disabled={busy || plan.ageBand !== band}
              onClick={() => void save()}
            >
              {busy ? 'Salvando…' : 'Salvar planejamento'}
            </button>
          ) : null}
          <details>
            <summary>
              Histórico do planejamento ({history.length}
              {history.length === 20 ? ' mais recentes' : ''})
            </summary>
            {history.length ? (
              history.map((row) => (
                <div key={row.revision} className="escola-line">
                  <p>
                    Versão {row.revision} · {new Date(row.createdAt).toLocaleString('pt-BR')} ·
                    autor {row.createdBy}
                  </p>
                  <p>
                    {row.plan.observableAction || 'Rascunho'} · guia {row.plan.guideEdition}
                  </p>
                  <p>Instrução da atividade: versão {row.instructionVersion}</p>
                </div>
              ))
            ) : (
              <p>
                O conteúdo anterior continua válido. O planejamento pelo guia ainda não foi
                registrado.
              </p>
            )}
          </details>
          {error ? (
            <button type="button" className="escola-btn2" onClick={() => setAttempt((a) => a + 1)}>
              Recarregar versão salva
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
