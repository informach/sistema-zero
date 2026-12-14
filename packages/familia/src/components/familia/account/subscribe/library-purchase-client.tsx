'use client'

import type {
  FamilyAccountLibraryQuoteRequest,
  FamilyAccountLibraryQuoteView,
  FamilyAccountSubscribeOrderRequest,
} from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { formatTelefone } from '@sistemazero/ui/phone'
import Link from 'next/link'
import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { apiSend } from '@/lib/api'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  acceptancesOf,
  guaranteeText,
  libraryTerms,
  money,
  type PayerField,
  type PayerForm,
  payerIssues,
  quoteExpired,
  subscribeErrorMessage,
  termsDocuments,
  toPayer,
} from '@/lib/family-subscribe'
import {
  OrderProgress,
  PayerSection,
  PaymentSection,
  Section,
  TermsAcceptance,
  useCheckoutOrder,
  useEfiCard,
} from './checkout'

const QUOTE_PATH = '/api/familia/conta/bibliotecas/cotacao'

type Props = {
  viewerId: string
  /** A biblioteca e a condição escolhidas na vitrine; `null` só quando a tela retoma um pedido. */
  request: FamilyAccountLibraryQuoteRequest | null
  initialOrderId: string | null
  initialPayer: PayerForm
}

type QuoteState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; quote: FamilyAccountLibraryQuoteView }

/** A troca de adulto descarta cartão, pagador, cotação e pedido pendente. */
export function LibraryPurchaseClient(props: Props) {
  const epoch = useRef({ viewerId: props.viewerId })
  if (epoch.current.viewerId !== props.viewerId) epoch.current = { viewerId: props.viewerId }
  const captured = epoch.current
  const isViewerCurrent = useCallback(() => epoch.current === captured, [captured])
  return (
    <AccountLibraryPurchase key={props.viewerId} {...props} isViewerCurrent={isViewerCurrent} />
  )
}

/**
 * A biblioteca avulsa pela conta (`/conta/biblioteca`; proposta Família: "avulsos para não
 * assinantes"): a cotação do Catalog para a biblioteca e a condição escolhidas na vitrine (o preço
 * é sempre o dela), quem paga, Pix ou cartão, o aceite e o acompanhamento. O pedido e as recusas
 * são os da assinatura pela conta, sem crédito do curso (`./checkout`). Quem já tem o catálogo
 * inteiro pela assinatura recebe "Incluído na sua assinatura." e nada é cobrado.
 */
function AccountLibraryPurchase({
  viewerId,
  request,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
}: Props & { isViewerCurrent(): boolean }) {
  const id = useId()
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'loading' })
  const [payer, setPayer] = useState<PayerForm>({
    ...initialPayer,
    phone: formatTelefone(initialPayer.phone),
  })
  const [showIssues, setShowIssues] = useState(false)
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [acceptedQuoteId, setAcceptedQuoteId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const quoteSeq = useRef(0)
  const submitting = useRef(false)
  const active = useRef(true)
  const current = useCallback(() => active.current && isViewerCurrent(), [isViewerCurrent])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const checkout = useCheckoutOrder({
    viewerId,
    current,
    initialOrderId,
    onRestart: () => setAcceptedQuoteId(null),
  })
  const { pending, message, setMessage, orderId, send, restart } = checkout

  const quote = quoteState.kind === 'ready' ? quoteState.quote : null
  const accepted = quote !== null && acceptedQuoteId === quote.quoteId
  const methods = quote?.paymentMethods ?? []
  const chosenMethod: 'pix' | 'card' = methods.includes(method) ? method : (methods[0] ?? 'card')
  const issues = payerIssues(payer, new Date())
  const efi = useEfiCard(!orderId && quote !== null && chosenMethod === 'card')

  const loadQuote = useCallback(async () => {
    if (!request) return
    const seq = ++quoteSeq.current
    setAcceptedQuoteId(null)
    setQuoteState({ kind: 'loading' })
    try {
      const view = await apiSend<FamilyAccountLibraryQuoteView>(QUOTE_PATH, 'POST', request, {
        'x-sz-viewer': viewerId,
      })
      if (current() && seq === quoteSeq.current) setQuoteState({ kind: 'ready', quote: view })
    } catch (error) {
      if (current() && seq === quoteSeq.current)
        setQuoteState({ kind: 'error', message: subscribeErrorMessage(error) })
    }
  }, [request, viewerId, current])

  useEffect(() => {
    if (!orderId) void loadQuote()
  }, [loadQuote, orderId])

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
        setMessage('Para comprar, marque que leu e aceita os termos.')
        return
      }
      if (quoteExpired(quote, new Date())) {
        await loadQuote()
        setMessage('Atualizamos os valores. Confira o resumo e confirme de novo.')
        return
      }
      let payment: FamilyAccountSubscribeOrderRequest['payment'] = { kind: 'pix' }
      if (chosenMethod === 'card') {
        const tokenized = await efi.tokenize(payer.cpf, quote.component.recurring)
        if (!current()) return
        efi.clear()
        payment = { kind: 'card', ...tokenized }
      }
      await send({
        idempotencyKey: crypto.randomUUID(),
        quoteId: quote.quoteId,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesOf(libraryTerms(quote)),
        courseCredit: null,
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

  if (orderId) return <OrderProgress kind="library" checkout={{ ...checkout, orderId }} />

  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((current) => ({ ...current, [key]: value }))

  if (quoteState.kind === 'error')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        <p role="alert">{quoteState.message}</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => void loadQuote()}>
            Tentar de novo
          </Button>
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.bibliotecas}>
            Voltar às bibliotecas
          </Link>
        </div>
      </section>
    )

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Section title="Resumo">
        {quote ? (
          <LibraryQuoteSummary quote={quote} />
        ) : (
          <p aria-live="polite">Calculando os valores…</p>
        )}
      </Section>

      {quote ? (
        <PayerSection
          id={id}
          payer={payer}
          issue={issue}
          locked={locked || sending}
          setField={setField}
        />
      ) : null}

      {quote ? (
        <PaymentSection
          id={id}
          methods={methods}
          chosen={chosenMethod}
          onChoose={setMethod}
          locked={locked}
          sending={sending}
          card={efi.card}
          setCard={efi.setCard}
        />
      ) : null}

      {quote ? (
        <div className="flex flex-col gap-4">
          <TermsAcceptance
            label="Li e aceito os termos da compra"
            documents={termsDocuments(libraryTerms(quote))}
            accepted={accepted}
            locked={locked}
            onChange={(checked) => setAcceptedQuoteId(checked ? quote.quoteId : null)}
          />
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
                  : `Comprar e pagar ${money(quote.totalCents)}`}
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
      ) : null}
    </form>
  )
}

function LibraryQuoteSummary({ quote }: { quote: FamilyAccountLibraryQuoteView }) {
  const { component } = quote
  const guarantee = guaranteeText(libraryTerms(quote))
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="flex justify-between gap-3">
          <span className="font-bold">{component.description}</span>
          <span>{money(component.netCents)}</span>
        </span>
        {component.discountCents > 0 ? (
          <span className="text-muted-foreground text-sm">
            Com desconto de {money(component.discountCents)}.
          </span>
        ) : null}
        {component.recurring ? (
          <span className="text-muted-foreground text-sm">Cobrança todo mês, no cartão.</span>
        ) : null}
      </div>
      <div className="flex justify-between gap-3 border-border border-t pt-3 font-extrabold text-lg">
        <span>Total hoje</span>
        <span>{money(quote.totalCents)}</span>
      </div>
      {guarantee ? <p className="text-muted-foreground text-sm">{guarantee}</p> : null}
      <p className="text-muted-foreground text-sm">
        A assinatura do pacote já inclui todas as bibliotecas para as crianças da família.
      </p>
    </div>
  )
}
