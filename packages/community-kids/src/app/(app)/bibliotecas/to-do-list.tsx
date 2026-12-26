'use client'

import { type ActivityAttemptState, isOpenAttemptState } from '@sistemazero/core/activity-attempts'
import {
  type ActivitySuggestionCursor,
  type LearnerActivitySuggestion,
  LearnerActivitySuggestionListSchema,
} from '@sistemazero/core/activity-guidance'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Grade,
  Ladrilho,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ChevronDown, ListTodo } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

/** Para onde a sugestão leva: a tentativa aberta, ou a ficha da revisão vigente para começar. */
export function suggestionHref(suggestion: LearnerActivitySuggestion): string {
  const attempt = suggestion.attempt
  if (
    attempt &&
    (isOpenAttemptState(attempt.state) || attempt.state === 'closed_pending_validation')
  )
    return `/bibliotecas/tentativa/${attempt.attemptId}`
  const query = new URLSearchParams({
    revisao: suggestion.revisionId,
    biblioteca: suggestion.libraryId,
  })
  if (suggestion.variantId) query.set('variante', suggestion.variantId)
  return `/bibliotecas/atividade/${suggestion.activityId}?${query}`
}

/** O andamento em palavras da criança. Sem nota, sem prazo, sem cobrança. */
export function suggestionStatus(state: ActivityAttemptState | null): string {
  if (!state) return 'Ainda não começou'
  if (state === 'paused') return 'Em pausa'
  if (isOpenAttemptState(state)) return 'Em construção'
  if (state === 'closed_pending_validation') return 'Aguardando validação'
  if (state === 'completed') return 'Você já fez'
  return 'Abrir a atividade'
}

/**
 * "Para fazer" (proposta Família, Etapa 3): as atividades que os responsáveis sugeriram e que a
 * licença atual ainda cobre. Sugerir não obriga; a lista não tem prazo, nota nem ranking. A
 * leitura é à parte das bibliotecas: se falhar, só esta seção avisa.
 */
export function ToDoList({ subjectKey }: { subjectKey: string }) {
  // A lifetime belongs to one study subject, including the render→effect interval and A→B→A.
  return <SubjectToDoList key={subjectKey} subjectKey={subjectKey} />
}
const suggestionKey = (item: LearnerActivitySuggestion) => item.suggestionId
function SubjectToDoList({ subjectKey }: { subjectKey: string }) {
  const [sessionChanged, setSessionChanged] = useState(false)
  const load = useCallback(async (cursor: ActivitySuggestionCursor | null, signal: AbortSignal) => {
    const response = await fetch(`/api/bibliotecas/para-fazer?${cataloguePageQuery(cursor)}`, {
      cache: 'no-store',
      signal,
    })
    if (!response.ok) throw new Error('Não deu para ver as sugestões agora.')
    const page = LearnerActivitySuggestionListSchema.parse(await response.json())
    return { items: page.suggestions, nextCursor: page.nextCursor, hasMore: page.hasMore }
  }, [])
  const catalog = useCataloguePage<LearnerActivitySuggestion, undefined, ActivitySuggestionCursor>(
    subjectKey,
    load,
    suggestionKey,
  )
  useEffect(() => {
    const cancel = () => setSessionChanged(true)
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') cancel()
    }
    window.addEventListener('sz:session-changed', cancel)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener('sz:session-changed', cancel)
      window.removeEventListener('storage', storage)
    }
  }, [])
  return (
    <section
      aria-labelledby="para-fazer-titulo"
      className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
    >
      <TituloDaParte id="para-fazer-titulo" ouvir={null}>
        <span className="kz-linha">
          <Ladrilho icone={ListTodo} cor="azul" /> Para fazer
        </span>
      </TituloDaParte>
      {sessionChanged ? (
        <p role="status">Abra esta página novamente para conferir as sugestões da sessão atual.</p>
      ) : !catalog.page && !catalog.error ? (
        <EsqueletoDeLinhas frase="Buscando o que é para fazer" quantas={2} />
      ) : !catalog.page ? (
        <>
          <AvisoDeFalha>Não deu para ver as sugestões agora.</AvisoDeFalha>
          <Botao papel="denovo" className="self-start" onClick={() => void catalog.reload()}>
            Tentar de novo
          </Botao>
        </>
      ) : catalog.page.items.length === 0 ? (
        <p>
          {catalog.page.hasMore
            ? 'Ainda há sugestões para conferir.'
            : 'Quando alguém da sua família sugerir uma atividade, ela aparece aqui.'}
        </p>
      ) : (
        <Grade colunas={2}>
          {catalog.page.items.map((suggestion) => (
            <li key={suggestion.suggestionId}>
              <Cartao como={Link} prefetch={false} href={suggestionHref(suggestion)}>
                <span className="kz-nome">{activityLearnerTitle(suggestion.activityTitle)}</span>
                <span className="kz-apoio">
                  Sugestão da sua família · {suggestionStatus(suggestion.attempt?.state ?? null)}
                </span>
              </Cartao>
            </li>
          ))}
        </Grade>
      )}
      {!sessionChanged && catalog.page && catalog.error ? (
        <AvisoDeFalha>Não deu para ver mais sugestões agora. Tente de novo.</AvisoDeFalha>
      ) : null}
      {!sessionChanged && catalog.page?.hasMore ? (
        <Botao
          papel="outro"
          icone={ChevronDown}
          className="self-center"
          disabled={catalog.loading}
          onClick={() => void catalog.more()}
        >
          Ver mais sugestões
        </Botao>
      ) : null}
    </section>
  )
}
