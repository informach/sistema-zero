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
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useState } from 'react'
import { demoHref, type LibraryChild } from '@/lib/activity-libraries'
import { quandoFoi } from '@/lib/aprender-datas'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { libraryFetch } from './library-fetch'

type Item = OwnedActivityDemoPage['items'][number]
const idOf = (item: Item) => item.demoId

/**
 * Owned adult works are separate from the catalogue of newly licensed child activities. Mesa da
 * família, lote 4: a lista da prancha Bibliotecas (título · biblioteca, quando e "Abrir").
 */
type Props = {
  viewerId: string
  child: LibraryChild
  /** O nome de cada biblioteca já lida (id → título), para "título · biblioteca". */
  libraryNames?: Readonly<Record<string, string>>
}
export function OwnedDemos(props: Props) {
  return <CurrentOwnedDemos key={`${props.viewerId}:${props.child.id}`} {...props} />
}
function CurrentOwnedDemos({ viewerId, child, libraryNames = {} }: Props) {
  const [now] = useState(() => new Date())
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
    <section
      className="sz-card flex min-w-0 flex-col gap-2 p-5 max-md:p-4"
      aria-labelledby="meus-experimentos"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="meus-experimentos" className="sz-h3">
          Meus experimentos
        </h2>
        <span className="text-[0.85rem] text-muted-foreground">
          O que você fez como adulto, só na sua conta
        </span>
      </div>
      {page.error ? (
        <div role="alert" className="sz-flat p-3">
          <p>{page.error}</p>
          <button
            type="button"
            className="sz-btn-outline mt-2 min-h-11"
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
        <ul className="m-0 flex list-none flex-col p-0">
          {page.page.items.map((item) => {
            const library = libraryNames[item.libraryId]
            return (
              <li
                key={item.demoId}
                className="flex min-w-0 items-center gap-3 border-border border-b py-2.5 last:border-b-0"
              >
                <span aria-hidden className="sz-ico sz-parte-criar shrink-0">
                  <Sparkles />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="[overflow-wrap:anywhere]">
                    <b>{item.title}</b>
                    {library ? <span className="text-muted-foreground"> · {library}</span> : null}
                  </span>
                  {item.originState === 'unqualified' ? (
                    <span className="text-[0.85rem] text-muted-foreground">
                      O acesso a este experimento precisa ser conferido antes de continuar.
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-[0.85rem] text-muted-foreground max-sm:hidden">
                  {quandoFoi(item.createdAt, now)}
                </span>
                <Link
                  className="sz-btn-quiet min-h-11 shrink-0 px-3 text-[0.9rem]"
                  prefetch={false}
                  aria-label={`Abrir o experimento ${item.title}`}
                  href={demoHref(FAMILIA_ROUTES.experimentar, {
                    childId: child.id,
                    revisionId: item.revisionId,
                    variantId: item.variantId,
                  })}
                >
                  Abrir
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
      {page.page?.hasMore ? (
        <button
          type="button"
          className="sz-btn-outline min-h-11 self-start"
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
