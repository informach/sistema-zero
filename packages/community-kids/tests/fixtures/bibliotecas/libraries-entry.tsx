'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  isOpenAttemptState,
} from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Library } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { KidsBand } from '@/components/kids/kids-band'

/** Entrada das bibliotecas de atividades dentro de Cursos (P1-11). Sem XP, posto ou ranking. */
export function LibrariesEntry() {
  return (
    <KidsBand tone="menta">
      <Link href="/bibliotecas" className="kids-carta flex min-h-11 items-center gap-3 p-5">
        <Library aria-hidden className="size-6" />
        <span className="flex flex-col">
          <span className="font-semibold">Atividades</span>
          <span className="text-sm">
            Suas bibliotecas, o que sugeriram para você e o que você começou.
          </span>
        </span>
      </Link>
    </KidsBand>
  )
}

/**
 * "Continuar atividade" no Início, junto do continuar da Jornada. Só aparece quando há uma
 * tentativa aberta; falha de leitura é explícita, sem dizer que não há trabalho.
 */
export function ContinueActivityCard({ subjectKey }: { subjectKey: string }) {
  return <SubjectContinueActivity key={subjectKey} />
}
function SubjectContinueActivity() {
  const [read, setRead] = useState<{
    kind: 'loading' | 'ready' | 'failed' | 'session_changed'
    open: ActivityAttemptCard | null
  }>({ kind: 'loading', open: null })
  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    const cancel = () => {
      alive = false
      controller.abort()
      setRead({ kind: 'session_changed', open: null })
    }
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') cancel()
    }
    window.addEventListener('sz:session-changed', cancel)
    window.addEventListener('storage', storage)
    fetch('/api/bibliotecas?limit=1', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('activity-read')
        return z
          .object({ attempts: ActivityAttemptCardSchema.array() })
          .parse(await response.json())
      })
      .then((body) => {
        const first = body.attempts.find((attempt) => isOpenAttemptState(attempt.state)) ?? null
        if (alive && !controller.signal.aborted) setRead({ kind: 'ready', open: first })
      })
      .catch(() => {
        if (alive && !controller.signal.aborted) setRead({ kind: 'failed', open: null })
      })
    return () => {
      alive = false
      controller.abort()
      window.removeEventListener('sz:session-changed', cancel)
      window.removeEventListener('storage', storage)
    }
  }, [])
  if (read.kind === 'failed' || read.kind === 'session_changed')
    return (
      <p role="status" className="kids-carta mt-6 p-5">
        {read.kind === 'failed'
          ? 'Não deu para conferir suas atividades agora.'
          : 'Sua sessão mudou.'}{' '}
        <Link href="/bibliotecas" className="font-semibold underline">
          Ver atividades
        </Link>
      </p>
    )
  const open = read.open
  if (!open) return null
  return (
    <Link
      href={`/bibliotecas/tentativa/${open.attemptId}`}
      className="kids-carta mt-6 flex min-h-11 items-center gap-3 p-5"
    >
      <Library aria-hidden className="size-6" />
      <span className="flex flex-col">
        <span className="font-semibold">Continuar atividade</span>
        <span className="text-sm">{activityLearnerTitle(open.activityTitle)}</span>
      </span>
    </Link>
  )
}
