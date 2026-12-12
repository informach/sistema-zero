'use client'

import {
  type ActivityInteractionState,
  createActivityInteractionState,
  type LearnerActivityInteraction,
} from '@sistemazero/core/activity-interactions'
import { ActivityInteractionFields } from '@sistemazero/member-shell/components/activity-library/activity-interaction-fields'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import Link from 'next/link'
import { lazy, Suspense, useEffect, useState } from 'react'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'
import type { ActivityTryEvaluation, ActivityTryView } from '@/lib/activity-try'

const Board = lazy(() =>
  import('@sistemazero/member-shell/components/activity-library/math-representation-board').then(
    (m) => ({ default: m.MathRepresentationBoard }),
  ),
)

export function ActivityTryClient({ draftId }: { draftId: string }) {
  const [view, setView] = useState<ActivityTryView | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [variantIndex, setVariantIndex] = useState(0)
  const [stepIndex, setStepIndex] = useState(0)
  useEffect(() => {
    let active = true
    activityRequest<ActivityTryView>(`/drafts/${draftId}/try`)
      .then((v) => {
        if (active) setView(v)
      })
      .catch((e) => {
        if (active) setFailure(activityErrorMessage(e))
      })
    return () => {
      active = false
    }
  }, [draftId])
  const variant = view?.variants[variantIndex]
  const step = variant?.steps[stepIndex]
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-bold text-primary">Teste da equipe</p>
        <h1 className="text-3xl font-bold">{view?.title ?? 'Testar atividade'}</h1>
        <p className="text-sm text-muted-foreground">
          Use os mesmos controles da atividade. Este teste não grava progresso, pontuação ou
          aprovação editorial. A conferência de uma etapa é para a equipe; o simulado do aluno
          continua retendo a correção até o encerramento.
        </p>
      </div>
      {view ? (
        <Link
          className={buttonVariants({ variant: 'outline' })}
          href={`/admin/bibliotecas/biblioteca/${view.libraryId}/testar`}
        >
          Voltar às atividades desta biblioteca
        </Link>
      ) : null}
      {failure ? (
        <p role="alert" className="rounded-xl border border-destructive p-4">
          {failure}
        </p>
      ) : null}
      {!view && !failure ? <p role="status">Carregando o rascunho salvo…</p> : null}
      {view && variant ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Variante do teste" htmlFor="activity-test-variant">
              <Select
                id="activity-test-variant"
                value={variantIndex}
                onChange={(e) => {
                  setVariantIndex(Number(e.target.value))
                  setStepIndex(0)
                }}
              >
                {view.variants.map((v, i) => (
                  <option key={v.variantId} value={i}>
                    {v.variantTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Etapa do teste" htmlFor="activity-test-step">
              <Select
                id="activity-test-step"
                value={stepIndex}
                onChange={(e) => setStepIndex(Number(e.target.value))}
              >
                {variant.steps.map((s, i) => (
                  <option key={s.id} value={i}>
                    {i + 1}. {s.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="whitespace-pre-line text-sm text-muted-foreground">
            {variant.startingInstructions}
          </p>
          {step?.workspace.kind === 'interactive' ? (
            <TryStep
              key={`${view.version}:${variant.variantId}:${step.id}`}
              draftId={draftId}
              version={view.version}
              variantId={variant.variantId}
              stepId={step.id}
              interaction={step.workspace.interaction}
            />
          ) : (
            <p>Esta etapa não tem controles interativos.</p>
          )}
          <nav
            aria-label="Etapas do teste"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <Button
              variant="outline"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => i - 1)}
            >
              Etapa anterior
            </Button>
            <span>
              {stepIndex + 1} de {variant.steps.length}
            </span>
            <Button
              variant="outline"
              disabled={stepIndex === variant.steps.length - 1}
              onClick={() => setStepIndex((i) => i + 1)}
            >
              Próxima etapa
            </Button>
          </nav>
        </>
      ) : null}
    </div>
  )
}

function TryStep({
  draftId,
  version,
  variantId,
  stepId,
  interaction,
}: {
  draftId: string
  version: number
  variantId: string
  stepId: string
  interaction: LearnerActivityInteraction
}) {
  const [state, setState] = useState<ActivityInteractionState>(() =>
    createActivityInteractionState(interaction),
  )
  const [result, setResult] = useState<ActivityTryEvaluation | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [hints, setHints] = useState(false)
  const [reset, setReset] = useState('initial')
  async function check() {
    setBusy(true)
    setFailure(null)
    try {
      setResult(
        await activityRequest<ActivityTryEvaluation>(`/drafts/${draftId}/try`, 'POST', {
          expectedVersion: version,
          variantId,
          stepId,
          state,
        }),
      )
    } catch (error) {
      setFailure(activityErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      aria-label="Atividade em teste"
      className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="min-w-0 flex-1 whitespace-pre-line text-lg font-semibold leading-relaxed">
          {interaction.prompt}
        </p>
        <ZappyOuvirButton
          textos={[
            interaction.prompt,
            ...(interaction.figure ? [interaction.figure.description] : []),
          ]}
        />
      </div>
      <ActivityInteractionFields
        key={reset}
        id={`test-${stepId}`}
        interaction={interaction}
        state={state}
        disabled={busy}
        onChange={(next) => {
          setState(next)
          setResult(null)
        }}
      />
      {interaction.representationTools === 'math-board' ? (
        <Suspense fallback={<p>Carregando as peças…</p>}>
          <Board
            key={reset}
            draftKey={`admin-test:${draftId}:${version}:${stepId}:${reset}`}
            disabled={busy}
            onRecord={(text) => {
              setResult(null)
              if (state.kind === 'justification')
                setState({
                  ...state,
                  answer: [state.answer, text]
                    .filter(Boolean)
                    .join('\n')
                    .slice(
                      0,
                      interaction.kind === 'justification' ? interaction.config.maxLength : 4000,
                    ),
                })
            }}
          />
        </Suspense>
      ) : null}
      {interaction.hints.length ? (
        <div>
          <Button variant="ghost" onClick={() => setHints((v) => !v)}>
            {hints ? 'Fechar pistas' : 'Ver pistas'}
          </Button>
          {hints ? (
            <ul className="list-disc space-y-2 pl-6">
              {interaction.hints.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => void check()}>
          {busy ? 'Conferindo…' : 'Conferir esta etapa'}
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            setState(createActivityInteractionState(interaction))
            setResult(null)
            setFailure(null)
            setHints(false)
            setReset(crypto.randomUUID())
          }}
        >
          Reiniciar teste
        </Button>
      </div>
      {failure ? (
        <p role="alert" className="rounded-xl border border-destructive p-4">
          {failure}
        </p>
      ) : null}
      {result ? (
        <div
          role="status"
          className={`space-y-2 rounded-xl border p-4 ${result.result === 'passed' ? 'border-success bg-success/10' : 'border-border bg-muted'}`}
        >
          <p className="font-bold">
            {result.result === 'passed'
              ? 'A resposta confere.'
              : result.result === 'recorded'
                ? 'Explicação registrada no teste; a análise do raciocínio é humana.'
                : 'Confira e tente novamente.'}
          </p>
          <p className="whitespace-pre-line">{result.feedback}</p>
        </div>
      ) : null}
    </section>
  )
}
