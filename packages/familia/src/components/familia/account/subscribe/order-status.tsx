'use client'

import type { FamilyAccountSubscribeOrderView } from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { Check, LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useTrialSeat } from '@/components/familia/home/trial-source'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  dayText,
  keepsPolling,
  momentText,
  money,
  type OrderKind,
  type OrderPhase,
  openPix,
  phaseCopy,
} from '@/lib/family-subscribe'
import { nomeDaCompra } from '@/lib/nome-da-compra'

/**
 * O andamento do pedido pela conta: a fase (Pix a pagar, em andamento, liberando, liberada,
 * em conferência, recusado, encerrado), o Pix com QR Code e copia e cola enquanto estiver aberto,
 * os valores (com o crédito do curso) e cada parte do pacote com o período, quando já liberada.
 */
export function OrderStatus({
  kind = 'subscription',
  order,
  phase,
  checking,
  error,
  onCheck,
  onRestart,
}: {
  kind?: OrderKind
  order: FamilyAccountSubscribeOrderView
  phase: OrderPhase
  checking: boolean
  error: string
  onCheck: () => void
  onRestart: () => void
}) {
  const copy = phaseCopy(kind, phase)
  const amountLabel =
    phase === 'done' || phase === 'activating'
      ? 'Valor pago'
      : phase === 'pix'
        ? 'A pagar'
        : 'Valor da cobrança'
  const pix = phase === 'pix' ? openPix(order) : null
  const waiting = keepsPolling(phase)
  return (
    <section aria-labelledby="pedido-titulo" className="sz-card flex flex-col gap-5 p-6 md:p-8">
      <div className="flex flex-col gap-1.5" role="status" aria-live="polite">
        <h2 id="pedido-titulo" className="sz-h3 flex items-center gap-2">
          {phase === 'done' ? (
            <Check className="size-6 shrink-0 text-success" strokeWidth={2.8} aria-hidden="true" />
          ) : waiting ? (
            <LoaderCircle
              className="size-6 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : null}
          {copy.title}
        </h2>
        <p className="text-muted-foreground">{copy.text}</p>
      </div>

      {error ? (
        <p role="alert" className="text-destructive">
          {error} Os dados abaixo são da última confirmação. Vamos conferir novamente.
        </p>
      ) : null}

      {phase === 'done' && kind === 'subscription' ? <ConferirVaga /> : null}
      {pix ? (
        <div className="flex flex-col items-center gap-3.5 text-center">
          {pix.qrCodeBase64 ? (
            <img
              src={`data:image/png;base64,${pix.qrCodeBase64}`}
              alt="QR Code do Pix"
              className="size-52 rounded-2xl bg-card p-3 ring-2 ring-border"
            />
          ) : null}
          <PixCopy value={pix.copiaECola} />
          {pix.expiresAt ? (
            <p className="text-muted-foreground text-sm">
              O Pix vale até {momentText(pix.expiresAt)}.
            </p>
          ) : null}
        </div>
      ) : null}

      <dl className="flex flex-col gap-2 border-border border-t pt-4">
        {order.saleTotalCents !== order.newMoneyCents || order.appliedCreditCents > 0 ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Valor do pedido</dt>
            <dd>{money(order.saleTotalCents)}</dd>
          </div>
        ) : null}
        {order.appliedCreditCents > 0 ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Crédito do curso avulso</dt>
            <dd>− {money(order.appliedCreditCents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3 font-extrabold">
          <dt>{amountLabel}</dt>
          <dd>{money(order.newMoneyCents)}</dd>
        </div>
      </dl>

      <ul className="flex flex-col divide-y divide-border">
        {order.components.map((component) => (
          <li
            key={component.componentId}
            className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
          >
            <span className="flex min-w-0 flex-col">
              <span className="font-bold">{nomeDaCompra(component.description)}</span>
              {component.delivered && component.period ? (
                <span className="text-muted-foreground text-sm">
                  {component.period.endsAt
                    ? `De ${dayText(component.period.startsAt)} a ${dayText(component.period.endsAt)}`
                    : `Desde ${dayText(component.period.startsAt)}`}
                </span>
              ) : null}
            </span>
            <span className={component.delivered ? 'sz-chip sz-chip-ok' : 'sz-chip'}>
              {component.inReview
                ? 'Em conferência'
                : component.delivered
                  ? 'Liberado'
                  : component.paid
                    ? 'Pago'
                    : phase === 'closed'
                      ? 'Encerrado'
                      : phase === 'failed'
                        ? 'Pagamento não aprovado'
                        : 'Aguardando pagamento'}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        {waiting ? (
          <Button variant="outline" disabled={checking} onClick={onCheck}>
            {checking ? 'Conferindo…' : phase === 'pix' ? 'Já paguei, conferir' : 'Conferir agora'}
          </Button>
        ) : null}
        {kind === 'subscription' && (phase === 'processing' || phase === 'activating') ? (
          <Link className="sz-btn" href={FAMILIA_ROUTES.compras}>
            Acompanhar em Compras
          </Link>
        ) : null}
        {phase === 'done' ? (
          <>
            {kind === 'workshop' || kind === 'workshop-group' ? (
              <Link className="sz-btn" href={FAMILIA_ROUTES.fazerJunto}>
                Ver as oficinas
              </Link>
            ) : (
              <>
                {kind === 'subscription' ? (
                  <>
                    <Link className="sz-btn" href={FAMILIA_ROUTES.aprender}>
                      Começar pelos meus cursos
                    </Link>
                    <Link className="sz-btn-outline" href={FAMILIA_ROUTES.criar}>
                      Voltar a Criar
                    </Link>
                  </>
                ) : null}
                <Link className="sz-btn" href={FAMILIA_ROUTES.minhaFamilia}>
                  Ir para Minha família
                </Link>
              </>
            )}
            <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.compras}>
              Ver em Compras
            </Link>
          </>
        ) : null}
        {phase === 'failed' || phase === 'closed' ? (
          <>
            <Button onClick={onRestart}>Fazer um pedido novo</Button>
            <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.compras}>
              Ver em Compras
            </Link>
          </>
        ) : null}
        {phase === 'review' ? (
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.ajuda}>
            Falar com a gente
          </Link>
        ) : null}
      </div>
    </section>
  )
}

function PixCopy({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex w-full max-w-md flex-col gap-1.5 text-left">
      <label htmlFor="assinar-pix-codigo" className="font-bold text-sm">
        Pix copia e cola
      </label>
      <div className="flex gap-2">
        <input
          id="assinar-pix-codigo"
          className="h-12 min-w-0 flex-1 rounded-[14px] border border-input bg-background px-3.5 text-sm"
          value={value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
        <Button
          className="h-12 shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value)
              setCopied(true)
            } catch {
              setCopied(false)
            }
          }}
        >
          {copied ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
    </div>
  )
}

function ConferirVaga() {
  const trial = useTrialSeat()
  if (trial?.state !== 'converted' || !trial.needsSeat) return null
  return (
    <div className="sz-soft flex flex-col gap-2 p-4">
      <b>Falta escolher a vaga do Kids</b>
      <p>
        A criança ainda está usando os 7 dias gratuitos. Para ela continuar no Kids depois, escolha
        uma vaga em “Compra da família” e confirme. Você não paga nada a mais.
      </p>
      <Link className="sz-link" href="/conta/compras#compras-vagas" prefetch={false}>
        Conferir vagas do Kids
      </Link>
    </div>
  )
}
