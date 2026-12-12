'use client'

import type {
  FamilyAccountWorkshopGroupOrderRequest,
  FamilyAccountWorkshopGroupQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { Button } from '@sistemazero/ui/button'
import { formatTelefone } from '@sistemazero/ui/phone'
import { type FormEvent, useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  momentText,
  money,
  type PayerField,
  type PayerForm,
  payerIssues,
  subscribeErrorMessage,
  toPayer,
} from '@/lib/family-subscribe'
import {
  OrderProgress,
  PayerSection,
  PaymentSection,
  Section,
  useCheckoutOrder,
  useEfiCard,
} from './checkout'
import { occurrenceText } from './workshop-purchase-client'

const QUOTE_PATH = '/api/familia/conta/oficinas/turma/cotacao'
const ORDER_PATH = '/api/familia/conta/oficinas/turma/pedido'

type Props = {
  viewerId: string
  /** A turma escolhida na vitrine; `null` só quando a tela retoma um pedido. */
  cohortId: string | null
  initialOrderId: string | null
  initialPayer: PayerForm
}

type QuoteState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; quote: FamilyAccountWorkshopGroupQuoteView }

/** A troca de adulto descarta cartão, pagador, reserva e pedido pendente. */
export function WorkshopGroupPurchaseClient(props: Props) {
  const epoch = useRef({ viewerId: props.viewerId })
  if (epoch.current.viewerId !== props.viewerId) epoch.current = { viewerId: props.viewerId }
  const captured = epoch.current
  const isViewerCurrent = useCallback(() => epoch.current === captured, [captured])
  return <WorkshopGroupPurchase key={props.viewerId} {...props} isViewerCurrent={isViewerCurrent} />
}

/**
 * A turma exclusiva pela conta (`/conta/oficina?inteira=1`; proposta Família, Etapa 4, decisão
 * preservada 9): "Reservar a turma inteira" guarda a turma para quem compra, o resumo mostra
 * quantas crianças cabem, o preço do grupo e o texto inteiro, e o pagamento é o de sempre. Depois
 * de pago, os convites ficam em Minha família › Oficinas. A compra não escolhe criança.
 */
function WorkshopGroupPurchase({
  viewerId,
  cohortId,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
}: Props & { isViewerCurrent(): boolean }) {
  const id = useId()
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'idle' })
  const [payer, setPayer] = useState<PayerForm>({
    ...initialPayer,
    phone: formatTelefone(initialPayer.phone),
  })
  const [showIssues, setShowIssues] = useState(false)
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [acceptedGroup, setAcceptedGroup] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const operation = useRef<string | null>(null)
  const quoteSeq = useRef(0)
  // Uma chave de pedido por reserva: pagar de novo (resposta perdida, duas abas) retoma o MESMO
  // pedido no funil, nunca cobra duas vezes a mesma vaga.
  const orderKeys = useRef(new Map<string, string>())
  const keyFor = (reservation: string) => {
    const known = orderKeys.current.get(reservation)
    if (known) return known
    const fresh = crypto.randomUUID()
    orderKeys.current.set(reservation, fresh)
    return fresh
  }
  const submitting = useRef(false)
  const active = useRef(true)
  const current = useCallback(() => active.current && isViewerCurrent(), [isViewerCurrent])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const checkout = useCheckoutOrder<FamilyAccountWorkshopGroupOrderRequest>({
    viewerId,
    current,
    initialOrderId,
    orderPath: ORDER_PATH,
    onRestart: () => setAcceptedGroup(null),
  })
  const { pending, message, setMessage, orderId, send, restart } = checkout

  const reserve = useCallback(
    async (renew = false) => {
      if (!cohortId) return
      if (!operation.current || renew) operation.current = crypto.randomUUID()
      const seq = ++quoteSeq.current
      setAcceptedGroup(null)
      setQuoteState({ kind: 'loading' })
      try {
        const view = await apiSend<FamilyAccountWorkshopGroupQuoteView>(
          QUOTE_PATH,
          'POST',
          { operationId: operation.current, cohortId },
          { 'x-sz-viewer': viewerId },
        )
        if (current() && seq === quoteSeq.current) setQuoteState({ kind: 'ready', quote: view })
      } catch (error) {
        if (current() && seq === quoteSeq.current)
          setQuoteState({ kind: 'error', message: subscribeErrorMessage(error) })
      }
    },
    [cohortId, viewerId, current],
  )

  const quote = quoteState.kind === 'ready' ? quoteState.quote : null
  const accepted = quote !== null && acceptedGroup === quote.groupBookingId
  const issues = payerIssues(payer, new Date())
  const efi = useEfiCard(method === 'card')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || sending || !quote) return
    submitting.current = true
    setSending(true)
    setMessage('')
    try {
      if (pending) {
        await send(pending)
        return
      }
      if (Object.keys(issues).length > 0) {
        setShowIssues(true)
        setMessage('Faltam alguns dados de quem paga. Confira os campos marcados.')
        return
      }
      if (!accepted) {
        setMessage('Para comprar, marque que leu e aceita a compra da turma.')
        return
      }
      if (Date.parse(quote.expiresAt) <= Date.now()) {
        await reserve(true)
        setMessage('O tempo da reserva acabou. Reservamos a turma de novo: confira e confirme.')
        return
      }
      let payment: FamilyAccountWorkshopGroupOrderRequest['payment'] = { kind: 'pix' }
      if (method === 'card') {
        const tokenized = await efi.tokenize(payer.cpf, false)
        if (!current()) return
        efi.clear()
        payment = { kind: 'card', ...tokenized }
      }
      await send({
        idempotencyKey: keyFor(quote.groupBookingId),
        operationId: quote.operationId,
        cohortId: quote.cohortId,
        termsVersion: quote.terms.version,
        termsSha256: quote.terms.sha256,
        payer: toPayer(payer),
        payment,
      })
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Não foi possível seguir agora. Tente de novo.',
      )
    } finally {
      submitting.current = false
      setSending(false)
    }
  }

  if (orderId) return <OrderProgress kind="workshop-group" checkout={{ ...checkout, orderId }} />

  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((state) => ({ ...state, [key]: value }))

  if (quoteState.kind !== 'ready')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        <h2 className="sz-h3">Turma inteira para o seu grupo</h2>
        <p className="text-muted-foreground">
          A turma fica só para as crianças que você convidar. Ao reservar, ela sai da venda por um
          tempo enquanto você paga.
        </p>
        {quoteState.kind === 'error' ? <p role="alert">{quoteState.message}</p> : null}
        <div className="flex flex-wrap gap-3">
          <Button disabled={quoteState.kind === 'loading'} onClick={() => void reserve()}>
            {quoteState.kind === 'loading' ? 'Reservando a turma…' : 'Reservar a turma inteira'}
          </Button>
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.oficinasDaFamilia}>
            Voltar às oficinas
          </Link>
        </div>
      </section>
    )

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Section title="Resumo">
        <div className="flex flex-col gap-3">
          <span className="font-bold">{quoteState.quote.title}</span>
          <span>Para até {quoteState.quote.capacity} crianças convidadas por você.</span>
          <ul className="flex flex-col gap-1 text-sm">
            {quoteState.quote.occurrences.map((occurrence) => (
              <li key={occurrence.occurrenceId}>
                {occurrenceText(occurrence.startsAt, occurrence.endsAt, quoteState.quote.timeZone)}
              </li>
            ))}
          </ul>
          <span className="flex justify-between gap-3">
            <span>
              {quoteState.quote.occurrences.length}{' '}
              {quoteState.quote.occurrences.length === 1 ? 'encontro' : 'encontros'} de{' '}
              {money(quoteState.quote.groupOccurrencePriceCents)}
            </span>
            <span>{money(quoteState.quote.totalCents)}</span>
          </span>
          <div className="flex justify-between gap-3 border-border border-t pt-3 font-extrabold text-lg">
            <span>Total hoje</span>
            <span>{money(quoteState.quote.totalCents)}</span>
          </div>
          <p className="text-muted-foreground text-sm">
            A turma fica guardada para você até {momentText(quoteState.quote.expiresAt)}.
          </p>
          {quoteState.quote.guaranteeDays > 0 ? (
            <p className="text-muted-foreground text-sm">
              {quoteState.quote.guaranteeDays} dias para desistir da compra.
            </p>
          ) : null}
        </div>
      </Section>

      <PayerSection id={id} payer={payer} issue={issue} locked={locked} setField={setField} />

      <PaymentSection
        id={id}
        methods={['pix', 'card']}
        chosen={method}
        onChoose={setMethod}
        locked={locked}
        sending={sending}
        card={efi.card}
        setCard={efi.setCard}
      />

      <div className="flex flex-col gap-4">
        <div className="sz-card whitespace-pre-line p-4 text-sm">{quoteState.quote.terms.text}</div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0"
            checked={accepted}
            disabled={locked}
            onChange={(event) =>
              setAcceptedGroup(event.target.checked ? quoteState.quote.groupBookingId : null)
            }
          />
          <span>Li e aceito a compra da turma.</span>
        </label>
        {message ? (
          <p role="alert" className="font-bold">
            {message}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={sending} className="max-sm:w-full">
            {sending
              ? 'Enviando…'
              : locked
                ? 'Conferir o pedido'
                : `Comprar e pagar ${money(quoteState.quote.totalCents)}`}
          </Button>
          {locked ? (
            <Button
              variant="outline"
              disabled={sending}
              onClick={restart}
              className="max-sm:w-full"
            >
              Mudar o pedido
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  )
}
