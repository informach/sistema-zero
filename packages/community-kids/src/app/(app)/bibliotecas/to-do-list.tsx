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
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { ListTodo } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  FAISCA_ATIVIDADES_ABRINDO,
  FAISCA_ATIVIDADES_NAO_VIERAM,
  FAISCA_PARA_FAZER_VAZIO,
  FAISCA_PARA_FAZER_VAZIO_DETALHE,
  FaiscaCarregandoPedaco,
  FaiscaPedacoNaoVeio,
  FaiscaVazio,
  FaiscaVerMais,
} from '@/components/kids/faisca/faisca-estados'
import { useFaixaDosEstados } from '@/components/kids/faixa/estados-da-faixa-kids'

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
  const faisca = useFaixaDosEstados() === 'faisca'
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
    <section aria-labelledby="para-fazer-titulo" className="flex flex-col gap-3">
      <h2 id="para-fazer-titulo" className="flex items-center gap-2 text-xl font-semibold">
        <ListTodo aria-hidden className="size-5" /> Para fazer
      </h2>
      {sessionChanged ? (
        <p role="status">Abra esta página novamente para conferir as sugestões da sessão atual.</p>
      ) : faisca && !catalog.page && !catalog.error ? (
        <FaiscaCarregandoPedaco frase={FAISCA_ATIVIDADES_ABRINDO} />
      ) : faisca && !catalog.page ? (
        <FaiscaPedacoNaoVeio
          titulo={FAISCA_ATIVIDADES_NAO_VIERAM}
          tentarDeNovo={() => void catalog.reload()}
          ouvir
        />
      ) : faisca && catalog.page?.items.length === 0 && !catalog.page.hasMore ? (
        <FaiscaVazio frase={FAISCA_PARA_FAZER_VAZIO} detalhe={FAISCA_PARA_FAZER_VAZIO_DETALHE} />
      ) : faisca && catalog.page?.items.length === 0 ? null : !catalog.page && !catalog.error ? (
        <p role="status" aria-busy="true" className="text-sm">
          Conferindo o que sugeriram para você...
        </p>
      ) : !catalog.page && catalog.error ? (
        <p role="status" className="text-sm">
          Não deu para ver as sugestões agora. Tente de novo mais tarde.
        </p>
      ) : catalog.page?.items.length === 0 ? (
        <p className="text-sm">
          {catalog.page.hasMore
            ? 'Ainda há sugestões para conferir.'
            : 'Quando alguém da sua família sugerir uma atividade, ela aparece aqui.'}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {catalog.page?.items.map((suggestion) => (
            <li key={suggestion.suggestionId}>
              <Link
                prefetch={false}
                href={suggestionHref(suggestion)}
                className="kids-carta flex min-h-11 flex-col gap-1 p-4"
              >
                <span className="font-semibold">
                  {activityLearnerTitle(suggestion.activityTitle)}
                </span>
                <span className="text-sm">
                  Sugestão da sua família · {suggestionStatus(suggestion.attempt?.state ?? null)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!sessionChanged && catalog.page && catalog.error ? (
        faisca ? (
          <FaiscaPedacoNaoVeio
            titulo={FAISCA_ATIVIDADES_NAO_VIERAM}
            tentarDeNovo={() => void catalog.more()}
            ouvir
          />
        ) : (
          <p role="status">Não deu para ver mais sugestões agora. Tente de novo.</p>
        )
      ) : null}
      {!sessionChanged && catalog.page?.hasMore ? (
        faisca ? (
          <FaiscaVerMais carregando={catalog.loading} onClick={() => void catalog.more()} />
        ) : (
          <Button disabled={catalog.loading} onClick={() => void catalog.more()}>
            Ver mais sugestões
          </Button>
        )
      ) : null}
      {!faisca && !sessionChanged && !catalog.page && catalog.error ? (
        <Button onClick={() => void catalog.reload()}>Tentar de novo</Button>
      ) : null}
    </section>
  )
}
