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
  SharedLearningSessionViewSchema,
} from '@sistemazero/core/activity-attempts'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { Button } from '@sistemazero/ui/button'
import { BookOpen, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { z } from 'zod'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'

type Home = {
  attempts: ActivityAttemptCard[]
  pairs: SharedLearningSessionView[]
}
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/** Bibliotecas que a família tem, atividades para continuar e convites de dupla. */
const libraryKey = (item: LearnerLibraryCard) => item.libraryId
export function LibrariesHome({ subjectKey }: { subjectKey: string }) {
  const router = useRouter()
  const [joining, setJoining] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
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
          pairs: SharedLearningSessionViewSchema.array(),
        })
        .parse(body)
      return { ...parsed.libraries, metadata: { attempts: parsed.attempts, pairs: parsed.pairs } }
    },
    [],
  )
  const catalog = useCataloguePage<LearnerLibraryCard, Pick<Home, 'attempts' | 'pairs'>>(
    subjectKey,
    loadPage,
    libraryKey,
  )
  const home = catalog.page?.metadata
  const load = catalog.reload

  async function join(pair: SharedLearningSessionView) {
    setJoining(pair.id)
    setMessage(null)
    try {
      const access = await fetch(`/api/bibliotecas/acesso/${pair.libraryId}`, { cache: 'no-store' })
      if (!access.ok)
        throw new Error(
          access.status === 403
            ? 'A biblioteca desta dupla não está liberada para você.'
            : 'Não deu para conferir o acesso agora.',
        )
      const license = LearnerLibraryAccessSchema.parse(await access.json())
      const response = await fetch(`/api/bibliotecas/duplas/${pair.id}/entrar`, {
        method: 'POST',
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
      if (!response.ok || !body?.attempt)
        throw new Error(body?.error?.message ?? 'Não deu para entrar na dupla agora.')
      router.push(`/bibliotecas/tentativa/${body.attempt.id}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não deu para entrar na dupla agora.')
    } finally {
      setJoining(null)
    }
  }

  if (catalog.error && !catalog.page)
    return <KidsAccessUnavailable title="Não deu para abrir as bibliotecas" onRetry={load} />
  if (!home || !catalog.page)
    return (
      <p role="status" aria-busy="true">
        Carregando as bibliotecas...
      </p>
    )
  const continuing = home.attempts.filter((attempt) => OPEN.has(attempt.state))
  return (
    <div className="flex flex-col gap-8">
      {message ? (
        <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
          {message}
        </p>
      ) : null}
      {home.pairs.length ? (
        <section aria-labelledby="duplas-titulo" className="flex flex-col gap-3">
          <h2 id="duplas-titulo" className="text-xl font-semibold">
            Atividades em dupla
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {home.pairs.map((pair) => (
              <li key={pair.id} className="kids-carta flex flex-col gap-2 p-4">
                <span className="font-semibold">{pair.activityTitle}</span>
                <span className="text-sm">
                  Cada um tem a sua parte. Quem estiver mexendo no projeto fica registrado.
                </span>
                <Button disabled={joining === pair.id} onClick={() => join(pair)}>
                  <Users aria-hidden className="size-4" /> Fazer em dupla
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {continuing.length ? (
        <section aria-labelledby="continuar-titulo" className="flex flex-col gap-3">
          <h2 id="continuar-titulo" className="text-xl font-semibold">
            Continuar de onde parou
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {continuing.map((attempt) => (
              <li key={attempt.attemptId}>
                <Link
                  href={`/bibliotecas/tentativa/${attempt.attemptId}`}
                  className="kids-carta flex min-h-11 flex-col gap-1 p-4"
                >
                  <span className="font-semibold">{attempt.activityTitle}</span>
                  <span className="text-sm">
                    {attempt.state === 'paused' ? 'Em pausa' : 'Em construção'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="acervo-titulo" className="flex flex-col gap-3">
        <h2 id="acervo-titulo" className="text-xl font-semibold">
          Bibliotecas da família
        </h2>
        {catalog.page.items.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.page.items.map((library) => (
              <li key={library.libraryId}>
                <Link
                  href={`/bibliotecas/${library.libraryId}`}
                  className="kids-carta flex min-h-11 flex-col gap-1 p-4"
                >
                  <span className="font-semibold">{library.title}</span>
                  {library.description ? (
                    <span className="text-sm">{library.description}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : catalog.page.hasMore ? (
          <p role="status">Ainda há bibliotecas para conferir.</p>
        ) : (
          <KidsEmptyState
            icon={BookOpen}
            title="Ainda não há biblioteca por aqui"
            description="Quando a família tiver uma biblioteca de atividades, ela aparece nesta página."
            tone="pausa"
          />
        )}
        {catalog.error ? <p role="alert">{catalog.error}</p> : null}
        {catalog.page.hasMore ? (
          <Button disabled={catalog.loading} onClick={() => void catalog.more()}>
            Ver mais bibliotecas
          </Button>
        ) : null}
      </section>
    </div>
  )
}
