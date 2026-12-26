'use client'

import {
  type ActivityAssessmentCandidate,
  ActivityAssessmentCandidatesSchema,
  type AssessmentNovelty,
} from '@sistemazero/core/activity-learning'
import { Button } from '@sistemazero/ui/button'
import Link from 'next/link'
import { useCallback } from 'react'
import { sessionFetch } from '../../lib/session-fetch'
import { EsqueletoDeLinhas } from '../estados/esqueletos-de-lista'
import { useCataloguePage } from './catalogue-page'

/** Para a criança. O adulto lê o cuidado com a comparação em `ASSESSMENT_NOVELTY_TEXT`. */
const NOVIDADE: Record<AssessmentNovelty, string> = {
  fresh: 'Os problemas são novos para você.',
  mixed: 'Tem problemas novos e outros parecidos com os que você já fez.',
  practice: 'Você já fez problemas parecidos. Agora é para treinar.',
}

const key = (item: ActivityAssessmentCandidate) => item.activityId
export function ActivityAssessmentList({
  libraryId,
  subjectKey,
  dedicated = false,
}: {
  libraryId: string
  subjectKey: string
  dedicated?: boolean
}) {
  const load = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      const params = new URLSearchParams({ libraryId, ...(after ? { after } : {}) })
      const response = await sessionFetch(`/api/bibliotecas/avaliacoes?${params}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para buscar os simulados.')
      const page = ActivityAssessmentCandidatesSchema.parse(await response.json())
      return { items: page.items, hasMore: page.next !== null, nextCursor: page.next }
    },
    [libraryId],
  )
  const list = useCataloguePage<ActivityAssessmentCandidate, undefined, string>(
    `${subjectKey}:${libraryId}`,
    load,
    key,
  )
  if (list.page && !list.page.items.length && !list.page.hasMore)
    return dedicated ? <p>Aqui ainda não tem simulado.</p> : null
  return (
    <section className="flex flex-col gap-3" aria-label="Simulados">
      {!dedicated ? (
        <>
          <h2 className="text-xl font-semibold">Simulados</h2>
          <Link
            className="underline min-h-11 inline-flex items-center"
            href={`/bibliotecas/${libraryId}/avaliacoes`}
          >
            Ver todos os simulados
          </Link>
        </>
      ) : null}
      {list.error ? (
        <p role="alert">
          {list.error}{' '}
          <Button variant="outline" onClick={list.reload}>
            Tentar novamente
          </Button>
        </p>
      ) : null}
      {list.loading ? <EsqueletoDeLinhas frase="Buscando os simulados" quantas={3} /> : null}
      {list.page?.items.map((item) => (
        <article key={item.activityId} className="rounded-2xl border border-border bg-card p-4">
          <h3 className="font-semibold">{item.title}</h3>
          <p>
            {item.items} questões · cerca de {item.estimatedMinutes} minutos
          </p>
          <p className="text-sm">{NOVIDADE[item.novelty]}</p>
          <p className="text-sm">O resultado aparece quando você entregar.</p>
          <Link
            className="inline-flex min-h-11 items-center underline font-semibold"
            href={`/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${item.libraryId}`}
          >
            Ver a atividade
          </Link>
        </article>
      ))}
      {list.page?.hasMore ? (
        <Button variant="outline" disabled={list.loading} onClick={() => void list.more()}>
          Ver mais simulados
        </Button>
      ) : null}
    </section>
  )
}
