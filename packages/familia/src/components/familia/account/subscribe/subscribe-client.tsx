'use client'

import type {
  FamilyAccountSubscribeOrderRequest,
  FamilyAccountSubscribeQuoteView,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_PACKAGE_BOARD,
  FAMILY_PACKAGE_BOARD_TEXT,
  type FamilyPackagePlan,
} from '@sistemazero/core/family-commerce'
import { Button } from '@sistemazero/ui/button'
import { formatTelefone } from '@sistemazero/ui/phone'
import { Users } from 'lucide-react'
import Link from 'next/link'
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
import { useActiveTrial } from '@/components/familia/home/trial-source'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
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
import { fimDaSemana } from '@/lib/semana-em-familia'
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
  indicacao?: string | null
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
/** "Não usar o crédito agora". */
const SEM_CREDITO = 'nenhum'

type QuoteState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready'
      quote: FamilyAccountSubscribeQuoteView
      plan: FamilyPackagePlan
      extras: number
    }

const boardText = FAMILY_PACKAGE_BOARD_TEXT
const [mensalText, anualText] = boardText.planos

/** As duas condições (prancha `Assinar`): os preços e as notas do Core, sem número escrito à mão. */
const PLANS: {
  plan: FamilyPackagePlan
  name: string
  price: string
  period: string
  note: string
}[] = [
  {
    plan: 'mensal',
    name: 'Mensal',
    price: mensalText?.preco ?? money(board.monthlyCents),
    period: mensalText?.periodo ?? 'por mês',
    note: mensalText?.nota ?? '',
  },
  {
    plan: 'anual',
    name: '12 meses',
    price: anualText?.preco ?? money(board.annualCents),
    period: anualText?.periodo ?? 'por 12 meses',
    // "Sai por R$ 265,83 por mês, R$ 374 a menos no ano." e a nota da anual do Core ("Para
    // continuar, você aceita de novo"; a anual não renova sozinha).
    note: `Sai por ${boardText.anualPorMes}, ${boardText.economiaNoAno}. ${anualText?.nota ?? ''}`,
  },
]

/**
 * A tela de assinar o pacote pela conta (`/conta/assinar`): a condição e as crianças extras, a
 * cotação do Catalog (o preço é sempre o dela), o crédito do curso avulso, quem paga, Pix (só no
 * plano de 12 meses) ou cartão tokenizado na Efí, o aceite dos termos e o acompanhamento. O
 * pagamento e o pedido são as peças comuns de `./checkout`.
 *
 * Repetir sem certeza do resultado (sem resposta, 5xx) reenvia o MESMO corpo com a MESMA chave:
 * o funil retoma o pedido, nunca cobra duas vezes. O corpo fica só na memória da página (o token
 * do cartão nunca é guardado). O pedido feito vai para a URL (`?pedido=`) para a tela voltar a ele.
 */
function AccountSubscribeClient({
  indicacao,
  viewerId,
  initialPlan,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
}: SubscribeClientProps & { isViewerCurrent(): boolean }) {
  const id = useId()
  const trial = useActiveTrial()
  const [plan, setPlan] = useState(initialPlan)
  const [extras, setExtras] = useState(0)
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'loading' })
  // O crédito do curso: `null` = o primeiro que vale (a prancha já o aplica); `'nenhum'` = "Não
  // usar o crédito agora"; o id = o curso escolhido entre mais de um.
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
  const credit =
    creditId === SEM_CREDITO
      ? null
      : ((creditId
          ? quote?.courseCredits.find((item) => item.sourcePaymentId === creditId)
          : quote?.courseCredits.find(isUsableCredit)) ?? null)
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
          current === SEM_CREDITO ||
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
        ...(indicacao ? { indicacao } : {}),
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

  // A cotação também cobre links antigos e um plano contratado em outra aba.
  if (quoteState.kind === 'error' && quoteState.message.startsWith('A família já tem um plano'))
    return (
      <section className="sz-card flex flex-col gap-3 p-6" role="status">
        <h1 className="sz-h2">Sua família já tem um plano</h1>
        <p>Confira seu acesso e os pagamentos em Compras e assinatura.</p>
        <Link href={FAMILIA_ROUTES.compras} prefetch={false} className="sz-btn self-start min-h-11">
          Ver meu plano
        </Link>
      </section>
    )
  // Mudar o pedido depois de uma falha sem resposta: o corpo guardado deixa de valer (um pedido
  // já feito recusa o novo pelo "pedido aberto"; nada é cobrado duas vezes).
  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((current) => ({ ...current, [key]: value }))

  const resumo = (
    <aside
      aria-labelledby={`${id}-resumo`}
      className="sz-card flex flex-col gap-1.5 p-6 max-md:p-5 xl:sticky xl:top-6"
    >
      <h2 id={`${id}-resumo`} className="sz-h2 mb-1.5">
        Resumo
      </h2>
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
      {quote ? (
        <>
          <QuoteSummary
            quote={quote}
            credit={credit}
            extras={extras}
            creditChoice={
              quote.courseCredits.length > 0 ? (
                <CreditChoices
                  id={id}
                  options={quote.courseCredits}
                  chosen={credit}
                  disabled={locked || sending}
                  onChoose={(choice) => setCreditId(choice)}
                />
              ) : null
            }
          />
          <p className="text-[0.85rem] text-muted-foreground">{afterText(plan, quote)}</p>
          {guaranteeText(quote) ? (
            <p className="font-bold text-[0.85rem] text-(--ok)">{guaranteeText(quote)}</p>
          ) : null}
          <PrazoAntesDeAssinar trial={trial} />
          {/* O aceite no tamanho mínimo do texto (15px), como a prancha `Assinar`. */}
          <div className="py-2.5 text-[0.85rem]">
            <TermsAcceptance
              label="Li e aceito os termos do pacote, inclusive como cancelar e pausar"
              documents={termsDocuments(quote)}
              accepted={accepted}
              locked={locked}
              onChange={(checked) => setAcceptedQuoteId(checked ? quote.quoteId : null)}
            />
          </div>
          {message ? (
            <p role="alert" className="font-bold">
              {message}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={sending || quoteState.kind !== 'ready'}
            className="min-h-[2.9rem] w-full font-extrabold text-[0.95rem]"
          >
            {sending
              ? 'Enviando…'
              : locked
                ? 'Conferir o pedido'
                : `Assinar e pagar ${money(firstChargeCents(quote, credit))}`}
          </Button>
          {locked ? (
            <Button variant="outline" disabled={sending} onClick={restart} className="w-full">
              Mudar o pedido
            </Button>
          ) : null}
          <p className="text-center text-[0.85rem] text-muted-foreground">
            Cancelamento pela conta, sem telefonema.
          </p>
        </>
      ) : null}
    </aside>
  )

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(20rem,1fr)]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Section title="Escolha a condição" id={`${id}-plano`} step={1}>
          <div
            role="radiogroup"
            aria-labelledby={`${id}-plano`}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            {PLANS.map((item) => (
              <PlanChoice
                key={item.plan}
                checked={plan === item.plan}
                disabled={locked || sending}
                onClick={() => setPlan(item.plan)}
              >
                <span className="font-extrabold">{item.name}</span>
                <span className="font-black text-[1.45rem] leading-tight">
                  {item.price}
                  <span className="font-bold text-[0.85rem] text-muted-foreground">
                    {' '}
                    {item.period}
                  </span>
                </span>
                <span className="text-[0.85rem] text-muted-foreground">{item.note}</span>
              </PlanChoice>
            ))}
          </div>
          <div className="sz-flat flex items-start gap-2.5 p-4">
            <Users aria-hidden className="mt-0.5 size-5 flex-none text-(--parte-conta)" />
            <p className="text-[0.85rem]">
              Inclui <b>{boardText.capacidade}</b>, cada pessoa com a própria conta, todo o catálogo
              digital, as bibliotecas, a Comunidade e as quatro ferramentas: Pensa, Pinta, Molda e
              Estúdio. {boardText.aParte}
            </p>
          </div>
        </Section>

        <Section title="Crianças extras" id={`${id}-extras-titulo`} step={2}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[26rem] text-[0.85rem] text-muted-foreground">
              Tem mais de duas crianças? Cada uma a mais custa{' '}
              {money(board.extraChildren.monthlyCents)} por mês (ou{' '}
              {money(board.extraChildren.annualCents)} por 12 meses). Cabem até{' '}
              {board.extraChildren.max}.
            </p>
            <div role="group" aria-label="Crianças extras" className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Menos uma"
                className="sz-btn-outline min-h-11 w-11 px-0 text-[1.1rem]"
                disabled={locked || sending || extras === 0}
                onClick={() => setExtras((value) => Math.max(0, value - 1))}
              >
                −
              </button>
              <output
                aria-live="polite"
                aria-label={`${extras} ${extras === 1 ? 'criança extra' : 'crianças extras'}`}
                className="min-w-10 text-center font-black text-[1.1rem]"
              >
                {extras}
              </output>
              <button
                type="button"
                aria-label="Mais uma"
                className="sz-btn-outline min-h-11 w-11 px-0 text-[1.1rem]"
                disabled={locked || sending || extras >= board.extraChildren.max}
                onClick={() => setExtras((value) => Math.min(board.extraChildren.max, value + 1))}
              >
                +
              </button>
            </div>
          </div>
        </Section>

        {quote ? (
          <PayerSection
            id={id}
            payer={payer}
            issue={issue}
            locked={locked || sending}
            setField={setField}
            step={3}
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
            step={4}
          />
        ) : null}
      </div>
      {resumo}
    </form>
  )
}

/** "Mensal" ou "12 meses": o cartão da condição, na cor de ação quando escolhido. */
function PlanChoice({
  checked,
  disabled,
  onClick,
  children,
}: {
  checked: boolean
  disabled: boolean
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
        'flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border-[1.5px] border-(--linha-forte) bg-card p-[1.1rem] text-left text-foreground disabled:cursor-not-allowed disabled:opacity-60',
        checked && 'border-(--pen-acao) bg-(--acao-tint) shadow-[0_0_0_2px_var(--pen-acao)]',
      )}
    >
      {children}
    </button>
  )
}

/** "Depois, R$ 297 por mês." ou a nota da anual do Core ("você aceita de novo"). */
function afterText(plan: FamilyPackagePlan, quote: FamilyAccountSubscribeQuoteView): string {
  if (plan === 'anual') return anualText?.nota ?? ''
  const monthly = quote.components
    .filter((component) => component.recurring)
    .reduce((sum, component) => sum + component.grossCents, 0)
  return monthly > 0 ? `Depois, ${money(monthly)} por mês.` : ''
}

/**
 * O crédito do curso avulso no resumo: com um curso só, "Não usar o crédito agora"; com mais de
 * um, a escolha entre eles (ou nenhum). O curso que não abate diz por quê.
 */
function CreditChoices({
  id,
  options,
  chosen,
  disabled,
  onChoose,
}: {
  id: string
  options: readonly CourseCreditOption[]
  chosen: CourseCreditOption | null
  disabled: boolean
  onChoose: (choice: string | null) => void
}) {
  const [only] = options
  if (options.length === 1 && only)
    return isUsableCredit(only) ? (
      <label className="flex min-h-11 items-center gap-2.5 text-[0.85rem]">
        <input
          type="checkbox"
          className="size-5 shrink-0"
          checked={chosen === null}
          disabled={disabled}
          onChange={(event) => onChoose(event.target.checked ? SEM_CREDITO : null)}
        />
        Não usar o crédito agora
      </label>
    ) : (
      <p className="text-[0.85rem] text-muted-foreground">
        {only.name}: {only.refusal?.message ?? 'Este curso não abate a assinatura.'}
      </p>
    )
  return (
    <div role="radiogroup" aria-labelledby={`${id}-credito`} className="flex flex-col gap-2 py-1.5">
      <span id={`${id}-credito`} className="font-bold text-[0.85rem]">
        Crédito do curso avulso
      </span>
      <Choice checked={chosen === null} disabled={disabled} onClick={() => onChoose(SEM_CREDITO)}>
        <strong>Não usar o crédito agora</strong>
      </Choice>
      {options.map((option) => (
        <CreditChoice
          key={option.sourcePaymentId}
          option={option}
          checked={chosen?.sourcePaymentId === option.sourcePaymentId}
          disabled={disabled || !isUsableCredit(option)}
          onClick={() => onChoose(option.sourcePaymentId)}
        />
      ))}
    </div>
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
  extras,
  creditChoice,
}: {
  quote: FamilyAccountSubscribeQuoteView
  credit: CourseCreditOption | null
  extras: number
  creditChoice: ReactNode
}) {
  const usable = credit && isUsableCredit(credit) ? credit : null
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col">
        {componentLines(quote).map((line) => (
          <li
            key={line.componentId}
            className="flex flex-col gap-1 border-border border-b py-2.5 text-[0.85rem]"
          >
            <span className="flex justify-between gap-3">
              <span>{line.name}</span>
              <b>{money(line.netCents)}</b>
            </span>
            {line.discountCents > 0 ? (
              <span className="text-muted-foreground">
                Com desconto de {money(line.discountCents)}.
              </span>
            ) : null}
            {line.notes.map((note) => (
              <span key={note} className="text-muted-foreground">
                {note}
              </span>
            ))}
          </li>
        ))}
        {extras === 0 ? (
          <li className="flex justify-between gap-3 border-border border-b py-2.5 text-[0.85rem]">
            <span>Crianças extras</span>
            <span className="text-muted-foreground">nenhuma</span>
          </li>
        ) : null}
        {usable ? (
          <li className="flex justify-between gap-3 border-border border-b py-2.5 text-(--ok) text-[0.85rem]">
            <span>
              {usable.owner === 'other'
                ? `Crédito do curso do outro adulto (${usable.name})`
                : `Crédito do seu curso avulso (${usable.name})`}
            </span>
            <b className="whitespace-nowrap">− {money(usable.creditCents ?? 0)}</b>
          </li>
        ) : null}
      </ul>
      {creditChoice}
      {usable ? (
        <p className="sz-flat p-3 text-[0.85rem] text-muted-foreground">
          O crédito abate só a primeira cobrança.
        </p>
      ) : null}
      <div className="flex items-baseline justify-between gap-3 pt-3.5 pb-1.5">
        <b className="text-[1.1rem]">Total hoje</b>
        <b className="font-black text-[1.7rem]">{money(firstChargeCents(quote, credit))}</b>
      </div>
    </div>
  )
}

function PrazoAntesDeAssinar({ trial }: { trial: ReturnType<typeof useActiveTrial> }) {
  if (!trial) return null
  return (
    <div className="sz-flat my-2 p-3 text-sm" role="note">
      <b>Seus 7 dias vão até {fimDaSemana(trial.endsAt)} (Brasília).</b>
      <p>
        Se assinar agora, o pagamento é solicitado hoje e o plano começa com a confirmação. Se
        preferir aproveitar a semana inteira, volte depois. A experiência termina sem cobrança.
      </p>
    </div>
  )
}
