'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCatalogueLibraryPage,
  type ActivityCataloguePage,
  GuardianCataloguePageSchema,
  type SharedLearningSessionCursor,
  SharedLearningSessionListSchema,
  type SharedLearningSessionView,
  SharedLearningSessionViewSchema,
} from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { z } from 'zod'

export type PairChild = { id: string; name: string }
const libraryKey = (item: ActivityCatalogueLibraryPage['items'][number]) => item.libraryId
const activityKey = (item: ActivityCataloguePage['items'][number]) => item.activityId
const pairKey = (item: SharedLearningSessionView) => item.id
const STATUS: Record<string, string> = {
  invited: 'Ainda não entrou',
  active: 'Já está fazendo',
  withdrawn: 'Saiu da dupla',
}

async function call<T>(
  url: string,
  viewerId: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
    cache: 'no-store',
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok || body === null) {
    const error = z.object({ error: z.object({ message: z.string() }) }).safeParse(body)
    throw new Error(
      error.success ? error.data.error.message : 'Não deu para falar com a plataforma agora.',
    )
  }
  const result = schema.safeParse(body)
  if (!result.success) throw new Error('Não deu para conferir a resposta da plataforma agora.')
  return result.data
}

/**
 * Duplas em "Fazer junto" (Mesa da família, lote 3, 16/12/2026; antes em `/minha-familia/duplas`).
 * Dupla de irmãos (P1-11): o responsável escolhe as duas crianças e uma atividade de biblioteca
 * que a família tem para as duas. Cada criança entra pela própria sessão; quem estiver mexendo
 * no projeto fica registrado, e cada uma conclui com a própria parte.
 */
export function PairsClient({ kids, viewerId }: { kids: PairChild[]; viewerId: string }) {
  const scope = JSON.stringify([viewerId, kids])
  // A mesma chave após A→B→A pertence a outra vida; fecha também render→cleanup.
  const current = useRef({ scope, kids })
  if (current.current.scope !== scope) current.current = { scope, kids }
  const lifetime = current.current
  const isCurrent = useCallback(() => current.current === lifetime, [lifetime])
  return (
    <CurrentPairsClient
      key={scope}
      kids={lifetime.kids}
      viewerId={viewerId}
      isCurrent={isCurrent}
    />
  )
}

function CurrentPairsClient({
  kids,
  viewerId,
  isCurrent,
}: {
  kids: PairChild[]
  viewerId: string
  isCurrent: () => boolean
}) {
  const [first, setFirst] = useState(kids[0]?.id ?? '')
  const [second, setSecond] = useState(kids[1]?.id ?? '')
  const [searched, setSearched] = useState<string | null>(null)
  const [library, setLibrary] = useState<{ libraryId: string; title: string } | null>(null)
  const [choice, setChoice] = useState<{ revisionId: string; variantId: string } | null>(null)
  const [historyProfile, setHistoryProfile] = useState(kids[0]?.id ?? '')
  const [historyVersion, setHistoryVersion] = useState(0)
  const history = useRef({ profileId: historyProfile })
  if (history.current.profileId !== historyProfile) history.current = { profileId: historyProfile }
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)
  const controllers = useRef(new Set<AbortController>())
  const begin = useCallback(() => {
    const selection = history.current
    const controller = new AbortController()
    controllers.current.add(controller)
    return {
      signal: controller.signal,
      current: () =>
        mounted.current &&
        isCurrent() &&
        history.current === selection &&
        !controller.signal.aborted,
      finish: () => controllers.current.delete(controller),
    }
  }, [isCurrent])
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      for (const controller of controllers.current) controller.abort()
      controllers.current.clear()
    }
  }, [])
  useLayoutEffect(() => {
    if (history.current.profileId !== historyProfile) return
    for (const controller of controllers.current) controller.abort()
    controllers.current.clear()
    setBusy(false)
    setMessage(null)
  }, [historyProfile])
  const loadLibraries = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      if (!searched) return { items: [], hasMore: false, nextCursor: null }
      const query = cataloguePageQuery(cursor)
      query.set('profileIds', searched)
      const response = await fetch(`/api/familia/duplas/opcoes?${query}`, {
        cache: 'no-store',
        headers: { 'x-sz-viewer': viewerId },
        signal,
      })
      if (!response.ok)
        throw new Error('Não deu para conferir as bibliotecas das duas crianças agora.')
      const result = GuardianCataloguePageSchema.parse(await response.json())
      if (result.kind !== 'libraries') throw new Error('Página de bibliotecas inválida.')
      return result.page
    },
    [searched, viewerId],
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
        headers: { 'x-sz-viewer': viewerId },
        signal,
      })
      if (!response.ok) throw new Error('Não deu para conferir as atividades agora.')
      const result = GuardianCataloguePageSchema.parse(await response.json())
      if (result.kind !== 'activities' || result.libraryId !== selectedLibraryId)
        throw new Error('Página de atividades inválida.')
      return result.page
    },
    [searched, selectedLibraryId, viewerId],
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
    const operation = begin()
    if (!operation.current()) {
      operation.finish()
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await call('/api/familia/duplas', viewerId, SharedLearningSessionViewSchema, {
        method: 'POST',
        signal: operation.signal,
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          revisionId: choice.revisionId,
          variantId: choice.variantId,
          profileIds: [first, second],
        }),
      })
      if (!operation.current()) return
      setMessage({
        tone: 'info',
        text: 'Dupla criada. Cada criança encontra o convite no Kids, em Atividades.',
      })
      setSearched(null)
      setLibrary(null)
      setChoice(null)
      if (historyProfile === first) setHistoryVersion((version) => version + 1)
      else setHistoryProfile(first)
    } catch (error) {
      if (!operation.current()) return
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (operation.current()) setBusy(false)
      operation.finish()
    }
  }

  async function withdraw(pair: SharedLearningSessionView, profileId: string) {
    const operation = begin()
    if (!operation.current()) {
      operation.finish()
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await call(
        `/api/familia/duplas/${pair.id}/participantes/${profileId}/retirar`,
        viewerId,
        SharedLearningSessionViewSchema,
        {
          method: 'POST',
          signal: operation.signal,
          body: JSON.stringify({ operationId: crypto.randomUUID(), expectedVersion: pair.version }),
        },
      )
      if (!operation.current()) return
      setHistoryVersion((version) => version + 1)
    } catch (error) {
      if (!operation.current()) return
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (operation.current()) setBusy(false)
      operation.finish()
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
          className="sz-flat p-3 text-[0.9rem]"
        >
          {message.text}
        </p>
      ) : null}
      <section aria-labelledby="nova-dupla" className="flex flex-col gap-3">
        <h3 id="nova-dupla" className="sz-h3">
          Nova dupla
        </h3>
        <div className="flex flex-wrap items-end gap-3">
          {[
            { label: 'Primeira criança', value: first, set: setFirst },
            { label: 'Segunda criança', value: second, set: setSecond },
          ].map((field) => (
            <label
              key={field.label}
              className="flex min-w-0 flex-1 basis-40 flex-col gap-1 font-bold text-[0.85rem]"
            >
              {field.label}
              <select
                className="min-h-11 rounded-xl border border-border bg-card px-3 text-base"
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
            <h4 className="sz-h4">Escolha a biblioteca</h4>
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
                    {item.label ? `${item.title} (${item.label})` : item.title}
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
                <legend className="font-bold text-[0.85rem]">Atividades de {library.title}</legend>
                {activityPage.error ? <p role="alert">{activityPage.error}</p> : null}
                {activityPage.page?.items.flatMap((activity) =>
                  activity.variants.map((variant) => (
                    <label
                      key={`${activity.revisionId}:${variant.id}`}
                      className="flex min-h-11 items-center gap-2 text-[0.9rem]"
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
                      {activityLearnerTitle(activity.title)} ({variant.title})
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
        <h3 id="duplas-atuais" className="sz-h3">
          Duplas desta criança
        </h3>
        <label className="flex flex-col gap-1 font-bold text-[0.85rem]">
          Ver duplas de
          <select
            value={historyProfile}
            onChange={(event) => setHistoryProfile(event.target.value)}
            className="min-h-11 rounded-xl border border-border bg-card px-3 text-base"
          >
            {kids.map((kid) => (
              <option key={kid.id} value={kid.id}>
                {kid.name}
              </option>
            ))}
          </select>
        </label>
        <PairHistory
          key={`${viewerId}:${historyProfile}:${historyVersion}`}
          viewerId={viewerId}
          profileId={historyProfile}
          kids={kids}
          busy={busy}
          withdraw={withdraw}
        />
      </section>
    </div>
  )
}

function PairHistory({
  viewerId,
  profileId,
  kids,
  busy,
  withdraw,
}: {
  viewerId: string
  profileId: string
  kids: PairChild[]
  busy: boolean
  withdraw: (pair: SharedLearningSessionView, profileId: string) => Promise<void>
}) {
  const name = (id: string) => kids.find((kid) => kid.id === id)?.name ?? 'Criança'
  const loadPairs = useCallback(
    async (cursor: SharedLearningSessionCursor | null, signal: AbortSignal) => {
      if (!profileId) return { items: [], hasMore: false, nextCursor: null }
      const page = await call(
        `/api/familia/children/${profileId}/duplas?${cataloguePageQuery(cursor)}`,
        viewerId,
        SharedLearningSessionListSchema,
        { signal },
      )
      return { ...page, items: page.sessions }
    },
    [profileId, viewerId],
  )
  const pairList = useCataloguePage<
    SharedLearningSessionView,
    undefined,
    SharedLearningSessionCursor
  >(`${viewerId}:${profileId}`, loadPairs, pairKey)
  const pairs = pairList.page?.items ?? []

  return (
    <>
      {pairList.error ? (
        <div role="alert">
          <p>Não deu para conferir as duplas desta criança agora.</p>
          <Button onClick={() => void pairList.reload()}>Tentar novamente</Button>
        </div>
      ) : null}
      {!pairList.page && !pairList.error ? <p role="status">Conferindo as duplas...</p> : null}
      {pairs.length ? (
        <ul className="flex flex-col gap-3">
          {pairs.map((pair) => (
            <li key={pair.id} className="sz-flat flex flex-col gap-2 p-4">
              <span className="font-semibold">{activityLearnerTitle(pair.activityTitle)}</span>
              <ul className="flex flex-col gap-1 text-[0.9rem]">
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
      ) : pairList.page && !pairList.page.hasMore ? (
        <p className="text-[0.9rem] text-muted-foreground">Nenhuma dupla desta criança por aqui.</p>
      ) : null}
      {pairList.page?.hasMore ? (
        <Button disabled={pairList.loading} onClick={() => void pairList.more()}>
          Ver mais duplas desta criança
        </Button>
      ) : null}
    </>
  )
}
