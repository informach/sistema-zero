'use client'

import {
  ActivityAttemptCardSchema,
  type LearnerLibraryAccessSchema,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { Button } from '@sistemazero/ui/button'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'

type Sheet = {
  activityId: string
  libraryId: string
  libraryAccess: ReturnType<typeof LearnerLibraryAccessSchema.parse> | null
  revisionId: string
  withdrawn: boolean
  variants: { id: string; title: string }[]
  content: LearnerActivityContent
}
type HomeData = {
  attempts: {
    attemptId: string
    activityId: string
    state: string
    sharedSessionId: string | null
  }[]
}
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])
const DEVICE: Record<string, string> = { desktop: 'computador', tablet: 'tablet', phone: 'celular' }

/** Ficha da atividade: o que vai construir, em quanto tempo e em qual aparelho; começar ou continuar. */
export function ActivitySheet(props: {
  subjectKey: string
  activityId: string
  revisionId: string
  libraryId: string
}) {
  const router = useRouter()
  const sequence = useRef(0)
  const currentSubject = useRef(props.subjectKey)
  currentSubject.current = props.subjectKey
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [home, setHome] = useState<HomeData | null>(null)
  const [variantId, setVariantId] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const requestedSubject = props.subjectKey
    const ticket = ++sequence.current
    setFailure(null)
    try {
      const query = variantId ? `?variantId=${variantId}` : ''
      const [sheetResponse, attemptsResponse] = await Promise.all([
        fetch(`/api/bibliotecas/fichas/${props.activityId}/${props.revisionId}${query}`, {
          cache: 'no-store',
        }),
        fetch(`/api/bibliotecas/tentativas?activityId=${props.activityId}`, { cache: 'no-store' }),
      ])
      const sheetBody = (await sheetResponse.json().catch(() => null)) as
        | (Sheet & { error?: { message?: string } })
        | null
      if (!sheetResponse.ok || !sheetBody?.content)
        throw new Error(sheetBody?.error?.message ?? 'Não deu para abrir a atividade agora.')
      if (!attemptsResponse.ok) throw new Error('Não deu para conferir a atividade iniciada agora.')
      const attempts = ActivityAttemptCardSchema.array().parse(await attemptsResponse.json())
      if (ticket !== sequence.current || currentSubject.current !== requestedSubject) return
      setSheet(sheetBody)
      setHome({ attempts })
    } catch (error) {
      if (ticket !== sequence.current || currentSubject.current !== requestedSubject) return
      setFailure(error instanceof Error ? error.message : 'Não deu para abrir a atividade agora.')
    }
  }, [props.subjectKey, props.activityId, props.revisionId, variantId])
  useEffect(() => {
    void load()
    return () => {
      sequence.current++
    }
  }, [load])

  if (failure) return <KidsAccessUnavailable title={failure} onRetry={load} />
  if (!sheet || !home)
    return (
      <p role="status" aria-busy="true">
        Abrindo a atividade...
      </p>
    )
  const open = home.attempts.find(
    (attempt) =>
      attempt.activityId === sheet.activityId &&
      !attempt.sharedSessionId &&
      OPEN.has(attempt.state),
  )
  const license = sheet.libraryAccess
  const content = sheet.content

  async function start() {
    if (!license) return
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch('/api/bibliotecas/tentativas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          revisionId: sheet?.revisionId,
          variantId: content.variantId,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        attempt?: { id: string }
        error?: { message?: string }
      } | null
      if (!response.ok || !body?.attempt)
        throw new Error(body?.error?.message ?? 'Não deu para começar agora.')
      router.push(`/bibliotecas/tentativa/${body.attempt.id}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não deu para começar agora.')
      setBusy(false)
    }
  }

  return (
    <article className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">{content.title}</h2>
      {sheet.withdrawn ? (
        <p role="status" className="rounded-2xl border border-border p-3 text-sm">
          Esta versão foi substituída. Quem já começou continua; para começar, abra a atividade de
          novo pela biblioteca.
        </p>
      ) : null}
      <p>{content.startingInstructions}</p>
      <ul className="flex flex-wrap gap-2 text-sm">
        <li className="rounded-full border border-border px-3 py-1">
          Cerca de {content.estimatedMinutes} minutos
        </li>
        <li className="rounded-full border border-border px-3 py-1">
          Para {content.devices.map((device) => DEVICE[device] ?? device).join(', ')}
        </li>
        <li className="rounded-full border border-border px-3 py-1">
          {content.steps.length} etapas
        </li>
      </ul>
      {sheet.variants.length > 1 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="font-semibold">Como você quer fazer</legend>
          {sheet.variants.map((variant) => (
            <label key={variant.id} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="variante"
                checked={content.variantId === variant.id}
                onChange={() => setVariantId(variant.id)}
              />
              {variant.title}
            </label>
          ))}
        </fieldset>
      ) : null}
      <section aria-labelledby="objetivos-titulo">
        <h3 id="objetivos-titulo" className="font-semibold">
          O que você vai fazer
        </h3>
        <ul className="list-disc pl-5">
          {content.objectives.map((objective) => (
            <li key={objective.id}>{objective.observableResult}</li>
          ))}
        </ul>
      </section>
      {message ? (
        <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
          {message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {open ? (
          <Button onClick={() => router.push(`/bibliotecas/tentativa/${open.attemptId}`)}>
            Continuar de onde parei
          </Button>
        ) : license && !sheet.withdrawn ? (
          <Button disabled={busy} onClick={start}>
            Começar
          </Button>
        ) : (
          <p role="status" className="text-sm">
            Esta biblioteca não está liberada para você agora.
          </p>
        )}
      </div>
    </article>
  )
}
