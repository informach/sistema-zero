'use client'

import {
  type FamilyAccountLibraryOffersView,
  FamilyAccountLibraryOffersViewSchema,
} from '@sistemazero/core/commerce/family-order'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { apiSend } from '@/lib/api'
import { bibliotecaAvulsaHref } from '@/lib/familia-routes'
import { money } from '@/lib/family-subscribe'

type Offer = FamilyAccountLibraryOffersView['items'][number]

/**
 * As bibliotecas avulsas da conta (proposta Família: "avulsos para não assinantes"), lidas no
 * funil pela porta da conta. Quem assina com o catálogo inteiro recebe a lista vazia com
 * `includedInSubscription` e não vê nada à venda; a leitura que falha (inclusive a venda ainda
 * fechada, `FAMILY_COMMERCE_ENABLED`) some sozinha. A compra é em `/conta/biblioteca`.
 */
export function LibraryOffers({ viewerId }: { viewerId: string }) {
  const [view, setView] = useState<FamilyAccountLibraryOffersView | null>(null)
  useEffect(() => {
    let alive = true
    setView(null)
    apiSend<unknown>(
      '/api/familia/conta/bibliotecas/vitrine',
      'POST',
      {},
      {
        'x-sz-viewer': viewerId,
      },
    )
      .then((body) => {
        const parsed = FamilyAccountLibraryOffersViewSchema.safeParse(body)
        if (alive && parsed.success) setView(parsed.data)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [viewerId])
  if (!view) return null
  if (view.includedInSubscription)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        Incluído na sua assinatura: as bibliotecas de atividades já fazem parte do pacote da
        família.
      </p>
    )
  if (view.items.length === 0) return null
  return (
    <section aria-labelledby="bibliotecas-avulsas" className="flex flex-col gap-3">
      <h2 id="bibliotecas-avulsas" className="sz-h3">
        Bibliotecas avulsas
      </h2>
      <p className="text-muted-foreground">
        Para quem não assina o pacote: compre só a biblioteca que a família quer usar.
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {view.items.map((item) => (
          <OfferCard key={item.libraryId} item={item} />
        ))}
      </ul>
    </section>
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
        {conditions.map(([plano, price, label]) => (
          <Link
            key={plano}
            prefetch={false}
            href={bibliotecaAvulsaHref(item, plano)}
            className={plano === 'anual' ? 'sz-btn' : 'sz-btn-outline'}
          >
            {`${money(price?.priceCents ?? 0)} ${label}`}
          </Link>
        ))}
      </div>
    </li>
  )
}
