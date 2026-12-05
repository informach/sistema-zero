import { addCalendarDays } from './policy'

/**
 * Venda avulsa da oficina oficial do Sistema Zero às famílias (proposta Família, Etapa 4; proposta
 * técnica 08, seções 10 e 11). A oferta oficial mora na turma: o preço POR ENCONTRO, definido pela
 * equipe (sem tabela inventada). O ingresso cobre os encontros da turma, com o preço rateado por
 * encontro, e dá acesso local ao conteúdo e às ferramentas da oficina sem assinatura: salvar,
 * editar, testar e jogar até 30 dias depois do último encontro; consultar e exportar até 90 dias.
 * Assinar o pacote não compra vaga (decisão D06).
 */
export interface LiveCohortSale {
  /** Preço de cada encontro, em centavos. */
  occurrencePriceCents: number
}

export const LIVE_TICKET_PRICE_MIN_CENTS = 100
export const LIVE_TICKET_PRICE_MAX_CENTS = 1_000_000
export const LIVE_TICKET_CONTINUATION_DAYS = 30
export const LIVE_TICKET_EXPORT_DAYS = 90
/** Mudou o texto do ingresso? Suba a versão. */
export const LIVE_TICKET_TERMS_VERSION = 'oficina-ingresso-2026-12-v1'

export function liveCohortSaleIssue(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return 'Informe o preço de cada encontro.'
  const sale = value as Record<string, unknown>
  if (Object.keys(sale).some((key) => key !== 'occurrencePriceCents'))
    return 'Informe só o preço de cada encontro.'
  const price = sale.occurrencePriceCents
  if (
    typeof price !== 'number' ||
    !Number.isInteger(price) ||
    price < LIVE_TICKET_PRICE_MIN_CENTS ||
    price > LIVE_TICKET_PRICE_MAX_CENTS
  )
    return 'O preço de cada encontro vai de R$ 1,00 a R$ 10.000,00.'
  return null
}

export interface LiveTicketOccurrence {
  occurrenceId: string
  startsAt: string
  endsAt: string
}

export interface LiveTicketPrice {
  totalCents: number
  allocations: { occurrenceId: string; netCents: number }[]
  /** Começo dos materiais: a compra. */
  preparationStartsAt: string
  continuationEndsAt: string
  exportEndsAt: string
}

/** O ingresso de todos os encontros da turma: total, rateio e os prazos do acesso local. */
export function liveTicketPrice(
  sale: LiveCohortSale,
  occurrences: readonly LiveTicketOccurrence[],
  purchasedAt: string,
  timeZone: string,
): LiveTicketPrice {
  if (!occurrences.length) throw new RangeError('A turma não tem encontros.')
  const lastEnd = occurrences.reduce(
    (latest, item) => (Date.parse(item.endsAt) > Date.parse(latest) ? item.endsAt : latest),
    occurrences[0]!.endsAt,
  )
  return {
    totalCents: sale.occurrencePriceCents * occurrences.length,
    allocations: occurrences.map((item) => ({
      occurrenceId: item.occurrenceId,
      netCents: sale.occurrencePriceCents,
    })),
    preparationStartsAt: purchasedAt,
    continuationEndsAt: addCalendarDays(lastEnd, LIVE_TICKET_CONTINUATION_DAYS, timeZone),
    exportEndsAt: addCalendarDays(lastEnd, LIVE_TICKET_EXPORT_DAYS, timeZone),
  }
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** O texto que a família lê e aceita (o hash dele vai no pedido). Só o que a plataforma entrega. */
export function liveTicketTermsText(input: {
  title: string
  occurrences: number
  occurrencePriceCents: number
}): string {
  return [
    `Ingresso da oficina ao vivo "${input.title}": ${input.occurrences} encontro(s), ${brl(input.occurrencePriceCents)} cada.`,
    'O ingresso é para uma criança da sua família, escolhida na compra, e dá a vaga dela nos encontros desta turma.',
    `Inclui o conteúdo e as ferramentas usados na oficina, sem assinatura: salvar, editar, testar e jogar o que começou até ${LIVE_TICKET_CONTINUATION_DAYS} dias depois do último encontro, e consultar e exportar até ${LIVE_TICKET_EXPORT_DAYS} dias.`,
    'A vaga fica reservada por um tempo durante o pagamento. Se o pagamento chegar depois disso e a turma estiver completa, a equipe oferece outra turma ou devolve o valor.',
    'Assinar o pacote Sistema Zero não inclui vagas em oficinas.',
    `Versão ${LIVE_TICKET_TERMS_VERSION}.`,
  ].join('\n')
}
