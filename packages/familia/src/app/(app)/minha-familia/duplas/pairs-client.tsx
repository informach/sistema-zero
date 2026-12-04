'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCatalogueLibraryPage,
  type ActivityCataloguePage,
  GuardianCataloguePageSchema,
  type SharedLearningSessionView,
} from '@sistemazero/core/activity-attempts'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { Button } from '@sistemazero/ui/button'
import { useCallback, useEffect, useState } from 'react'

export type PairChild = { id: string; name: string }
const libraryKey = (item: ActivityCatalogueLibraryPage['items'][number]) => item.libraryId
const activityKey = (item: ActivityCataloguePage['items'][number]) => item.activityId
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
  const [searched, setSearched] = useState<string | null>(null)
  const [library, setLibrary] = useState<{ libraryId: string; title: string } | null>(null)
  const [choice, setChoice] = useState<{ revisionId: string; variantId: string } | null>(null)
  const [pairs, setPairs] = useState<SharedLearningSessionView[]>([])
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const name = (id: string) => kids.find((kid) => kid.id === id)?.name ?? 'Criança'

  const loadPairs = useCallback(async () => {
    const lists = await Promise.all(
      kids.map((kid) =>
        call<SharedLearningSessionView[]>(`/api/familia/children/${kid.id}/duplas`).catch(() => []),
      ),
    )
    const unique = new Map(lists.flat().map((pair) => [pair.id, pair]))
    setPairs([...unique.values()])
  }, [kids])
  useEffect(() => {
    void loadPairs()
  }, [loadPairs])

  const loadLibraries = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      if (!searched) return { items: [], hasMore: false, nextCursor: null }
      const query = cataloguePageQuery(cursor)
      query.set('profileIds', searched)
      const response = await fetch(`/api/familia/duplas/opcoes?${query}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok)
        throw new Error('Não deu para conferir as bibliotecas das duas crianças agora.')
      const result = GuardianCataloguePageSchema.parse(await response.json())
      if (result.kind !== 'libraries') throw new Error('Página de bibliotecas inválida.')
      return result.page
    },
    [searched],
  )
  const libraries = useCataloguePage<ActivityCatalogueLibraryPage['items'][number]>(
    searched ?? 'inactive',
    loadLibraries,
    libraryKey,
  )
  const selectedLibraryId = library?.libraryId
  const loadActivities = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      if (!searched || !selectedLibraryId) return { items: [], hasMore: false, nextCursor: null }
      const query = cataloguePageQuery(cursor)
      query.set('profileIds', searched)
      query.set('libraryId', selectedLibraryId)
      const response = await fetch(`/api/familia/duplas/opcoes?${query}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para conferir as atividades agora.')
      const result = GuardianCataloguePageSchema.parse(await response.json())
      if (result.kind !== 'activities' || result.libraryId !== selectedLibraryId)
        throw new Error('Página de atividades inválida.')
      return result.page
    },
    [searched, selectedLibraryId],
  )
  const activityPage = useCataloguePage<ActivityCataloguePage['items'][number]>(
    `${searched}:${selectedLibraryId}`,
    loadActivities,
    activityKey,
  )

  function search() {
    setMessage(null)
    setChoice(null)
    setLibrary(null)
    if (!first || !second || first === second) {
      setSearched(null)
      setMessage({ tone: 'error', text: 'Escolha duas crianças diferentes.' })
      return
    }
    const pair = `${first},${second}`
    if (searched === pair) void libraries.reload()
    else setSearched(pair)
  }

  async function create() {
    if (!choice || searched !== `${first},${second}`) return
    setBusy(true)
    setMessage(null)
    try {
      await call('/api/familia/duplas', {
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
      setSearched(null)
      setLibrary(null)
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
      await call(`/api/familia/duplas/${pair.id}/participantes/${profileId}/retirar`, {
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
                disabled={busy}
                onChange={(event) => {
                  field.set(event.target.value)
                  setSearched(null)
                  setLibrary(null)
                  setChoice(null)
                }}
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
        {searched ? (
          <div className="flex flex-col gap-4">
            <h3 className="font-semibold">Escolha a biblioteca</h3>
            {libraries.error ? <p role="alert">{libraries.error}</p> : null}
            {!libraries.page ? (
              <p role="status">Conferindo as bibliotecas...</p>
            ) : (
              <>
                {libraries.page.items.map((item) => (
                  <Button
                    key={item.libraryId}
                    variant="outline"
                    aria-pressed={library?.libraryId === item.libraryId}
                    disabled={busy}
                    onClick={() => {
                      setLibrary(item)
                      setChoice(null)
                    }}
                  >
                    {item.title}
                  </Button>
                ))}
                {!libraries.page.items.length ? (
                  <p role="status">
                    {libraries.page.hasMore
                      ? 'Ainda há bibliotecas para conferir.'
                      : 'Não há biblioteca liberada para as duas crianças ao mesmo tempo.'}
                  </p>
                ) : null}
                {libraries.page.hasMore ? (
                  <Button
                    disabled={libraries.loading || busy}
                    onClick={() => void libraries.more()}
                  >
                    Ver mais bibliotecas
                  </Button>
                ) : null}
              </>
            )}
            {library ? (
              <fieldset className="flex flex-col gap-3">
                <legend className="text-sm font-semibold">Atividades de {library.title}</legend>
                {activityPage.error ? <p role="alert">{activityPage.error}</p> : null}
                {activityPage.page?.items.flatMap((activity) =>
                  activity.variants.map((variant) => (
                    <label
                      key={`${activity.revisionId}:${variant.id}`}
                      className="flex min-h-11 items-center gap-2 text-sm"
                    >
                      <input
                        type="radio"
                        name="atividade-dupla"
                        disabled={busy}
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
                {activityPage.page?.hasMore ? (
                  <Button
                    disabled={activityPage.loading || busy}
                    onClick={() => void activityPage.more()}
                  >
                    Ver mais atividades
                  </Button>
                ) : null}
                {activityPage.page &&
                !activityPage.page.items.length &&
                !activityPage.page.hasMore ? (
                  <p role="status">Nenhuma atividade disponível nesta biblioteca.</p>
                ) : null}
                <Button disabled={busy || !choice} onClick={create}>
                  Criar a dupla
                </Button>
              </fieldset>
            ) : null}
          </div>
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
