'use client'

import type {
  LessonHistoryBatchResult,
  LessonHistoryCoverage,
  LessonHistoryPlan,
  LessonHistoryPreview,
} from '@sistemazero/core/learning-identity'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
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
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { TransicaoTabs } from '@/components/admin/section-tabs'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  decisionCommands,
  defaultSelection,
  gatedFamilies,
  IDENTITY_CASE_LABELS,
  learningHistoryErrorMessage,
  proposalText,
  RESULT_LABELS,
  reasonIssue,
  selectedLearners,
  splitDecisionBatches,
} from '@/lib/learning-history'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const short = (id: string) => id.slice(0, 8)

type Step = 'select' | 'gate'

/**
 * Classificação dos fatos de aula antigos (P1-02, A1+A2 etapa 1). Capturar um grupo, conferir a
 * proposta e registrar decisões revisadas. Crianças só com o passo próprio de confirmação. Nada é
 * apagado; a decisão grava o vínculo de cada aula e preenche só a origem vazia.
 */
export function LearningHistoryClient() {
  const [coverage, setCoverage] = useState<LessonHistoryCoverage | null>(null),
    [coverageFailed, setCoverageFailed] = useState(false),
    [after, setAfter] = useState(''),
    [limit, setLimit] = useState('50'),
    [captureReason, setCaptureReason] = useState(''),
    [planInput, setPlanInput] = useState(''),
    [plan, setPlan] = useState<LessonHistoryPlan | null>(null),
    [preview, setPreview] = useState<LessonHistoryPreview | null>(null),
    [selected, setSelected] = useState<Set<string>>(new Set()),
    [reason, setReason] = useState(''),
    [step, setStep] = useState<Step>('select'),
    [gateConfirmed, setGateConfirmed] = useState(false),
    [busy, setBusy] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null),
    [results, setResults] = useState<LessonHistoryBatchResult[]>([])
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
    },
    [],
  )

  const loadCoverage = useCallback(async () => {
    setCoverageFailed(false)
    try {
      const value = await apiGet<LessonHistoryCoverage>('/api/learning-history/cobertura')
      if (mounted.current) setCoverage(value)
    } catch {
      if (mounted.current) setCoverageFailed(true)
    }
  }, [])
  useEffect(() => {
    void loadCoverage()
  }, [loadCoverage])

  async function openPlan(planId: string) {
    setBusy('preview')
    setError(null)
    setResults([])
    try {
      const [loaded, proposal] = await Promise.all([
        apiGet<LessonHistoryPlan>(`/api/learning-history/plans/${planId}`),
        apiGet<LessonHistoryPreview>(`/api/learning-history/plans/${planId}/preview`),
      ])
      if (!mounted.current) return
      setPlan(loaded)
      setPreview(proposal)
      setSelected(defaultSelection(proposal))
      setStep('select')
      setGateConfirmed(false)
    } catch (cause) {
      if (mounted.current) setError(learningHistoryErrorMessage(cause as ApiError))
    } finally {
      if (mounted.current) setBusy(null)
    }
  }

  async function capture() {
    const count = Number(limit)
    if (after && !UUID.test(after.trim()))
      return setError('O ponto de partida precisa ser um código válido.')
    if (!Number.isInteger(count) || count < 1 || count > 200)
      return setError('Capture de 1 a 200 pessoas por vez.')
    if (captureReason.trim().length < 5)
      return setError('Diga em poucas palavras por que capturar.')
    setBusy('capture')
    setError(null)
    try {
      const result = await apiSend<{ plan: LessonHistoryPlan }>(
        '/api/learning-history/plans',
        'POST',
        {
          id: crypto.randomUUID(),
          after: after.trim() || null,
          limit: count,
          reason: captureReason.trim(),
        },
      )
      if (!mounted.current) return
      setPlanInput(result.plan.id)
      if (result.plan.upperBound) setAfter(result.plan.upperBound)
      setBusy(null)
      await openPlan(result.plan.id)
    } catch (cause) {
      if (mounted.current) {
        setError(learningHistoryErrorMessage(cause as ApiError))
        setBusy(null)
      }
    }
  }

  function toggle(subjectId: string) {
    setSelected((old) => {
      const next = new Set(old)
      if (next.has(subjectId)) next.delete(subjectId)
      else next.add(subjectId)
      return next
    })
    setStep('select')
    setGateConfirmed(false)
  }

  const learners = preview ? selectedLearners(preview, selected) : 0,
    families = preview ? gatedFamilies(preview, selected) : 0,
    issue = reasonIssue(reason)

  async function record() {
    if (!preview || issue || !selected.size) return
    if (learners > 0 && step === 'select') return setStep('gate')
    if (learners > 0 && !gateConfirmed) return setError('Confirme o passo das crianças.')
    const batches = splitDecisionBatches(
      decisionCommands({
        preview,
        selected,
        reason,
        confirmLearnerHistory: gateConfirmed,
        newId: () => crypto.randomUUID(),
      }),
    )
    setBusy('record')
    setError(null)
    const all: LessonHistoryBatchResult[] = []
    let failure: string | null = null
    try {
      for (const items of batches) {
        const response = await apiSend<{ results: LessonHistoryBatchResult[] }>(
          '/api/learning-history/decisions',
          'POST',
          { items },
        )
        all.push(...response.results)
        if (response.results.some((row) => row.state === 'not_attempted')) break
      }
    } catch (cause) {
      const message = learningHistoryErrorMessage(cause as ApiError)
      failure = all.length
        ? `${message} Os resultados recebidos estão listados abaixo. Confira a captura para verificar os demais itens.`
        : message
    }
    if (!mounted.current) return
    setBusy(null)
    setStep('select')
    setGateConfirmed(false)
    // A failed request keeps the typed reason for the retry; a complete one starts clean.
    if (!failure) setReason('')
    void loadCoverage()
    // Reopen the plan so retries carry the new heads; the results and the error come back after it.
    await openPlan(preview.planId)
    if (!mounted.current) return
    setResults(all)
    if (failure) setError(failure)
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Histórico de aprendizagem"
        description="Quem é dono de cada aula antiga: um adulto ou uma criança."
        community={false}
      />
      <TransicaoTabs />

      <Card className="space-y-3 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">Aulas antigas ainda sem dono</h2>
          <Button variant="outline" size="sm" onClick={() => void loadCoverage()}>
            Contar de novo
          </Button>
        </div>
        {coverageFailed ? (
          <LoadError what="a contagem" onRetry={() => void loadCoverage()} />
        ) : coverage ? (
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Pessoas</dt>
              <dd className="text-xl" data-testid="coverage-subjects">
                {coverage.unboundSubjects}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Aulas</dt>
              <dd className="text-xl">{coverage.unboundLessons}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Decididas</dt>
              <dd className="text-xl">{coverage.heads.classified}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Em revisão</dt>
              <dd className="text-xl">{coverage.heads.needsReview}</dd>
            </div>
          </dl>
        ) : (
          <Spinner />
        )}
        <p className="text-muted-foreground text-xs">
          A troca para o novo registro de aulas só começa quando este número chegar a zero ou ficar
          só com revisões justificadas.
        </p>
      </Card>

      <Card className="space-y-4 p-4 sm:p-6">
        <h2 className="font-display text-lg">Capturar um grupo</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Começar depois de (opcional)" htmlFor="lh-after">
            <Input id="lh-after" value={after} onChange={(e) => setAfter(e.target.value)} />
          </Field>
          <Field label="Quantas pessoas" htmlFor="lh-limit">
            <Input
              id="lh-limit"
              inputMode="numeric"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </Field>
          <Field label="Motivo da captura" htmlFor="lh-capture-reason">
            <Input
              id="lh-capture-reason"
              value={captureReason}
              onChange={(e) => setCaptureReason(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Button onClick={() => void capture()} disabled={busy !== null}>
            Capturar e conferir
          </Button>
          <Field label="Ou abrir uma captura pelo código" htmlFor="lh-plan">
            <Input id="lh-plan" value={planInput} onChange={(e) => setPlanInput(e.target.value)} />
          </Field>
          <Button
            variant="outline"
            disabled={busy !== null || !UUID.test(planInput.trim())}
            onClick={() => void openPlan(planInput.trim())}
          >
            Abrir
          </Button>
        </div>
      </Card>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      {busy === 'preview' || busy === 'capture' ? <Spinner /> : null}

      {preview && plan ? (
        <Card className="space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg">Proposta da captura {short(plan.id)}</h2>
            <p className="text-muted-foreground text-sm">
              {preview.totals.subjects} pessoas · {preview.totals.lessons} aulas ·{' '}
              {preview.totals.needsReview} em revisão · {preview.totals.blockedLessons} aulas com
              impedimento
            </p>
          </div>
          {preview.subjects.length === 0 ? (
            <p className="text-sm">Nenhuma aula antiga sem dono depois deste ponto.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Incluir</TableHead>
                    <TableHead>Pessoa</TableHead>
                    <TableHead>Cadastro</TableHead>
                    <TableHead>Proposta</TableHead>
                    <TableHead>Impedimentos</TableHead>
                    <TableHead>Origem a preencher</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.subjects.map((row) => {
                    const blocked = row.lessons.filter((l) => l.blockers.length > 0).length
                    return (
                      <TableRow key={row.subjectId}>
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={`Incluir ${short(row.subjectId)}`}
                            checked={selected.has(row.subjectId)}
                            onChange={() => toggle(row.subjectId)}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs">{short(row.subjectId)}</TableCell>
                        <TableCell>{IDENTITY_CASE_LABELS[row.identityCase]}</TableCell>
                        <TableCell>
                          <Badge
                            variant={row.proposal.state === 'classified' ? 'success' : 'warning'}
                          >
                            {proposalText(row)}
                          </Badge>
                          {row.currentDecisionId ? (
                            <span className="ml-2 text-muted-foreground text-xs">já decidida</span>
                          ) : null}
                        </TableCell>
                        <TableCell>{blocked ? `${blocked} aulas` : 'Nenhuma'}</TableCell>
                        <TableCell>
                          {row.fills.lessonEvidence + row.fills.studioSubmissions || 'Nenhuma'}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {preview.subjects.length ? (
            <div className="space-y-3">
              <Field
                label="Motivo da decisão"
                htmlFor="lh-reason"
                error={reason && issue ? issue : undefined}
              >
                <Textarea
                  id="lh-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              {step === 'gate' ? (
                <div
                  className="space-y-2 rounded-md border border-warning p-3"
                  data-testid="lh-gate"
                >
                  <p className="text-sm">
                    {learners} {learners === 1 ? 'criança passa' : 'crianças passam'} a ter registro
                    próprio. A exclusão antiga de até {families}{' '}
                    {families === 1 ? 'família fica bloqueada' : 'famílias fica bloqueada'}: dali em
                    diante a remoção segue o caminho novo, que preserva a criança.
                  </p>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={gateConfirmed}
                      onChange={(e) => setGateConfirmed(e.target.checked)}
                    />
                    Confirmo o registro das crianças selecionadas
                  </label>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy !== null || !selected.size || issue !== null}
                  onClick={() => void record()}
                >
                  {learners > 0 && step === 'select'
                    ? 'Continuar para o passo das crianças'
                    : `Registrar ${selected.size} ${selected.size === 1 ? 'decisão' : 'decisões'}`}
                </Button>
                {busy === 'record' ? <Spinner /> : null}
              </div>
            </div>
          ) : null}

          {results.length ? (
            <ul className="space-y-1 text-sm" data-testid="lh-results">
              {results.map((row) => (
                <li key={row.id}>
                  <span className="font-mono text-xs">{short(row.subjectId)}</span>:{' '}
                  {RESULT_LABELS[row.state]}
                  {row.state === 'refused' ? ` · ${learningHistoryErrorMessage(row)}` : null}
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}
    </div>
  )
}
