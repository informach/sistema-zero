import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { FamilyPlanCurrent } from '@sistemazero/core/family-plan'
import {
  COURTESY_PAYERS_PER_SLOT,
  type EnrollmentFollowUpView,
  followUpCardTexts,
  type InstitutionEnrollmentView,
  type InstitutionKind,
  institutionPhrase,
  isInstitutionAreaKind,
} from '@sistemazero/core/institutions'
import {
  cardAllowed,
  fixedTermLabel,
  intervalText,
  money,
  pixAllowed,
} from '@sistemazero/member-shell/components/commerce/commerce-copy'
import { FRASE_SEM_ENVELOPE } from '@sistemazero/member-shell/lib/api'
import type { ProfileAllowance } from './profile-allowance'

/**
 * Os textos e as réguas da inscrição pelo código de uma instituição no Kids (29/11/2026, Famílias e
 * Escolas, lote 14; textos da seção 7 do contrato `docs/familias-e-escolas/contratos/lote-14-codigo.md`).
 * Puro: as páginas e os testes leem daqui.
 * ⚠️ O sistema não sabe o gênero da criança nem do profissional: nenhuma frase usa artigo ou
 * pronome para eles (repete o nome, "de <nome>"). O artigo da instituição sai de
 * `institutionPhrase` do core. Preços, garantia e prazos vêm das ofertas do catálogo.
 */

export const CODE_EXAMPLE = 'GIRASSOL-CRIAR'

/** O selo: as iniciais das duas primeiras palavras do nome da instituição. */
export function institutionInitials(name: string): string {
  const words = name
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
  return words
    .slice(0, 2)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .join('')
    .toLocaleUpperCase('pt-BR')
}

const isSchool = (kind: InstitutionKind) => kind === 'escola'

/** O título da página (7.2): o convite da clínica ou do projeto, ou o contraturno da escola. */
export function codeHeadline(kind: InstitutionKind, name: string): string {
  return isSchool(kind)
    ? `Criação de Jogos no contraturno ${institutionPhrase(name, 'de')}`
    : `${institutionPhrase(name, 'sujeito')} convidou a sua família para o Sistema Zero`
}

export function codeIntro(kind: InstitutionKind, name: string): string {
  if (isSchool(kind))
    return 'As crianças aprendem a pensar criando os próprios jogos. A participação é opcional.'
  const who = kind === 'clinica' ? 'Quem atende' : 'Quem acompanha'
  return `Aqui a criança aprende a pensar criando os próprios jogos. ${who} a criança ${institutionPhrase(name, 'em')} combina um plano com vocês e acompanha o que a criança pratica. A participação é opcional.`
}

/** "1. O código da clínica" / "1. O código do projeto" (a escola não tem este passo). */
export function codeStepTitle(kind: InstitutionKind): string {
  return kind === 'clinica' ? '1. O código da clínica' : '1. O código do projeto'
}

/** O campo de quem atende (clínica) ou acompanha (projeto) a criança. */
export function professionalFieldLabel(kind: InstitutionKind): string {
  return kind === 'clinica'
    ? 'Quem atende a criança na clínica'
    : 'Quem acompanha a criança no projeto'
}

/** Os números dos passos: a escola junta a criança, o que a escola vê e o pagamento em dois. */
export function stepTitles(kind: InstitutionKind): {
  account: string
  child: string
  authorization: string
  payment: string
} {
  return isSchool(kind)
    ? {
        account: 'Sua conta',
        child: '1. Quem vai participar',
        authorization: 'O que a escola vê',
        payment: '2. Pagamento',
      }
    : {
        account: '2. Sua conta',
        child: '3. A criança',
        authorization: '4. Autorização',
        payment: '5. Pagamento',
      }
}

/** Os preços do plano pelo código, sempre das ofertas (nada escrito à mão). */
export interface CodePlanPrices {
  /** "R$ 69,90 por mês". */
  monthly: string
  /** "6 meses por R$ 399" (sem a irmã de 6 meses, `null`). */
  sixMonths: string | null
  /** A assinatura só no cartão (o "No cartão, …" e o "sem fidelidade"). */
  monthlyCardOnly: boolean
  /** Os 6 meses só no Pix (o "no Pix"). */
  sixMonthsPixOnly: boolean
  /** "6 meses" (o prazo da irmã), para a letra miúda. */
  sixMonthsTerm: string | null
  /** A garantia da oferta, em dias. */
  guaranteeDays: number | null
  /** Quantas crianças o plano cobre (`content.maxProfiles`). */
  maxProfiles: number | null
}

export function codePlanPrices(offers: {
  monthly: CommerceCatalogOffer
  sixMonths: CommerceCatalogOffer | null
}): CodePlanPrices {
  const { monthly, sixMonths } = offers
  const term = sixMonths ? fixedTermLabel(sixMonths) : null
  return {
    monthly: `${money(monthly.priceCents)} ${intervalText(monthly)}`.trim(),
    sixMonths: sixMonths && term ? `${term} por ${money(sixMonths.priceCents)}` : null,
    monthlyCardOnly: cardAllowed(monthly) && !pixAllowed(monthly),
    sixMonthsPixOnly: sixMonths !== null && pixAllowed(sixMonths) && !cardAllowed(sixMonths),
    sixMonthsTerm: term,
    guaranteeDays:
      typeof monthly.guaranteeDays === 'number' && monthly.guaranteeDays > 0
        ? monthly.guaranteeDays
        : null,
    maxProfiles:
      typeof monthly.content?.maxProfiles === 'number' && monthly.content.maxProfiles > 0
        ? monthly.content.maxProfiles
        : null,
  }
}

/** As duas linhas de preço do cartão do plano: "R$ 69,90 por mês" e "ou 6 meses por R$ 399 no Pix". */
export function planPriceLines(prices: CodePlanPrices): string[] {
  const lines = [prices.monthly]
  if (prices.sixMonths)
    lines.push(`ou ${prices.sixMonths}${prices.sixMonthsPixOnly ? ' no Pix' : ''}`)
  return lines
}

/** As linhas do passo do pagamento (7.5, sem plano). */
export function paymentLines(prices: CodePlanPrices): string[] {
  const lines = [
    prices.monthlyCardOnly
      ? `No cartão, ${prices.monthly}, sem fidelidade`
      : `${prices.monthly}, sem fidelidade`,
  ]
  if (prices.sixMonths)
    lines.push(prices.sixMonthsPixOnly ? `No Pix, ${prices.sixMonths}` : prices.sixMonths)
  lines.push('O CPF, para a nota fiscal, você informa ao pagar.')
  return lines
}

export function planCardTitle(kind: InstitutionKind): string {
  const whose = kind === 'escola' ? 'da escola' : kind === 'clinica' ? 'da clínica' : 'do projeto'
  return `O plano da família, com o código ${whose}`
}

/**
 * O que o plano traz (7.2). Com um profissional escolhido (7.5), o acompanhamento leva o nome
 * dele; "até N filhos" sai da oferta.
 */
export function planCardItems(input: {
  kind: InstitutionKind
  institutionName: string
  professionalName?: string | null
  maxProfiles: number | null
}): string[] {
  const items = [
    'Todos os cursos da Jornada do Criador',
    'Estúdio, Pinta, Pensa e Molda livres, para criar à vontade',
    isSchool(input.kind)
      ? 'O encontro semanal na escola e o uso em casa'
      : input.professionalName
        ? `O acompanhamento de ${input.professionalName}, com o que vocês combinarem`
        : `O acompanhamento ${institutionPhrase(input.institutionName, 'de')}, com o que vocês combinarem`,
    'Os cursos para pais e a área dos pais para você',
  ]
  if (input.maxProfiles !== null)
    items.push(
      input.maxProfiles === 1
        ? 'O mesmo valor cobre 1 filho'
        : `O mesmo valor cobre até ${input.maxProfiles} filhos`,
    )
  return items
}

/**
 * A troca para o plano pelo código (lote 15, seção 9.4: a regra adotada 22 do lote 14 saiu). A
 * mesma frase do funil (E1 e B3), no fim dos dois textos de "Já tem o plano da família?".
 */
export const CODE_PLAN_SWITCH_TEXT =
  'Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.'

/** O passo do pagamento com a Comunidade ativa (7.5), com o link para a tela Planos. */
export const CODE_PLAN_SWITCH_HINT =
  'Se preferir o plano pelo código, a troca fica em Conta, na tela Planos, e acontece no fim do período pago.'

/**
 * "Já tem o plano da família?" (clínica e projeto) ou "Já paga os R$ 97?" (escola), com a frase da
 * troca para o plano pelo código (lote 15). `signedIn`: na área dos pais o responsável já entrou, e
 * o "Entre com a sua conta" sai.
 */
export function alreadyHasPlan(
  kind: InstitutionKind,
  communityOffer: CommerceCatalogOffer | null,
  signedIn = false,
): { title: string; text: string } {
  const price = communityOffer ? money(communityOffer.priceCents) : null
  if (isSchool(kind))
    return price
      ? {
          title: `Já paga os ${price}?`,
          text: `Você continua nos ${price}, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. ${CODE_PLAN_SWITCH_TEXT}`,
        }
      : {
          title: 'Já paga o plano completo?',
          text: `Você continua no plano completo, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. ${CODE_PLAN_SWITCH_TEXT}`,
        }
  const stays = price
    ? `Quem paga ${price} continua nos ${price} e não paga nada a mais.`
    : 'Quem paga o plano completo continua nele e não paga nada a mais.'
  return {
    title: 'Já tem o plano da família?',
    text: `${signedIn ? '' : 'Entre com a sua conta. '}Quem já tem o plano pelo código de uma escola ou instituição não paga de novo. ${stays} ${CODE_PLAN_SWITCH_TEXT}`,
  }
}

export const PAYMENT_DESTINATION_TITLE = 'Para onde vai o pagamento'
export function paymentDestination(institutionName: string): string {
  return `O pagamento é feito ao Sistema Zero. ${institutionPhrase(institutionName, 'sujeito')} não recebe nenhum valor pela sua inscrição.`
}

/** A letra miúda (7.2), com o nome da criança quando já se sabe quem é (7.5). */
export function finePrint(prices: CodePlanPrices, childName?: string | null): string {
  const who = childName?.trim() ? childName.trim() : 'a criança'
  const parts = [
    `Você pode cancelar quando quiser, na área dos pais, e ${who} usa até o fim do mês pago.`,
  ]
  if (prices.guaranteeDays !== null)
    parts.push(
      `Nos primeiros ${prices.guaranteeDays} ${prices.guaranteeDays === 1 ? 'dia' : 'dias'}, devolvemos o valor inteiro.`,
    )
  const term = prices.sixMonthsTerm
  if (term)
    parts.push(
      prices.sixMonthsPixOnly
        ? `No Pix, o acesso vale pelos ${term} pagos.`
        : `No plano de ${term}, o acesso vale pelos ${term} pagos.`,
    )
  return parts.join(' ')
}

/** "Theo, 9 anos" ("1 ano" no singular); sem nascimento, só o nome. */
export function childAgeLabel(name: string, birthDate: string | null, today: string): string {
  const age = birthDate ? ageOn(birthDate, today) : null
  if (age === null) return name
  return `${name}, ${age} ${age === 1 ? 'ano' : 'anos'}`
}

/** A idade em anos completos no dia `today` (AAAA-MM-DD); data fora do formato, `null`. */
export function ageOn(birthDate: string, today: string): number | null {
  const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  const now = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today)
  if (!birth || !now) return null
  const [by, bm, bd] = [Number(birth[1]), Number(birth[2]), Number(birth[3])]
  const [ny, nm, nd] = [Number(now[1]), Number(now[2]), Number(now[3])]
  const age = ny - by - (nm > bm || (nm === bm && nd >= bd) ? 0 : 1)
  return age >= 0 ? age : null
}

/** O teto do plano pelo código quando a oferta não diz (`max(teto de hoje, 2)`, seção 8.5). */
const CODE_PLAN_PROFILES_FALLBACK = 2

/**
 * O teto de perfis que a conta terá com o plano (seção 8.5): o maior entre o de hoje e o da oferta.
 * A trava de verdade é do auth; aqui só não se oferece o que ele recusaria.
 */
export function predictedProfileLimit(
  allowance: ProfileAllowance,
  planMaxProfiles: number | null,
): number {
  if (allowance.kind === 'unlimited') return Number.POSITIVE_INFINITY
  const today = allowance.kind === 'limited' ? allowance.maxProfiles : 0
  return Math.max(today, planMaxProfiles ?? CODE_PLAN_PROFILES_FALLBACK)
}

const ORDINAL_FEMININE: Readonly<Record<number, string>> = {
  2: 'segunda',
  3: 'terceira',
  4: 'quarta',
  5: 'quinta',
}

/**
 * O recado do teto atingido (7.5). Desde o lote 15 a criança a mais entra com um perfil extra, mas
 * só quando a família pode comprá-lo agora (`canBuyExtraProfile`: plano ativo, abaixo do limite de
 * 3, com a oferta no catálogo, pelo `plan-options`); senão, o Atendimento de antes.
 */
export function profileLimitMessage(
  limit: number,
  profilesCount: number,
  canBuyExtraProfile: boolean,
): string {
  const next = ORDINAL_FEMININE[limit + 1]
  const way = canBuyExtraProfile
    ? 'inclua um perfil extra em Conta, na tela Planos'
    : 'fale com o Atendimento'
  return `O plano cobre até ${limit} ${limit === 1 ? 'criança' : 'crianças'}, e a sua família já tem ${profilesCount} ${profilesCount === 1 ? 'perfil' : 'perfis'}. Escolha uma delas. ${next ? `Para uma ${next} criança` : 'Para mais uma criança'}, ${way}.`
}

/** O passo do pagamento conforme o plano da família da conta (7.5). */
export function existingPlanText(
  sku: 'comunidade-dos-criadores' | 'plano-familia-codigo',
  childName: string,
): string {
  return sku === 'comunidade-dos-criadores'
    ? `Sua família já tem o plano da família. Você continua nele, com o Mural e o Clube dos Criadores, e inscreve ${childName} sem pagar nada a mais.`
    : 'Sua família já tem o plano da família pelo código. Um plano só cobre os dois lugares: a inscrição não cobra nada a mais.'
}

/** As frases dos erros da inscrição (7.5); o que o serviço manda com frase vence. */
export function enrollmentErrorMessage(
  error: { code?: string; message?: string; status?: number },
  context: { childName: string; institutionName: string },
): string {
  switch (error.code) {
    case 'AUTHORIZATION_CHANGED':
      return 'O texto da autorização mudou. Leia de novo e confirme.'
    case 'CHILD_ALREADY_ENROLLED':
      return `A inscrição de ${context.childName} ${institutionPhrase(context.institutionName, 'em')} já está feita.`
    case 'TOO_MANY_ATTEMPTS':
      return 'Muitas tentativas. Aguarde um minuto e tente de novo.'
    case 'INSTITUTION_CODE_UNAVAILABLE':
    case 'ENROLLMENT_INVALID':
    case 'FAMILY_PLAN_REQUIRED':
    case 'INSTITUTIONS_UNAVAILABLE':
    case 'CATALOG_UNAVAILABLE':
    case 'ENROLLMENT_UNAVAILABLE':
      if (error.message) return error.message
      break
  }
  if (error.status === 429) return 'Muitas tentativas. Aguarde um minuto e tente de novo.'
  return 'Não foi possível concluir agora. Tente de novo em instantes.'
}

// ── O plano de cortesia da instituição (lote 16) ────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 10.3. Com a indicação da
// instituição (`options.courtesy`), o passo do pagamento vira o da cortesia. Só a área dos pais: a
// criança nunca vê preço, oferta nem cortesia. Sem artigo nem pronome para a criança.

/** "A Clínica Girassol" no meio da frase: "a Clínica Girassol" (fora da tabela, só o nome). */
function institutionInSentence(name: string): string {
  const subject = institutionPhrase(name, 'sujeito')
  return /^[AO] /.test(subject) ? `${subject.charAt(0).toLowerCase()}${subject.slice(1)}` : subject
}

/** "5. Plano de cortesia" (escola: "2. Plano de cortesia"), no lugar do passo do pagamento. */
export function courtesyStepTitle(kind: InstitutionKind): string {
  return isSchool(kind) ? '2. Plano de cortesia' : '5. Plano de cortesia'
}

/**
 * O passo da cortesia (criança nova ou inscrição esperando o pagamento). `paidPlan`: a família já
 * paga o plano da família (regra adotada 53: aceita mesmo assim e nada é cancelado).
 */
export function courtesyLines(input: {
  institutionName: string
  childName: string | null
  paidPlan: boolean
}): string[] {
  const child = input.childName?.trim() ? input.childName.trim() : 'a criança'
  const lines = [
    `${institutionPhrase(input.institutionName, 'sujeito')} indicou a sua família para um plano de cortesia. Com ele, ${child} entra no plano da família pelo código, sem pagar.`,
    `O plano de cortesia vale por mês e é renovado enquanto ${institutionInSentence(input.institutionName)} tiver ${COURTESY_PAYERS_PER_SLOT} famílias pagantes pelo código. Se não for renovado, avisamos por e-mail antes de terminar. Nada é cobrado.`,
  ]
  if (input.paidPlan) lines.push(COURTESY_PAID_PLAN_TEXT)
  return lines
}

/** A família que já paga o plano da família (regra adotada 53). */
export const COURTESY_PAID_PLAN_TEXT =
  'Sua família já paga o plano da família. A cortesia vale junto. Se quiser parar de pagar, cancele em Conta, na tela Planos. Nada é cancelado sem você pedir.'

/** O botão do passo: grava a inscrição de sempre e chama a cortesia. */
export function courtesyButtonText(childName: string | null): string {
  return `Inscrever ${childName?.trim() ? childName.trim() : 'a criança'} com a cortesia`
}

/** O bloco das crianças já inscritas aqui (`confirmada` ou `aguardando_crianca`). */
export function courtesyEnrolledTexts(institutionName: string): { title: string; text: string } {
  return {
    title: `Plano de cortesia ${institutionPhrase(institutionName, 'de')}`,
    text: `${institutionPhrase(institutionName, 'sujeito')} indicou a sua família para um plano de cortesia.`,
  }
}

export function courtesyUseButtonText(childName: string): string {
  return `Usar a cortesia na inscrição de ${childName}`
}

/** As inscrições desta instituição que já valem (o bloco "Usar a cortesia"). */
export function courtesyEnrolledFor(
  enrollments: readonly InstitutionEnrollmentView[],
): InstitutionEnrollmentView[] {
  return enrollments.filter(
    (item) => item.status === 'confirmada' || item.status === 'aguardando_crianca',
  )
}

/** O título do cartão da direita com a cortesia (sem preço). */
export function courtesyPlanCardTitle(institutionName: string): string {
  return `O plano da família, com a cortesia ${institutionPhrase(institutionName, 'de')}`
}

/** A linha que entra no cartão da direita no lugar do preço. */
export const COURTESY_NO_COST_LINE = 'Sem custo para a família enquanto a cortesia valer'

/** A liberação que não deu certo agora (`UPSTREAM_ERROR`): a cortesia espera o serviço. */
export const COURTESY_TRY_AGAIN =
  'Não foi possível liberar a cortesia agora. Tente de novo em instantes.'

/** A indicação cancelada ou vencida no meio do aceite (`COURTESY_STATE`): repetir não adianta. */
export const COURTESY_GONE_TEXT = 'Esta cortesia não está mais disponível. Fale com a instituição.'

/**
 * Os erros do aceite que dizem que a página ficou para trás (a indicação mudou, a instituição
 * deixou de oferecer, a liberação foi recusada de vez): a tela relê as opções.
 */
const COURTESY_STALE_CODES: ReadonlySet<string> = new Set([
  'COURTESY_NOT_FOUND',
  'COURTESY_UNAVAILABLE',
  'COURTESY_STATE',
  'COURTESY_INVALID',
  'COURTESY_TAKEN',
])

export function courtesyErrorIsStale(error: { code?: string }): boolean {
  return error.code !== undefined && COURTESY_STALE_CODES.has(error.code)
}

/** As frases dos erros do aceite (seção 6.10); a frase do serviço vence. */
export function courtesyErrorMessage(
  error: { code?: string; message?: string; status?: number },
  context: { childName: string; institutionName: string },
): string {
  const inst = institutionPhrase(context.institutionName, 'sujeito')
  // Envelope sem frase chega com a frase genérica do cliente: aí vale a da tela.
  const phrase =
    error.message?.trim() && error.message !== FRASE_SEM_ENVELOPE ? error.message : null
  switch (error.code) {
    case 'COURTESY_NOT_FOUND':
      return (
        phrase ??
        `Não encontramos um plano de cortesia para o seu e-mail ${institutionPhrase(context.institutionName, 'em')}. Confira se você entrou com o e-mail que ${institutionInSentence(context.institutionName)} usou na indicação.`
      )
    case 'COURTESY_TAKEN':
      return phrase ?? 'Esta cortesia já está na inscrição de outra criança da sua família.'
    case 'COURTESY_UNAVAILABLE':
      return phrase ?? `${inst} não está oferecendo o plano pelo código agora.`
    case 'COURTESY_STATE':
      return phrase ?? COURTESY_GONE_TEXT
    case 'COURTESY_INVALID':
      return phrase ?? COURTESY_GONE_TEXT
    case 'ENROLLMENT_NOT_FOUND':
    case 'ENROLLMENT_UNAVAILABLE':
      if (phrase) return phrase
      break
    case 'SERVICE_UNAVAILABLE':
      return COURTESY_TRY_AGAIN
  }
  if (error.code === 'TOO_MANY_ATTEMPTS' || error.status === 429)
    return 'Muitas tentativas. Aguarde um minuto e tente de novo.'
  if (error.status === undefined || error.status >= 500) return COURTESY_TRY_AGAIN
  return enrollmentErrorMessage(error, context)
}

/** As inscrições abertas (a criança já está inscrita ou espera o pagamento). */
export function openEnrollmentFor(
  enrollments: readonly InstitutionEnrollmentView[],
  profileId: string,
): InstitutionEnrollmentView | null {
  return (
    enrollments.find(
      (item) =>
        item.child.profileId === profileId &&
        (item.status === 'aguardando_pagamento' ||
          item.status === 'aguardando_crianca' ||
          item.status === 'confirmada'),
    ) ?? null
  )
}

/**
 * A página da inscrição. Lote 19 (regra adotada 108): com `pronto`, `?pronto=1`, e a página mostra
 * os três passos da B4 antes da B10. Só quem termina a inscrição usa (o mini checkout pago, a
 * inscrição sem pagar e o aceite da cortesia); os outros links levam à página sem os passos.
 */
export function enrollmentHref(id: string, opts: { pronto?: boolean } = {}): string {
  const base = `/pais/inscricao/${encodeURIComponent(id)}`
  return opts.pronto ? `${base}?pronto=1` : base
}
export function codeEnrollmentHref(code: string): string {
  return `/pais/codigo/${encodeURIComponent(code)}`
}
export function parentLoginForCode(code: string): string {
  return `/login/responsavel?next=${encodeURIComponent(codeEnrollmentHref(code))}`
}

/** O que a instituição vê, na tela "pronto" (7.6). */
export function whatInstitutionSees(enrollment: InstitutionEnrollmentView): string {
  const child = enrollment.child.name
  if (enrollment.institutionKind === 'escola')
    return `${institutionPhrase(enrollment.institutionName, 'sujeito')} vê o posto de ${child} e o que ${child} fizer nas aulas do contraturno. O resto do que ${child} criar em casa é só da família.`
  const who = enrollment.professionalName ?? 'A equipe'
  return `${who} ${institutionPhrase(enrollment.institutionName, 'de')} vê o posto de ${child}, o plano combinado com a sua família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. Não vê pagamentos, tempo de uso nem recados, e não conversa com ${child} pela plataforma.`
}

/**
 * O plano pelo código da conta quando a inscrição é a ÚLTIMA que dá o preço do código (lote 15,
 * regra adotada 31): a mensal que ainda renova (assinatura), o plano que vale até uma data e não
 * renova (pago adiantado, ou a mensal já cancelada) ou o plano pelo código sem saber qual (a
 * leitura dos planos falhou).
 */
export type LastCodePlanEnrollment =
  | { kind: 'subscription' }
  | { kind: 'until'; paidUntil: string }
  | { kind: 'unknown' }

/**
 * O plano pelo código lido no `plan-options` (o `current`). Só a mensal que RENOVA continua "até
 * você cancelar"; a já cancelada (`renewing: false`) vale até o fim do período pago, como o plano
 * pago adiantado. Sem o plano pelo código ativo, `null` (a frase não entra).
 */
export function lastCodePlanFrom(current: FamilyPlanCurrent): LastCodePlanEnrollment | null {
  if (current.state !== 'active' || current.sku !== 'plano-familia-codigo') return null
  if (current.billing.kind === 'subscription' && current.billing.renewing)
    return { kind: 'subscription' }
  return { kind: 'until', paidUntil: current.paidUntil }
}

/** As inscrições que dão o preço do código (regra adotada 30). */
export function givesCodePrice(enrollment: InstitutionEnrollmentView): boolean {
  return (
    enrollment.institutionSellsCodePlan &&
    (enrollment.status === 'confirmada' || enrollment.status === 'aguardando_crianca')
  )
}

/** Esta inscrição é a última da conta que dá o preço do código? */
export function isLastCodePriceEnrollment(
  enrollment: InstitutionEnrollmentView,
  all: readonly InstitutionEnrollmentView[],
): boolean {
  return (
    givesCodePrice(enrollment) &&
    !all.some((other) => other.id !== enrollment.id && givesCodePrice(other))
  )
}

/** A frase da regra adotada 31 na janela de encerrar a última inscrição (9.4). */
export function lastCodePlanEnrollmentText(plan: LastCodePlanEnrollment): string {
  const first =
    'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código.'
  if (plan.kind === 'subscription') return `${first} A mensal continua até você cancelar, em Conta.`
  if (plan.kind === 'until')
    return `${first} O plano pago vale até ${formatLongDay(plan.paidUntil)}.`
  return first
}

/** A janela de encerrar o acompanhamento (7.6; com a frase da regra adotada 31 desde o lote 15). */
export function endFollowUpTexts(
  enrollment: InstitutionEnrollmentView,
  lastCodePlan: LastCodePlanEnrollment | null = null,
): {
  title: string
  text: string
} {
  const who =
    enrollment.institutionKind === 'escola'
      ? institutionPhrase(enrollment.institutionName, 'sujeito')
      : (enrollment.professionalName ?? 'A equipe')
  const base = `${who} deixa de ver o que ${enrollment.child.name} faz. O plano da família continua como está: para cancelar o plano, use Minhas compras, em Conta.`
  return {
    title: `Encerrar o acompanhamento ${institutionPhrase(enrollment.institutionName, 'de')}?`,
    text: lastCodePlan ? `${base} ${lastCodePlanEnrollmentText(lastCodePlan)}` : base,
  }
}

/** "3 de março de 2027" no fuso de São Paulo (o ano sempre: a frase fica numa janela de aviso). */
function formatLongDay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

/** "29/11/2026" no fuso de São Paulo. */
export function formatEnrollmentDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

/**
 * A inscrição pelo código que espera o responsável escolher a criança (situação
 * `aguardando_crianca`: o plano já está ativo e o perfil não pôde ser criado), para a lista
 * "Precisa da sua atenção" do Início dos pais.
 */
export interface EnrollmentAlert {
  id: string
  title: string
  href: string
}

export function enrollmentAlerts(
  enrollments: readonly InstitutionEnrollmentView[] | null,
): EnrollmentAlert[] {
  return (enrollments ?? [])
    .filter((item) => item.status === 'aguardando_crianca')
    .map((item) => ({
      id: item.id,
      title: `A inscrição de ${item.child.name} ${institutionPhrase(item.institutionName, 'em')} espera você.`,
      href: enrollmentHref(item.id),
    }))
}

/**
 * Lote 19: a inscrição tem o acompanhamento de um profissional (a B10, "Quem acompanha" e o plano
 * na aba Progresso)? Só a confirmada de clínica ou de projeto; a escola (contraturno) fica como era.
 */
export function hasFollowUp(enrollment: InstitutionEnrollmentView): boolean {
  return enrollment.status === 'confirmada' && isInstitutionAreaKind(enrollment.institutionKind)
}

/** As inscrições com acompanhamento de uma criança (a aba Progresso lê o `follow-up` de cada). */
export function childFollowUpEnrollments(
  enrollments: readonly InstitutionEnrollmentView[] | null,
  profileId: string,
): InstitutionEnrollmentView[] {
  return (enrollments ?? []).filter(
    (item) => hasFollowUp(item) && item.child.profileId === profileId,
  )
}

/**
 * A B10 sem a leitura do `follow-up` (serviço fora ou antigo): o que a inscrição já diz, sem as
 * pessoas com acesso e sem o plano. Serve às frases fixas de `followUpTexts`. `null` fora da
 * inscrição confirmada de clínica ou projeto.
 */
export function followUpFromEnrollment(
  enrollment: InstitutionEnrollmentView,
): EnrollmentFollowUpView | null {
  const kind = enrollment.institutionKind
  if (!hasFollowUp(enrollment) || !isInstitutionAreaKind(kind)) return null
  return {
    enrollmentId: enrollment.id,
    institution: { name: enrollment.institutionName, kind },
    child: { profileId: enrollment.child.profileId ?? '', name: enrollment.child.name },
    professional: enrollment.professionalName ? { shortName: enrollment.professionalName } : null,
    coordination: [],
    authorizedAt: enrollment.authorization.at,
    plan: null,
  }
}

/** Um cartão de "Quem acompanha" no Início dos pais (12.3), montado com a inscrição. */
export interface FollowUpCard {
  id: string
  initials: string
  title: string
  subtitle: string
  text: string
  seeLink: string
  /** "O que <Camila L.> vê": a página da inscrição (a B10). */
  href: string
  /** "Encerrar o acompanhamento": a mesma página, na seção de encerrar. */
  endHref: string
}

/**
 * Os cartões de "Quem acompanha" (10.2): um por inscrição confirmada de clínica ou projeto, com as
 * frases de `followUpCardTexts` do core. Nenhuma chamada nova: a lista de inscrições que o Início
 * já lê basta. Sem a leitura (`null`), nenhum cartão.
 */
export function followUpCards(
  enrollments: readonly InstitutionEnrollmentView[] | null,
): FollowUpCard[] {
  return (enrollments ?? []).flatMap((item) => {
    const kind = item.institutionKind
    if (!hasFollowUp(item) || !isInstitutionAreaKind(kind)) return []
    const texts = followUpCardTexts({
      institutionName: item.institutionName,
      institutionKind: kind,
      childName: item.child.name,
      professionalName: item.professionalName,
      authorizedAt: item.authorization.at,
    })
    return [
      {
        id: item.id,
        initials: institutionInitials(item.institutionName),
        ...texts,
        href: enrollmentHref(item.id),
        endHref: `${enrollmentHref(item.id)}#encerrar`,
      },
    ]
  })
}
