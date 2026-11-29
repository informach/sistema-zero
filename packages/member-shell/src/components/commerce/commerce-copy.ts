import type { CommerceCatalogOffer, OfferPaymentMethod } from '@sistemazero/core/commerce'

/**
 * A régua do `offerAllowsPaymentMethod` do core, repetida aqui SÓ COM TIPOS: este arquivo vai ao
 * navegador, e importar um valor de `@sistemazero/core/commerce` levaria os esquemas do zod junto.
 */
const offerAllowsPaymentMethod = (
  methods: readonly OfferPaymentMethod[] | null | undefined,
  method: OfferPaymentMethod,
) => !methods || methods.includes(method)

/**
 * As frases do mini checkout e dos cartões de venda (Canvas "pais-checkout", 25/11/2026). Tudo
 * que é número vem da oferta do catálogo: preço, intervalo, garantia, prazo e perfis. Nada de
 * valor escrito à mão, nada de acesso vitalício prometido.
 */
export const money = (cents: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)

export const isRecurring = (offer: CommerceCatalogOffer) => offer.pricingMode === 'subscription'

/** "por mês", "por ano" ou "a cada N meses"; compra avulsa não tem intervalo. */
export function intervalText(offer: CommerceCatalogOffer): string {
  if (!isRecurring(offer)) return ''
  const months = offer.billingIntervalMonths
  if (months === 1) return 'por mês'
  if (months === 12) return 'por ano'
  return `a cada ${months} meses`
}

/**
 * O prazo de uma compra avulsa de prazo fixo, para nome de plano ("6 meses", "1 ano", "30 dias").
 * Sem prazo fixo (vitalícia, assinatura), `null`.
 */
export function fixedTermLabel(offer: CommerceCatalogOffer): string | null {
  if (isRecurring(offer) || offer.accessMode !== 'fixed' || !offer.accessDurationValue) return null
  const n = offer.accessDurationValue
  if (offer.accessDurationUnit === 'months')
    return n === 12 ? '1 ano' : `${n} ${n === 1 ? 'mês' : 'meses'}`
  return `${n} ${n === 1 ? 'dia' : 'dias'}`
}

/**
 * O nome do plano no resumo e nos cartões de escolha. A compra avulsa de prazo fixo que é um plano
 * (o plano pelo código de 6 meses, lote 13) vira "Plano de 6 meses", nunca "a cada null meses".
 */
export function planName(offer: CommerceCatalogOffer): string {
  if (!isRecurring(offer)) {
    const term = fixedTermLabel(offer)
    return term ? `Plano de ${term}` : 'Pagamento único'
  }
  const months = offer.billingIntervalMonths
  if (months === 1) return 'Plano mensal'
  if (months === 12) return 'Plano anual'
  return `Plano a cada ${months} meses`
}

export function planShortName(offer: CommerceCatalogOffer): string {
  if (!isRecurring(offer)) {
    const term = fixedTermLabel(offer)
    return term ? term.charAt(0).toUpperCase() + term.slice(1) : 'Pagamento único'
  }
  const months = offer.billingIntervalMonths
  if (months === 1) return 'Mensal'
  if (months === 12) return 'Anual'
  return `A cada ${months} meses`
}

/** "6 meses por R$ 399": a compra avulsa de prazo fixo ao lado do mensal (lote 13). */
export function fixedTermPriceText(offer: CommerceCatalogOffer): string | null {
  const term = fixedTermLabel(offer)
  return term ? `${term} por ${money(offer.priceCents)}` : null
}

/**
 * Quantos meses o plano cobre, para pôr o mais longo primeiro na escolha (o anual antes do mensal,
 * os 6 meses antes do mensal). Prazo em dias conta em meses de 30 dias.
 */
export function planMonths(offer: CommerceCatalogOffer): number {
  if (isRecurring(offer)) return offer.billingIntervalMonths ?? 0
  if (offer.accessMode !== 'fixed' || !offer.accessDurationValue) return 0
  return offer.accessDurationUnit === 'months'
    ? offer.accessDurationValue
    : offer.accessDurationValue / 30
}

/**
 * Só o anual (ou outro intervalo de 12) pode ser pago à vista no Pix; e, desde o lote 13, só se a
 * oferta aceita o Pix (`content.paymentMethods`, ausente = todos). Quem confere de verdade é o
 * servidor do funil; aqui a tela só não oferece o que seria recusado.
 */
export const pixAllowed = (offer: CommerceCatalogOffer) =>
  (!isRecurring(offer) || offer.billingIntervalMonths === 12) &&
  offerAllowsPaymentMethod(offer.content?.paymentMethods, 'pix')

/** O cartão (avulso ou a assinatura recorrente) é aceito pela oferta? Ausente = sim. */
export const cardAllowed = (offer: CommerceCatalogOffer) =>
  offerAllowsPaymentMethod(offer.content?.paymentMethods, 'card')

/** A linha embaixo de "Como pagar" quando um dos dois meios não vale nesta oferta. */
export function paymentMethodNote(offer: CommerceCatalogOffer): string | null {
  const pix = pixAllowed(offer)
  const card = cardAllowed(offer)
  if (!pix && card)
    return isRecurring(offer) && offer.billingIntervalMonths !== 12
      ? 'No plano mensal o pagamento é só no cartão, porque a renovação é automática.'
      : 'Aqui o pagamento é só no cartão.'
  if (pix && !card) return 'Aqui o pagamento é só no Pix, à vista.'
  return null
}

/** A linha pequena de cada plano na escolha ("Renovação automática no cartão"). */
export function planChoiceNote(plan: CommerceCatalogOffer): string {
  if (isRecurring(plan))
    return plan.billingIntervalMonths === 12
      ? `${money(perMonthCents(plan))} por mês · Pix à vista ou cartão`
      : 'Renovação automática no cartão'
  const access = accessText(plan)
  const how = pixAllowed(plan)
    ? cardAllowed(plan)
      ? 'Pix ou cartão'
      : 'só no Pix'
    : 'só no cartão'
  return `${access ?? 'Pagamento único'}, sem renovação · ${how}`
}

/** O recado do Pix embaixo dos meios de pagamento. */
export function pixNoteText(offer: CommerceCatalogOffer): string {
  if (isRecurring(offer))
    return 'O QR Code aparece no próximo passo. No anual pelo Pix, você paga o ano à vista, sem renovação automática.'
  // Sem o tipo do produto (resposta antiga), o texto de sempre; plano, combo ou ferramenta não é
  // curso.
  return offer.product.kind && offer.product.kind !== 'course'
    ? 'O QR Code aparece no próximo passo. O acesso abre assim que o Pix cair, em poucos segundos.'
    : 'O QR Code aparece no próximo passo. O curso abre assim que o Pix cair, em poucos segundos.'
}

/** A linha de renovação do resumo, pela forma de pagamento escolhida. */
export function renewalText(offer: CommerceCatalogOffer, method: 'pix' | 'card'): string {
  if (!isRecurring(offer)) return 'Pagamento único, sem assinatura.'
  if (method === 'pix') return 'Pagamento à vista, sem renovação automática.'
  const months = offer.billingIntervalMonths
  const cancel = `Você cancela ${offer.product.audience === 'kids' ? 'em Conta' : 'em Compras'}.`
  if (months === 1) return `Renova todo mês no cartão. ${cancel}`
  if (months === 12) return `Renova a cada ano no cartão. ${cancel}`
  return `Renova a cada ${months} meses no cartão. ${cancel}`
}

/** O prazo de uma compra avulsa ("Acesso por 1 ano"). Sem prazo fixo, nada é dito. */
export function accessText(offer: CommerceCatalogOffer): string | null {
  if (isRecurring(offer) || offer.accessMode !== 'fixed' || !offer.accessDurationValue) return null
  const n = offer.accessDurationValue
  if (offer.accessDurationUnit === 'months')
    return n === 12 ? 'Acesso por 1 ano' : `Acesso por ${n} ${n === 1 ? 'mês' : 'meses'}`
  return `Acesso por ${n} ${n === 1 ? 'dia' : 'dias'}`
}

export function guaranteeText(offer: CommerceCatalogOffer): string | null {
  const days = offer.guaranteeDays
  if (!days || days <= 0) return null
  const prazo = `${days} ${days === 1 ? 'dia' : 'dias'}`
  return isRecurring(offer)
    ? `Garantia de ${prazo}: se não fizer sentido para a família, devolvemos o valor.`
    : `${prazo} de garantia: se não fizer sentido, devolvemos o valor.`
}

/** O limite de perfis vem da oferta (`content.maxProfiles`), nunca de um número fixo. */
export function profilesText(offer: CommerceCatalogOffer): string | null {
  const max = offer.content?.maxProfiles
  if (!max || max < 1 || offer.product.audience !== 'kids') return null
  return max === 1
    ? 'Um perfil de criança na conta.'
    : `Até ${max} perfis de criança na mesma conta, um para cada filho.`
}

/** Quanto o anual economiza diante de 12 mensalidades; sem economia de verdade, nada. */
export function annualSavingsCents(plans: readonly CommerceCatalogOffer[]): number | null {
  const monthly = plans.find((p) => isRecurring(p) && p.billingIntervalMonths === 1)
  const annual = plans.find((p) => isRecurring(p) && p.billingIntervalMonths === 12)
  if (!monthly || !annual) return null
  const savings = monthly.priceCents * 12 - annual.priceCents
  return savings > 0 ? savings : null
}

/**
 * O plano anual dividido por 12, arredondado para CIMA: 12 vezes o "por mês" nunca dá menos do que
 * o anual cobra.
 */
export const perMonthCents = (offer: CommerceCatalogOffer) =>
  Math.ceil(offer.priceCents / (offer.billingIntervalMonths || 1))

/** Os produtos da Comunidade dos Criadores (Kids e adulta), pelo SKU do catálogo. */
export const COMMUNITY_PRODUCT_SKUS: readonly string[] = [
  'comunidade-dos-criadores',
  'comunidade-dos-criadores-adulto',
]

/** Só a Comunidade fala dos cursos, do Estúdio e do Mural; outra assinatura fala só dela. */
export const isCommunityProduct = (offer: CommerceCatalogOffer) =>
  COMMUNITY_PRODUCT_SKUS.includes(offer.product.sku)

/** Curso pelo tipo do catálogo; sem o tipo (resposta antiga), não chama de curso. */
export const isCourseProduct = (offer: CommerceCatalogOffer) => offer.product.kind === 'course'

/** O rótulo da linha do preço numa compra avulsa ("Curso" ou, fora de curso, "Produto"). */
export const oneTimeItemLabel = (offer: CommerceCatalogOffer) =>
  isCourseProduct(offer) ? 'Curso' : 'Produto'

/** O título da janela de compra. */
export function purchaseDialogTitle(offer: CommerceCatalogOffer): string {
  if (isRecurring(offer))
    return isCommunityProduct(offer) ? `Assinar a ${offer.product.name}` : 'Fazer a assinatura'
  return isCourseProduct(offer) ? 'Comprar o curso' : 'Finalizar a compra'
}

/** O texto do botão de pagar, com o valor de hoje (o cotado com cupom, quando houver). */
export function payButtonText(
  offer: CommerceCatalogOffer,
  method: 'pix' | 'card',
  totalCents: number,
): string {
  if (!isRecurring(offer)) return method === 'pix' ? 'Gerar o Pix' : 'Pagar com cartão'
  if (method === 'pix') return `Gerar o Pix de ${money(totalCents)}`
  const months = offer.billingIntervalMonths
  const when = months === 1 ? 'ao mês' : months === 12 ? 'ao ano' : `a cada ${months} meses`
  return `Assinar por ${money(totalCents)} ${when}`
}

/** Onde a pessoa confere compras e assinaturas em cada app. */
export const accountPlace = (audience: 'kids' | 'adult') =>
  audience === 'kids' ? 'em Conta, em Compras em andamento' : 'em Compras'

/**
 * Um dia por extenso no fuso de São Paulo: "3 de outubro" (com o ano só quando não é o ano de
 * hoje: "3 de setembro de 2027"). Aceita `AAAA-MM-DD` (o dia civil, sem passar pela meia-noite UTC)
 * ou um instante ISO. Fora do formato, o texto de entrada.
 */
export function longDayText(value: string, now: Date = new Date()): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00.000Z`)
    : new Date(value)
  if (!Number.isFinite(date.getTime())) return value
  const year = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(d)
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    ...(year(date) === year(now) ? {} : { year: 'numeric' }),
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

/**
 * O botão de pagar da troca na hora (lote 15): o valor de hoje é a primeira cobrança, e a
 * recorrente cheia vem depois (o resumo diz quando).
 */
export function planChangePayButtonText(firstChargeCents: number): string {
  return `Assinar e pagar ${money(firstChargeCents)} hoje`
}
