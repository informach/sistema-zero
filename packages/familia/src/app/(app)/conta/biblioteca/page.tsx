import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { PageBand, PageBody } from '@/components/community/page'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { LibraryPurchaseClient } from '@/components/familia/account/subscribe/library-purchase-client'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readLibraryPurchase, readOrderId } from '@/lib/family-subscribe'
import { readOwnCheckout } from '@/server/own-checkout'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Comprar uma biblioteca de atividades' }

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/**
 * A biblioteca avulsa pela conta (proposta Família: "avulsos para não assinantes"). A vitrine de
 * Aprender › Bibliotecas de atividades chega aqui com `?biblioteca=<id>&slug=<slug>&plano=`; a
 * escolha é só navegação (o funil confere que está à venda e que a família ainda não a tem).
 * `?pedido=` retoma o acompanhamento de um pedido da própria conta.
 */
export default async function LibraryPurchasePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const buyer = await readOwnCheckout()
  const band = (
    <PageBand
      back={{ href: FAMILIA_ROUTES.bibliotecas, label: 'Bibliotecas de atividades' }}
      title="Comprar uma biblioteca"
      lead="Uma biblioteca de atividades para as crianças da família, sem assinar o pacote."
    />
  )
  const orderId = readOrderId(params.pedido)
  const request = readLibraryPurchase({
    biblioteca: first(params.biblioteca),
    slug: first(params.slug),
    plano: first(params.plano),
  })
  const notice = (title: string, text: string) => (
    <>
      {band}
      <PageBody>
        <section className="sz-card flex flex-col items-start gap-3 p-6">
          <h2 className="sz-h3">{title}</h2>
          <p className="text-muted-foreground">{text}</p>
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.bibliotecas}>
            Ver as bibliotecas
          </Link>
        </section>
      </PageBody>
    </>
  )
  if (!buyer)
    return notice(
      'A compra é feita na conta do próprio adulto',
      'Entre com a sua conta de adulto para comprar uma biblioteca de atividades.',
    )
  if (!orderId && !request)
    return notice(
      'Escolha a biblioteca',
      'As bibliotecas à venda aparecem em Aprender, na aba Bibliotecas de atividades.',
    )
  const client = (
    <LibraryPurchaseClient
      viewerId={buyer.viewerId}
      request={request}
      initialOrderId={orderId}
      initialPayer={buyer.initialPayer}
    />
  )
  return (
    <>
      {band}
      <PageBody>
        {orderId ? (
          client
        ) : (
          <FamilySubscribeSetup viewerId={buyer.viewerId}>{client}</FamilySubscribeSetup>
        )}
      </PageBody>
    </>
  )
}
