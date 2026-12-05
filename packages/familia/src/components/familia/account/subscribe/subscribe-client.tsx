'use client'

import type {
  FamilyAccountSubscribeOrderRequest,
  FamilyAccountSubscribeOrderView,
  FamilyAccountSubscribeQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_BOARD, type FamilyPackagePlan } from '@sistemazero/core/family-commerce'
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
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  acceptancesOf,
  type CourseCreditOption,
  componentLines,
  firstChargeCents,
  guaranteeText,
  isUncertainFailure,
  isUsableCredit,
  keepsPolling,
  maskZipcode,
  money,
  orderPhase,
  type PayerField,
  type PayerForm,
  payerIssues,
  quoteExpired,
  subscribeErrorMessage,
  termsDocuments,
  toPayer,
  UFS,
} from '@/lib/family-subscribe'
import { OrderStatus } from './order-status'

const BASE = '/api/familia/conta/assinatura'
const POLL_MS = 5000
const board = FAMILY_PACKAGE_BOARD
const EXTRA_COUNTS = Array.from({ length: board.extraChildren.max + 1 }, (_, count) => count)

type QuoteState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; quote: FamilyAccountSubscribeQuoteView }

type Pending = { body: FamilyAccountSubscribeOrderRequest }

const PLANS: { plan: FamilyPackagePlan; name: string; price: string; note: string }[] = [
  {
    plan: 'mensal',
    name: 'Por mês',
    price: `${money(board.monthlyCents)} por mês`,
    note: 'Renova todo mês. Dá para pausar a renovação quando quiser.',
  },
  {
    plan: 'anual',
    name: 'Por 12 meses',
    price: `${money(board.annualCents)} por 12 meses`,
    note: 'Avisamos 30 e 7 dias antes do fim. Para continuar, você aceita de novo.',
  },
]

const ADDRESS_FIELDS: { key: PayerField; label: string; autoComplete: string }[] = [
  { key: 'street', label: 'Rua', autoComplete: 'address-line1' },
  { key: 'number', label: 'Número', autoComplete: 'off' },
  { key: 'complement', label: 'Complemento (opcional)', autoComplete: 'address-line2' },
  { key: 'neighborhood', label: 'Bairro', autoComplete: 'address-level3' },
  { key: 'city', label: 'Cidade', autoComplete: 'address-level2' },
]

function readExpiry(value: string): { month: string; year: string } {
  const digits = onlyDigits(value, 6)
  return {
    month: digits.slice(0, 2),
    year: digits.length === 4 ? `20${digits.slice(2)}` : digits.slice(2),
  }
}

/**
 * A tela de assinar o pacote pela conta (`/conta/assinar`): a condição e as crianças extras, a
 * cotação do Catalog (o preço é sempre o dela), o crédito do curso avulso, quem paga, Pix (só no
 * plano de 12 meses) ou cartão tokenizado na Efí, o aceite dos termos e o acompanhamento.
 *
 * Repetir sem certeza do resultado (sem resposta, 5xx) reenvia o MESMO corpo com a MESMA chave:
 * o funil retoma o pedido, nunca cobra duas vezes. O corpo fica só na memória da página (o token
 * do cartão nunca é guardado). O pedido feito vai para a URL (`?pedido=`) para a tela voltar a ele.
 */
type SubscribeClientProps = {
  viewerId: string
  initialPlan: FamilyPackagePlan
  initialOrderId: string | null
  initialPayer: PayerForm
}

/** A troca de adulto descarta inclusive cartão, pagador, cotação e pedido pendente. */
export function SubscribeClient(props: SubscribeClientProps) {
  const epoch = useRef({ viewerId: props.viewerId })
  if (epoch.current.viewerId !== props.viewerId) epoch.current = { viewerId: props.viewerId }
  const captured = epoch.current
  const isViewerCurrent = useCallback(() => epoch.current === captured, [captured])
  return (
    <AccountSubscribeClient key={props.viewerId} {...props} isViewerCurrent={isViewerCurrent} />
  )
}

function AccountSubscribeClient({
  viewerId,
  initialPlan,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
}: SubscribeClientProps & { isViewerCurrent(): boolean }) {
  const id = useId()
  const headers = { 'x-sz-viewer': viewerId }
  const [plan, setPlan] = useState(initialPlan)
  const [extras, setExtras] = useState(0)
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'loading' })
  const [creditId, setCreditId] = useState<string | null>(null)
  const [payer, setPayer] = useState<PayerForm>({
    ...initialPayer,
    phone: formatTelefone(initialPayer.phone),
  })
  const [showIssues, setShowIssues] = useState(false)
  const [method, setMethod] = useState<'pix' | 'card'>('card')
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' })
  const [cardConfig, setCardConfig] = useState<SubscriptionCardConfigView | null>(null)
  const [acceptedQuoteId, setAcceptedQuoteId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [orderId, setOrderId] = useState(initialOrderId)
  const [order, setOrder] = useState<FamilyAccountSubscribeOrderView | null>(null)
  const [orderError, setOrderError] = useState('')
  const [checking, setChecking] = useState(false)
  const quoteSeq = useRef(0)
  const statusSeq = useRef(0)
  const submitting = useRef(false)
  const active = useRef(true)
  const [pollRevision, setPollRevision] = useState(0)
  const current = useCallback(() => active.current && isViewerCurrent(), [isViewerCurrent])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  const quote = quoteState.kind === 'ready' ? quoteState.quote : null
  const accepted = quote !== null && acceptedQuoteId === quote.quoteId
  const credit = quote?.courseCredits.find((item) => item.sourcePaymentId === creditId) ?? null
  const methods = quote?.paymentMethods ?? []
  const chosenMethod: 'pix' | 'card' = methods.includes(method) ? method : (methods[0] ?? 'card')
  const issues = payerIssues(payer, new Date())

  const loadQuote = useCallback(
    async (nextPlan: FamilyPackagePlan, nextExtras: number) => {
      const seq = ++quoteSeq.current
      setAcceptedQuoteId(null)
      setQuoteState({ kind: 'loading' })
      try {
        const view = await apiSend<FamilyAccountSubscribeQuoteView>(
          `${BASE}/cotacao`,
          'POST',
          { plano: nextPlan, extras: nextExtras },
          { 'x-sz-viewer': viewerId },
        )
        if (!current() || seq !== quoteSeq.current) return
        setQuoteState({ kind: 'ready', quote: view })
        setCreditId((current) =>
          view.courseCredits.some(
            (item) => item.sourcePaymentId === current && isUsableCredit(item),
          )
            ? current
            : null,
        )
      } catch (error) {
        if (current() && seq === quoteSeq.current)
          setQuoteState({ kind: 'error', message: subscribeErrorMessage(error) })
      }
    },
    [viewerId, current],
  )

  useEffect(() => {
    if (!orderId) void loadQuote(plan, extras)
  }, [loadQuote, plan, extras, orderId])

  // A configuração da Efí só quando o cartão é o meio (o SDK carrega no envio).
  useEffect(() => {
    if (chosenMethod !== 'card' || cardConfig) return
    apiGet<SubscriptionCardConfigView>('/api/payments/my/card-config')
      .then(setCardConfig)
      .catch(() =>
        setCardConfig({ available: false, accountIdentifier: null, environment: 'production' }),
      )
  }, [chosenMethod, cardConfig])

  const checkOrder = useCallback(
    async (target: string) => {
      const seq = ++statusSeq.current
      setChecking(true)
      try {
        const view = await apiSend<FamilyAccountSubscribeOrderView>(
          `${BASE}/estado`,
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
          setPollRevision((current) => current + 1)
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

  function showOrder(view: FamilyAccountSubscribeOrderView) {
    if (!current()) return
    setOrder(view)
    setOrderId(view.orderId)
    const url = new URL(window.location.href)
    url.searchParams.set('pedido', view.orderId)
    window.history.replaceState(null, '', url)
  }

  function restart() {
    statusSeq.current++
    setPollRevision(0)
    setOrder(null)
    setOrderId(null)
    setOrderError('')
    setPending(null)
    setAcceptedQuoteId(null)
    setMessage('')
    const url = new URL(window.location.href)
    url.searchParams.delete('pedido')
    window.history.replaceState(null, '', url)
  }

  async function send(body: FamilyAccountSubscribeOrderRequest) {
    if (!current()) return
    try {
      const view = await apiSend<FamilyAccountSubscribeOrderView>(
        `${BASE}/pedido`,
        'POST',
        body,
        headers,
      )
      if (!current()) return
      setPending(null)
      showOrder(view)
    } catch (error) {
      if (!current()) return
      if (isUncertainFailure(error)) {
        setPending({ body })
        setMessage(
          'Não tivemos a resposta do pedido. Toque em "Conferir o pedido": se ele já foi feito, mostramos o andamento, sem cobrar de novo.',
        )
      } else {
        setPending(null)
        setMessage(subscribeErrorMessage(error))
      }
    }
  }

  async function tokenize(recurring: boolean) {
    if (!cardConfig?.available || !cardConfig.accountIdentifier)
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
      { accountIdentifier: cardConfig.accountIdentifier, environment: cardConfig.environment },
      {
        brand,
        number,
        cvv: card.cvv,
        expirationMonth: expiry.month,
        expirationYear: expiry.year,
        holderName: card.name.trim(),
        holderDocument: onlyDigits(payer.cpf, 11),
        reuse: recurring,
      },
    )
    return { token: token.payment_token, brand, last4: number.slice(-4) }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || sending || !quote) return
    submitting.current = true
    setSending(true)
    setMessage('')
    try {
      if (pending) {
        await send(pending.body)
        return
      }
      if (Object.keys(issues).length > 0) {
        setShowIssues(true)
        setMessage('Faltam alguns dados de quem paga. Confira os campos marcados.')
        return
      }
      if (!accepted) {
        setMessage('Para assinar, marque que leu e aceita os termos.')
        return
      }
      if (quoteExpired(quote, new Date())) {
        await loadQuote(plan, extras)
        setMessage('Atualizamos os valores. Confira o resumo e confirme de novo.')
        return
      }
      let payment: FamilyAccountSubscribeOrderRequest['payment'] = { kind: 'pix' }
      if (chosenMethod === 'card') {
        const recurring = quote.components.some((component) => component.recurring)
        const tokenized = await tokenize(recurring)
        if (!current()) return
        setCard({ number: '', name: '', expiry: '', cvv: '' })
        payment = { kind: 'card', ...tokenized }
      }
      const usable = credit && isUsableCredit(credit) ? credit : null
      await send({
        idempotencyKey: crypto.randomUUID(),
        quoteId: quote.quoteId,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesOf(quote),
        courseCredit: usable
          ? {
              sourcePaymentId: usable.sourcePaymentId,
              expectedCreditCents: usable.creditCents ?? 0,
            }
          : null,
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

  if (orderId)
    return order && phase ? (
      <OrderStatus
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
              <Button
                variant="outline"
                disabled={checking}
                onClick={() => void checkOrder(orderId)}
              >
                Tentar de novo
              </Button>
            </div>
          </>
        ) : (
          <p>Conferindo o seu pedido…</p>
        )}
      </section>
    )

  // Mudar o pedido depois de uma falha sem resposta: o corpo guardado deixa de valer (um pedido
  // já feito recusa o novo pelo "pedido aberto"; nada é cobrado duas vezes).
  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((current) => ({ ...current, [key]: value }))

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Section title="Escolha a condição" id={`${id}-plano`}>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-plano`}
          className="grid gap-3 sm:grid-cols-2"
        >
          {PLANS.map((item) => (
            <Choice
              key={item.plan}
              checked={plan === item.plan}
              disabled={locked || sending}
              onClick={() => setPlan(item.plan)}
            >
              <strong className="text-lg">{item.name}</strong>
              <span className="font-bold">{item.price}</span>
              <span className="text-muted-foreground text-sm">{item.note}</span>
            </Choice>
          ))}
        </div>
        <p className="text-muted-foreground">
          {board.adults} adultos responsáveis e {board.children} crianças, cada pessoa com a própria
          conta.
        </p>
        <Field
          label="Crianças além das duas do pacote"
          htmlFor={`${id}-extras`}
          hint={`Até ${board.extraChildren.max}, cada uma por ${money(board.extraChildren.monthlyCents)} por mês ou ${money(board.extraChildren.annualCents)} por 12 meses.`}
        >
          <Select
            id={`${id}-extras`}
            value={String(extras)}
            disabled={locked || sending}
            onChange={(event) => setExtras(Number(event.target.value))}
          >
            {EXTRA_COUNTS.map((count) => (
              <option key={count} value={count}>
                {count === 0
                  ? 'Nenhuma'
                  : count === 1
                    ? '1 criança extra'
                    : `${count} crianças extras`}
              </option>
            ))}
          </Select>
        </Field>
      </Section>

      <Section title="Resumo">
        {quoteState.kind === 'loading' ? <p aria-live="polite">Calculando os valores…</p> : null}
        {quoteState.kind === 'error' ? (
          <div className="flex flex-col gap-3">
            <p role="alert">{quoteState.message}</p>
            <Button
              variant="outline"
              className="self-start"
              onClick={() => void loadQuote(plan, extras)}
            >
              Tentar de novo
            </Button>
          </div>
        ) : null}
        {quote ? <QuoteSummary quote={quote} credit={credit} /> : null}
      </Section>

      {quote && quote.courseCredits.length > 0 ? (
        <Section title="Crédito do curso avulso" id={`${id}-credito`}>
          <p className="text-muted-foreground">
            O valor de um curso avulso pode abater a primeira cobrança, dentro do limite e do prazo
            do curso.
          </p>
          <div role="radiogroup" aria-labelledby={`${id}-credito`} className="flex flex-col gap-2">
            <Choice
              checked={creditId === null}
              disabled={locked || sending}
              onClick={() => setCreditId(null)}
            >
              <strong>Não usar crédito</strong>
            </Choice>
            {quote.courseCredits.map((option) => (
              <CreditChoice
                key={option.sourcePaymentId}
                option={option}
                checked={creditId === option.sourcePaymentId}
                disabled={locked || sending || !isUsableCredit(option)}
                onClick={() => setCreditId(option.sourcePaymentId)}
              />
            ))}
          </div>
        </Section>
      ) : null}

      <Section title="Quem paga">
        <p className="text-muted-foreground">
          O e-mail é o da sua conta: a compra aparece em Compras. Os dados vão para a cobrança e a
          nota fiscal.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nome completo"
            htmlFor={`${id}-name`}
            error={issue('name')}
            className="sm:col-span-2"
          >
            <Input
              id={`${id}-name`}
              autoComplete="name"
              value={payer.name}
              disabled={locked}
              onChange={(event) => setField('name', event.target.value)}
            />
          </Field>
          <Field label="CPF" htmlFor={`${id}-cpf`} error={issue('cpf')}>
            <Input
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

      {quote ? (
        <Section title="Como pagar" id={`${id}-meio`}>
          {methods.length > 1 ? (
            <div
              role="radiogroup"
              aria-labelledby={`${id}-meio`}
              className="grid grid-cols-2 gap-3"
            >
              <Choice
                checked={chosenMethod === 'pix'}
                disabled={locked || sending}
                onClick={() => setMethod('pix')}
              >
                <strong>Pix</strong>
              </Choice>
              <Choice
                checked={chosenMethod === 'card'}
                disabled={locked || sending}
                onClick={() => setMethod('card')}
              >
                <strong>Cartão de crédito</strong>
              </Choice>
            </div>
          ) : (
            <p className="text-muted-foreground">
              {chosenMethod === 'card'
                ? 'Esta condição é paga no cartão de crédito.'
                : 'Esta condição é paga no Pix.'}
            </p>
          )}
          {chosenMethod === 'pix' ? (
            <p className="text-muted-foreground">
              Depois de confirmar, mostramos o QR Code e o código copia e cola.
            </p>
          ) : locked ? (
            <p className="text-muted-foreground">
              Os dados do cartão já foram enviados neste pedido.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número do cartão" htmlFor={`${id}-card`} className="sm:col-span-2">
                <Input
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
                  id={`${id}-card-name`}
                  autoComplete="cc-name"
                  value={card.name}
                  onChange={(event) =>
                    setCard((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </Field>
              <Field label="Validade (MM/AA)" htmlFor={`${id}-card-expiry`}>
                <Input
                  id={`${id}-card-expiry`}
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder="MM/AA"
                  value={card.expiry}
                  onChange={(event) => {
                    const digits = onlyDigits(event.target.value, 4)
                    setCard((current) => ({
                      ...current,
                      expiry:
                        digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits,
                    }))
                  }}
                />
              </Field>
              <Field label="Código de segurança" htmlFor={`${id}-card-cvv`}>
                <Input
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
      ) : null}

      {quote ? (
        <div className="flex flex-col gap-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0"
              checked={accepted}
              disabled={locked}
              onChange={(event) =>
                setAcceptedQuoteId(event.target.checked && quote ? quote.quoteId : null)
              }
            />
            <span>
              Li e aceito os termos da assinatura
              {termsDocuments(quote).map((doc, index, all) => (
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
          {message ? (
            <p role="alert" className="font-bold">
              {message}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              disabled={sending || quoteState.kind !== 'ready'}
              className="max-sm:w-full"
            >
              {sending
                ? 'Enviando…'
                : locked
                  ? 'Conferir o pedido'
                  : `Assinar e pagar ${money(firstChargeCents(quote, credit))}`}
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

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section className="sz-card flex flex-col gap-4 p-6 md:p-8">
      <h2 id={id} className="sz-h3">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Choice({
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

function CreditChoice({
  option,
  checked,
  disabled,
  onClick,
}: {
  option: CourseCreditOption
  checked: boolean
  disabled: boolean
  onClick: () => void
}) {
  const usable = isUsableCredit(option)
  return (
    <Choice checked={checked && usable} disabled={disabled} onClick={onClick}>
      <strong>{option.name}</strong>
      <span className="text-muted-foreground text-sm">
        {option.owner === 'other' ? 'Curso do outro adulto da família. ' : ''}
        {usable
          ? `Abate ${money(option.creditCents ?? 0)}${option.coversFirstMonth ? ', o primeiro mês inteiro' : ''}.`
          : (option.refusal?.message ?? 'Este curso não abate a assinatura.')}
      </span>
    </Choice>
  )
}

function QuoteSummary({
  quote,
  credit,
}: {
  quote: FamilyAccountSubscribeQuoteView
  credit: CourseCreditOption | null
}) {
  const guarantee = guaranteeText(quote)
  const usable = credit && isUsableCredit(credit) ? credit : null
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {componentLines(quote).map((line) => (
          <li key={line.componentId} className="flex flex-col gap-1 py-3 first:pt-0">
            <span className="flex justify-between gap-3">
              <span className="font-bold">{line.name}</span>
              <span>{money(line.netCents)}</span>
            </span>
            {line.discountCents > 0 ? (
              <span className="text-muted-foreground text-sm">
                Com desconto de {money(line.discountCents)}.
              </span>
            ) : null}
            {line.notes.map((note) => (
              <span key={note} className="text-muted-foreground text-sm">
                {note}
              </span>
            ))}
          </li>
        ))}
      </ul>
      {usable ? (
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">Crédito do curso avulso</span>
          <span>− {money(usable.creditCents ?? 0)}</span>
        </div>
      ) : null}
      <div className="flex justify-between gap-3 border-border border-t pt-3 font-extrabold text-lg">
        <span>Total hoje</span>
        <span>{money(firstChargeCents(quote, credit))}</span>
      </div>
      {guarantee ? <p className="text-muted-foreground text-sm">{guarantee}</p> : null}
      <p className="text-muted-foreground text-sm">
        Oficinas ao vivo e presenciais são vendidas à parte, por vaga.
      </p>
    </div>
  )
}
