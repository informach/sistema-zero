'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  FamilyAccountWorkshopOrderRequest,
  FamilyAccountWorkshopQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { PARENT_LEARNERS_PATH } from '@sistemazero/member-shell/lib/live/parent-endpoints'
import {
  collectParentLearnerDirectory,
  ParentDirectoryReadError,
} from '@sistemazero/member-shell/lib/parent-learner-directory'
import { studyErrorMessage, studyRequest } from '@sistemazero/member-shell/lib/study-request'
import { Button } from '@sistemazero/ui/button'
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
  statsFor,
  useChildrenStats,
} from '@/app/(app)/minha-familia/_components/use-children-stats'
import { useBandNames } from '@/components/familia/band-names-provider'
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

const QUOTE_PATH = '/api/familia/conta/oficinas/cotacao'
const ORDER_PATH = '/api/familia/conta/oficinas/pedido'

type Props = {
  viewerId: string
  /** A turma escolhida na vitrine; `null` só quando a tela retoma um pedido. */
  cohortId: string | null
  initialOrderId: string | null
  initialPayer: PayerForm
  /** A faixa da oficina (o curso da turma); `null` = para todas as idades. */
  cohortBand?: AgeBand | null
}

type Child = { id: string; name: string }
type ChildrenState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; children: Child[] }
type QuoteState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; quote: FamilyAccountWorkshopQuoteView; profileId: string }

/** A troca de adulto descarta cartão, pagador, reserva e pedido pendente. */
export function WorkshopPurchaseClient(props: Props) {
  const epoch = useRef({ viewerId: props.viewerId })
  if (epoch.current.viewerId !== props.viewerId) epoch.current = { viewerId: props.viewerId }
  const captured = epoch.current
  const isViewerCurrent = useCallback(() => epoch.current === captured, [captured])
  return <WorkshopPurchase key={props.viewerId} {...props} isViewerCurrent={isViewerCurrent} />
}

/** "3 de dezembro às 14:00 até 15:00", no fuso da turma. */
export function occurrenceText(startsAt: string, endsAt: string, timeZone: string): string {
  const day = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(new Date(startsAt))
  const hour = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  })
  return `${day}, das ${hour.format(new Date(startsAt))} às ${hour.format(new Date(endsAt))}`
}

/**
 * O ingresso da oficina oficial pela conta (`/conta/oficina`; proposta Família, Etapa 4): a família
 * escolhe a criança, a vaga fica guardada enquanto ela lê o ingresso e paga (Pix ou cartão), e o
 * acompanhamento é o mesmo dos outros pedidos. O preço e os encontros vêm da reserva, nunca da tela.
 * Cada criança tem a própria operação: voltar a ela devolve a MESMA reserva.
 */
function WorkshopPurchase({
  viewerId,
  cohortId,
  initialOrderId,
  initialPayer,
  isViewerCurrent,
  cohortBand = null,
}: Props & { isViewerCurrent(): boolean }) {
  const id = useId()
  // Realizador (12/12/2026): a criança de outra faixa aparece desligada, com o motivo.
  const bandNames = useBandNames()
  const stats = useChildrenStats(cohortBand !== null)
  const outraFaixa = (childId: string) => {
    if (!cohortBand) return false
    const band = statsFor(stats, childId)?.band.band ?? null
    return band !== null && band !== cohortBand
  }
  const [children, setChildren] = useState<ChildrenState>({ kind: 'loading' })
  const [profileId, setProfileId] = useState('')
  const [quoteState, setQuoteState] = useState<QuoteState>({ kind: 'idle' })
  const [payer, setPayer] = useState<PayerForm>({
    ...initialPayer,
    phone: formatTelefone(initialPayer.phone),
  })
  const [showIssues, setShowIssues] = useState(false)
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [acceptedHold, setAcceptedHold] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const operations = useRef(new Map<string, string>())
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
  const checkout = useCheckoutOrder<FamilyAccountWorkshopOrderRequest>({
    viewerId,
    current,
    initialOrderId,
    orderPath: ORDER_PATH,
    onRestart: () => setAcceptedHold(null),
  })
  const { pending, message, setMessage, orderId, send, restart } = checkout

  useEffect(() => {
    if (orderId) return
    const controller = new AbortController()
    collectParentLearnerDirectory(
      (page) => {
        const query = new URLSearchParams({ limit: String(page.limit) })
        if (page.after) query.set('after', page.after)
        return studyRequest(`${PARENT_LEARNERS_PATH}?${query}`, undefined, 'GET')
      },
      { signal: controller.signal },
    )
      .then((entries) => {
        if (!current()) return
        setChildren({
          kind: 'ready',
          children: entries.map((entry) => ({
            id: parentDirectoryProfileId(entry),
            name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
          })),
        })
      })
      .catch((cause) => {
        if (controller.signal.aborted || !current()) return
        setChildren({
          kind: 'error',
          message:
            cause instanceof ParentDirectoryReadError ? cause.message : studyErrorMessage(cause),
        })
      })
    return () => controller.abort()
  }, [orderId, current])

  const reserve = useCallback(
    async (child: string, renew = false) => {
      if (!cohortId) return
      let operationId = operations.current.get(child)
      if (!operationId || renew) {
        operationId = crypto.randomUUID()
        operations.current.set(child, operationId)
      }
      const seq = ++quoteSeq.current
      setAcceptedHold(null)
      setQuoteState({ kind: 'loading' })
      try {
        const view = await apiSend<FamilyAccountWorkshopQuoteView>(
          QUOTE_PATH,
          'POST',
          { operationId, cohortId, profileId: child },
          { 'x-sz-viewer': viewerId },
        )
        if (current() && seq === quoteSeq.current)
          setQuoteState({ kind: 'ready', quote: view, profileId: child })
      } catch (error) {
        if (current() && seq === quoteSeq.current)
          setQuoteState({ kind: 'error', message: subscribeErrorMessage(error) })
      }
    },
    [cohortId, viewerId, current],
  )

  const quote = quoteState.kind === 'ready' ? quoteState.quote : null
  const accepted = quote !== null && acceptedHold === quote.holdId
  const issues = payerIssues(payer, new Date())
  const efi = useEfiCard(method === 'card')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || sending || !quote || quoteState.kind !== 'ready') return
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
        setMessage('Para comprar, marque que leu e aceita o ingresso.')
        return
      }
      if (Date.parse(quote.expiresAt) <= Date.now()) {
        await reserve(quoteState.profileId, true)
        setMessage('O tempo da reserva acabou. Reservamos a vaga de novo: confira e confirme.')
        return
      }
      let payment: FamilyAccountWorkshopOrderRequest['payment'] = { kind: 'pix' }
      if (method === 'card') {
        const tokenized = await efi.tokenize(payer.cpf, false)
        if (!current()) return
        efi.clear()
        payment = { kind: 'card', ...tokenized }
      }
      await send({
        idempotencyKey: keyFor(quote.holdId),
        operationId: quote.operationId,
        cohortId: quote.cohortId,
        profileId: quoteState.profileId,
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

  if (orderId) return <OrderProgress kind="workshop" checkout={{ ...checkout, orderId }} />

  const locked = pending !== null
  const issue = (key: PayerField) => (showIssues ? issues[key] : undefined)
  const setField = (key: PayerField, value: string) =>
    setPayer((state) => ({ ...state, [key]: value }))

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Section title="Quem vai participar">
        {children.kind === 'loading' ? (
          <p aria-live="polite">Buscando as crianças da família…</p>
        ) : children.kind === 'error' ? (
          <p role="alert">{children.message}</p>
        ) : children.children.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p>Cadastre a criança antes de comprar o ingresso.</p>
            <Link className="sz-btn sz-btn-outline" href="/minha-familia/nova-crianca">
              Cadastrar uma criança
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <fieldset className="flex flex-col gap-2" disabled={locked || sending}>
              <legend className="sr-only">Escolha a criança</legend>
              {children.children.map((child) => {
                const fora = outraFaixa(child.id)
                return (
                  <label
                    key={child.id}
                    className={
                      fora ? 'flex items-center gap-3 opacity-60' : 'flex items-center gap-3'
                    }
                  >
                    <input
                      type="radio"
                      name={`${id}-crianca`}
                      className="size-5"
                      disabled={fora}
                      checked={profileId === child.id}
                      onChange={() => {
                        setProfileId(child.id)
                        setQuoteState({ kind: 'idle' })
                      }}
                    />
                    <span className="flex flex-col">
                      <span className="font-bold">{child.name}</span>
                      {fora && cohortBand ? (
                        <span className="text-muted-foreground text-sm">
                          Esta oficina é da faixa {bandNames.label(cohortBand)}.
                        </span>
                      ) : null}
                    </span>
                  </label>
                )
              })}
            </fieldset>
            {quoteState.kind === 'ready' && quoteState.profileId === profileId ? null : (
              <Button
                type="button"
                variant="outline"
                disabled={!profileId || quoteState.kind === 'loading' || locked}
                onClick={() => void reserve(profileId)}
                className="self-start"
              >
                {quoteState.kind === 'loading' ? 'Reservando a vaga…' : 'Reservar a vaga'}
              </Button>
            )}
          </div>
        )}
      </Section>

      {quoteState.kind === 'error' ? (
        <section className="sz-card flex flex-col items-start gap-3 p-6">
          <p role="alert">{quoteState.message}</p>
          <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.oficinasDaFamilia}>
            Voltar às oficinas
          </Link>
        </section>
      ) : null}

      {quote ? (
        <>
          <Section title="Resumo">
            <WorkshopQuoteSummary quote={quote} />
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
            <div className="sz-card whitespace-pre-line p-4 text-sm">{quote.terms.text}</div>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0"
                checked={accepted}
                disabled={locked}
                onChange={(event) => setAcceptedHold(event.target.checked ? quote.holdId : null)}
              />
              <span>Li e aceito o ingresso.</span>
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
        </>
      ) : null}
    </form>
  )
}

function WorkshopQuoteSummary({ quote }: { quote: FamilyAccountWorkshopQuoteView }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="font-bold">{quote.title}</span>
      <ul className="flex flex-col gap-1 text-sm">
        {quote.occurrences.map((occurrence) => (
          <li key={occurrence.occurrenceId}>
            {occurrenceText(occurrence.startsAt, occurrence.endsAt, quote.timeZone)}
          </li>
        ))}
      </ul>
      <span className="flex justify-between gap-3">
        <span>
          {quote.occurrences.length} {quote.occurrences.length === 1 ? 'encontro' : 'encontros'} de{' '}
          {money(quote.occurrencePriceCents)}
        </span>
        <span>{money(quote.totalCents)}</span>
      </span>
      <div className="flex justify-between gap-3 border-border border-t pt-3 font-extrabold text-lg">
        <span>Total hoje</span>
        <span>{money(quote.totalCents)}</span>
      </div>
      <p className="text-muted-foreground text-sm">
        A vaga fica guardada para esta criança até {momentText(quote.expiresAt)}.
      </p>
      {quote.guaranteeDays > 0 ? (
        <p className="text-muted-foreground text-sm">
          {quote.guaranteeDays} dias para desistir da compra.
        </p>
      ) : null}
    </div>
  )
}
