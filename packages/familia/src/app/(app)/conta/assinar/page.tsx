import { PageBand, PageBody } from '@/components/community/page'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { SubscribeClient } from '@/components/familia/account/subscribe/subscribe-client'
import { EMPTY_PAYER, readOrderId, readSubscribePlan } from '@/lib/family-subscribe'
import { getMeReadonly } from '@/server/auth'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Assinar o pacote da família' }

/**
 * A assinatura do pacote pela conta (proposta Família: "Um único pacote, vendido por duas
 * portas"): as duas portas do funil chegam aqui com `?plano=mensal|anual&porta=pais|kids`. A
 * porta não muda nada na tela nem no preço (o preço é sempre o da cotação). `?pedido=` retoma o
 * acompanhamento de um pedido da própria conta.
 */
export default async function SubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const session = await getSession()
  const own =
    session && !session.act && !session.kids && !session.activeProfile && session.regularSessionId
  const band = (
    <PageBand
      back={{ href: '/conta/compras', label: 'Compras e assinatura' }}
      title="Assinar o pacote da família"
      lead="Um pacote só, para os adultos e as crianças da casa."
    />
  )
  if (!session || !own)
    return (
      <>
        {band}
        <PageBody>
          <section className="sz-card flex flex-col gap-2 p-6">
            <h2 className="sz-h3">A assinatura é feita na conta do próprio adulto</h2>
            <p className="text-muted-foreground">
              Entre com a sua conta de adulto para assinar o pacote da família.
            </p>
          </section>
        </PageBody>
      </>
    )
  // O nome e o telefone da conta já preenchem quem paga; o resto a família escreve.
  const me = await getMeReadonly().catch(() => null)
  const user = me?.status === 200 ? me.body?.user : null
  const name = [user?.firstName ?? session.firstName, user?.lastName ?? session.lastName]
    .filter(Boolean)
    .join(' ')
  const orderId = readOrderId(params.pedido)
  const client = (
    <SubscribeClient
      viewerId={session.id}
      initialPlan={readSubscribePlan(params.plano)}
      initialOrderId={orderId}
      initialPayer={{ ...EMPTY_PAYER, name, phone: user?.phone ?? '' }}
    />
  )
  return (
    <>
      {band}
      <PageBody>
        {orderId ? (
          client
        ) : (
          <FamilySubscribeSetup viewerId={session.id}>{client}</FamilySubscribeSetup>
        )}
      </PageBody>
    </>
  )
}
