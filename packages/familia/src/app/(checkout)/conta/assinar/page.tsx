import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { headers } from 'next/headers'
import { AssinarMoldura } from '@/components/familia/account/subscribe/assinar-moldura'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { ConferirPrimeiraCobranca } from '@/components/familia/account/subscribe/primeira-cobranca'
import { SubscribeClient } from '@/components/familia/account/subscribe/subscribe-client'
import { GuardarIndicacao } from '@/components/familia/guardar-indicacao'
import { voltaDoAssinar } from '@/lib/assinar'
import { readOrderId, readSubscribePlan } from '@/lib/family-subscribe'
import { readOwnCheckout } from '@/server/own-checkout'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Assinatura da família' }

/**
 * A assinatura do pacote pela conta (proposta Família: "Um único pacote, vendido por duas
 * portas"): as duas portas do funil chegam aqui com `?plano=mensal|anual&porta=pais|kids`. A
 * porta não muda nada na tela nem no preço (o preço é sempre o da cotação). `?pedido=` retoma o
 * acompanhamento de um pedido da própria conta.
 *
 * Mesa da família, lote 6 (prancha `Assinar`): fora da moldura, sem o menu (grupo `(checkout)`,
 * mesmo guarda do `(app)`). "Voltar" volta a `?de=` ou ao Referer da mesma origem
 * (`voltaDoAssinar`); sem eles, a Compras.
 */
export default async function SubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const [buyer, cabecalhos] = await Promise.all([readOwnCheckout(), headers()])
  const host = cabecalhos.get('x-forwarded-host') ?? cabecalhos.get('host')
  const proto = cabecalhos.get('x-forwarded-proto') ?? 'https'
  const volta = voltaDoAssinar(
    params.de,
    cabecalhos.get('referer'),
    host ? `${proto.split(',')[0]?.trim()}://${host.split(',')[0]?.trim()}` : null,
  )
  const orderId = readOrderId(params.pedido)
  const link = sanitizeReferralCode(params.indicacao)
  let indicacao = link
  if (buyer && !orderId && !link) {
    const read = () =>
      shell.gateway
        .gatewayFetch<{ code: string | null }>('/referrals/me/family-origin', { method: 'GET' })
        .catch(() => null)
    let saved = await read()
    if (saved?.status !== 200) saved = await read()
    if (saved?.status !== 200 || !saved.body || !Object.hasOwn(saved.body, 'code')) {
      return (
        <AssinarMoldura volta={volta}>
          <section className="sz-card flex max-w-[44rem] flex-col gap-2 p-6" role="alert">
            <h2 className="sz-h3">Não conseguimos conferir os dados da sua conta</h2>
            <p>Atualize a página para tentar de novo. Nenhum pedido foi feito nesta etapa.</p>
          </section>
        </AssinarMoldura>
      )
    }
    indicacao = sanitizeReferralCode(saved.body.code)
  }
  return (
    <AssinarMoldura volta={volta}>
      {buyer ? (
        orderId ? (
          <SubscribeClient
            viewerId={buyer.viewerId}
            initialPlan={readSubscribePlan(params.plano)}
            initialOrderId={orderId}
            initialPayer={buyer.initialPayer}
          />
        ) : (
          <>
            <GuardarIndicacao viewerId={buyer.viewerId} code={link} />
            <FamilySubscribeSetup viewerId={buyer.viewerId}>
              <ConferirPrimeiraCobranca>
                <SubscribeClient
                  viewerId={buyer.viewerId}
                  initialPlan={readSubscribePlan(params.plano)}
                  initialOrderId={null}
                  indicacao={indicacao}
                  initialPayer={buyer.initialPayer}
                />
              </ConferirPrimeiraCobranca>
            </FamilySubscribeSetup>
          </>
        )
      ) : (
        <section className="sz-card flex max-w-[44rem] flex-col gap-2 p-6">
          <h2 className="sz-h3">A assinatura é feita na conta do próprio adulto</h2>
          <p className="text-muted-foreground">
            Entre com a sua conta de adulto para assinar o pacote da família.
          </p>
        </section>
      )}
    </AssinarMoldura>
  )
}
