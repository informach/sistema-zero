'use client'

import {
  isLiveDeliveryMode,
  LIVE_DELIVERY_MODE_LABELS,
  type LiveCatalogView,
  type LiveCohortOffer,
} from '@sistemazero/core/live'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { PARENT_LIVE_ENROLLMENTS } from '@sistemazero/member-shell/lib/live/parent-endpoints'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useState } from 'react'
import { occurrenceText } from '@/components/familia/account/subscribe/workshop-purchase-client'
import { ingressoDeOficinaHref, turmaInteiraHref } from '@/lib/familia-routes'
import { money } from '@/lib/family-subscribe'

/**
 * A regra da turma vendida com mínimo (técnica 08, seção 11), junto da data e do preço: quantas
 * crianças, até quando e o que acontece se não completar. `null` = a turma não depende de formação.
 */
export function formationText(
  offer: Pick<LiveCohortOffer, 'formation' | 'timeZone'>,
): string | null {
  const formation = offer.formation
  if (!formation) return null
  if (formation.state === 'confirmed') return 'Turma confirmada.'
  const at = new Date(formation.decisionAt)
  const day = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: offer.timeZone,
  }).format(at)
  const hour = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: offer.timeZone,
  }).format(at)
  return `A turma acontece com pelo menos ${formation.minimumPaidSeats} crianças. Se não completar até ${day}, às ${hour}, ela é cancelada e o valor volta inteiro para quem pagou.`
}

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; offers: LiveCohortOffer[]; nextCursor: string | null }

const merge = (a: LiveCohortOffer[], b: LiveCohortOffer[]) => [
  ...new Map([...a, ...b].map((item) => [item.cohortId, item])).values(),
]

/**
 * As turmas abertas À VENDA (proposta Família, Etapa 4): cada uma com os encontros, o preço por
 * encontro e "Comprar o ingresso", que leva a `/conta/oficina`. A vaga só é reservada lá, depois
 * de escolher a criança. Turma cheia aparece sem o botão (as reservas em andamento podem liberar).
 * Só na sessão regular própria do adulto (quem pode comprar).
 */
export function WorkshopOffers() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [reload, setReload] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: "Tentar de novo" relê a vitrine.
  useEffect(() => {
    const controller = new AbortController()
    setState({ kind: 'loading' })
    liveRequest<LiveCatalogView>(PARENT_LIVE_ENROLLMENTS, undefined, 'GET', controller.signal)
      .then((view) =>
        setState({ kind: 'ready', offers: view.offers ?? [], nextCursor: view.nextCursor ?? null }),
      )
      .catch((cause) => {
        if (!controller.signal.aborted)
          setState({
            kind: 'error',
            message:
              cause instanceof Error ? cause.message : 'Não conseguimos buscar as turmas agora.',
          })
      })
    return () => controller.abort()
  }, [reload])

  async function loadMore() {
    if (state.kind !== 'ready' || !state.nextCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const view = await liveRequest<LiveCatalogView>(
        `${PARENT_LIVE_ENROLLMENTS}?cursor=${state.nextCursor}`,
      )
      setState({
        kind: 'ready',
        offers: merge(state.offers, view.offers ?? []),
        nextCursor: view.nextCursor ?? null,
      })
    } catch (cause) {
      setState({
        kind: 'error',
        message: cause instanceof Error ? cause.message : 'Não conseguimos buscar as turmas agora.',
      })
    } finally {
      setLoadingMore(false)
    }
  }

  if (state.kind === 'loading') return null
  if (state.kind === 'error')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        <p role="alert">{state.message}</p>
        <Button variant="outline" onClick={() => setReload((value) => value + 1)}>
          Tentar de novo
        </Button>
      </section>
    )
  if (!state.offers.length && !state.nextCursor) return null
  return (
    <section aria-labelledby="oficinas-a-venda" className="flex flex-col gap-4">
      <h2 id="oficinas-a-venda" className="sz-h3">
        Turmas abertas
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {state.offers.map((offer) => (
          <article key={offer.cohortId} className="sz-card flex flex-col gap-3 p-6">
            <div className="flex flex-col gap-1">
              {offer.courseTitle ? (
                <span className="text-muted-foreground text-sm">{offer.courseTitle}</span>
              ) : null}
              <h3 className="font-bold text-lg">{offer.title}</h3>
              {isLiveDeliveryMode(offer.deliveryMode) ? (
                <span className="text-sm">{LIVE_DELIVERY_MODE_LABELS[offer.deliveryMode]}</span>
              ) : null}
            </div>
            <ul className="flex flex-col gap-1 text-sm">
              {offer.occurrences.map((occurrence) => (
                <li key={occurrence.startsAt}>
                  {occurrenceText(occurrence.startsAt, occurrence.endsAt, offer.timeZone)}
                </li>
              ))}
            </ul>
            <p className="font-bold">
              {money(offer.occurrencePriceCents)} por encontro ·{' '}
              {money(offer.occurrencePriceCents * offer.occurrences.length)} no total
            </p>
            {formationText(offer) ? (
              <p className="text-muted-foreground text-sm">{formationText(offer)}</p>
            ) : null}
            {offer.full ? (
              <p className="text-muted-foreground text-sm">
                Turma completa agora. Se uma vaga reservada não for paga, ela volta para cá.
              </p>
            ) : (
              <div className="flex flex-wrap gap-3">
                <Link
                  className="sz-btn"
                  href={ingressoDeOficinaHref(offer.cohortId, offer.ageBand)}
                >
                  Comprar o ingresso
                </Link>
                {offer.groupOccurrencePriceCents && offer.empty ? (
                  <Link className="sz-btn sz-btn-outline" href={turmaInteiraHref(offer.cohortId)}>
                    Turma inteira para até {offer.capacity} crianças:{' '}
                    {money(offer.groupOccurrencePriceCents)} por encontro
                  </Link>
                ) : null}
              </div>
            )}
          </article>
        ))}
      </div>
      {state.nextCursor ? (
        <Button
          variant="outline"
          className="self-start"
          disabled={loadingMore}
          onClick={() => void loadMore()}
        >
          {loadingMore ? 'Carregando…' : 'Ver mais turmas'}
        </Button>
      ) : null}
    </section>
  )
}
