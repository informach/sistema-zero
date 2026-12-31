'use client'

import type {
  FamilyAccountExtraOrderRequest,
  FamilyAccountExtraQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_BOARD } from '@sistemazero/core/family-commerce'
import { formatTelefone } from '@sistemazero/ui/phone'
import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { apiSend } from '@/lib/api'
import { erroDaExtra } from '@/lib/compras'
import { confirmarHref } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  acceptancesOf,
  guaranteeText,
  money,
  type PayerField,
  type PayerForm,
  payerIssues,
  quoteExpired,
  termsDocuments,
  toPayer,
} from '@/lib/family-subscribe'
import { nomeDaCompra } from '@/lib/nome-da-compra'
import {
  OrderProgress,
  PayerSection,
  PaymentSection,
  TermsAcceptance,
  useCheckoutOrder,
  useEfiCard,
} from '../subscribe/checkout'

const QUOTE_PATH = '/api/familia/conta/extras/cotacao'
const ORDER_PATH = '/api/familia/conta/extras/pedido'

type Recusa = { texto: string; reauth: boolean }
type QuoteState =
  | { kind: 'loading' }
  | { kind: 'error'; recusa: Recusa }
  | { kind: 'ready'; quote: FamilyAccountExtraQuoteView; extras: number }

function recusaDe(error: unknown): Recusa {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : null
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : null
  return { texto: erroDaExtra(code, message), reauth: code === 'PARENT_REAUTH_REQUIRED' }
}

const dia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' })

/**
 * "Incluir uma criança extra" depois de assinar (Mesa da família, lote 6, prancha `Compras`): a
 * cotação (`{extras: 1..3}`; o valor pelos dias que faltam da base é do funil), quem paga, Pix ou
 * cartão conforme os meios da cotação, o aceite dos termos de cada criança e o pedido, com o
 * andamento pelo estado da assinatura. Só quem paga a assinatura chega aqui (o funil confere de
 * novo: `FAMILY_EXTRA_BILLING_ONLY`). `PARENT_REAUTH_REQUIRED` leva ao "Confirme que é você".
 */
export function IncluirCriancaExtra({
  viewerId,
  initialPayer,
  initialOrderId,
  onClose,
}: {
  viewerId: string
  initialPayer: PayerForm
  initialOrderId: string | null
  onClose: () => void
}) {
  const id = useId()
  const [extras, setExtras] = useState(1)
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'loading' })
  const [payer, setPayer] = useState<PayerForm>({
    ...initialPayer,
    phone: formatTelefone(initialPayer.phone),
  })
  const [showIssues, setShowIssues] = useState(false)
  const [method, setMethod] = useState<'pix' | 'card'>('card')
  const [acceptedQuoteId, setAcceptedQuoteId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [recusa, setRecusa] = useState<Recusa | null>(null)
  // Mesa da família, lote 7: o "Confirme que é você" abre por cima; confirmado, a cotação que
  // pediu é refeita (só lê) e o pedido volta ao botão de sempre (a mesma chave, se já foi enviado).
  const confirmar = useConfirmarQueEVoce()
  const quoteSeq = useRef(0)
  const submitting = useRef(false)
  const active = useRef(true)
  const current = useCallback(() => active.current, [])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const checkout = useCheckoutOrder<FamilyAccountExtraOrderRequest>({
    viewerId,
    current,
    initialOrderId,
    onRestart: () => setAcceptedQuoteId(null),
    orderPath: ORDER_PATH,
  })
  const { pending, message, setMessage, orderId, send, restart } = checkout

  const quote =
    quoteState.kind === 'ready' && quoteState.extras === extras ? quoteState.quote : null
  const accepted = quote !== null && acceptedQuoteId === quote.quoteId
  const methods = quote?.paymentMethods ?? []
  const chosenMethod: 'pix' | 'card' = methods.includes(method) ? method : (methods[0] ?? 'card')
  const issues = payerIssues(payer, new Date())
  const efi = useEfiCard(!orderId && quote !== null && chosenMethod === 'card')
  const maximo = quote
    ? Math.max(1, quote.base.extrasAvailable)
    : FAMILY_PACKAGE_BOARD.extraChildren.max

  const loadQuote = useCallback(
    async (quantas: number) => {
      const seq = ++quoteSeq.current
      setAcceptedQuoteId(null)
      setQuoteState({ kind: 'loading' })
      try {
        const view = await apiSend<FamilyAccountExtraQuoteView>(
          QUOTE_PATH,
          'POST',
          { extras: quantas },
          { 'x-sz-viewer': viewerId },
        )
        if (!current() || seq !== quoteSeq.current) return
        setQuoteState({ kind: 'ready', quote: view, extras: quantas })
      } catch (error) {
        if (current() && seq === quoteSeq.current)
          setQuoteState({ kind: 'error', recusa: recusaDe(error) })
      }
    },
    [viewerId, current],
  )

  useEffect(() => {
    if (!orderId) void loadQuote(extras)
  }, [loadQuote, extras, orderId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || sending || !quote) return
    submitting.current = true
    setSending(true)
    setMessage('')
    setRecusa(null)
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
        setMessage('Para incluir, marque que leu e aceita os termos.')
        return
      }
      if (quoteExpired(quote, new Date())) {
        await loadQuote(extras)
        setMessage('Atualizamos os valores. Confira e confirme de novo.')
        return
      }
      let payment: FamilyAccountExtraOrderRequest['payment'] = { kind: 'pix' }
      if (chosenMethod === 'card') {
        const tokenized = await efi.tokenize(payer.cpf, false)
        if (!current()) return
        efi.clear()
        payment = { kind: 'card', ...tokenized }
      }
      await send({
        idempotencyKey: crypto.randomUUID(),
        quoteId: quote.quoteId,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesOf(quote),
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

  // A recusa do pedido chega pelo `message` do checkout; a de login recente vira o aviso.
  useEffect(() => {
    if (message.startsWith('Por segurança')) setRecusa({ texto: message, reauth: true })
  }, [message])

  if (orderId) return <OrderProgress kind="extra" checkout={{ ...checkout, orderId }} />

  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((atual) => ({ ...atual, [key]: value }))
  const aviso = recusa ?? (quoteState.kind === 'error' ? quoteState.recusa : null)

  return (
    <>
      <form
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-5 border-border border-t pt-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-bold" id={`${id}-quantas`}>
            Quantas crianças a mais?
          </p>
          <div role="group" aria-labelledby={`${id}-quantas`} className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Menos uma"
              className="sz-btn-outline min-h-11 w-11 px-0 text-[1.1rem]"
              disabled={locked || sending || extras <= 1}
              onClick={() => setExtras((n) => Math.max(1, n - 1))}
            >
              −
            </button>
            <output aria-live="polite" className="min-w-8 text-center font-black text-[1.2rem]">
              {extras}
            </output>
            <button
              type="button"
              aria-label="Mais uma"
              className="sz-btn-outline min-h-11 w-11 px-0 text-[1.1rem]"
              disabled={locked || sending || extras >= maximo}
              onClick={() => setExtras((n) => Math.min(maximo, n + 1))}
            >
              +
            </button>
          </div>
        </div>

        {quoteState.kind === 'loading' ? <p aria-live="polite">Calculando o valor…</p> : null}
        {aviso ? (
          <div role="alert" className="sz-flat flex flex-col items-start gap-3 p-4">
            <p className="font-bold">{aviso.texto}</p>
            {aviso.reauth ? (
              <ConfirmarLink
                href={confirmarHref(FAMILIA_ROUTES.compras, 'incluir-extra')}
                className="sz-btn-outline min-h-11"
                onAbrir={() =>
                  confirmar.pedir({ tipo: 'incluir-extra' }, () => {
                    setRecusa(null)
                    setMessage('')
                    if (quoteState.kind === 'error' && quoteState.recusa.reauth)
                      void loadQuote(extras)
                  })
                }
              />
            ) : quoteState.kind === 'error' ? (
              <button
                type="button"
                className="sz-btn-outline min-h-11"
                onClick={() => void loadQuote(extras)}
              >
                Tentar de novo
              </button>
            ) : null}
          </div>
        ) : null}

        {quote ? (
          <>
            <div className="sz-flat flex flex-col gap-2 p-4">
              <ul className="flex flex-col gap-2">
                {quote.components.map((component) => (
                  <li key={component.componentId} className="flex flex-wrap justify-between gap-2">
                    <span className="min-w-0">
                      {nomeDaCompra(component.description)}
                      <span className="block text-[0.85rem] text-muted-foreground">
                        {component.remainingDays === component.referenceDays
                          ? `Até ${dia.format(new Date(component.endsAt))}`
                          : `${component.remainingDays} de ${component.referenceDays} dias, até ${dia.format(new Date(component.endsAt))}`}
                      </span>
                    </span>
                    <b>{money(component.netCents)}</b>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between gap-2 border-border border-t pt-2 font-black">
                <span>Total hoje</span>
                <span>{money(quote.totalCents)}</span>
              </p>
              <p className="text-[0.85rem] text-muted-foreground">
                {quote.joinsMonthly && quote.monthlyCents
                  ? `Depois, cada criança extra soma ${money(quote.monthlyCents)} à mensalidade, até você retirar.`
                  : `A criança extra termina junto com o pacote, em ${dia.format(new Date(quote.base.endsAt))}.`}{' '}
                {guaranteeText(quote) ?? ''}
              </p>
            </div>
            <PayerSection
              id={`${id}-pagador`}
              payer={payer}
              issue={issue}
              locked={locked || sending}
              setField={setField}
            />
            <PaymentSection
              id={`${id}-pagamento`}
              methods={methods}
              chosen={chosenMethod}
              onChoose={setMethod}
              locked={locked}
              sending={sending}
              card={efi.card}
              setCard={efi.setCard}
            />
            <TermsAcceptance
              label="Li e aceito os termos da criança extra"
              documents={termsDocuments(quote)}
              accepted={accepted}
              locked={locked || sending}
              onChange={(value) => setAcceptedQuoteId(value ? quote.quoteId : null)}
            />
            {message && !message.startsWith('Por segurança') ? (
              <p role="alert" className="font-bold">
                {message}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2.5">
              <button type="submit" className="sz-btn min-h-11" disabled={sending}>
                {sending
                  ? 'Enviando…'
                  : locked
                    ? 'Conferir o pedido'
                    : `Incluir e pagar ${money(quote.totalCents)}`}
              </button>
              {locked ? (
                <button
                  type="button"
                  className="sz-btn-outline min-h-11"
                  disabled={sending}
                  onClick={restart}
                >
                  Mudar o pedido
                </button>
              ) : (
                <button type="button" className="sz-btn-quiet min-h-11" onClick={onClose}>
                  Agora não
                </button>
              )}
            </div>
          </>
        ) : quoteState.kind === 'error' ? (
          <button type="button" className="sz-btn-quiet min-h-11 self-start" onClick={onClose}>
            Agora não
          </button>
        ) : null}
      </form>
      {/* Fora do <form>: o diálogo tem o formulário dele. */}
      {confirmar.dialogo}
    </>
  )
}
