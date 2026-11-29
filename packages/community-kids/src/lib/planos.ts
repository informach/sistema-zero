import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import {
  courtesyPlanEnding,
  type FamilyPlanCurrent,
  type FamilyPlanOfferSummary,
  type FamilyPlanOptionsView,
  type PlanChangeView,
  type PlanTargetQuote,
  type PlanTargetReason,
  planTargetQuote,
} from '@sistemazero/core/family-plan'
import {
  COURTESY_GRACE_DAYS,
  COURTESY_PAYERS_PER_SLOT,
  courtesyLastDay,
  courtesyMonthOf,
  INSTITUTION_GRADE_LABELS,
  type InstitutionEnrollmentView,
  type InstitutionKind,
  institutionPhrase,
} from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { longDayText, money } from '@sistemazero/member-shell/components/commerce/commerce-copy'
import { FAMILY_PLAN_READ_FAILED } from '@sistemazero/member-shell/lib/family-plans'

/**
 * Os textos e as réguas da Conta (B8) e da tela Planos (B9) no Kids (29/11/2026, Famílias e
 * Escolas, lote 15; textos da seção 9 do contrato `docs/familias-e-escolas/contratos/lote-15-planos.md`,
 * com o acerto 2 da revisão). Puro: as páginas e os testes leem daqui.
 * ⚠️ Preço nenhum é escrito à mão: tudo sai das ofertas do `plan-options` (o catálogo) e da cotação
 * do funil. "R$ 97" é o preço da mensal da Comunidade; sem ela, "o plano completo". Datas por
 * extenso ("3 de outubro"). Sem artigo nem pronome para a criança; `institutionPhrase` para a
 * instituição; sem travessão. Só o responsável vê estas telas (a criança nunca vê preço nem oferta).
 */

export { FAMILY_PLAN_READ_FAILED }

export const PLANOS_HREF = '/pais/conta/planos'
export const CONTA_HREF = '/pais/conta'

/** Um trecho com começo em negrito ("**Troca guardada.** Em 3 de outubro…"). */
export interface LeadText {
  lead?: string
  text: string
}

type ActivePlan = Extract<FamilyPlanCurrent, { state: 'active' }>
type Offers = FamilyPlanOptionsView['offers']

/** Quantas crianças a oferta do catálogo cobre (`content.maxProfiles`); sem ela, `null`. */
export function offerMaxProfiles(offer: CommerceCatalogOffer | null | undefined): number | null {
  const max = offer?.content?.maxProfiles
  return typeof max === 'number' && max > 0 ? max : null
}

/** O dia de hoje em São Paulo (`AAAA-MM-DD`), para comparar com `availableOn`. */
export const saoPauloToday = (now: Date = new Date()): string => saoPauloDayKey(now)

/** "3 de outubro" (com o ano quando não é o de hoje). */
export const day = (value: string, now?: Date) => longDayText(value, now)

/** O resumo de uma oferta do grupo pelo slug (ou `null`). */
export function offerBySlug(offers: Offers, slug: string): FamilyPlanOfferSummary | null {
  for (const offer of Object.values(offers)) if (offer?.slug === slug) return offer
  return null
}

/** "por mês", "por ano"; avulsa: "por 6 meses". */
export function periodText(offer: FamilyPlanOfferSummary): string {
  if (offer.pricingMode === 'subscription') {
    const months = offer.billingIntervalMonths
    return months === 1 ? 'por mês' : months === 12 ? 'por ano' : `a cada ${months} meses`
  }
  const n = offer.accessDurationValue
  if (!n) return ''
  if (offer.accessDurationUnit === 'months')
    return n === 12 ? 'por ano' : `por ${n} ${n === 1 ? 'mês' : 'meses'}`
  return `por ${n} ${n === 1 ? 'dia' : 'dias'}`
}

/** "R$ 69,90 por mês" de uma oferta. */
export const priceLine = (offer: FamilyPlanOfferSummary) =>
  `${money(offer.priceCents)} ${periodText(offer)}`.trim()

/** O nome curto do plano nas frases: "plano pelo código" ou "plano de R$ 97" ("plano completo"). */
export function planLabel(sku: string, offers: Offers): string {
  if (sku === 'plano-familia-codigo') return 'plano pelo código'
  return offers.communityMonthly
    ? `plano de ${money(offers.communityMonthly.priceCents)}`
    : 'plano completo'
}

/** "da Clínica Girassol" ou, com mais de uma, "da Clínica Girassol e do Colégio Araucária". */
export function institutionsPhrase(institutions: readonly { name: string }[]): string | null {
  const parts = institutions.map((item) => institutionPhrase(item.name, 'de'))
  if (parts.length === 0) return null
  if (parts.length === 1) return parts[0] ?? null
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
}

/** Os nomes juntos: "Theo e Lia", "Theo, Lia e Bia". */
export function joinNames(names: readonly string[]): string | null {
  const clean = names.map((name) => name.trim()).filter(Boolean)
  if (clean.length === 0) return null
  if (clean.length === 1) return clean[0] ?? null
  return `${clean.slice(0, -1).join(', ')} e ${clean[clean.length - 1]}`
}

/** O plano é pago adiantado (os 6 meses, a anual no Pix)? */
export const isPrepaid = (current: ActivePlan) => current.billing.kind === 'one-time'

/** A assinatura do plano que ainda renova (o "Cancelar o plano" e o "Trocar o cartão"). */
export function renewingSubscriptionId(current: FamilyPlanCurrent): string | null {
  return current.state === 'active' &&
    current.billing.kind === 'subscription' &&
    current.billing.renewing
    ? current.billing.subscriptionId
    : null
}

/** O plano ainda está nos dias da garantia (pela data da compra avulsa)? */
export function withinGuarantee(current: ActivePlan, offers: Offers, now: Date): number | null {
  if (current.billing.kind !== 'one-time' || !current.billing.purchasedAt) return null
  const days = offerBySlug(offers, current.offerSlug)?.guaranteeDays
  if (!days || days <= 0) return null
  const bought = Date.parse(current.billing.purchasedAt)
  return Number.isFinite(bought) && now.getTime() - bought < days * 86_400_000 ? days : null
}

// ── A cortesia da instituição (lote 16) ─────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 10.5: o `manual` com
// `courtesy` é o plano de cortesia da instituição (ninguém pagou). A troca é pelo Atendimento.

/**
 * O último dia do mês liberado da cortesia (`AAAA-MM-DD`), a partir do fim do acesso
 * (`courtesy.accessUntil` = 00:00 de São Paulo do dia 1º do mês seguinte, mais a folga): a tela
 * mostra o último dia do mês, nunca o da folga (3.5). Fora do formato, `null`.
 */
export function courtesyLastDayFrom(accessUntil: string): string | null {
  const at = Date.parse(accessUntil)
  if (!Number.isFinite(at)) return null
  // Um instante antes do fim, menos os dias de folga: cai no último dia do mês liberado.
  const lastMoment = new Date(at - 1 - COURTESY_GRACE_DAYS * 86_400_000)
  return courtesyLastDay(courtesyMonthOf(lastMoment))
}

/**
 * "Você paga hoje" com a cortesia (título e linha). `ending`: a cortesia está nos dias de fim sem
 * renovar (`courtesyPlanEnding`), e a linha diz quando termina e que dá para assinar.
 */
export function courtesyPayingToday(
  accessUntil: string,
  now?: Date,
  ending = false,
): {
  title: string
  line: string
} {
  const title = 'Plano de cortesia da instituição.'
  if (ending) return { title, line: courtesyEndingText(accessUntil, now) }
  const last = courtesyLastDayFrom(accessUntil)
  const until = last ? ` O acesso vale até ${day(last, now)} e` : ' O acesso'
  return {
    title,
    line: `Sem cobrança.${until} é renovado todo mês enquanto a instituição tiver ${COURTESY_PAYERS_PER_SLOT} famílias pagantes pelo código.`,
  }
}

/** O plano de cortesia não troca pela tela (regra adotada 54): o recado dos cartões. */
export const COURTESY_PLAN_MESSAGE =
  'O seu plano é uma cortesia da instituição. Para trocar de plano, fale com o Atendimento.'

/** O relógio da leitura (`checkedAt`), o mesmo das cotações do funil; fora do formato, agora. */
export function planosClock(view: Pick<FamilyPlanOptionsView, 'checkedAt'>): Date {
  const at = Date.parse(view.checkedAt)
  return Number.isFinite(at) ? new Date(at) : new Date()
}

/**
 * A cortesia está terminando sem renovar (revisão do lote 16): do último dia do mês liberado até
 * vencer (00:00 do dia 3), a régua do core cota como sem plano e a tela vende. Antes do último dia
 * (ou com a cortesia renovada), `false`: a troca segue pelo Atendimento. No relógio do `checkedAt`.
 */
export function courtesyEnding(
  view: Pick<FamilyPlanOptionsView, 'current' | 'checkedAt'>,
): boolean {
  return courtesyPlanEnding(view.current, planosClock(view))
}

/** O recado dos dias de fim da cortesia, no lugar de `COURTESY_PLAN_MESSAGE`. */
export function courtesyEndingText(accessUntil: string, now?: Date): string {
  const last = courtesyLastDayFrom(accessUntil)
  return last
    ? `A cortesia da instituição termina em ${day(last, now)}. Para continuar, assine um plano.`
    : 'A cortesia da instituição está terminando. Para continuar, assine um plano.'
}

// ── B8: "Você paga hoje" ────────────────────────────────────────────────────────────────────

export interface PayingTodayView {
  /** O preço do plano (em negrito) ou a frase principal. */
  title: string
  lines: string[]
  /** Uma linha por perfil extra (pela assinatura de cada um). */
  extras: { id: string; text: string }[]
  /** A faixa da troca guardada (ou pronta), com o começo em negrito. */
  change: LeadText | null
}

/** O preço do código pela inscrição: "Com o código da Clínica Girassol, o plano … custa …". */
function codeHint(view: FamilyPlanOptionsView, what: string): string | null {
  const code = view.offers.codeMonthly
  const where = institutionsPhrase(view.eligibility.institutions)
  if (view.eligibility.codePlan !== 'yes' || !code || !where) return null
  return `Com o código ${where}, ${what} custa ${priceLine(code)}.`
}

/** A faixa da troca guardada: "Em 3 de outubro, mandamos o link…" ou "Sua troca está pronta". */
export function openChangeBanner(
  change: PlanChangeView,
  offers: Offers,
  today: string,
  now?: Date,
): LeadText {
  const label = planLabel(change.toSku, offers)
  if (change.mode === 'now')
    return {
      lead: 'Troca em andamento.',
      text: `O pagamento do ${label} ainda está sendo conferido.`,
    }
  if (change.status === 'paying' || (change.availableOn !== null && change.availableOn <= today))
    return { lead: 'Sua troca está pronta.', text: `Assine o ${label} para continuar.` }
  return {
    lead: 'Troca guardada.',
    text: `Em ${day(change.availableOn ?? today, now)}, mandamos o link para assinar o ${label}.`,
  }
}

/** O bloco "Você paga hoje" da Conta (9.1). */
export function payingToday(
  view: FamilyPlanOptionsView,
  context: { maxProfiles: { code: number | null; community: number | null }; now?: Date },
): PayingTodayView {
  const { current, offers } = view
  const now = context.now ?? new Date()
  const extraPrice = offers.extraProfile ? priceLine(offers.extraProfile) : null
  const extras = view.extraProfiles.subscriptions.map((item) => ({
    id: item.subscriptionId,
    text:
      !item.renewing && item.paidUntil
        ? `Mais 1 perfil extra, que termina em ${day(item.paidUntil, now)}.`
        : extraPrice
          ? `Mais 1 perfil extra, ${extraPrice}.`
          : 'Mais 1 perfil extra.',
  }))
  const change = view.openChange
    ? openChangeBanner(view.openChange, offers, saoPauloToday(now), now)
    : null
  const base = { extras, change }
  if (current.state === 'unknown') return { title: FAMILY_PLAN_READ_FAILED, lines: [], ...base }
  if (current.state === 'manual' && current.courtesy) {
    // Os dias de fim seguem o relógio da leitura, como as cotações (o `now` de quem chama vence).
    const clock = context.now ?? planosClock(view)
    const ending = courtesyPlanEnding(current, clock)
    const courtesy = courtesyPayingToday(current.courtesy.accessUntil, clock, ending)
    return { title: courtesy.title, lines: [courtesy.line], ...base }
  }
  if (current.state === 'manual')
    return { title: 'O plano da família foi liberado pela nossa equipe.', lines: [], ...base }
  if (current.state === 'none') {
    const hint = codeHint(view, 'o plano da família')
    return { title: 'Você não paga nenhum plano agora.', lines: hint ? [hint] : [], ...base }
  }
  const offer = offerBySlug(offers, current.offerSlug)
  const code = current.sku === 'plano-familia-codigo'
  const max = code ? context.maxProfiles.code : context.maxProfiles.community
  const forKids = max ? `, para até ${max} ${max === 1 ? 'filho' : 'filhos'}` : ''
  const community = offers.communityMonthly ? money(offers.communityMonthly.priceCents) : null
  const until = day(current.paidUntil, now)

  if (current.billing.kind === 'one-time') {
    const price = offer ? `${priceLine(offer)}, pago no Pix` : 'Pago no Pix'
    return {
      title: price,
      lines: code
        ? [`Vale até ${until}. Não renova sozinho.`]
        : [`Vale até ${until}. Perto do fim, mandamos o lembrete para renovar.`],
      ...base,
    }
  }

  const billing = current.billing
  const interval =
    billing.intervalMonths === 1
      ? 'por mês'
      : billing.intervalMonths === 12
        ? 'por ano'
        : `a cada ${billing.intervalMonths} meses`
  const title = `${money(billing.amountCents)} ${interval}`
  const lines: string[] = []
  if (code) {
    const where = institutionsPhrase(view.eligibility.institutions)
    lines.push(
      `É o plano pelo código${where ? ` ${where}` : ''}${forKids}. O ${community ? `plano de ${community}` : 'plano completo'} acrescenta o Arquipélago, o ranking geral e o Mural e o Clube dos Criadores.`,
    )
  } else if (billing.intervalMonths === 1) {
    lines.push(`É o ${community ? `plano de ${community}` : 'plano completo'}${forKids}.`)
    const hint = codeHint(view, 'o plano pelo código')
    if (hint) lines.push(hint)
  }
  if (billing.overdue) lines.push('O pagamento do seu plano está em aberto.')
  else if (billing.renewing)
    lines.push(
      `No cartão final ${billing.card.last4}. Próxima cobrança em ${day(billing.nextChargeOn ?? current.paidUntil, now)}.`,
    )
  else lines.push(`Seu plano vale até ${until}. Não há próxima cobrança.`)
  return { title, lines, ...base }
}

// ── B8: "De onde vem o acesso de cada filho" ─────────────────────────────────────────────────

/** A linha de uma inscrição confirmada: "Colégio Araucária, contraturno, 6º ano". */
export function enrollmentLine(enrollment: InstitutionEnrollmentView): string {
  const name = enrollment.institutionName
  if (enrollment.institutionKind === 'escola')
    return enrollment.grade
      ? `${name}, contraturno, ${INSTITUTION_GRADE_LABELS[enrollment.grade]}`
      : `${name}, contraturno`
  return enrollment.institutionKind === 'clinica' ? `${name}, atendimento` : `${name}, projeto`
}

/** A segunda linha do cartão de cada filho: por onde a criança entra hoje. */
export function childAccessLine(
  view: FamilyPlanOptionsView,
  childEnrollments: readonly InstitutionEnrollmentView[],
): string | null {
  const { current, offers } = view
  if (current.state === 'unknown') return null
  if (current.state === 'none') return 'Sem o plano da família agora.'
  if (current.state === 'manual')
    return current.courtesy ? 'Entra pelo plano de cortesia.' : 'Entra pelo plano da família.'
  if (current.sku !== 'plano-familia-codigo') {
    const community = offers.communityMonthly ? money(offers.communityMonthly.priceCents) : null
    return community ? `Entra pelo seu plano de ${community}.` : 'Entra pelo seu plano completo.'
  }
  // Regra adotada 38: a instituição da inscrição da criança (a que dá o preço, se houver mais de
  // uma); sem inscrição, a primeira da elegibilidade (a confirmada mais antiga).
  const eligible = new Set(view.eligibility.institutions.map((item) => item.name))
  const confirmed = childEnrollments.filter((item) => item.status === 'confirmada')
  const own = confirmed.find((item) => eligible.has(item.institutionName)) ?? confirmed[0]
  const name = own?.institutionName ?? view.eligibility.institutions[0]?.name
  return name
    ? `Entra pelo seu plano, com o código ${institutionPhrase(name, 'de')}.`
    : 'Entra pelo seu plano pelo código.'
}

/** "O plano cobre 3 crianças, e a sua família tem 4 perfis…" (só acima do teto). */
export function coverageNote(maxProfiles: number | null, profilesCount: number): string | null {
  if (maxProfiles === null || profilesCount <= maxProfiles) return null
  return `O plano cobre ${maxProfiles} ${maxProfiles === 1 ? 'criança' : 'crianças'}, e a sua família tem ${profilesCount} perfis. Nada foi apagado. Para criar outro perfil, inclua um perfil extra.`
}

/** Perfil extra pago sem o plano da família (cada um só soma com um plano ativo). */
export function extraWithoutPlanNote(view: FamilyPlanOptionsView): string | null {
  const n = view.extraProfiles.active
  if (view.current.state !== 'none' || n === 0) return null
  return `Você tem ${n} ${n === 1 ? 'perfil extra' : 'perfis extras'} sem o plano da família. Cada perfil extra só soma uma criança com um plano ativo. Para não pagar mais, cancele em Minhas compras.`
}

/** "Se algo mudar" (9.1). */
export function ifSomethingChanges(
  view: FamilyPlanOptionsView,
  childNames: readonly string[],
  now?: Date,
): LeadText[] {
  const items: LeadText[] = []
  const { current } = view
  const names = joinNames(childNames)
  if (current.state === 'active')
    items.push({
      lead: 'Se você cancelar o plano,',
      text: `as ferramentas livres ficam até o fim do período pago, em ${day(current.paidUntil, now)}. Tudo o que ${names ?? 'seus filhos'} ${childNames.length === 1 ? 'criou' : 'criaram'} continua guardado.`,
    })
  if (current.state === 'active' && current.sku === 'plano-familia-codigo')
    items.push({
      lead: 'Se a família deixar de ter vínculo com uma escola ou instituição,',
      text: 'você não consegue assinar de novo nem renovar pelo preço do código. Nada é cancelado sem você pedir.',
    })
  if (view.extraProfiles.active > 0)
    items.push({
      lead: 'Se um perfil extra terminar,',
      text: 'nenhum perfil é apagado. Só fica bloqueado criar outro perfil acima do que o plano cobre.',
    })
  items.push({ lead: 'Em qualquer mudança,', text: 'o que eles criaram continua com eles.' })
  return items
}

// ── B9: a tela Planos ───────────────────────────────────────────────────────────────────────

/** O plano liberado à mão pela equipe não troca pela tela (regra adotada 35). */
export const MANUAL_PLAN_MESSAGE =
  'O seu plano foi liberado pela nossa equipe. Para trocar, fale com o Atendimento.'

/**
 * A frase de um alvo que não pode (9.3, `PLAN_CHANGE_NOT_ALLOWED`); `null` = não mostra nada. Com o
 * plano atual (`current`), o `manual-plan` da cortesia diz que o plano é da instituição (lote 16).
 */
export function notAllowedMessage(
  quote: PlanTargetQuote,
  now?: Date,
  current?: FamilyPlanCurrent,
): string | null {
  switch (quote.reason) {
    case 'manual-plan':
      return current?.state === 'manual' && current.courtesy
        ? COURTESY_PLAN_MESSAGE
        : MANUAL_PLAN_MESSAGE
    case 'not-yet':
      return quote.availableOn ? `A renovação abre em ${day(quote.availableOn, now)}.` : null
    case 'renew-elsewhere':
      return 'Perto do fim, mandamos o lembrete para renovar o anual.'
    case 'busy':
      return 'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.'
    case 'period-unknown':
    case 'unknown':
      return 'Não conseguimos conferir o período pago agora. Tente de novo mais tarde.'
    default:
      // `same-plan`, `not-eligible` e `eligibility-unknown`: o cartão já diz o que precisa.
      return null
  }
}

/** A frase extra por motivo, na janela do pedido guardado (9.2). */
export function reasonNote(reason: PlanTargetReason | null): string | null {
  if (reason === 'downgrade')
    return 'Quem passa para um plano menor troca no fim do período pago, e o plano de hoje vale até lá.'
  if (reason === 'credit-exceeds')
    return 'O que você já pagou é mais do que a primeira cobrança do plano novo, por isso a troca fica para o fim do período pago.'
  if (reason === 'renewal-close')
    return 'A próxima cobrança do seu plano é muito perto de hoje, por isso a troca fica para esse dia.'
  return null
}

export interface ChangeWindowTexts {
  title: string
  paragraphs: LeadText[]
  /** O botão de confirmar diz o que faz (acerto 2: nunca só "Confirmar"). */
  confirm: string
}

/**
 * A janela do valor da troca (9.2, com o acerto 2 da revisão no pedido guardado). `now`: o valor de
 * hoje e a recorrente; `scheduled`: o que acontece com a assinatura de hoje, até quando o plano
 * vale, o link, o fim do acesso sem assinar e que desistir não religa nada; `renew-early`: os 6
 * meses novos começam no fim dos de agora.
 */
export function changeWindowTexts(input: {
  quote: PlanTargetQuote
  target: FamilyPlanOfferSummary
  current: FamilyPlanCurrent
  offers: Offers
  now?: Date
}): ChangeWindowTexts {
  const { quote, target, current, offers, now } = input
  const label = planLabel(target.productSku, offers)
  const recurring = `${money(target.priceCents)} ${periodText(target)}`
  if (quote.mode === 'now') {
    const today = money(quote.firstChargeCents ?? target.priceCents)
    const from = day(quote.recurringFrom ?? '', now)
    const card = {
      text: 'Você digita o cartão de novo. Por segurança, o Sistema Zero não guarda o número.',
    }
    if (quote.reason === 'reactivate')
      return {
        title: `Voltar a assinar o ${label}`,
        paragraphs: [
          {
            lead: `Hoje você paga ${today},`,
            text: `descontados os dias que ainda faltam do período já pago. A partir de ${from}, ${recurring}.`,
          },
          card,
        ],
        confirm: 'Continuar para o pagamento',
      }
    return {
      title: `Se você passar para o ${label}`,
      paragraphs: [
        {
          lead: `Hoje você paga ${today},`,
          text: `que é o preço do plano novo menos o que ainda falta do mês que você já pagou. A partir de ${from}, ${recurring}.`,
        },
        card,
        { text: 'A assinatura de hoje é cancelada assim que o pagamento novo for confirmado.' },
      ],
      confirm: 'Continuar para o pagamento',
    }
  }
  if (quote.mode === 'renew-early') {
    const starts = quote.startsOn ? day(quote.startsOn, now) : null
    return {
      title: 'Renovar por mais 6 meses',
      paragraphs: [
        {
          text: `${money(target.priceCents)}, no Pix.${starts ? ` O período novo começa em ${starts}, quando termina o de agora.` : ''} Nenhum dia pago se perde.`,
        },
      ],
      confirm: 'Continuar para o pagamento',
    }
  }
  // Pedido guardado.
  const on = day(quote.availableOn ?? '', now)
  const renewing = renewingSubscriptionId(current) !== null
  const extra = reasonNote(quote.reason)
  const after = {
    lead: `Se você não assinar, o acesso termina em ${on}.`,
    text: 'Se desistir do pedido depois, a assinatura de antes não volta: você assina de novo quando quiser.',
  }
  if (quote.reason === 'overdue')
    return {
      title: `Se você passar para o ${label}`,
      paragraphs: [
        {
          text: `O pagamento do seu plano está em aberto. Ao guardar o pedido, a assinatura de hoje é encerrada, e o link para assinar o ${label} aparece aqui em seguida.`,
        },
        {
          text: 'Se desistir do pedido depois, a assinatura de antes não volta: você assina de novo quando quiser.',
        },
      ],
      confirm: 'Guardar o pedido e parar a renovação',
    }
  if (current.state === 'active' && isPrepaid(current)) {
    const days = offerBySlug(offers, current.offerSlug)?.guaranteeDays
    return {
      title: `Se você passar para o ${label}`,
      paragraphs: [
        {
          text: `Seu plano foi pago até ${on}${days ? `, sem devolução depois dos ${days} dias` : ''}. A troca acontece nesse dia: mandamos por e-mail o link para assinar o ${label}, e ele também aparece aqui.`,
        },
        ...(extra ? [{ text: extra }] : []),
        // Pago adiantado não tem assinatura para religar: só o fim do acesso sem assinar.
        { lead: after.lead, text: 'Desistir do pedido não muda o plano pago.' },
      ],
      confirm: 'Guardar o pedido',
    }
  }
  return {
    title: `Se você passar para o ${label}`,
    paragraphs: [
      renewing
        ? {
            lead: 'Ao guardar o pedido, a assinatura de hoje deixa de renovar agora.',
            text: `Seu plano atual vale até ${on}, e a troca acontece nesse dia.`,
          }
        : { text: `Seu plano atual vale até ${on}, e a troca acontece nesse dia.` },
      {
        text: `Em ${on}, mandamos por e-mail o link para assinar o ${label}, e ele também aparece aqui. Até lá, tudo continua como está.`,
      },
      ...(extra ? [{ text: extra }] : []),
      after,
    ],
    confirm: renewing ? 'Guardar o pedido e parar a renovação' : 'Guardar o pedido',
  }
}

/** A janela "Desistir da troca?" (9.2, acerto 2: desistir não religa a assinatura antiga). */
export function desistText(change: PlanChangeView, current: FamilyPlanCurrent, now?: Date): string {
  const until =
    current.state === 'active' ? day(current.paidUntil, now) : day(change.availableOn ?? '', now)
  return change.oldCancel === 'not-needed'
    ? `Seu plano termina em ${until}, como foi pago.`
    : `A assinatura de antes já não renova. Seu plano termina em ${until}. Depois disso, você assina de novo quando quiser.`
}

/** "o perfil extra" / "os 2 perfis extras". */
export function extraProfilesWord(n: number): string {
  return n === 1 ? 'o perfil extra' : `os ${n} perfis extras`
}

/** A janela "Cancelar o plano?" da assinatura (9.2). */
export function cancelPlanText(input: {
  current: ActivePlan
  childNames: readonly string[]
  now?: Date
}): string {
  const names = joinNames(input.childNames)
  const verb = input.childNames.length === 1 ? 'criou' : 'criaram'
  return `Você não é cobrado de novo, e o plano continua até o fim do período pago, em ${day(input.current.paidUntil, input.now)}. Depois disso, as ferramentas livres saem. Tudo o que ${names ?? 'seus filhos'} ${verb} continua guardado.`
}

/** A janela do plano pago adiantado: não há nada a cancelar (e a garantia, se ainda vale). */
export function prepaidCancelTexts(current: ActivePlan, offers: Offers, now: Date): string[] {
  const texts = [
    `Seu plano foi pago até ${day(current.paidUntil, now)} e não renova sozinho: não há nada a cancelar.`,
  ]
  const days = withinGuarantee(current, offers, now)
  if (days)
    texts.push(`Nos primeiros ${days} dias, devolvemos o valor inteiro: fale com o Atendimento.`)
  return texts
}

/** O resultado do "Cancelar o plano", numa frase só (o que deu certo e o que não deu). */
export function cancelResultMessage(result: {
  plan: 'canceled' | 'pending' | 'none' | 'failed'
  extras: { result: 'canceled' | 'pending' | 'failed' }[]
}): { ok: boolean; text: string } {
  const failed = result.plan === 'failed' || result.extras.some((item) => item.result === 'failed')
  if (failed)
    return {
      ok: false,
      text: 'Não foi possível confirmar todo o cancelamento. Confira a situação das assinaturas em Minhas compras.',
    }
  if (result.plan === 'pending' || result.extras.some((item) => item.result === 'pending'))
    return {
      ok: true,
      text: 'Pedido de cancelamento recebido. Estamos aguardando a confirmação da operadora.',
    }
  return {
    ok: true,
    text: 'Plano cancelado. Ele continua até o fim do período pago, sem cobrança nova.',
  }
}

/** Uma linha da lista "Seus perfis extras". */
export function extraProfileLine(
  item: { renewing: boolean; paidUntil: string | null },
  offer: FamilyPlanOfferSummary | null,
  now?: Date,
): string {
  const price = offer ? ` · ${priceLine(offer)}` : ''
  if (!item.paidUntil) return `Perfil extra${price}`
  return item.renewing
    ? `Perfil extra${price} · próxima cobrança em ${day(item.paidUntil, now)}`
    : `Perfil extra · termina em ${day(item.paidUntil, now)}`
}

/** A janela "Cancelar este perfil extra". */
export function cancelExtraText(
  paidUntil: string | null,
  maxProfiles: number | null,
  now?: Date,
): string {
  const until = paidUntil ? ` vale até ${day(paidUntil, now)}` : ' vale até o fim do mês pago'
  const after =
    maxProfiles !== null && maxProfiles > 1
      ? ` Depois disso, a conta passa a criar até ${maxProfiles - 1} perfis.`
      : ''
  return `Você não é cobrado de novo, e este perfil extra${until}.${after} Nenhum perfil é apagado.`
}

/** Os itens do cartão "Plano pelo código" (9.2), com o acompanhamento das inscrições. */
export function codePlanItems(input: {
  maxProfiles: number | null
  enrollments: readonly InstitutionEnrollmentView[]
  sixMonths: FamilyPlanOfferSummary | null
}): string[] {
  const items = [
    'Todos os cursos da Jornada do Criador',
    'Estúdio, Pinta, Pensa e Molda livres, para criar à vontade',
  ]
  if (input.maxProfiles)
    items.push(`Até ${input.maxProfiles} ${input.maxProfiles === 1 ? 'filho' : 'filhos'}`)
  const followUp = followUpPhrase(input.enrollments)
  if (followUp) items.push(followUp)
  items.push('Os cursos para pais e a área dos pais para você')
  if (input.sixMonths) items.push(`Ou 6 meses por ${money(input.sixMonths.priceCents)}, no Pix`)
  return items
}

const FOLLOW_UP: Record<InstitutionKind, (name: string) => string> = {
  clinica: (name) => `o acompanhamento ${institutionPhrase(name, 'de')}`,
  parceira: (name) => `o acompanhamento ${institutionPhrase(name, 'de')}`,
  escola: (name) => `o encontro do contraturno ${institutionPhrase(name, 'de')}`,
}

/** "O acompanhamento da Clínica Girassol e o encontro do contraturno do Colégio Araucária". */
export function followUpPhrase(enrollments: readonly InstitutionEnrollmentView[]): string | null {
  const seen = new Set<string>()
  const parts: string[] = []
  for (const item of enrollments) {
    if (item.status !== 'confirmada' || seen.has(item.institutionName)) continue
    seen.add(item.institutionName)
    parts.push(FOLLOW_UP[item.institutionKind](item.institutionName))
  }
  const joined = joinNames(parts)
  return joined ? joined.charAt(0).toUpperCase() + joined.slice(1) : null
}

/** Os itens do cartão "Plano de R$ 97" (9.2). */
export function communityPlanItems(annual: FamilyPlanOfferSummary | null): string[] {
  const items = [
    'Tudo do plano pelo código',
    'O Arquipélago e o ranking geral',
    'O Mural e o Clube dos Criadores, com famílias do Brasil inteiro',
    'Não depende de escola nem de instituição',
  ]
  if (annual) items.push(`Ou ${money(annual.priceCents)} por ano`)
  return items
}

/** As frases do rodapé da tela Planos (o preço do código e o perfil extra). */
export function planosFooter(view: FamilyPlanOptionsView, maxProfiles: number | null): string[] {
  const lines: string[] = []
  const code = view.offers.codeMonthly
  if (code)
    lines.push(
      `O plano pelo código custa ${money(code.priceCents)} enquanto a sua família estiver ligada a uma escola ou a uma instituição parceira.`,
    )
  const extra = view.offers.extraProfile
  if (extra && view.extraProfiles.reason !== 'no-offer')
    lines.push(
      // O número de filhos é o da oferta do catálogo; sem ele, a pergunta não cita número.
      `${maxProfiles ? `Tem mais de ${maxProfiles} filhos?` : 'Tem mais filhos?'} Cada criança a mais entra com um perfil extra, por ${priceLine(extra)}.`,
    )
  return lines
}

/**
 * O perfil extra que a família pode incluir agora (o recado do teto na Família): só com o plano
 * ativo e abaixo do limite (`canBuy` do funil), com o preço da oferta. Senão, `null`.
 */
export function extraProfileOffer(
  view: FamilyPlanOptionsView | null,
): { priceText: string } | null {
  if (!view?.offers.extraProfile || !view.extraProfiles.canBuy) return null
  return { priceText: priceLine(view.offers.extraProfile) }
}

/**
 * Dá para comprar um perfil extra agora? A mesma régua do `extraProfileOffer`: sem a leitura dos
 * planos (`null`: o módulo fora, a leitura falhou), também não.
 */
export function canBuyExtraProfileNow(view: FamilyPlanOptionsView | null): boolean {
  return extraProfileOffer(view) !== null
}

/** O recado do perfil extra quando não dá para incluir agora. */
export function extraProfileBlocked(
  reason: FamilyPlanOptionsView['extraProfiles']['reason'],
): string | null {
  if (reason === 'no-plan')
    return 'O perfil extra soma uma criança ao plano da família. Assine um plano primeiro.'
  if (reason === 'limit') return 'Para mais crianças, fale com o Atendimento.'
  if (reason === 'unknown') return FAMILY_PLAN_READ_FAILED
  return null
}

/** O "Pronto" do mini checkout da troca (9.2), com o `next` do painel. */
export function changeDone(input: { toSku: string; offers: Offers; fromSubscription: boolean }): {
  href: string
  label: string
  title: string
  text?: string
} {
  return {
    href: PLANOS_HREF,
    label: 'Ver os planos',
    title: `Pronto. Seu plano agora é o ${planLabel(input.toSku, input.offers)}.`,
    ...(input.fromSubscription ? { text: 'A assinatura de antes não renova mais.' } : {}),
  }
}

/** O "Pronto" do perfil extra (9.2). */
export const EXTRA_PROFILE_DONE = {
  href: '/pais/nova-crianca',
  label: 'Adicionar filho(a)',
  title: 'Pronto. A sua família pode ter mais uma criança.',
} as const

/** As escolhas de cada cartão: o rótulo e a oferta (a anual no Pix é a mesma oferta da anual). */
export interface PlanChoice {
  key: string
  label: string
  offer: FamilyPlanOfferSummary
  quote: PlanTargetQuote
}

/**
 * A cotação da anual da Comunidade paga no Pix. O `plan-options` traz em `targets` só a do cartão;
 * a do Pix é a mesma régua do core com `paymentMethods: ['pix']` (como o funil faz em
 * `familyPlanQuotes`), no relógio da leitura (`checkedAt`), para a tela e o funil contarem os dias
 * do mesmo jeito. Sem a anual, ou com a anual que não aceita o Pix, `null`.
 */
export function annualPixQuote(view: FamilyPlanOptionsView): PlanTargetQuote | null {
  const annual = view.offers.communityAnnual
  if (
    annual?.pricingMode !== 'subscription' ||
    annual.billingIntervalMonths !== 12 ||
    (annual.paymentMethods !== null && !annual.paymentMethods.includes('pix'))
  )
    return null
  const at = Date.parse(view.checkedAt)
  return planTargetQuote({
    now: Number.isFinite(at) ? new Date(at) : new Date(),
    current: view.current,
    target: { ...annual, paymentMethods: ['pix'] },
    codeEligibility: view.eligibility.codePlan,
  })
}

/**
 * As escolhas de um cartão ("Mensal no cartão", "6 meses no Pix"; "Mensal no cartão", "Anual no
 * cartão", "Anual no Pix"), só as que dá para fazer agora. ⚠️ "Anual no Pix" é a MESMA oferta da
 * anual, com a cotação do Pix (`annualPixQuote`): aparece quando ela vira pedido guardado (o funil
 * aceita o `schedule` da anual quando qualquer das duas cotações dá `scheduled`) ou compra comum
 * (sem plano), também quando a do cartão é a troca na hora.
 */
export function planChoices(view: FamilyPlanOptionsView, card: 'code' | 'community'): PlanChoice[] {
  const quoteOf = (offer: FamilyPlanOfferSummary | null) =>
    offer ? view.targets.find((item) => item.offerSlug === offer.slug) : undefined
  const actionable = (quote: PlanTargetQuote | undefined): quote is PlanTargetQuote =>
    quote !== undefined && quote.mode !== 'not-allowed'
  const out: PlanChoice[] = []
  const add = (key: string, label: string, offer: FamilyPlanOfferSummary | null) => {
    const quote = quoteOf(offer)
    if (offer && actionable(quote)) out.push({ key, label, offer, quote })
  }
  if (card === 'code') {
    add('code-monthly', 'Mensal no cartão', view.offers.codeMonthly)
    add('code-six', '6 meses no Pix', view.offers.codeSixMonths)
    return out
  }
  add('community-monthly', 'Mensal no cartão', view.offers.communityMonthly)
  add('community-annual', 'Anual no cartão', view.offers.communityAnnual)
  const annual = view.offers.communityAnnual
  const pix = annualPixQuote(view)
  if (annual && pix && (pix.mode === 'scheduled' || pix.mode === 'purchase'))
    out.push({ key: 'community-annual-pix', label: 'Anual no Pix', offer: annual, quote: pix })
  return out
}
