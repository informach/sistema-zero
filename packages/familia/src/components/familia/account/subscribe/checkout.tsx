'use client'

import type {
  FamilyAccountExtraOrderRequest,
  FamilyAccountSubscribeOrderRequest,
  FamilyAccountSubscribeOrderView,
  FamilyAccountWorkshopGroupOrderRequest,
  FamilyAccountWorkshopOrderRequest,
} from '@sistemazero/core/commerce/family-order'
import type { SubscriptionCardConfigView } from '@sistemazero/member-shell/lib/subscription-card'
import { Button } from '@sistemazero/ui/button'
import {
  cardLengthFor,
  cvvLengthFor,
  isExpiryInFuture,
  luhnCheck,
  maskCpf,
  normalizeBrand,
  onlyDigits,
} from '@sistemazero/ui/credit-card'
import { loadEfi, tokenizeEfiCard } from '@sistemazero/ui/efi-card-token'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { formatTelefone } from '@sistemazero/ui/phone'
import { Select } from '@sistemazero/ui/select'
import { Lock } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  isUncertainFailure,
  keepsPolling,
  maskZipcode,
  type OrderKind,
  orderPhase,
  type PayerField,
  type PayerForm,
  subscribeErrorMessage,
  UFS,
} from '@/lib/family-subscribe'
import { OrderStatus } from './order-status'

/**
 * As peças do pagamento pela conta, comuns à assinatura do pacote (`/conta/assinar`) e à
 * biblioteca avulsa (`/conta/biblioteca`): quem paga, Pix ou cartão tokenizado na Efí, o aceite
 * dos termos e o pedido (envio, repetição sem resposta com a MESMA chave e acompanhamento). As
 * duas telas mandam o pedido para a mesma porta (`/api/familia/conta/assinatura/pedido|estado`).
 */

/** Os campos com 44 px de alvo no mínimo e a letra do texto (o `h-9` do `ui` dá 40 px aqui). */
const CAMPO = 'h-11 rounded-[10px] bg-card text-base'

export const ORDER_BASE = '/api/familia/conta/assinatura'
/** Os pedidos pela conta: a assinatura (e a biblioteca) ou o ingresso da oficina. */
export type CheckoutOrderBody =
  | FamilyAccountSubscribeOrderRequest
  | FamilyAccountExtraOrderRequest
  | FamilyAccountWorkshopOrderRequest
  | FamilyAccountWorkshopGroupOrderRequest
const POLL_MS = 5000

export function Section({
  title,
  id,
  step,
  children,
}: {
  title: string
  id?: string
  /**
   * O passo numerado do Assinar (Mesa da família, lote 6, prancha `Assinar`): o número na bolinha
   * marinho ao lado do título. Sem ele, o cartão de sempre (biblioteca, oficina).
   */
  step?: number
  children: ReactNode
}) {
  if (step !== undefined)
    return (
      <section className="sz-card grid grid-cols-[2rem_minmax(0,1fr)] gap-3.5 p-6 max-md:gap-3 max-md:p-4">
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-full bg-(--parte-conta) font-black text-(--pen-cartao)"
        >
          {step}
        </span>
        <div className="flex min-w-0 flex-col gap-3.5">
          <h2 id={id} className="sz-h2">
            {title}
          </h2>
          {children}
        </div>
      </section>
    )
  return (
    <section className="sz-card flex flex-col gap-4 p-6 md:p-8">
      <h2 id={id} className="sz-h3">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Choice({
  checked,
  disabled,
  onClick,
  children,
}: {
  checked: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex cursor-pointer flex-col items-start gap-1 rounded-2xl border-0 bg-card p-4 text-left text-foreground shadow-[inset_0_0_0_2px_var(--color-border)] disabled:cursor-not-allowed disabled:opacity-60',
        checked && 'bg-primary/10 shadow-[inset_0_0_0_3px_var(--color-primary)]',
      )}
    >
      {children}
    </button>
  )
}

const ADDRESS_FIELDS: { key: PayerField; label: string; autoComplete: string }[] = [
  { key: 'street', label: 'Rua', autoComplete: 'address-line1' },
  { key: 'number', label: 'Número', autoComplete: 'off' },
  { key: 'complement', label: 'Complemento (opcional)', autoComplete: 'address-line2' },
  { key: 'neighborhood', label: 'Bairro', autoComplete: 'address-level3' },
  { key: 'city', label: 'Cidade', autoComplete: 'address-level2' },
]

/** "Quem paga": os dados vão para a cobrança e a nota; o e-mail é sempre o da conta. */
export function PayerSection({
  id,
  payer,
  issue,
  locked,
  setField,
  step,
}: {
  id: string
  payer: PayerForm
  issue: (key: PayerField) => string | undefined
  locked: boolean
  setField: (key: PayerField, value: string) => void
  /** O passo numerado do Assinar (lote 6). */
  step?: number
}) {
  return (
    <Section title="Quem paga" step={step}>
      <p className="text-muted-foreground">
        O e-mail é o da sua conta: a compra aparece em Compras. Os dados vão para a cobrança e a
        nota fiscal.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 [&_label]:font-bold">
        <Field
          label="Nome completo"
          htmlFor={`${id}-name`}
          error={issue('name')}
          className="sm:col-span-2"
        >
          <Input
            className={CAMPO}
            id={`${id}-name`}
            autoComplete="name"
            value={payer.name}
            disabled={locked}
            onChange={(event) => setField('name', event.target.value)}
          />
        </Field>
        <Field label="CPF" htmlFor={`${id}-cpf`} error={issue('cpf')}>
          <Input
            className={CAMPO}
            id={`${id}-cpf`}
            inputMode="numeric"
            autoComplete="off"
            placeholder="000.000.000-00"
            value={payer.cpf}
            disabled={locked}
            onChange={(event) => setField('cpf', maskCpf(event.target.value))}
          />
        </Field>
        <Field label="Data de nascimento" htmlFor={`${id}-birth`} error={issue('birth')}>
          <Input
            className={CAMPO}
            id={`${id}-birth`}
            type="date"
            autoComplete="bday"
            value={payer.birth}
            disabled={locked}
            onChange={(event) => setField('birth', event.target.value)}
          />
        </Field>
        <Field label="Telefone com DDD" htmlFor={`${id}-phone`} error={issue('phone')}>
          <Input
            className={CAMPO}
            id={`${id}-phone`}
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            value={payer.phone}
            disabled={locked}
            onChange={(event) => setField('phone', formatTelefone(event.target.value))}
          />
        </Field>
        <Field label="CEP" htmlFor={`${id}-zipcode`} error={issue('zipcode')}>
          <Input
            className={CAMPO}
            id={`${id}-zipcode`}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            value={payer.zipcode}
            disabled={locked}
            onChange={(event) => setField('zipcode', maskZipcode(event.target.value))}
          />
        </Field>
        {ADDRESS_FIELDS.map((field) => (
          <Field
            key={field.key}
            label={field.label}
            htmlFor={`${id}-${field.key}`}
            error={issue(field.key)}
          >
            <Input
              className={CAMPO}
              id={`${id}-${field.key}`}
              autoComplete={field.autoComplete}
              value={payer[field.key]}
              disabled={locked}
              onChange={(event) => setField(field.key, event.target.value)}
            />
          </Field>
        ))}
        <Field label="Estado" htmlFor={`${id}-state`} error={issue('state')}>
          <Select
            className={CAMPO}
            id={`${id}-state`}
            autoComplete="address-level1"
            value={payer.state}
            disabled={locked}
            onChange={(event) => setField('state', event.target.value)}
          >
            <option value="">Escolha</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Section>
  )
}

export type CardForm = { number: string; name: string; expiry: string; cvv: string }
const EMPTY_CARD: CardForm = { number: '', name: '', expiry: '', cvv: '' }

function readExpiry(value: string): { month: string; year: string } {
  const digits = onlyDigits(value, 6)
  return {
    month: digits.slice(0, 2),
    year: digits.length === 4 ? `20${digits.slice(2)}` : digits.slice(2),
  }
}

/**
 * O cartão na Efí: a configuração só quando o cartão é o meio (o SDK carrega no envio), a
 * conferência local e a tokenização (`reuse` quando há parte recorrente). Os campos são limpos
 * logo depois; número e CVV nunca saem do navegador.
 */
export function useEfiCard(cardChosen: boolean) {
  const [card, setCard] = useState<CardForm>(EMPTY_CARD)
  const [config, setConfig] = useState<SubscriptionCardConfigView | null>(null)
  useEffect(() => {
    if (!cardChosen || config) return
    apiGet<SubscriptionCardConfigView>('/api/payments/my/card-config')
      .then(setConfig)
      .catch(() =>
        setConfig({ available: false, accountIdentifier: null, environment: 'production' }),
      )
  }, [cardChosen, config])

  const tokenize = useCallback(
    async (holderCpf: string, recurring: boolean) => {
      if (!config?.available || !config.accountIdentifier)
        throw new Error(
          'O pagamento por cartão está indisponível. Tente de novo em alguns instantes.',
        )
      const number = onlyDigits(card.number, 19)
      const expiry = readExpiry(card.expiry)
      const sdk = await loadEfi()
      const brand = normalizeBrand(await sdk.CreditCard.setCardNumber(number).verifyCardBrand())
      if (
        !brand ||
        !luhnCheck(number) ||
        number.length !== cardLengthFor(brand) ||
        card.cvv.length !== cvvLengthFor(brand) ||
        !isExpiryInFuture(expiry.month, expiry.year, new Date()) ||
        card.name.trim().length < 3
      )
        throw new Error('Confira os dados e a validade do cartão.')
      const token = await tokenizeEfiCard(
        { accountIdentifier: config.accountIdentifier, environment: config.environment },
        {
          brand,
          number,
          cvv: card.cvv,
          expirationMonth: expiry.month,
          expirationYear: expiry.year,
          holderName: card.name.trim(),
          holderDocument: onlyDigits(holderCpf, 11),
          reuse: recurring,
        },
      )
      return { token: token.payment_token, brand, last4: number.slice(-4) }
    },
    [card, config],
  )
  const clear = useCallback(() => setCard(EMPTY_CARD), [])
  return { card, setCard, tokenize, clear }
}

/** "Como pagar": Pix ou cartão quando os dois servem; com um só, a frase diz qual. */
export function PaymentSection({
  id,
  methods,
  chosen,
  onChoose,
  locked,
  sending,
  card,
  setCard,
  step,
}: {
  id: string
  methods: readonly ('pix' | 'card')[]
  chosen: 'pix' | 'card'
  onChoose: (method: 'pix' | 'card') => void
  locked: boolean
  sending: boolean
  card: CardForm
  setCard: (update: (current: CardForm) => CardForm) => void
  /** O passo numerado do Assinar (lote 6): os dois meios viram as pílulas da prancha. */
  step?: number
}) {
  return (
    <Section title="Como pagar" id={`${id}-meio`} step={step}>
      {methods.length > 1 && step !== undefined ? (
        <div role="radiogroup" aria-labelledby={`${id}-meio`} className="flex flex-wrap gap-2">
          {(['card', 'pix'] as const).map((method) => (
            <button
              key={method}
              type="button"
              role="radio"
              aria-checked={chosen === method}
              data-on={chosen === method}
              disabled={locked || sending}
              onClick={() => onChoose(method)}
              className="sz-filtro min-h-11 text-[0.85rem] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {method === 'card' ? 'Cartão de crédito' : 'Pix'}
            </button>
          ))}
        </div>
      ) : methods.length > 1 ? (
        <div role="radiogroup" aria-labelledby={`${id}-meio`} className="grid grid-cols-2 gap-3">
          <Choice
            checked={chosen === 'pix'}
            disabled={locked || sending}
            onClick={() => onChoose('pix')}
          >
            <strong>Pix</strong>
          </Choice>
          <Choice
            checked={chosen === 'card'}
            disabled={locked || sending}
            onClick={() => onChoose('card')}
          >
            <strong>Cartão de crédito</strong>
          </Choice>
        </div>
      ) : (
        <p className="text-muted-foreground">
          {chosen === 'card'
            ? 'Esta condição é paga no cartão de crédito.'
            : 'Esta condição é paga no Pix.'}
        </p>
      )}
      {chosen === 'pix' ? (
        <p className="text-muted-foreground">
          Depois de confirmar, mostramos o QR Code e o código copia e cola.
        </p>
      ) : locked ? (
        <p className="text-muted-foreground">Os dados do cartão já foram enviados neste pedido.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 [&_label]:font-bold">
          <Field label="Número do cartão" htmlFor={`${id}-card`} className="sm:col-span-2">
            <Input
              className={CAMPO}
              id={`${id}-card`}
              inputMode="numeric"
              autoComplete="cc-number"
              value={card.number}
              onChange={(event) =>
                setCard((current) => ({
                  ...current,
                  number: onlyDigits(event.target.value, 19),
                }))
              }
            />
          </Field>
          <Field
            label="Nome impresso no cartão"
            htmlFor={`${id}-card-name`}
            className="sm:col-span-2"
          >
            <Input
              className={CAMPO}
              id={`${id}-card-name`}
              autoComplete="cc-name"
              value={card.name}
              onChange={(event) => setCard((current) => ({ ...current, name: event.target.value }))}
            />
          </Field>
          <Field label="Validade (MM/AA)" htmlFor={`${id}-card-expiry`}>
            <Input
              className={CAMPO}
              id={`${id}-card-expiry`}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/AA"
              value={card.expiry}
              onChange={(event) => {
                const digits = onlyDigits(event.target.value, 4)
                setCard((current) => ({
                  ...current,
                  expiry: digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits,
                }))
              }}
            />
          </Field>
          <Field label="Código de segurança" htmlFor={`${id}-card-cvv`}>
            <Input
              className={CAMPO}
              id={`${id}-card-cvv`}
              inputMode="numeric"
              autoComplete="cc-csc"
              value={card.cvv}
              onChange={(event) =>
                setCard((current) => ({ ...current, cvv: onlyDigits(event.target.value, 4) }))
              }
            />
          </Field>
          <p className="flex items-center gap-2 text-muted-foreground text-sm sm:col-span-2">
            <Lock className="size-4 shrink-0" aria-hidden="true" />
            Os dados do cartão não ficam com a gente.
          </p>
        </div>
      )}
    </Section>
  )
}

/** O aceite dos termos, com os documentos de todas as partes sem repetição. */
export function TermsAcceptance({
  label,
  documents,
  accepted,
  locked,
  onChange,
}: {
  label: string
  documents: { url: string; version: string }[]
  accepted: boolean
  locked: boolean
  onChange: (accepted: boolean) => void
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
      <input
        type="checkbox"
        className="mt-1 size-5 shrink-0"
        checked={accepted}
        disabled={locked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        {label}
        {documents.map((doc, index, all) => (
          <span key={doc.url}>
            {index === 0 ? ' (' : ', '}
            <a className="sz-link" href={doc.url} target="_blank" rel="noopener noreferrer">
              {all.length > 1 ? `documento ${index + 1}` : 'ler os termos'}
            </a>
            {index === all.length - 1 ? ')' : ''}
          </span>
        ))}
        .
      </span>
    </label>
  )
}

/**
 * O pedido pela conta: envio, repetição e acompanhamento. Sem resposta (rede, 5xx, 429), o corpo
 * fica SÓ na memória (`pending`) e "Conferir o pedido" reenvia o MESMO corpo com a MESMA chave: o
 * funil retoma o pedido, nunca cobra duas vezes. O pedido feito vai para a URL (`?pedido=`) e a
 * tela consulta o estado enquanto a fase anda sozinha.
 */
export function useCheckoutOrder<
  Body extends CheckoutOrderBody = FamilyAccountSubscribeOrderRequest,
>({
  viewerId,
  current,
  initialOrderId,
  onRestart,
  orderPath = `${ORDER_BASE}/pedido`,
}: {
  viewerId: string
  current: () => boolean
  initialOrderId: string | null
  onRestart: () => void
  /** Onde o pedido é feito (o ingresso da oficina tem o seu); o estado é sempre o da conta. */
  orderPath?: string
}) {
  const [pending, setPending] = useState<Body | null>(null)
  const [message, setMessage] = useState('')
  const [orderId, setOrderId] = useState(initialOrderId)
  const [order, setOrder] = useState<FamilyAccountSubscribeOrderView | null>(null)
  const [orderError, setOrderError] = useState('')
  const [checking, setChecking] = useState(false)
  const [pollRevision, setPollRevision] = useState(0)
  const statusSeq = useRef(0)

  const checkOrder = useCallback(
    async (target: string) => {
      const seq = ++statusSeq.current
      setChecking(true)
      try {
        const view = await apiSend<FamilyAccountSubscribeOrderView>(
          `${ORDER_BASE}/estado`,
          'POST',
          { orderId: target },
          { 'x-sz-viewer': viewerId },
        )
        if (!current() || seq !== statusSeq.current) return
        setOrder(view)
        setOrderError('')
      } catch (error) {
        if (current() && seq === statusSeq.current) setOrderError(subscribeErrorMessage(error))
      } finally {
        if (current() && seq === statusSeq.current) {
          setChecking(false)
          setPollRevision((value) => value + 1)
        }
      }
    },
    [viewerId, current],
  )

  const phase = order ? orderPhase(order) : null

  useEffect(() => {
    if (!orderId) return
    if (phase && !keepsPolling(phase)) return
    // Também agenda depois de falhas repetidas; a mesma mensagem de erro não é um relógio.
    const timer = window.setTimeout(
      () => void checkOrder(orderId),
      pollRevision === 0 && !order ? 0 : POLL_MS,
    )
    return () => window.clearTimeout(timer)
  }, [orderId, order, phase, checkOrder, pollRevision])

  function restart() {
    statusSeq.current++
    setPollRevision(0)
    setOrder(null)
    setOrderId(null)
    setOrderError('')
    setPending(null)
    setMessage('')
    onRestart()
    const url = new URL(window.location.href)
    url.searchParams.delete('pedido')
    window.history.replaceState(null, '', url)
  }

  async function send(body: Body) {
    if (!current()) return
    try {
      const view = await apiSend<FamilyAccountSubscribeOrderView>(orderPath, 'POST', body, {
        'x-sz-viewer': viewerId,
      })
      if (!current()) return
      setPending(null)
      setOrder(view)
      setOrderId(view.orderId)
      const url = new URL(window.location.href)
      url.searchParams.set('pedido', view.orderId)
      window.history.replaceState(null, '', url)
    } catch (error) {
      if (!current()) return
      if (isUncertainFailure(error)) {
        setPending(body)
        setMessage(
          'Não tivemos a resposta do pedido. Toque em "Conferir o pedido": se ele já foi feito, mostramos o andamento, sem cobrar de novo.',
        )
      } else {
        setPending(null)
        setMessage(subscribeErrorMessage(error))
      }
    }
  }

  return {
    pending,
    message,
    setMessage,
    orderId,
    order,
    phase,
    orderError,
    checking,
    checkOrder,
    restart,
    send,
  }
}

/** O pedido feito: o andamento, ou a espera da primeira conferência (com "Tentar de novo"). */
export function OrderProgress({
  kind,
  checkout,
}: {
  kind: OrderKind
  checkout: Omit<ReturnType<typeof useCheckoutOrder<CheckoutOrderBody>>, 'send' | 'pending'> & {
    orderId: string
  }
}) {
  const { order, phase, orderId, checking, orderError, checkOrder, restart } = checkout
  return order && phase ? (
    <OrderStatus
      kind={kind}
      order={order}
      phase={phase}
      checking={checking}
      error={orderError}
      onCheck={() => void checkOrder(orderId)}
      onRestart={restart}
    />
  ) : (
    <section className="sz-card flex flex-col gap-3 p-6" aria-live="polite">
      {orderError ? (
        <>
          <p role="alert">{orderError}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" disabled={checking} onClick={() => void checkOrder(orderId)}>
              Tentar de novo
            </Button>
          </div>
        </>
      ) : (
        <p>Conferindo o seu pedido…</p>
      )}
    </section>
  )
}
