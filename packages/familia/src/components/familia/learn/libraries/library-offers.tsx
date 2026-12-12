'use client'

import {
  type FamilyAccountLibraryOfferCursor,
  type FamilyAccountLibraryOffersView,
  FamilyAccountLibraryOffersViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { pageSessionId } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useState } from 'react'
import { apiSend } from '@/lib/api'
import { bibliotecaAvulsaHref } from '@/lib/familia-routes'
import { money } from '@/lib/family-subscribe'

type Offer = FamilyAccountLibraryOffersView['items'][number]
const idOf = (item: Offer) => item.libraryId

/** Pages are bounded; the server rechecks current family authority on every operation. */
export function LibraryOffers({ viewerId }: { viewerId: string }) {
  return <CurrentLibraryOffers key={`${viewerId}:${pageSessionId() ?? ''}`} viewerId={viewerId} />
}
function CurrentLibraryOffers({ viewerId }: { viewerId: string }) {
  const [draft, setDraft] = useState(''),
    [query, setQuery] = useState('')
  return (
    <section aria-labelledby="bibliotecas-avulsas" className="flex flex-col gap-3">
      <h2 id="bibliotecas-avulsas" className="sz-h3">
        Bibliotecas avulsas
      </h2>
      <p className="text-muted-foreground">
        Para quem não assina o pacote: compre só a biblioteca que a família quer usar.
      </p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setQuery(draft.trim().toLowerCase())
        }}
      >
        <label className="flex flex-col gap-1">
          Buscar biblioteca
          <input
            aria-label="Buscar biblioteca"
            maxLength={80}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="sz-input"
          />
        </label>
        <button type="submit" className="sz-btn-outline">
          Buscar
        </button>
      </form>
      <OfferPages key={query} viewerId={viewerId} query={query} />
    </section>
  )
}
function OfferPages({ viewerId, query }: { viewerId: string; query: string }) {
  const [closed, setClosed] = useState(false)
  const scope = `${viewerId}:${pageSessionId() ?? ''}:${query}`
  const capture = useLearningRequestInstance(
    scope,
    () => setClosed(true),
    'sz:familia:session-change',
  )
  const load = useCallback(
    async (cursor: FamilyAccountLibraryOfferCursor | null, signal: AbortSignal) => {
      const current = capture()
      if (!current()) throw new Error('A sessão mudou. Abra as bibliotecas novamente.')
      try {
        const body = await apiSend<unknown>(
          '/api/familia/conta/bibliotecas/vitrine',
          'POST',
          {
            limit: 20,
            ...(query ? { q: query } : {}),
            ...(cursor ? { after: JSON.stringify(cursor) } : {}),
          },
          { 'x-sz-viewer': viewerId },
          { signal },
        )
        if (!current() || signal.aborted)
          throw new Error('A sessão mudou. Abra as bibliotecas novamente.')
        const parsed = FamilyAccountLibraryOffersViewSchema.safeParse(body)
        if (!parsed.success)
          throw new Error('Não conseguimos conferir as ofertas de bibliotecas. Tente novamente.')
        return {
          items: parsed.data.items,
          hasMore: parsed.data.hasMore,
          nextCursor: parsed.data.nextCursor,
          metadata: parsed.data.includedInSubscription,
        }
      } catch (error) {
        if (
          error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof error.message === 'string'
        )
          throw new Error(error.message)
        throw new Error('Não foi possível carregar as ofertas de bibliotecas. Tente novamente.')
      }
    },
    [viewerId, query, capture],
  )
  const result = useCataloguePage<Offer, boolean, FamilyAccountLibraryOfferCursor>(
    scope,
    load,
    idOf,
  )
  if (closed) return <p role="alert">A sessão mudou. Abra as bibliotecas novamente.</p>
  if (result.page?.metadata)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        Incluído na sua assinatura: as bibliotecas de atividades já fazem parte do pacote da
        família.
      </p>
    )
  return (
    <>
      {result.page?.items.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {result.page.items.map((item) => (
            <OfferCard key={item.libraryId} item={item} />
          ))}
        </ul>
      ) : null}
      {result.error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p>{result.error}</p>
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() => void (result.page?.hasMore ? result.more() : result.reload())}
          >
            Tentar novamente
          </button>
        </div>
      ) : null}
      {result.loading ? (
        <p role="status" aria-busy="true">
          Carregando ofertas de bibliotecas...
        </p>
      ) : null}
      {result.page && !result.loading && !result.error && !result.page.items.length ? (
        <p role="status">
          {result.page.hasMore
            ? 'Não há ofertas nesta página. Continue para conferir as próximas.'
            : 'Nenhuma biblioteca avulsa disponível nesta busca.'}
        </p>
      ) : null}
      {result.page?.hasMore ? (
        <button
          type="button"
          className="sz-btn-outline self-start"
          disabled={result.loading}
          onClick={() => void result.more()}
        >
          Ver mais bibliotecas
        </button>
      ) : null}
    </>
  )
}

function OfferCard({ item }: { item: Offer }) {
  const conditions = (
    [
      ['anual', item.anual, 'por 12 meses'],
      ['mensal', item.mensal, 'por mês'],
    ] as const
  ).filter(([, price]) => price !== null)
  return (
    <li className="sz-card flex flex-col gap-3 p-5">
      <strong className="text-lg">{item.title}</strong>
      <div className="flex flex-wrap gap-3">
        {conditions.map(([plano, price, label]) =>
          price ? (
            <Link
              key={plano}
              prefetch={false}
              href={bibliotecaAvulsaHref(item, plano)}
              className={plano === 'anual' ? 'sz-btn' : 'sz-btn-outline'}
            >
              {`${money(price.priceCents)} ${label}`}
            </Link>
          ) : null,
        )}
      </div>
    </li>
  )
}
