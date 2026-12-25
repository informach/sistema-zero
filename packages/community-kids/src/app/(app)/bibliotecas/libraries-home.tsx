'use client'

import type {
  ActivityAttemptCard,
  LearnerLibraryCard,
  SharedLearningSessionView,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  LearnerLibraryAccessSchema,
  LearnerLibraryPageSchema,
  type SharedLearningSessionCursor,
  SharedLearningSessionListSchema,
} from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { BookOpen, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { z } from 'zod'
import {
  FAISCA_ATIVIDADES_ABRINDO,
  FAISCA_ATIVIDADES_NAO_VIERAM,
  FaiscaNaoAbriu,
  FaiscaPedacoNaoVeio,
  FaiscaVazio,
  FaiscaVerMais,
} from '@/components/kids/faisca/faisca-estados'
import { useFaixaDosEstados } from '@/components/kids/faixa/estados-da-faixa-kids'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { ToDoList } from './to-do-list'

type Home = {
  attempts: ActivityAttemptCard[]
}
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/**
 * Kids → Atividades (proposta Família, Etapa 3): Minhas bibliotecas, Para fazer (o que os
 * responsáveis sugeriram), Continuar e os convites de dupla.
 */
const libraryKey = (item: LearnerLibraryCard) => item.libraryId
const pairKey = (item: SharedLearningSessionView) => item.id
export function LibrariesHome({ subjectKey }: { subjectKey: string }) {
  const router = useRouter()
  const faisca = useFaixaDosEstados() === 'faisca'
  const current = useRef<{
    subjectKey: string
    epoch: number
    mounted: boolean
    request: AbortController | null
  }>({ subjectKey, epoch: 0, mounted: false, request: null })
  // Close the old operation during render, before even layout/passive effects can run (A→B→A too).
  if (current.current.subjectKey !== subjectKey) {
    current.current.subjectKey = subjectKey
    current.current.epoch++
  }
  const [mutation, setMutation] = useState<{
    subjectKey: string
    joining: string | null
    message: string | null
  }>({ subjectKey, joining: null, message: null })
  const joining = mutation.subjectKey === subjectKey ? mutation.joining : null
  const message = mutation.subjectKey === subjectKey ? mutation.message : null
  useLayoutEffect(() => {
    current.current.mounted = true
    return () => {
      current.current.mounted = false
      current.current.epoch++
      current.current.request?.abort()
    }
  }, [])
  useLayoutEffect(() => {
    current.current.request?.abort()
    current.current.request = null
    setMutation({ subjectKey, joining: null, message: null })
  }, [subjectKey])
  const loadPage = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const response = await fetch(`/api/bibliotecas?${cataloguePageQuery(cursor)}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para abrir as bibliotecas agora.')
      const body: unknown = await response.json()
      const parsed = z
        .object({
          libraries: LearnerLibraryPageSchema,
          attempts: ActivityAttemptCardSchema.array(),
        })
        .parse(body)
      return { ...parsed.libraries, metadata: { attempts: parsed.attempts } }
    },
    [],
  )
  const catalog = useCataloguePage<LearnerLibraryCard, Home>(subjectKey, loadPage, libraryKey)
  const home = catalog.page?.metadata
  const load = catalog.reload

  async function join(pair: SharedLearningSessionView) {
    if (!current.current.mounted || current.current.subjectKey !== subjectKey) return
    const subject = subjectKey,
      epoch = ++current.current.epoch,
      request = new AbortController()
    current.current.request?.abort()
    current.current.request = request
    const isCurrent = () =>
      current.current.mounted &&
      current.current.subjectKey === subject &&
      current.current.epoch === epoch &&
      !request.signal.aborted
    setMutation({ subjectKey: subject, joining: pair.id, message: null })
    try {
      const access = await fetch(`/api/bibliotecas/acesso/${pair.libraryId}`, {
        cache: 'no-store',
        signal: request.signal,
      })
      if (!isCurrent()) return
      if (!access.ok)
        throw new Error(
          access.status === 403
            ? 'A biblioteca desta dupla não está liberada para você.'
            : 'Não deu para conferir o acesso agora.',
        )
      const license = LearnerLibraryAccessSchema.parse(await access.json())
      if (!isCurrent()) return
      const response = await fetch(`/api/bibliotecas/duplas/${pair.id}/entrar`, {
        method: 'POST',
        signal: request.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          libraryLicenseId: license.libraryLicenseId,
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        attempt?: { id: string }
        error?: { message?: string }
      } | null
      if (!isCurrent()) return
      if (!response.ok || !body?.attempt)
        throw new Error(body?.error?.message ?? 'Não deu para entrar na dupla agora.')
      router.push(`/bibliotecas/tentativa/${body.attempt.id}`)
    } catch (error) {
      if (isCurrent())
        setMutation({
          subjectKey: subject,
          joining: pair.id,
          message: error instanceof Error ? error.message : 'Não deu para entrar na dupla agora.',
        })
    } finally {
      if (isCurrent()) setMutation((old) => ({ ...old, joining: null }))
    }
  }

  if (catalog.error && !catalog.page)
    return faisca ? (
      <FaiscaNaoAbriu titulo={FAISCA_ATIVIDADES_NAO_VIERAM} tentarDeNovo={() => void load()} />
    ) : (
      <KidsAccessUnavailable title="Não deu para abrir as bibliotecas" onRetry={load} />
    )
  if (!home || !catalog.page)
    return (
      <EsperaDaFaixa
        ferramenta="mapa"
        frase={faisca ? FAISCA_ATIVIDADES_ABRINDO : 'Abrindo as bibliotecas'}
      />
    )
  const continuing = home.attempts.filter((attempt) => OPEN.has(attempt.state))
  return (
    <div className="flex flex-col gap-8">
      {message ? (
        <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
          {message}
        </p>
      ) : null}
      <section aria-labelledby="acervo-titulo" className="flex flex-col gap-3">
        <h2 id="acervo-titulo" className="text-xl font-semibold">
          Minhas bibliotecas
        </h2>
        {catalog.page.items.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.page.items.map((library) => (
              <li key={library.libraryId}>
                <Link
                  prefetch={false}
                  href={`/bibliotecas/${library.libraryId}`}
                  className="kids-carta flex min-h-11 flex-col gap-1 p-4"
                >
                  {library.label ? <span className="text-sm">{library.label}</span> : null}
                  <span className="font-semibold">{library.title}</span>
                  {library.description ? (
                    <span className="text-sm">{library.description}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : catalog.page.hasMore ? (
          faisca ? null : (
            <p role="status">Ainda há bibliotecas para conferir.</p>
          )
        ) : faisca ? (
          <FaiscaVazio frase="Ainda não tem biblioteca aqui." adulto />
        ) : (
          <KidsEmptyState
            icon={BookOpen}
            title="Ainda não há biblioteca por aqui"
            description="Quando houver bibliotecas disponíveis para você, elas aparecem nesta página."
            tone="pausa"
          />
        )}
        {catalog.error ? (
          faisca ? (
            <FaiscaPedacoNaoVeio
              titulo={FAISCA_ATIVIDADES_NAO_VIERAM}
              tentarDeNovo={() => void catalog.more()}
              ouvir
            />
          ) : (
            <p role="alert">{catalog.error}</p>
          )
        ) : null}
        {catalog.page.hasMore ? (
          faisca ? (
            <FaiscaVerMais carregando={catalog.loading} onClick={() => void catalog.more()} />
          ) : (
            <Button disabled={catalog.loading} onClick={() => void catalog.more()}>
              Ver mais bibliotecas
            </Button>
          )
        ) : null}
      </section>
      <ToDoList subjectKey={subjectKey} />
      {continuing.length ? (
        <section aria-labelledby="continuar-titulo" className="flex flex-col gap-3">
          <h2 id="continuar-titulo" className="text-xl font-semibold">
            Continuar
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {continuing.map((attempt) => (
              <li key={attempt.attemptId}>
                <Link
                  prefetch={false}
                  href={`/bibliotecas/tentativa/${attempt.attemptId}`}
                  className="kids-carta flex min-h-11 flex-col gap-1 p-4"
                >
                  <span className="font-semibold">
                    {activityLearnerTitle(attempt.activityTitle)}
                  </span>
                  <span className="text-sm">
                    {attempt.state === 'paused' ? 'Em pausa' : 'Em construção'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <PairInvitations key={subjectKey} subjectKey={subjectKey} joining={joining} onJoin={join} />
    </div>
  )
}

function PairInvitations({
  subjectKey,
  joining,
  onJoin,
}: {
  subjectKey: string
  joining: string | null
  onJoin: (pair: SharedLearningSessionView) => Promise<void>
}) {
  const loadPairs = useCallback(
    async (cursor: SharedLearningSessionCursor | null, signal: AbortSignal) => {
      const response = await fetch(`/api/bibliotecas/duplas?${cataloguePageQuery(cursor)}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para conferir os convites de dupla agora.')
      const page = SharedLearningSessionListSchema.parse(await response.json())
      return { ...page, items: page.sessions }
    },
    [],
  )
  const pairs = useCataloguePage<SharedLearningSessionView, undefined, SharedLearningSessionCursor>(
    subjectKey,
    loadPairs,
    pairKey,
  )

  return (
    <section aria-labelledby="duplas-titulo" className="flex flex-col gap-3">
      <h2 id="duplas-titulo" className="text-xl font-semibold">
        Atividades em dupla
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {pairs.page?.items.map((pair) => (
          <li key={pair.id} className="kids-carta flex flex-col gap-2 p-4">
            <span className="font-semibold">{activityLearnerTitle(pair.activityTitle)}</span>
            <span className="text-sm">
              Cada um tem a sua parte. Quem estiver mexendo no projeto fica registrado.
            </span>
            <Button disabled={joining === pair.id} onClick={() => onJoin(pair)}>
              <Users aria-hidden className="size-4" /> Fazer em dupla
            </Button>
          </li>
        ))}
      </ul>
      {pairs.error ? (
        <div role="alert">
          <p>{pairs.error}</p>
          <Button onClick={() => void pairs.reload()}>Tentar ver as duplas novamente</Button>
        </div>
      ) : null}
      {!pairs.page && !pairs.error ? <p role="status">Conferindo os convites de dupla...</p> : null}
      {pairs.page && !pairs.page.items.length && !pairs.page.hasMore ? (
        <p>Nenhum convite de dupla por aqui.</p>
      ) : null}
      {pairs.page?.hasMore ? (
        <Button disabled={pairs.loading} onClick={() => void pairs.more()}>
          Ver mais duplas
        </Button>
      ) : null}
    </section>
  )
}
