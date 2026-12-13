import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { PageBand, PageBody } from '@/components/community/page'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { WorkshopGroupPurchaseClient } from '@/components/familia/account/subscribe/workshop-group-purchase-client'
import { WorkshopPurchaseClient } from '@/components/familia/account/subscribe/workshop-purchase-client'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readCohortId, readOrderId } from '@/lib/family-subscribe'
import { readOwnCheckout } from '@/server/own-checkout'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Comprar o ingresso de uma oficina' }

/**
 * O ingresso da oficina oficial pela conta (proposta Família, Etapa 4). A vitrine de Minha família ›
 * Oficinas chega aqui com `?turma=<id>`; a escolha é só navegação (o funil reserva a vaga no
 * Members e confere preço, lugar e criança). `?inteira=1` compra a turma INTEIRA (exclusiva, para
 * convidar outras famílias). `?pedido=` retoma o acompanhamento.
 */
export default async function WorkshopPurchasePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const buyer = await readOwnCheckout()
  const band = (
    <PageBand
      back={{ href: FAMILIA_ROUTES.oficinasDaFamilia, label: 'Oficinas ao vivo' }}
      title="Comprar o ingresso"
      lead="A vaga de uma criança da família em todos os encontros da turma, sem assinar o pacote."
    />
  )
  const orderId = readOrderId(params.pedido)
  const cohortId = readCohortId(params.turma)
  const whole = params.inteira === '1'
  // A faixa da oficina, vinda da vitrine (só para mostrar; a cotação no servidor é a trava).
  const faixa = AgeBandSchema.safeParse(params.faixa)
  const cohortBand = faixa.success ? faixa.data : null
  const notice = (title: string, text: string) => (
    <>
      {band}
      <PageBody>
        <section className="sz-card flex flex-col items-start gap-3 p-6">
          <h2 className="sz-h3">{title}</h2>
          <p className="text-muted-foreground">{text}</p>
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.oficinasDaFamilia}>
            Ver as oficinas
          </Link>
        </section>
      </PageBody>
    </>
  )
  if (!buyer)
    return notice(
      'A compra é feita na conta do próprio adulto',
      'Entre com a sua conta de adulto para comprar o ingresso de uma oficina.',
    )
  if (!orderId && !cohortId)
    return notice(
      'Escolha a turma',
      'As turmas à venda aparecem em Minha família, na aba Oficinas.',
    )
  const client = whole ? (
    <WorkshopGroupPurchaseClient
      viewerId={buyer.viewerId}
      cohortId={cohortId}
      initialOrderId={orderId}
      initialPayer={buyer.initialPayer}
    />
  ) : (
    <WorkshopPurchaseClient
      viewerId={buyer.viewerId}
      cohortId={cohortId}
      cohortBand={cohortBand}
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
