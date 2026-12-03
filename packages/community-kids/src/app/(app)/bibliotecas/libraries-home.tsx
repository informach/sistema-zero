'use client'

import type {
  ActivityAttemptCard,
  LearnerLibraryCard,
  SharedLearningSessionView,
} from '@sistemazero/core/activity-attempts'
import { Button } from '@sistemazero/ui/button'
import { BookOpen, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'

type Home = {
  libraries: LearnerLibraryCard[]
  attempts: ActivityAttemptCard[]
  pairs: SharedLearningSessionView[]
}
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/** Bibliotecas que a família tem, atividades para continuar e convites de dupla. */
export function LibrariesHome() {
  const router = useRouter()
  const [home, setHome] = useState<Home | null>(null)
  const [failed, setFailed] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const load = useCallback(async () => {
    setFailed(false)
    try {
      const response = await fetch('/api/bibliotecas', { cache: 'no-store' })
      if (!response.ok) throw new Error(String(response.status))
      setHome((await response.json()) as Home)
    } catch {
      setFailed(true)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  async function join(pair: SharedLearningSessionView) {
    const license = home?.libraries.find((library) => library.libraryId === pair.libraryId)
    if (!license) {
      setMessage('A biblioteca desta dupla não está liberada para você.')
      return
    }
    setJoining(pair.id)
    setMessage(null)
    try {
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

  if (failed)
    return <KidsAccessUnavailable title="Não deu para abrir as bibliotecas" onRetry={load} />
  if (!home)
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
        {home.libraries.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {home.libraries.map((library) => (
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
        ) : (
          <KidsEmptyState
            icon={BookOpen}
            title="Ainda não há biblioteca por aqui"
            description="Quando a família tiver uma biblioteca de atividades, ela aparece nesta página."
            tone="pausa"
          />
        )}
      </section>
    </div>
  )
}
