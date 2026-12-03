'use client'

import type { SharedLearningSessionView } from '@sistemazero/core/activity-attempts'
import { Button } from '@sistemazero/ui/button'
import { useCallback, useEffect, useState } from 'react'

export type PairChild = { id: string; name: string }
type Option = {
  libraryId: string
  libraryTitle: string
  activities: {
    activityId: string
    revisionId: string
    title: string
    variants: { id: string; title: string }[]
  }[]
}
const STATUS: Record<string, string> = {
  invited: 'Ainda não entrou',
  active: 'Já está fazendo',
  withdrawn: 'Saiu da dupla',
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'content-type': 'application/json' },
    cache: 'no-store',
  })
  const body = (await response.json().catch(() => null)) as
    | (T & { error?: { message?: string } })
    | null
  if (!response.ok || body === null)
    throw new Error(body?.error?.message ?? 'Não deu para falar com a plataforma agora.')
  return body
}

/**
 * Dupla de irmãos (P1-11): o responsável escolhe as duas crianças e uma atividade de biblioteca
 * que a família tem para as duas. Cada criança entra pela própria sessão; quem estiver mexendo
 * no projeto fica registrado, e cada uma conclui com a própria parte.
 */
export function PairsClient({ kids }: { kids: PairChild[] }) {
  const [first, setFirst] = useState(kids[0]?.id ?? '')
  const [second, setSecond] = useState(kids[1]?.id ?? '')
  const [options, setOptions] = useState<Option[] | null>(null)
  const [choice, setChoice] = useState<{ revisionId: string; variantId: string } | null>(null)
  const [pairs, setPairs] = useState<SharedLearningSessionView[]>([])
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const name = (id: string) => kids.find((kid) => kid.id === id)?.name ?? 'Criança'

  const loadPairs = useCallback(async () => {
    const lists = await Promise.all(
      kids.map((kid) =>
        call<SharedLearningSessionView[]>(`/api/parents/children/${kid.id}/duplas`).catch(() => []),
      ),
    )
    const unique = new Map(lists.flat().map((pair) => [pair.id, pair]))
    setPairs([...unique.values()])
  }, [kids])
  useEffect(() => {
    void loadPairs()
  }, [loadPairs])

  async function search() {
    setMessage(null)
    setOptions(null)
    setChoice(null)
    if (!first || !second || first === second) {
      setMessage({ tone: 'error', text: 'Escolha duas crianças diferentes.' })
      return
    }
    setBusy(true)
    try {
      setOptions(await call<Option[]>(`/api/parents/duplas/opcoes?profileIds=${first},${second}`))
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      setBusy(false)
    }
  }

  async function create() {
    if (!choice) return
    setBusy(true)
    setMessage(null)
    try {
      await call('/api/parents/duplas', {
        method: 'POST',
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          revisionId: choice.revisionId,
          variantId: choice.variantId,
          profileIds: [first, second],
        }),
      })
      setMessage({
        tone: 'info',
        text: 'Dupla criada. Cada criança encontra o convite em Cursos, na página das bibliotecas.',
      })
      setOptions(null)
      setChoice(null)
      await loadPairs()
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      setBusy(false)
    }
  }

  async function withdraw(pair: SharedLearningSessionView, profileId: string) {
    setBusy(true)
    setMessage(null)
    try {
      await call(`/api/parents/duplas/${pair.id}/participantes/${profileId}/retirar`, {
        method: 'POST',
        body: JSON.stringify({ operationId: crypto.randomUUID(), expectedVersion: pair.version }),
      })
      await loadPairs()
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      setBusy(false)
    }
  }

  if (kids.length < 2)
    return (
      <p role="status">
        A atividade em dupla precisa de duas crianças na família. Quando houver, ela aparece aqui.
      </p>
    )
  return (
    <div className="flex flex-col gap-6">
      {message ? (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className="rounded-2xl border border-border p-3 text-sm"
        >
          {message.text}
        </p>
      ) : null}
      <section aria-labelledby="nova-dupla" className="flex flex-col gap-3">
        <h2 id="nova-dupla" className="text-lg font-semibold">
          Nova dupla
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          {[
            { label: 'Primeira criança', value: first, set: setFirst },
            { label: 'Segunda criança', value: second, set: setSecond },
          ].map((field) => (
            <label key={field.label} className="flex flex-col gap-1 text-sm">
              {field.label}
              <select
                className="min-h-11 rounded-xl border border-border px-3"
                value={field.value}
                onChange={(event) => field.set(event.target.value)}
              >
                {kids.map((kid) => (
                  <option key={kid.id} value={kid.id}>
                    {kid.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <Button variant="outline" disabled={busy} onClick={search}>
            Ver atividades das duas
          </Button>
        </div>
        {options ? (
          options.length ? (
            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-semibold">Escolha a atividade</legend>
              {options.map((library) => (
                <div key={library.libraryId} className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">{library.libraryTitle}</span>
                  {library.activities.flatMap((activity) =>
                    activity.variants.map((variant) => (
                      <label
                        key={`${activity.revisionId}:${variant.id}`}
                        className="flex min-h-11 items-center gap-2 text-sm"
                      >
                        <input
                          type="radio"
                          name="atividade-dupla"
                          checked={
                            choice?.revisionId === activity.revisionId &&
                            choice.variantId === variant.id
                          }
                          onChange={() =>
                            setChoice({ revisionId: activity.revisionId, variantId: variant.id })
                          }
                        />
                        {activity.title} ({variant.title})
                      </label>
                    )),
                  )}
                </div>
              ))}
              <Button disabled={busy || !choice} onClick={create}>
                Criar a dupla
              </Button>
            </fieldset>
          ) : (
            <p role="status" className="text-sm">
              Não há biblioteca liberada para as duas crianças ao mesmo tempo.
            </p>
          )
        ) : null}
      </section>
      <section aria-labelledby="duplas-atuais" className="flex flex-col gap-3">
        <h2 id="duplas-atuais" className="text-lg font-semibold">
          Duplas da família
        </h2>
        {pairs.length ? (
          <ul className="flex flex-col gap-3">
            {pairs.map((pair) => (
              <li
                key={pair.id}
                className="flex flex-col gap-2 rounded-2xl border border-border p-4"
              >
                <span className="font-semibold">{pair.activityTitle}</span>
                <ul className="flex flex-col gap-1 text-sm">
                  {pair.participants.map((participant) => (
                    <li key={participant.profileId} className="flex flex-wrap items-center gap-2">
                      {name(participant.profileId)}: {STATUS[participant.status]}
                      {participant.status !== 'withdrawn' ? (
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() => withdraw(pair, participant.profileId)}
                        >
                          Tirar da dupla
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nenhuma dupla criada ainda.</p>
        )}
      </section>
    </div>
  )
}
