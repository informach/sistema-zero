'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { FalhaParcial } from '@/components/familia/estados'
import { impedimentoParaVoltar, primeiroCicloEmConferencia } from '@/lib/compras'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { useAssinaturaDaFamilia } from '../use-assinatura-da-familia'

/** A rota com pedido retoma o acompanhamento diretamente. Na volta sem o número,
 * evite oferecer outra compra para uma família que aguarda a primeira cobrança.
 * O servidor continua responsável por recusar pedidos em duplicidade. */
export function ConferirPrimeiraCobranca({ children }: { children: ReactNode }) {
  const { leitura, ler } = useAssinaturaDaFamilia(true)
  if (leitura.kind === 'lendo') return <p role="status">Conferindo sua assinatura…</p>
  if (leitura.kind === 'falhou')
    return <FalhaParcial parte="a assinatura da família" onTentar={() => void ler()} />
  const pendente = leitura.kind === 'ok' && leitura.view.items.find(primeiroCicloEmConferencia)
  if (pendente) {
    return (
      <section className="sz-card flex max-w-[44rem] flex-col gap-3 p-6">
        <h2 className="sz-h3">Pagamento em conferência</h2>
        <p>
          {pendente.status === 'CANCELED'
            ? 'A renovação foi cancelada. Aguarde a resposta sobre a primeira cobrança antes de assinar de novo.'
            : 'Seu pedido já foi recebido. Aguarde a confirmação do pagamento antes de assinar de novo.'}
        </p>
        <Link
          className="sz-btn-outline min-h-11 self-start"
          prefetch={false}
          href={FAMILIA_ROUTES.compras}
        >
          Acompanhar em Compras
        </Link>
      </section>
    )
  }
  const impedimento = leitura.kind === 'ok' && impedimentoParaVoltar(leitura.view.items, Date.now())
  if (impedimento)
    return (
      <section className="sz-card flex max-w-[44rem] flex-col gap-3 p-6">
        <h2 className="sz-h3">Antes de assinar novamente</h2>
        <p>{impedimento}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="sz-btn min-h-11" prefetch={false} href={FAMILIA_ROUTES.compras}>
            Ver minha assinatura
          </Link>
          <Link className="sz-btn-outline min-h-11" prefetch={false} href={FAMILIA_ROUTES.ajuda}>
            Pedir ajuda
          </Link>
        </div>
      </section>
    )
  return children
}
