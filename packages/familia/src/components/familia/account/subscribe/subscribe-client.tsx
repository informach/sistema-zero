'use client'

import type {
  FamilyAccountSubscribeOrderRequest,
  FamilyAccountSubscribeQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_BOARD, type FamilyPackagePlan } from '@sistemazero/core/family-commerce'
import { Button } from '@sistemazero/ui/button'
import { Field } from '@sistemazero/ui/label'
import { formatTelefone } from '@sistemazero/ui/phone'
import { Select } from '@sistemazero/ui/select'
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
import {
  acceptancesOf,
  type CourseCreditOption,
  componentLines,
  firstChargeCents,
  guaranteeText,
  isUsableCredit,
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
  Choice,
  ORDER_BASE,
  OrderProgress,
  PayerSection,
  PaymentSection,
  Section,
  TermsAcceptance,
  useCheckoutOrder,
  useEfiCard,
} from './checkout'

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

const board = FAMILY_PACKAGE_BOARD
const EXTRA_COUNTS = Array.from({ length: board.extraChildren.max + 1 }, (_, count) => count)

type QuoteState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready'
      quote: FamilyAccountSubscribeQuoteView
      plan: FamilyPackagePlan
      extras: number
    }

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

/**
 * A tela de assinar o pacote pela conta (`/conta/assinar`): a condição e as crianças extras, a
 * cotação do Catalog (o preço é sempre o dela), o crédito do curso avulso, quem paga, Pix (só no
 * plano de 12 meses) ou cartão tokenizado na Efí, o aceite dos termos e o acompanhamento. O
 * pagamento e o pedido são as peças comuns de `./checkout` (as mesmas da biblioteca avulsa).
 *
 * Repetir sem certeza do resultado (sem resposta, 5xx) reenvia o MESMO corpo com a MESMA chave:
 * o funil retoma o pedido, nunca cobra duas vezes. O corpo fica só na memória da página (o token
 * do cartão nunca é guardado). O pedido feito vai para a URL (`?pedido=`) para a tela voltar a ele.
 */
function AccountSubscribeClient({
  viewerId,
  initialPlan,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
}: SubscribeClientProps & { isViewerCurrent(): boolean }) {
  const id = useId()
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

  const quote =
    quoteState.kind === 'ready' && quoteState.plan === plan && quoteState.extras === extras
      ? quoteState.quote
      : null
  const accepted = quote !== null && acceptedQuoteId === quote.quoteId
  const credit = quote?.courseCredits.find((item) => item.sourcePaymentId === creditId) ?? null
  const methods = quote?.paymentMethods ?? []
  const chosenMethod: 'pix' | 'card' = methods.includes(method) ? method : (methods[0] ?? 'card')
  const issues = payerIssues(payer, new Date())
  const efi = useEfiCard(!orderId && quote !== null && chosenMethod === 'card')

  const loadQuote = useCallback(
    async (nextPlan: FamilyPackagePlan, nextExtras: number) => {
      const seq = ++quoteSeq.current
      setAcceptedQuoteId(null)
      setQuoteState({ kind: 'loading' })
      try {
        const view = await apiSend<FamilyAccountSubscribeQuoteView>(
          `${ORDER_BASE}/cotacao`,
          'POST',
          { plano: nextPlan, extras: nextExtras },
          { 'x-sz-viewer': viewerId },
        )
        if (!current() || seq !== quoteSeq.current) return
        setQuoteState({ kind: 'ready', quote: view, plan: nextPlan, extras: nextExtras })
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
        const tokenized = await efi.tokenize(payer.cpf, recurring)
        if (!current()) return
        efi.clear()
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

  if (orderId) return <OrderProgress kind="subscription" checkout={{ ...checkout, orderId }} />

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
        {quoteState.kind === 'loading' || (quoteState.kind === 'ready' && quote === null) ? (
          <p aria-live="polite">Calculando os valores…</p>
        ) : null}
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
            label="Li e aceito os termos da assinatura"
            documents={termsDocuments(quote)}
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
