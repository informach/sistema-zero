'use client'

import {
  type OwnedActivityDemoCursor,
  type OwnedActivityDemoPage,
  OwnedActivityDemoPageSchema,
} from '@sistemazero/core/activity-demos-list'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useState } from 'react'
import { demoHref, type LibraryChild } from '@/lib/activity-libraries'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { libraryFetch } from './library-fetch'

type Item = OwnedActivityDemoPage['items'][number]
const idOf = (item: Item) => item.demoId

/** Owned adult works are separate from the catalogue of newly licensed child activities. */
export function OwnedDemos({ viewerId, child }: { viewerId: string; child: LibraryChild }) {
  return <CurrentOwnedDemos key={`${viewerId}:${child.id}`} viewerId={viewerId} child={child} />
}
function CurrentOwnedDemos({ viewerId, child }: { viewerId: string; child: LibraryChild }) {
  const [closed, setClosed] = useState(false)
  const captureRequest = useLearningRequestInstance(
    `${viewerId}:${child.id}`,
    () => setClosed(true),
    'sz:familia:session-change',
  )
  const load = useCallback(
    async (cursor: OwnedActivityDemoCursor | null, signal: AbortSignal) => {
      const current = captureRequest()
      if (!current() || closed) throw new Error('A sessão mudou. Reabra esta página.')
      const result = await libraryFetch(
        `/api/familia/children/${child.id}/bibliotecas/demonstracoes?${cataloguePageQuery(cursor)}`,
        OwnedActivityDemoPageSchema,
        { viewerId, signal },
      )
      if (!current()) throw new Error('A sessão mudou. Reabra esta página.')
      return result
    },
    [viewerId, child.id, captureRequest, closed],
  )
  const page = useCataloguePage<Item, undefined, OwnedActivityDemoCursor>(
    `${viewerId}:${child.id}`,
    load,
    idOf,
  )
  if (closed)
    return <p role="status">A sessão mudou. Reabra esta página para ver seus experimentos.</p>
  if (page.page && page.page.items.length === 0 && !page.page.hasMore && !page.error) return null
  return (
    <section className="flex min-w-0 flex-col gap-3" aria-labelledby="meus-experimentos">
      <h2 id="meus-experimentos" className="sz-h3">
        Meus experimentos
      </h2>
      <p className="text-muted-foreground text-sm">
        Trabalhos que você começou como adulto. Cada trabalho tem seus próprios prazos para editar,
        consultar e baixar, mesmo quando não há acesso para começar novas atividades.
      </p>
      {page.error ? (
        <div role="alert" className="sz-card-sm p-3">
          <p>{page.error}</p>
          <button
            type="button"
            className="sz-btn-outline mt-2"
            disabled={page.loading}
            onClick={() => void (page.page?.hasMore ? page.more() : page.reload())}
          >
            Tentar carregar os experimentos de novo
          </button>
        </div>
      ) : null}
      {!page.page && !page.error ? (
        <p role="status" aria-busy="true">
          Conferindo seus experimentos...
        </p>
      ) : null}
      {page.page ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {page.page.items.map((item) => (
            <li key={item.demoId} className="sz-card flex min-w-0 flex-col items-start gap-2 p-5">
              <h3 className="sz-h4 max-w-full wrap-anywhere">{item.title}</h3>
              <p className="text-muted-foreground text-sm">
                Começado em{' '}
                {new Intl.DateTimeFormat('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                  dateStyle: 'short',
                }).format(new Date(item.createdAt))}
              </p>
              {item.originState === 'unqualified' ? (
                <p className="text-sm">
                  O acesso a este experimento precisa ser conferido antes de continuar.
                </p>
              ) : null}
              <Link
                className="sz-btn-outline"
                prefetch={false}
                href={demoHref(FAMILIA_ROUTES.experimentar, {
                  childId: child.id,
                  revisionId: item.revisionId,
                  variantId: item.variantId,
                })}
              >
                Abrir meu experimento
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {page.page?.hasMore ? (
        <button
          type="button"
          className="sz-btn-outline self-start"
          disabled={page.loading}
          aria-busy={page.loading}
          onClick={() => void page.more()}
        >
          {page.loading ? 'Carregando mais experimentos...' : 'Ver mais experimentos'}
        </button>
      ) : null}
    </section>
  )
}
