import { ActivityLibrarySlugSchema } from '@sistemazero/core/activity-library'
import type {
  FamilyAccountLibraryQuoteView,
  FamilyAccountSubscribeOrderRequest,
  FamilyAccountSubscribeOrderView,
  FamilyAccountSubscribeQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { type FamilyPackagePlan, isFamilyPackagePlan } from '@sistemazero/core/family-commerce'
import { formatCents } from '@sistemazero/member-shell/lib/format'
import { isValidCpf, onlyDigits } from '@sistemazero/ui/credit-card'
import { phoneDigits } from '@sistemazero/ui/phone'

/**
 * Regras puras da assinatura pela conta (`/conta/assinar`): ler a condição e o pedido da URL,
 * conferir o pagador antes do envio, o crédito do curso escolhido, o aceite por componente e a
 * fase do pedido que a tela mostra. O servidor confere tudo de novo: aqui é só para a família
 * saber o que falta antes de enviar.
 */

type Quote = FamilyAccountSubscribeQuoteView
type Order = FamilyAccountSubscribeOrderView
export type CourseCreditOption = Quote['courseCredits'][number]
/** O que o aceite e a garantia precisam de cada parte: vale para o pacote e para a biblioteca. */
type TermsComponent = Pick<Quote['components'][number], 'componentId' | 'terms' | 'guaranteeDays'>
export type CheckoutTerms = { components: readonly TermsComponent[] }
/** A biblioteca avulsa é UMA parte: o mesmo aceite e a mesma garantia do pacote. */
export const libraryTerms = (quote: FamilyAccountLibraryQuoteView): CheckoutTerms => ({
  components: [quote.component],
})

/**
 * A biblioteca escolhida na vitrine (`/conta/biblioteca?biblioteca=&slug=&plano=`): só navegação.
 * O funil confere de novo que ela está à venda naquela condição e que a família ainda não a tem.
 */
export function readLibraryPurchase(params: {
  biblioteca?: unknown
  slug?: unknown
  plano?: unknown
}): { libraryId: string; slug: string; plano: FamilyPackagePlan } | null {
  const { biblioteca, slug, plano } = params
  if (typeof biblioteca !== 'string' || !UUID.test(biblioteca)) return null
  const parsedSlug = ActivityLibrarySlugSchema.safeParse(slug)
  if (!parsedSlug.success || typeof plano !== 'string' || !isFamilyPackagePlan(plano)) return null
  return { libraryId: biblioteca.toLowerCase(), slug: parsedSlug.data, plano }
}

/** A condição vinda da porta (`?plano=`); sem ou desconhecida, começa no mensal. */
export function readSubscribePlan(raw: unknown): FamilyPackagePlan {
  const value = Array.isArray(raw) ? raw[0] : raw
  return isFamilyPackagePlan(value) ? value : 'mensal'
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O pedido em acompanhamento (`?pedido=`): não é credencial, o servidor confere a conta. */
export function readOrderId(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && UUID.test(value) ? value.toLowerCase() : null
}

export const money = (cents: number) => formatCents(cents).replace(/ /g, ' ')

// ── Pagador ─────────────────────────────────────────────────────────────────

export interface PayerForm {
  name: string
  cpf: string
  phone: string
  birth: string
  zipcode: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
}

export type PayerField = keyof PayerForm

export const EMPTY_PAYER: PayerForm = {
  name: '',
  cpf: '',
  phone: '',
  birth: '',
  zipcode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
}

export const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const

/** Data civil válida, no passado (o dia de hoje não vale) e depois de 1900. */
function isPastDate(value: string, now: Date): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1) return false
  if (date.getUTCDate() !== day || year < 1900) return false
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return date.getTime() < today
}

/** O que falta ou está errado nos dados de quem paga (frase por campo). */
export function payerIssues(form: PayerForm, now: Date): Partial<Record<PayerField, string>> {
  const issues: Partial<Record<PayerField, string>> = {}
  if (form.name.trim().length < 3) issues.name = 'Escreva o nome completo de quem paga.'
  if (!isValidCpf(form.cpf)) issues.cpf = 'Confira o CPF.'
  const phone = phoneDigits(form.phone)
  if (phone.length < 10 || phone.length > 11) issues.phone = 'Escreva o telefone com o DDD.'
  if (!isPastDate(form.birth, now)) issues.birth = 'Confira a data de nascimento.'
  if (onlyDigits(form.zipcode, 8).length !== 8) issues.zipcode = 'O CEP tem 8 números.'
  if (!form.street.trim()) issues.street = 'Escreva a rua.'
  if (!form.number.trim()) issues.number = 'Escreva o número (ou "s/n").'
  if (!form.neighborhood.trim()) issues.neighborhood = 'Escreva o bairro.'
  if (!form.city.trim()) issues.city = 'Escreva a cidade.'
  if (!(UFS as readonly string[]).includes(form.state)) issues.state = 'Escolha o estado.'
  return issues
}

/** O pagador no formato do pedido (o e-mail é o da conta e entra no servidor). */
export function toPayer(form: PayerForm): FamilyAccountSubscribeOrderRequest['payer'] {
  const complement = form.complement.trim()
  return {
    name: form.name.trim().replace(/\s+/g, ' '),
    document: onlyDigits(form.cpf, 11),
    phone: phoneDigits(form.phone),
    birth: form.birth,
    address: {
      street: form.street.trim(),
      number: form.number.trim(),
      neighborhood: form.neighborhood.trim(),
      zipcode: onlyDigits(form.zipcode, 8),
      city: form.city.trim(),
      state: form.state,
      ...(complement ? { complement } : {}),
    },
  }
}

/** Máscara do CEP: "00000-000". */
export function maskZipcode(value: string): string {
  const digits = onlyDigits(value, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}

// ── Cotação ─────────────────────────────────────────────────────────────────

/** O crédito pode ser escolhido: o funil não recusou e há valor para abater. */
export function isUsableCredit(option: CourseCreditOption): boolean {
  return option.refusal === null && (option.creditCents ?? 0) > 0
}

/** A primeira cobrança com o crédito escolhido (nunca abaixo de zero). */
export function firstChargeCents(quote: Quote, credit: CourseCreditOption | null): number {
  const applied = credit && isUsableCredit(credit) ? (credit.creditCents ?? 0) : 0
  return Math.max(0, quote.totalCents - applied)
}

/** O aceite de cada componente, com a versão e o hash dos termos mostrados. */
export function acceptancesOf(
  quote: CheckoutTerms,
): FamilyAccountSubscribeOrderRequest['acceptances'] {
  return quote.components.map((component) => ({
    componentId: component.componentId,
    termsVersion: component.terms.version,
    termsSha256: component.terms.sha256,
  }))
}

/** Os documentos de termos a ler, sem repetir o mesmo documento. */
export function termsDocuments(quote: CheckoutTerms): { url: string; version: string }[] {
  const seen = new Map<string, { url: string; version: string }>()
  for (const { terms } of quote.components)
    if (!seen.has(terms.sha256))
      seen.set(terms.sha256, { url: terms.documentUrl, version: terms.version })
  return [...seen.values()]
}

const DAY = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

export function dayText(iso: string): string {
  return DAY.format(new Date(iso))
}

const MOMENT = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/** Dia e hora de Brasília ("4 de dezembro às 15:30"): o prazo do Pix é de horas. */
export function momentText(iso: string): string {
  const parts = MOMENT.formatToParts(new Date(iso))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('day')} de ${get('month')} às ${get('hour')}:${get('minute')}`
}

/** A linha de cada componente no resumo: o nome do Catalog, o valor e quando renova. */
export function componentLines(quote: Quote) {
  return quote.components.map((component) => {
    const name =
      component.kind === 'extra' && component.quantity > 1
        ? `${component.description} (${component.quantity})`
        : component.description
    const notes: string[] = []
    if (component.renewal)
      notes.push(
        `Novo período de ${dayText(component.renewal.startsAt)} a ${dayText(component.renewal.endsAt)}.`,
      )
    if (component.endsWithBase)
      notes.push('Termina junto com o pacote, pelo valor dos dias que faltam.')
    else if (component.recurring)
      notes.push('Renova todo mês. Dá para pausar a renovação quando quiser.')
    return {
      componentId: component.componentId,
      name,
      netCents: component.netCents,
      discountCents: component.discountCents,
      notes,
    }
  })
}

/** A garantia da compra, quando todos os componentes têm a mesma (a cotação diz os dias). */
export function guaranteeText(quote: CheckoutTerms): string | null {
  const days = new Set(quote.components.map((component) => component.guaranteeDays))
  if (days.size !== 1) return null
  const [value] = [...days]
  return value && value > 0 ? `${value} dias para desistir da compra.` : null
}

/** A cotação venceu (com folga para a ida ao servidor): é preciso cotar de novo. */
export function quoteExpired(quote: { expiresAt: string }, now: Date): boolean {
  return Date.parse(quote.expiresAt) - 15_000 <= now.getTime()
}

// ── Pedido ──────────────────────────────────────────────────────────────────

export type OrderPhase =
  | 'pix'
  | 'processing'
  | 'activating'
  | 'done'
  | 'review'
  | 'failed'
  | 'closed'

/** O Pix a pagar, quando a cobrança única aberta tem um. */
export function openPix(order: Order) {
  return (
    order.charges.find(
      (charge) => charge.kind === 'one_time' && charge.state === 'dispatched' && charge.pix,
    )?.pix ?? null
  )
}

/**
 * A fase que a tela mostra. A equipe conferindo vence tudo (nunca pede outro pagamento); depois
 * o fim (entregue, encerrado), a recusa, o Pix a pagar e o andamento.
 */
export function orderPhase(order: Order): OrderPhase {
  if (order.inReview || order.state === 'needs_review') return 'review'
  if (order.state === 'fulfilled') return 'done'
  if (order.state === 'expired' || order.state === 'canceled') return 'closed'
  if (order.state === 'paid_pending_fulfillment') return 'activating'
  if (order.charges.some((charge) => charge.state === 'failed')) return 'failed'
  if (openPix(order)) return 'pix'
  return 'processing'
}

/** A tela continua consultando enquanto o pedido anda sozinho. */
export function keepsPolling(phase: OrderPhase): boolean {
  return phase === 'pix' || phase === 'processing' || phase === 'activating'
}

const PHASE_COPY: Record<OrderPhase, { title: string; text: string }> = {
  pix: {
    title: 'Falta pagar o Pix',
    text: 'Pague com o QR Code ou com o código copia e cola. Assim que o pagamento chegar, esta tela avisa.',
  },
  processing: {
    title: 'Pagamento em andamento',
    text: 'Estamos esperando a confirmação do pagamento. Pode deixar esta tela aberta.',
  },
  activating: {
    title: 'Pagamento confirmado',
    text: 'Estamos liberando a assinatura na conta da família. Pode deixar esta tela aberta.',
  },
  done: {
    title: 'Assinatura liberada',
    text: 'Tudo certo. A assinatura da família já está valendo.',
  },
  review: {
    title: 'A equipe está conferindo o seu pedido',
    text: 'Não pague de novo. Se precisarmos de alguma coisa, avisamos por e-mail.',
  },
  failed: {
    title: 'O pagamento não foi aprovado',
    text: 'Confira em Compras o que aconteceu com este pedido antes de tentar de novo.',
  },
  closed: {
    title: 'Este pedido foi encerrado',
    text: 'Ele não está mais aberto para pagamento. Você pode fazer um pedido novo.',
  },
}

/**
 * O que o pedido compra: o pacote (`/conta/assinar`), uma biblioteca avulsa (`/conta/biblioteca`)
 * ou o ingresso de uma oficina (`/conta/oficina`).
 */
export type OrderKind = 'subscription' | 'library' | 'workshop' | 'workshop-group' | 'extra'

/** A criança extra depois de assinar (Mesa da família, lote 6: Compras › Crianças extras). */
const EXTRA_PHASE_COPY: Partial<Record<OrderPhase, { title: string; text: string }>> = {
  activating: {
    title: 'Pagamento confirmado',
    text: 'Estamos incluindo a criança extra na assinatura da família. Pode deixar esta tela aberta.',
  },
  done: {
    title: 'Criança extra incluída',
    text: 'Tudo certo. Já dá para cadastrar a criança em Minha família.',
  },
}

const WORKSHOP_PHASE_COPY: Partial<Record<OrderPhase, { title: string; text: string }>> = {
  activating: {
    title: 'Pagamento confirmado',
    text: 'Estamos confirmando a vaga da criança na oficina. Pode deixar esta tela aberta.',
  },
  done: {
    title: 'Vaga confirmada',
    text: 'Tudo certo. Os encontros aparecem em Minha família, na aba Oficinas.',
  },
  review: {
    title: 'A equipe está conferindo a sua vaga',
    text: 'Não pague de novo. Se a turma tiver lotado enquanto o pagamento chegava, a equipe oferece outra turma ou devolve o valor.',
  },
}

const LIBRARY_PHASE_COPY: Partial<Record<OrderPhase, { title: string; text: string }>> = {
  activating: {
    title: 'Pagamento confirmado',
    text: 'Estamos liberando a biblioteca na conta da família. Pode deixar esta tela aberta.',
  },
  done: {
    title: 'Biblioteca liberada',
    text: 'Tudo certo. A biblioteca da família já está valendo.',
  },
}

const WORKSHOP_GROUP_PHASE_COPY: Partial<Record<OrderPhase, { title: string; text: string }>> = {
  activating: {
    title: 'Pagamento confirmado',
    text: 'Estamos confirmando a turma do seu grupo. Pode deixar esta tela aberta.',
  },
  done: {
    title: 'Turma confirmada',
    text: 'Agora convide as famílias: os lugares e os links ficam em Minha família, na aba Oficinas.',
  },
  review: {
    title: 'A equipe está conferindo a sua turma',
    text: 'Não pague de novo. Se a turma tiver sido ocupada enquanto o pagamento chegava, a equipe oferece outra turma ou devolve o valor.',
  },
}

export function phaseCopy(kind: OrderKind, phase: OrderPhase): { title: string; text: string } {
  const own =
    kind === 'library'
      ? LIBRARY_PHASE_COPY[phase]
      : kind === 'workshop'
        ? WORKSHOP_PHASE_COPY[phase]
        : kind === 'workshop-group'
          ? WORKSHOP_GROUP_PHASE_COPY[phase]
          : kind === 'extra'
            ? EXTRA_PHASE_COPY[phase]
            : undefined
  return own ?? PHASE_COPY[phase]
}

/** A turma escolhida na vitrine das oficinas (`/conta/oficina?turma=`): só navegação. */
export function readCohortId(raw: unknown): string | null {
  return readOrderId(raw)
}

// ── Erros ───────────────────────────────────────────────────────────────────

/** A frase da recusa: a do servidor quando veio, senão uma pelo código. */
export function subscribeErrorMessage(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : ''
  if (code === 'SESSION_CHANGED')
    return 'Você trocou de conta em outra aba. Recarregue a página para continuar.'
  if (code === 'IMPERSONATION_FORBIDDEN' || code === 'OWN_ACCOUNT_REQUIRED')
    return 'A assinatura é feita na conta do próprio adulto.'
  if (code === 'INVALID_INPUT') return 'Confira os dados e tente de novo.'
  if (
    message &&
    [
      'FAMILY_ORDER_CONFLICT',
      'NOT_ALLOWED',
      'ORDER_NOT_FOUND',
      'RATE_LIMITED',
      'SERVICE_UNAVAILABLE',
    ].includes(code)
  )
    return message
  return 'Não foi possível seguir agora. Tente de novo em alguns minutos.'
}

/** Recusa sem certeza de resultado: repetir com a mesma chave e o mesmo corpo. */
export function isUncertainFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return true
  const status = 'status' in error ? Number(error.status) : Number.NaN
  return !Number.isFinite(status) || status >= 500 || status === 429
}
