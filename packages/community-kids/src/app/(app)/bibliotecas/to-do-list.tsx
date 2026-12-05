'use client'

import { type ActivityAttemptState, isOpenAttemptState } from '@sistemazero/core/activity-attempts'
import {
  type LearnerActivitySuggestion,
  LearnerActivitySuggestionListSchema,
} from '@sistemazero/core/activity-guidance'
import { ListTodo } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

/** Para onde a sugestão leva: a tentativa aberta, ou a ficha da revisão vigente para começar. */
export function suggestionHref(suggestion: LearnerActivitySuggestion): string {
  const attempt = suggestion.attempt
  if (attempt && isOpenAttemptState(attempt.state))
    return `/bibliotecas/tentativa/${attempt.attemptId}`
  const query = new URLSearchParams({
    revisao: suggestion.revisionId,
    biblioteca: suggestion.libraryId,
  })
  return `/bibliotecas/atividade/${suggestion.activityId}?${query}`
}

/** O andamento em palavras da criança. Sem nota, sem prazo, sem cobrança. */
export function suggestionStatus(state: ActivityAttemptState | null): string {
  if (!state) return 'Ainda não começou'
  if (state === 'paused') return 'Em pausa'
  if (isOpenAttemptState(state)) return 'Em construção'
  if (state === 'completed' || state === 'closed_pending_validation') return 'Você já fez'
  return 'Abrir a atividade'
}

type Read =
  | { subjectKey: string; kind: 'loading' }
  | { subjectKey: string; kind: 'ready'; suggestions: LearnerActivitySuggestion[] }
  | { subjectKey: string; kind: 'failed' }

/**
 * "Para fazer" (proposta Família, Etapa 3): as atividades que os responsáveis sugeriram e que a
 * licença atual ainda cobre. Sugerir não obriga; a lista não tem prazo, nota nem ranking. A
 * leitura é à parte das bibliotecas: se falhar, só esta seção avisa.
 */
export function ToDoList({ subjectKey }: { subjectKey: string }) {
  const [read, setRead] = useState<Read>({ subjectKey, kind: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    setRead({ subjectKey, kind: 'loading' })
    fetch('/api/bibliotecas/para-fazer', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('para-fazer')
        return LearnerActivitySuggestionListSchema.parse(await response.json())
      })
      .then(
        (list) => setRead({ subjectKey, kind: 'ready', suggestions: list.suggestions }),
        () => {
          if (!controller.signal.aborted) setRead({ subjectKey, kind: 'failed' })
        },
      )
    return () => controller.abort()
  }, [subjectKey])
  const current: Read = read.subjectKey === subjectKey ? read : { subjectKey, kind: 'loading' }
  return (
    <section aria-labelledby="para-fazer-titulo" className="flex flex-col gap-3">
      <h2 id="para-fazer-titulo" className="flex items-center gap-2 text-xl font-semibold">
        <ListTodo aria-hidden className="size-5" /> Para fazer
      </h2>
      {current.kind === 'loading' ? (
        <p role="status" aria-busy="true" className="text-sm">
          Conferindo o que sugeriram para você...
        </p>
      ) : current.kind === 'failed' ? (
        <p role="status" className="text-sm">
          Não deu para ver as sugestões agora. Tente de novo mais tarde.
        </p>
      ) : current.suggestions.length === 0 ? (
        <p className="text-sm">
          Quando alguém da sua família sugerir uma atividade, ela aparece aqui.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {current.suggestions.map((suggestion) => (
            <li key={suggestion.suggestionId}>
              <Link
                href={suggestionHref(suggestion)}
                className="kids-carta flex min-h-11 flex-col gap-1 p-4"
              >
                <span className="font-semibold">{suggestion.activityTitle}</span>
                <span className="text-sm">
                  Sugestão da sua família · {suggestionStatus(suggestion.attempt?.state ?? null)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
