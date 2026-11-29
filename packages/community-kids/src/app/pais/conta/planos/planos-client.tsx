'use client'

import type { FamilyPlanOfferSummary, FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'
import { money } from '@sistemazero/member-shell/components/commerce/commerce-copy'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Check } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { type ApiError, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  type ChangeWindowTexts,
  CONTA_HREF,
  COURTESY_PLAN_MESSAGE,
  cancelExtraText,
  changeDone,
  changeWindowTexts,
  codePlanItems,
  communityPlanItems,
  courtesyEnding,
  courtesyEndingText,
  day,
  desistText,
  EXTRA_PROFILE_DONE,
  extraProfileBlocked,
  extraProfileLine,
  FAMILY_PLAN_READ_FAILED,
  MANUAL_PLAN_MESSAGE,
  notAllowedMessage,
  offerBySlug,
  openChangeBanner,
  PLANOS_HREF,
  type PlanChoice,
  planChoices,
  planLabel,
  planosClock,
  planosFooter,
  priceLine,
  renewingSubscriptionId,
  saoPauloToday,
} from '@/lib/planos'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { ParentShell } from '../../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../../_components/parent-ui'
import { PARENT_SUPPORT_HREF } from '../../parent-routes'
import { CancelPlanDialog } from '../_components/cancel-plan-dialog'
import { CodeButton } from '../_components/code-dialog'
import { PlanosCheckout, type PlanosCheckoutTarget } from '../_components/planos-checkout'

export interface PlanosClientProps {
  parentName?: string
  /** Os planos da conta (o `plan-options` do funil); `null` = a leitura falhou. */
  view: FamilyPlanOptionsView | null
  /** Quantas crianças cada plano cobre (`content.maxProfiles` do catálogo). */
  maxProfiles: { code: number | null; community: number | null }
  /** As inscrições da conta (o acompanhamento no cartão do plano pelo código). */
  enrollments: InstitutionEnrollmentView[]
  /** Os nomes dos filhos (a janela de cancelar: "Tudo o que Theo e Lia criaram…"). */
  childNames: string[]
  /** O teto de perfis da conta hoje (`null` = ilimitado ou sem leitura). */
  profileLimit: number | null
}

type Card = 'code' | 'community'
type Message = { ok: boolean; text: string }

const DIALOG_ACTIONS =
  'flex flex-wrap justify-end gap-2 [&_button]:min-h-11 [&_button]:rounded-full [&_button]:px-4'
const CODE_NOT_ELIGIBLE =
  'O plano pelo código é para famílias inscritas numa escola ou instituição que oferece o código.'

/**
 * As recusas do funil que dizem que a tela ficou para trás (a cotação mudou, o pedido saiu, a oferta
 * saiu do catálogo, a inscrição deixou de dar o preço): a frase do servidor fica e as opções são
 * relidas. As outras (cobrança em andamento, serviço fora do ar) só mostram a frase.
 */
const STALE_CODES: ReadonlySet<string> = new Set([
  'PLAN_CHANGE_NOT_ALLOWED',
  'PLAN_CHANGE_OPEN',
  'PLAN_CHANGE_SCHEDULE_REQUIRED',
  'PLAN_CHANGE_NOT_FOUND',
  'CODE_PLAN_NOT_ELIGIBLE',
  'OFFER_UNAVAILABLE',
  'FAMILY_PLAN_REQUIRED',
  'EXTRA_PROFILE_LIMIT',
  // 424 do "Guardar o pedido": a renovação de hoje não parou e o funil fechou o pedido (nada mudou).
  'PLAN_CHANGE_CANCEL_FAILED',
])
const isStale = (failure: unknown) => {
  const code = (failure as Partial<ApiError> | null)?.code
  return typeof code === 'string' && STALE_CODES.has(code)
}

function errorText(failure: unknown): string {
  const message = (failure as Partial<ApiError>).message
  return message && message !== 'Algo deu errado.'
    ? message
    : 'Não foi possível concluir agora. Tente de novo em instantes.'
}

/** "mensal", "anual", "6 meses": o jeito curto de dizer a oferta na lista de "Mudar a escolha". */
function periodicity(offer: FamilyPlanOfferSummary): string {
  if (offer.pricingMode === 'subscription')
    return offer.billingIntervalMonths === 12 ? 'anual' : 'mensal'
  const n = offer.accessDurationValue
  return n ? `${n} ${offer.accessDurationUnit === 'days' ? 'dias' : 'meses'}` : 'pagamento único'
}

/**
 * A tela Planos (B9, lote 15; textos da seção 9.2 com o acerto 2 da revisão). Os dois cartões (o
 * plano pelo código e o de R$ 97) com os preços do catálogo e, para cada alvo, a cotação do funil:
 * comprar, trocar na hora (a janela do valor e o mini checkout), guardar o pedido para o fim do
 * período pago, renovar os 6 meses, voltar a assinar. A faixa do pedido guardado (mudar a escolha,
 * desistir, "Sua troca está pronta"), o "Cancelar o plano" e o perfil extra. Quem decide cada
 * número é o funil; a tela só desenha a cotação.
 */
export function PlanosClient({
  parentName,
  view,
  maxProfiles,
  enrollments,
  childNames,
  profileLimit,
}: PlanosClientProps) {
  const router = useRouter()
  const [checkout, setCheckout] = useState<PlanosCheckoutTarget | null>(null)
  const [choosing, setChoosing] = useState<{ card: Card; choices: PlanChoice[] } | null>(null)
  const [pending, setPending] = useState<PlanChoice | null>(null)
  const [retargeting, setRetargeting] = useState(false)
  const [desisting, setDesisting] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [cancelExtra, setCancelExtra] = useState<{
    subscriptionId: string
    paidUntil: string | null
  } | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  // A vaga certa do perfil extra quando a da tela já foi comprada (`EXTRA_PROFILE_SLOT_TAKEN`):
  // vale até a próxima compra começar, e a leitura nova da página traz a mesma.
  const [slotHint, setSlotHint] = useState<number | null>(null)

  const frame = (children: ReactNode) => (
    <ParentShell active="conta" parentName={parentName}>
      <Link
        href={CONTA_HREF}
        className="self-start font-bold text-sm underline-offset-4 hover:underline"
      >
        ← Conta
      </Link>
      <ParentPageTitle
        title="Planos"
        text="Você paga um plano só. Com o código de uma escola ou instituição, ele custa menos."
      />
      {children}
    </ParentShell>
  )
  if (!view || view.current.state === 'unknown')
    return frame(
      <section className="kids-carta max-w-2xl p-6">
        <p role="alert" className="m-0">
          {FAMILY_PLAN_READ_FAILED}
        </p>
      </section>,
    )

  // A leitura já foi conferida: daqui para baixo (inclusive nas funções internas) é `plans`.
  const plans: FamilyPlanOptionsView = view
  const { current, offers, openChange } = plans
  const now = new Date()
  const today = saoPauloToday(now)
  const skuOf = (card: Card) =>
    card === 'code' ? 'plano-familia-codigo' : 'comunidade-dos-criadores'
  // Lote 16: o `manual` marca o cartão pelo SKU (a cortesia é o plano pelo código; o liberado
  // pela equipe, o de R$ 97).
  const isCurrent = (card: Card) =>
    (current.state === 'active' || current.state === 'manual') && current.sku === skuOf(card)
  const quoteOf = (slug: string) => plans.targets.find((item) => item.offerSlug === slug)
  // Revisão do lote 16: nos dias de fim da cortesia (do último dia do mês liberado até vencer,
  // no relógio do `checkedAt`) a cotação libera a compra e a tela troca o recado do Atendimento
  // pelo de assinar.
  const ending = courtesyEnding(plans)

  function openCheckout(
    offer: FamilyPlanOfferSummary,
    mode: PlanChoice['quote']['mode'] | 'ready',
  ) {
    const fromSubscription =
      mode === 'ready'
        ? openChange?.oldCancel !== 'not-needed'
        : current.state === 'active' && current.billing.kind === 'subscription'
    setCheckout({
      origin: {
        kind: 'family-plan',
        offerRef: offer.slug,
        ...(mode === 'ready' && openChange ? { changeId: openChange.id } : {}),
      },
      title: 'Pagamento do plano da família',
      next:
        mode === 'now' || mode === 'ready'
          ? changeDone({ toSku: offer.productSku, offers, fromSubscription })
          : mode === 'renew-early'
            ? {
                href: PLANOS_HREF,
                label: 'Ver os planos',
                text: 'Os 6 meses novos começam quando terminam os de agora.',
              }
            : undefined,
    })
  }

  function start(choice: PlanChoice) {
    setChoosing(null)
    setMessage(null)
    if (choice.quote.mode === 'purchase') openCheckout(choice.offer, 'purchase')
    else setPending(choice)
  }

  function cardActions(card: Card): ReactNode {
    const mine = isCurrent(card)
    const cardChoices = planChoices(plans, card)
    const renewing = renewingSubscriptionId(current)
    const cancelButton =
      mine && renewing ? (
        <button
          type="button"
          className="min-h-11 font-bold text-destructive text-sm underline-offset-4 hover:underline"
          onClick={() => setCanceling(true)}
        >
          Cancelar o plano
        </button>
      ) : null
    const endingNote =
      ending && mine && current.state === 'manual' && current.courtesy ? (
        <p className="m-0 text-sm">
          {courtesyEndingText(current.courtesy.accessUntil, planosClock(plans))}
        </p>
      ) : null
    const withEndingNote = (node: ReactNode) =>
      endingNote ? (
        <div className="flex flex-col gap-2">
          {endingNote}
          {node}
        </div>
      ) : (
        node
      )
    // Com um pedido aberto, a faixa no alto é o único caminho (o funil recusaria outro pedido).
    if (openChange) return cancelButton
    if (current.state === 'manual' && !ending)
      return mine ? (
        <p className="m-0 text-sm">
          {current.courtesy ? COURTESY_PLAN_MESSAGE : MANUAL_PLAN_MESSAGE}
        </p>
      ) : null
    if (card === 'code' && plans.eligibility.codePlan !== 'yes' && !mine)
      return (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">
            Para famílias de escolas e instituições parceiras, com o código delas.
          </p>
          <CodeButton linkStyle />
        </div>
      )
    if (mine && current.state === 'active') {
      const others = cardChoices.filter((choice) => choice.offer.slug !== current.offerSlug)
      const periodicityButton = others.length ? (
        <button
          type="button"
          className={SECONDARY_ACTION}
          onClick={() => setChoosing({ card, choices: others })}
        >
          Mudar a periodicidade
        </button>
      ) : null
      const own = offerBySlug(offers, current.offerSlug)
      const ownQuote = quoteOf(current.offerSlug)
      if (current.billing.kind === 'subscription') {
        if (renewing)
          return (
            <div className="flex flex-wrap items-center gap-3">
              {periodicityButton}
              {cancelButton}
            </div>
          )
        const back =
          own && ownQuote && ownQuote.mode !== 'not-allowed' ? (
            <button
              type="button"
              className={PRIMARY_ACTION}
              onClick={() =>
                start({ key: 'back', label: 'Voltar a assinar', offer: own, quote: ownQuote })
              }
            >
              Voltar a assinar
            </button>
          ) : (
            <p className="m-0 text-sm">
              {ownQuote?.reason === 'not-eligible'
                ? CODE_NOT_ELIGIBLE
                : ownQuote
                  ? notAllowedMessage(ownQuote, now, current)
                  : null}
            </p>
          )
        return (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-sm">
              Seu plano vale até {day(current.paidUntil, now)}. Não há próxima cobrança.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {back}
              {periodicityButton}
            </div>
          </div>
        )
      }
      // Pago adiantado: os 6 meses (renovar antes) ou a anual no Pix (o lembrete de sempre).
      const prepaidLink = (
        <button
          type="button"
          className="min-h-11 self-start font-bold text-sm underline-offset-4 hover:underline"
          onClick={() => setCanceling(true)}
        >
          Cancelar o plano
        </button>
      )
      if (card === 'code') {
        const renew =
          own && ownQuote?.mode === 'renew-early' ? (
            <button
              type="button"
              className={PRIMARY_ACTION}
              onClick={() =>
                start({
                  key: 'renew',
                  label: 'Renovar por mais 6 meses',
                  offer: own,
                  quote: ownQuote,
                })
              }
            >
              Renovar por mais 6 meses
            </button>
          ) : null
        const note =
          ownQuote?.mode === 'renew-early'
            ? null
            : ownQuote?.reason === 'not-yet' && ownQuote.availableOn
              ? `Vale até ${day(current.paidUntil, now)}. A renovação abre em ${day(ownQuote.availableOn, now)}.`
              : ownQuote?.reason === 'not-eligible'
                ? `Vale até ${day(current.paidUntil, now)}. ${CODE_NOT_ELIGIBLE}`
                : `Vale até ${day(current.paidUntil, now)}. Não renova sozinho.`
        return (
          <div className="flex flex-col gap-2">
            {note ? <p className="m-0 text-sm">{note}</p> : null}
            <div className="flex flex-wrap items-center gap-3">
              {renew}
              {periodicityButton}
            </div>
            {prepaidLink}
          </div>
        )
      }
      return (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">
            Vale até {day(current.paidUntil, now)}. Perto do fim, mandamos o lembrete para renovar.
          </p>
          {periodicityButton}
          {prepaidLink}
        </div>
      )
    }
    if (cardChoices.length)
      return withEndingNote(
        <button
          type="button"
          className={PRIMARY_ACTION}
          onClick={() => setChoosing({ card, choices: cardChoices })}
        >
          {current.state === 'none' || ending ? 'Assinar este plano' : 'Passar para este plano'}
        </button>,
      )
    // Nada a fazer agora: a frase do primeiro motivo que a tela sabe explicar.
    const slugs =
      card === 'code'
        ? [offers.codeMonthly?.slug, offers.codeSixMonths?.slug]
        : [offers.communityMonthly?.slug, offers.communityAnnual?.slug]
    for (const slug of slugs) {
      const quote = slug ? quoteOf(slug) : undefined
      const text = quote ? notAllowedMessage(quote, now, current) : null
      if (text) return withEndingNote(<p className="m-0 text-sm">{text}</p>)
    }
    return endingNote
  }

  const codeOffer = offers.codeMonthly ?? offers.codeSixMonths
  const communityOffer = offers.communityMonthly ?? offers.communityAnnual
  const banner = openChange ? openChangeBanner(openChange, offers, today, now) : null
  const toOffer = openChange ? offerBySlug(offers, openChange.toOfferSlug) : null
  const ready =
    openChange?.mode === 'scheduled' &&
    (openChange.status === 'paying' ||
      (openChange.status === 'scheduled' &&
        openChange.availableOn !== null &&
        openChange.availableOn <= today))
  const planMax =
    current.state === 'active' && current.sku === 'plano-familia-codigo'
      ? maxProfiles.code
      : maxProfiles.community
  const extraBlocked = extraProfileBlocked(plans.extraProfiles.reason)
  const nextSlot = slotHint ?? plans.extraProfiles.nextSlot

  /** A recusa do mini checkout: a vaga tomada fecha a janela e oferece a certa; a tela velha relê. */
  function onCheckoutRefused(error: ApiError) {
    if (error.code === 'EXTRA_PROFILE_SLOT_TAKEN') {
      const next = error.details?.nextSlot
      setSlotHint(
        typeof next === 'number' &&
          Number.isInteger(next) &&
          next >= 1 &&
          next <= plans.extraProfiles.max
          ? next
          : null,
      )
      setCheckout(null)
      setMessage({ ok: false, text: errorText(error) })
      router.refresh()
      return
    }
    if (isStale(error)) router.refresh()
  }
  const footer = planosFooter(plans, planMax)

  return frame(
    <>
      {banner && openChange ? (
        <section
          aria-label="Pedido de troca"
          className="kids-carta flex flex-col gap-3 border-2 border-(--band-amarelo) p-5"
        >
          <p className="m-0">
            <strong>{banner.lead}</strong> {banner.text}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {openChange.mode === 'now' && toOffer ? (
              <button
                type="button"
                className={PRIMARY_ACTION}
                onClick={() => openCheckout(toOffer, 'now')}
              >
                Ver o pagamento
              </button>
            ) : null}
            {ready && toOffer ? (
              <button
                type="button"
                className={PRIMARY_ACTION}
                onClick={() => openCheckout(toOffer, 'ready')}
              >
                Assinar agora
              </button>
            ) : null}
            {openChange.status === 'scheduled' && !ready ? (
              <button
                type="button"
                className={SECONDARY_ACTION}
                onClick={() => setRetargeting(true)}
              >
                Mudar a escolha
              </button>
            ) : null}
            {openChange.status === 'scheduled' ? (
              <button type="button" className={SECONDARY_ACTION} onClick={() => setDesisting(true)}>
                Desistir da troca
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
      {message ? (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={cn(
            'm-0 rounded-2xl px-4 py-3 text-sm',
            message.ok ? 'bg-(--band-menta)' : 'bg-destructive/10 text-destructive',
          )}
        >
          {message.text}
        </p>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        {codeOffer ? (
          <PlanCard
            title="Plano pelo código"
            chips={isCurrent('code') ? ['O seu plano'] : []}
            price={offers.codeMonthly ? priceLine(offers.codeMonthly) : priceLine(codeOffer)}
            items={codePlanItems({
              maxProfiles: maxProfiles.code,
              enrollments,
              sixMonths: offers.codeMonthly ? offers.codeSixMonths : null,
            })}
            actions={cardActions('code')}
          />
        ) : null}
        {communityOffer ? (
          <PlanCard
            title={
              offers.communityMonthly
                ? `Plano de ${money(offers.communityMonthly.priceCents)}`
                : 'Plano completo'
            }
            chips={
              isCurrent('community') ? ['O mais completo', 'O seu plano'] : ['O mais completo']
            }
            price={priceLine(communityOffer)}
            items={[
              ...(maxProfiles.community
                ? [
                    `Até ${maxProfiles.community} ${maxProfiles.community === 1 ? 'filho' : 'filhos'}`,
                  ]
                : []),
              ...communityPlanItems(offers.communityMonthly ? offers.communityAnnual : null),
            ]}
            actions={cardActions('community')}
          />
        ) : null}
      </div>

      <ParentSection title="Mais crianças" id="planos-perfil-extra">
        <div className="kids-carta flex flex-col gap-3 p-6 text-sm">
          {footer.map((line) => (
            <p key={line} className="m-0">
              {line}
            </p>
          ))}
          {plans.extraProfiles.canBuy && nextSlot !== null && offers.extraProfile ? (
            <button
              type="button"
              className={`${PRIMARY_ACTION} self-start`}
              onClick={() => {
                setSlotHint(null)
                setMessage(null)
                setCheckout({
                  origin: { kind: 'extra-profile', slot: nextSlot },
                  title: 'Incluir mais uma criança',
                  next: EXTRA_PROFILE_DONE,
                })
              }}
            >
              Incluir mais uma criança
            </button>
          ) : extraBlocked ? (
            <p className="m-0">
              {plans.extraProfiles.reason === 'limit' ? (
                <Link href={PARENT_SUPPORT_HREF} className="font-bold underline">
                  {extraBlocked}
                </Link>
              ) : (
                extraBlocked
              )}
            </p>
          ) : null}
          {plans.extraProfiles.subscriptions.length ? (
            <div className="flex flex-col gap-2 border-(--linha-carta) border-t pt-3">
              <h3 className="m-0 font-extrabold text-base">Seus perfis extras</h3>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {plans.extraProfiles.subscriptions.map((item) => (
                  <li
                    key={item.subscriptionId}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>{extraProfileLine(item, offers.extraProfile, now)}</span>
                    {item.renewing ? (
                      <button
                        type="button"
                        className="min-h-11 font-bold text-destructive text-sm underline-offset-4 hover:underline"
                        onClick={() => setCancelExtra(item)}
                      >
                        Cancelar este perfil extra
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </ParentSection>

      {choosing ? (
        <Dialog open onClose={() => setChoosing(null)} title="Como você quer pagar?">
          <div className="flex flex-col gap-2.5">
            {choosing.choices.map((choice) => (
              <button
                key={choice.key}
                type="button"
                className="flex flex-col items-start gap-0.5 rounded-2xl border-2 border-(--borda-carta) px-4 py-3 text-left hover:border-primary"
                onClick={() => start(choice)}
              >
                <strong>{choice.label}</strong>
                <span className="text-muted-foreground text-sm">{priceLine(choice.offer)}</span>
              </button>
            ))}
          </div>
        </Dialog>
      ) : null}

      {pending ? (
        <ChangeWindow
          texts={changeWindowTexts({
            quote: pending.quote,
            target: pending.offer,
            current,
            offers,
            now,
          })}
          onClose={() => setPending(null)}
          onConfirm={async () => {
            if (pending.quote.mode === 'scheduled') {
              await apiSend('/api/parents/planos/troca', 'POST', {
                op: 'schedule',
                toOfferSlug: pending.offer.slug,
              })
              setPending(null)
              router.refresh()
              return
            }
            const choice = pending
            setPending(null)
            openCheckout(choice.offer, choice.quote.mode)
          }}
        />
      ) : null}

      {retargeting && openChange ? (
        <RetargetDialog
          view={plans}
          onClose={() => setRetargeting(false)}
          onChoose={async (slug) => {
            await apiSend('/api/parents/planos/troca', 'POST', {
              op: 'retarget',
              changeId: openChange.id,
              toOfferSlug: slug,
            })
            setRetargeting(false)
            router.refresh()
          }}
        />
      ) : null}

      {desisting && openChange ? (
        <ConfirmWindow
          title="Desistir da troca?"
          text={desistText(openChange, current, now)}
          confirm="Desistir"
          onClose={() => setDesisting(false)}
          onConfirm={async () => {
            await apiSend('/api/parents/planos/troca', 'POST', {
              op: 'cancel',
              changeId: openChange.id,
            })
            setDesisting(false)
            router.refresh()
          }}
        />
      ) : null}

      {canceling ? (
        <CancelPlanDialog
          view={plans}
          childNames={childNames}
          onClose={() => setCanceling(false)}
          onDone={(result) => {
            setCanceling(false)
            setMessage(result)
            router.refresh()
          }}
        />
      ) : null}

      {cancelExtra ? (
        <ConfirmWindow
          title="Cancelar este perfil extra?"
          text={cancelExtraText(cancelExtra.paidUntil, profileLimit, now)}
          confirm="Cancelar este perfil extra"
          cancel="Manter o perfil extra"
          destructive
          onClose={() => setCancelExtra(null)}
          onConfirm={async () => {
            try {
              await apiSend(
                `/api/payments/my/subscriptions/${encodeURIComponent(cancelExtra.subscriptionId)}`,
                'DELETE',
              )
              setMessage({
                ok: true,
                text: 'Perfil extra cancelado. Ele vale até o fim do mês pago.',
              })
            } catch (failure) {
              if ((failure as Partial<ApiError>).code !== 'SUBSCRIPTION_CANCELLATION_PENDING')
                throw failure
              setMessage({
                ok: true,
                text: 'Pedido de cancelamento recebido. Estamos aguardando a confirmação da operadora.',
              })
            }
            setCancelExtra(null)
            router.refresh()
          }}
        />
      ) : null}

      <PlanosCheckout
        target={checkout}
        onClose={() => setCheckout(null)}
        onRefused={onCheckoutRefused}
      />
    </>,
  )
}

function PlanCard({
  title,
  chips,
  price,
  items,
  actions,
}: {
  title: string
  chips: string[]
  price: string
  items: string[]
  actions: ReactNode
}) {
  return (
    <section aria-label={title} className="kids-carta flex flex-col gap-3 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="sz-display m-0 text-[1.5rem] leading-tight">{title}</h2>
        <span className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span
              key={chip}
              className="rounded-full bg-(--band-menta) px-2.5 py-0.5 font-extrabold text-xs"
            >
              {chip}
            </span>
          ))}
        </span>
      </div>
      <p className="m-0 font-extrabold text-lg">{price}</p>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <Check
              className="mt-0.5 size-4 shrink-0 text-(--success-foreground)"
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
      {actions ? <div className="mt-auto flex flex-col gap-2 pt-2">{actions}</div> : null}
    </section>
  )
}

/** A janela do valor da troca (9.2): o que acontece e o botão que diz o que faz. */
function ChangeWindow({
  texts,
  onClose,
  onConfirm,
}: {
  texts: ChangeWindowTexts
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function confirm() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch (failure) {
      setError(errorText(failure))
      setBusy(false)
      if (isStale(failure)) router.refresh()
    }
  }
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={texts.title}
      footer={
        <div className={DIALOG_ACTIONS}>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Voltar
          </Button>
          <Button onClick={() => void confirm()} disabled={busy}>
            {texts.confirm}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        {texts.paragraphs.map((paragraph) => (
          <p key={`${paragraph.lead ?? ''}${paragraph.text}`} className="m-0">
            {paragraph.lead ? <strong>{paragraph.lead}</strong> : null} {paragraph.text}
          </p>
        ))}
        {error ? (
          <p role="alert" className="m-0 text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

/** Uma confirmação simples (desistir da troca, cancelar um perfil extra). */
function ConfirmWindow({
  title,
  text,
  confirm,
  cancel = 'Voltar',
  destructive = false,
  onClose,
  onConfirm,
}: {
  title: string
  text: string
  confirm: string
  cancel?: string
  destructive?: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch (failure) {
      setError(errorText(failure))
      setBusy(false)
      if (isStale(failure)) router.refresh()
    }
  }
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={title}
      footer={
        <div className={DIALOG_ACTIONS}>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {cancel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={() => void run()}
            disabled={busy}
          >
            {confirm}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="m-0">{text}</p>
        {error ? (
          <p role="alert" className="m-0 text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}

/** "Mudar a escolha": os outros alvos que também viram pedido guardado. */
function RetargetDialog({
  view,
  onClose,
  onChoose,
}: {
  view: FamilyPlanOptionsView
  onClose: () => void
  onChoose: (slug: string) => Promise<void>
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const change = view.openChange
  const seen = new Set<string>([change?.toOfferSlug ?? ''])
  const options: { slug: string; label: string; price: string }[] = []
  for (const card of ['code', 'community'] as const)
    for (const choice of planChoices(view, card)) {
      if (choice.quote.mode !== 'scheduled' || seen.has(choice.offer.slug)) continue
      seen.add(choice.offer.slug)
      const name = planLabel(choice.offer.productSku, view.offers)
      options.push({
        slug: choice.offer.slug,
        label: `${name.charAt(0).toUpperCase()}${name.slice(1)}, ${periodicity(choice.offer)}`,
        price: priceLine(choice.offer),
      })
    }
  async function choose(slug: string) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onChoose(slug)
    } catch (failure) {
      setError(errorText(failure))
      setBusy(false)
      if (isStale(failure)) router.refresh()
    }
  }
  return (
    <Dialog open onClose={busy ? () => {} : onClose} title="Mudar a escolha">
      <div className="flex flex-col gap-2.5 text-sm">
        {options.length === 0 ? (
          <p className="m-0">Não há outro plano para guardar agora.</p>
        ) : (
          <>
            <p className="m-0">
              A troca continua no mesmo dia
              {change?.availableOn ? `, ${day(change.availableOn)}` : ''}.
            </p>
            {options.map((option) => (
              <button
                key={option.slug}
                type="button"
                disabled={busy}
                className="flex flex-col items-start gap-0.5 rounded-2xl border-2 border-(--borda-carta) px-4 py-3 text-left hover:border-primary disabled:opacity-50"
                onClick={() => void choose(option.slug)}
              >
                <strong>{option.label}</strong>
                <span className="text-muted-foreground">{option.price}</span>
              </button>
            ))}
          </>
        )}
        {error ? (
          <p role="alert" className="m-0 text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
