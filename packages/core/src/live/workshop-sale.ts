import { addCalendarDays } from './policy'
import {
  type LiveCohortFormation,
  liveFormationDecisionAt,
  liveFormationMinimumIssue,
  liveFormationState,
} from './workshop-formation'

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
  /**
   * Turma inteira (exclusiva, `group-booking.ts`): o preço de cada encontro para o grupo todo.
   * Ausente = a turma não é vendida inteira.
   */
  groupOccurrencePriceCents?: number | null
  /**
   * Mínimo de crianças pagas para a turma acontecer (`workshop-formation.ts`). Ausente = a turma
   * não depende de formação e fica confirmada desde o início.
   */
  minimumPaidSeats?: number | null
}

export const LIVE_TICKET_PRICE_MIN_CENTS = 100
export const LIVE_TICKET_PRICE_MAX_CENTS = 1_000_000
export const LIVE_TICKET_CONTINUATION_DAYS = 30
export const LIVE_TICKET_EXPORT_DAYS = 90
/** Mudou o texto do ingresso? Suba a versão. (v2, 07/12/2026: a frase do mínimo da turma.) */
export const LIVE_TICKET_TERMS_VERSION = 'oficina-ingresso-2026-12-v2'

export function liveCohortSaleIssue(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return 'Informe o preço de cada encontro.'
  const sale = value as Record<string, unknown>
  if (
    Object.keys(sale).some(
      (key) =>
        key !== 'occurrencePriceCents' &&
        key !== 'groupOccurrencePriceCents' &&
        key !== 'minimumPaidSeats',
    )
  )
    return 'Informe só o preço de cada encontro e o mínimo da turma.'
  const inRange = (price: unknown) =>
    typeof price === 'number' &&
    Number.isInteger(price) &&
    price >= LIVE_TICKET_PRICE_MIN_CENTS &&
    price <= LIVE_TICKET_PRICE_MAX_CENTS
  if (!inRange(sale.occurrencePriceCents))
    return 'O preço de cada encontro vai de R$ 1,00 a R$ 10.000,00.'
  const group = sale.groupOccurrencePriceCents
  if (group !== undefined && group !== null && !inRange(group))
    return 'O preço da turma inteira por encontro vai de R$ 1,00 a R$ 10.000,00.'
  return liveFormationMinimumIssue(sale.minimumPaidSeats)
}

/** A venda como fica guardada na turma: só os campos conhecidos, sem os opcionais vazios. */
export function liveCohortSaleOf(sale: LiveCohortSale): LiveCohortSale {
  return {
    occurrencePriceCents: sale.occurrencePriceCents,
    ...(sale.groupOccurrencePriceCents
      ? { groupOccurrencePriceCents: sale.groupOccurrencePriceCents }
      : {}),
    ...(sale.minimumPaidSeats ? { minimumPaidSeats: sale.minimumPaidSeats } : {}),
  }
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
  /** A turma vendida com mínimo: a frase da formação, no fuso da turma. */
  formation?: { minimumPaidSeats: number; decisionAt: string; timeZone: string } | null
}): string {
  return [
    `Ingresso da oficina ao vivo "${input.title}": ${input.occurrences} encontro(s), ${brl(input.occurrencePriceCents)} cada.`,
    'O ingresso é para uma criança da sua família, escolhida na compra, e dá a vaga dela nos encontros desta turma.',
    ...(input.formation ? [liveFormationTermsSentence(input.formation)] : []),
    `Inclui o conteúdo e as ferramentas usados na oficina, sem assinatura: salvar, editar, testar e jogar o que começou até ${LIVE_TICKET_CONTINUATION_DAYS} dias depois do último encontro, e consultar e exportar até ${LIVE_TICKET_EXPORT_DAYS} dias.`,
    'A vaga fica reservada por um tempo durante o pagamento. Se o pagamento chegar depois disso e a turma estiver completa, a equipe oferece outra turma ou devolve o valor.',
    'Assinar o pacote Sistema Zero não inclui vagas em oficinas.',
    `Versão ${LIVE_TICKET_TERMS_VERSION}.`,
  ].join('\n')
}

/**
 * A frase da turma vendida com mínimo (técnica 08, seção 11): quantas crianças, até quando e a
 * devolução. A data e a hora saem no fuso da turma.
 */
export function liveFormationTermsSentence(input: {
  minimumPaidSeats: number
  decisionAt: string
  timeZone: string
}): string {
  const at = new Date(input.decisionAt)
  const day = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: input.timeZone,
  }).format(at)
  const hour = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: input.timeZone,
  }).format(at)
  return `A turma acontece com pelo menos ${input.minimumPaidSeats} crianças com o ingresso pago. Se não completar até ${day}, às ${hour}, ela é cancelada e o valor volta inteiro para quem pagou.`
}

/**
 * O aviso da vaga para a família (técnica 08, seção 11): a turma com mínimo que ainda está formando
 * (o mínimo, o prazo e a devolução) ou que foi cancelada por não formar. Confirmada ou sem mínimo,
 * nada.
 */
export function liveFormationNotice(input: {
  minimumPaidSeats?: number | null
  formation?: LiveCohortFormation | null
  firstStartsAt: string | null
  timeZone: string
}): string | null {
  if (!input.minimumPaidSeats) return null
  const state = liveFormationState({
    minimumPaidSeats: input.minimumPaidSeats,
    formation: input.formation,
  })
  if (state === 'canceled')
    return 'Esta turma foi cancelada por não juntar o mínimo de crianças. O valor volta inteiro para quem pagou.'
  if (state !== 'forming' || !input.firstStartsAt) return null
  return `A turma ainda está se formando. ${liveFormationTermsSentence({
    minimumPaidSeats: input.minimumPaidSeats,
    decisionAt: liveFormationDecisionAt(input.firstStartsAt),
    timeZone: input.timeZone,
  })}`
}

/** Mudou o texto da turma exclusiva? Suba a versão. (v2, 07/12/2026: a troca excepcional.) */
export const LIVE_GROUP_TERMS_VERSION = 'oficina-turma-exclusiva-2026-12-v2'

/** O texto da compra da turma inteira (o hash vai no pedido). Só o que a plataforma entrega. */
export function liveGroupTermsText(input: {
  title: string
  occurrences: number
  capacity: number
  groupOccurrencePriceCents: number
}): string {
  return [
    `Turma exclusiva da oficina ao vivo "${input.title}": ${input.occurrences} encontro(s), ${brl(input.groupOccurrencePriceCents)} cada, para até ${input.capacity} criança(s).`,
    'A turma inteira fica para o seu grupo e sai da venda avulsa. Você convida as famílias por um link de uso único, válido até o primeiro encontro.',
    'Cada família entra com a própria conta e escolhe a própria criança. Você não vê os dados delas e não passa a ser responsável por elas.',
    'Antes do primeiro encontro, você pode liberar um lugar e convidar outra família. Depois que os encontros começam, a criança de cada lugar não muda, salvo uma troca excepcional feita pela equipe do Sistema Zero, com o motivo registrado: nesse caso, você pode convidar outra família até o encontro seguinte.',
    'Retirar um convidado não gera devolução do valor da turma.',
    `Inclui o conteúdo e as ferramentas usados na oficina, sem assinatura: salvar, editar, testar e jogar o que começou até ${LIVE_TICKET_CONTINUATION_DAYS} dias depois do último encontro, e consultar e exportar até ${LIVE_TICKET_EXPORT_DAYS} dias.`,
    `Versão ${LIVE_GROUP_TERMS_VERSION}.`,
  ].join('\n')
}
