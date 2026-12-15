'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { Button } from '@sistemazero/ui/button'
import { Puzzle } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FaiscaTrilhaBiblioteca,
  faiscaTrilhaDaBiblioteca,
} from '@/components/kids/faisca/faisca-jogos'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { PedagogicalDifficultyBadges } from '@/components/kids/pedagogical-difficulty-badges'

const activityKey = (item: { activityId: string }) => item.activityId
const activityHref = (libraryId: string) => (item: { activityId: string; revisionId: string }) =>
  `/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${libraryId}`
export function LibraryActivities({
  libraryId,
  subjectKey,
}: {
  libraryId: string
  subjectKey: string
}) {
  const load = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const response = await fetch(
        `/api/bibliotecas/acervo/${libraryId}?${cataloguePageQuery(cursor)}`,
        { cache: 'no-store', signal },
      )
      if (!response.ok) throw new Error('Não deu para abrir a biblioteca agora.')
      return ActivityCataloguePageSchema.parse(await response.json())
    },
    [libraryId],
  )
  const catalog = useCataloguePage<ActivityCataloguePage['items'][number]>(
    `${subjectKey}:${libraryId}`,
    load,
    activityKey,
  )
  const items = catalog.page?.items
  // A biblioteca dos jogos da Faísca vira uma trilha com ilhas; as outras seguem a lista.
  const trilha = useMemo(() => (items ? faiscaTrilhaDaBiblioteca(items) : null), [items])
  const attempts = useTrailAttempts(trilha !== null)
  if (catalog.error && !catalog.page)
    return <KidsAccessUnavailable title={catalog.error} onRetry={catalog.reload} />
  if (!catalog.page)
    return (
      <p role="status" aria-busy="true">
        Carregando as atividades...
      </p>
    )
  return (
    <div className="flex flex-col gap-4">
      {trilha ? (
        <FaiscaTrilhaBiblioteca
          paradas={trilha}
          attempts={attempts}
          href={activityHref(libraryId)}
        />
      ) : catalog.page.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.page.items.map((item) => (
            <li key={item.activityId}>
              <Link
                href={activityHref(libraryId)(item)}
                className="kids-carta flex min-h-11 flex-col gap-1 p-4"
              >
                <PedagogicalDifficultyBadges
                  classifications={item.pedagogicalClassifications}
                  ageBand={item.ageBand}
                />
                <span className="font-semibold">{item.title}</span>
                <span className="text-sm">Ver a atividade</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : catalog.page.hasMore ? (
        <p role="status">Ainda há atividades para conferir.</p>
      ) : (
        <KidsEmptyState
          icon={Puzzle}
          title="Nenhuma atividade publicada ainda"
          description="Volte depois: a biblioteca recebe atividades novas."
          tone="pausa"
        />
      )}
      {catalog.error ? <p role="alert">{catalog.error}</p> : null}
      {catalog.page.hasMore ? (
        <Button disabled={catalog.loading} onClick={() => void catalog.more()}>
          Ver mais atividades
        </Button>
      ) : null}
    </div>
  )
}

/** As tentativas da criança, para marcar as paradas feitas e a de agora (sem elas, a trilha abre igual). */
function useTrailAttempts(enabled: boolean): readonly ActivityAttemptCard[] {
  const [attempts, setAttempts] = useState<readonly ActivityAttemptCard[]>([])
  useEffect(() => {
    if (!enabled) return
    const request = new AbortController()
    void fetch('/api/bibliotecas/tentativas', { cache: 'no-store', signal: request.signal })
      .then(async (response) =>
        response.ok ? ActivityAttemptCardSchema.array().parse(await response.json()) : [],
      )
      .then((cards) => {
        if (!request.signal.aborted) setAttempts(cards)
      })
      .catch(() => undefined)
    return () => request.abort()
  }, [enabled])
  return attempts
}
