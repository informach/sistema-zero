import { CODE_PLAN_DEFAULT_OFFER_SLUG, CODE_PLAN_PRODUCT_SKU } from '@sistemazero/core/family-tier'
import {
  INSTITUTION_CODE_PUBLIC_STATES,
  INSTITUTION_KINDS,
  type InstitutionCodePublicView,
  institutionCodeStateMessage,
  institutionPhrase,
  normalizeInstitutionCode,
} from '@sistemazero/core/institutions'
import { z } from 'zod'
import { getFunnelByKey } from '../funnels/registry'
import type { GatewayClient, GatewayResult } from '../lib/gateway-client'
import { json, jsonError, safeJson } from '../lib/http'
import { formatBRLFromCents, formatBRLFromCents2 } from '../lib/money'
import { type CatalogOfferView, getActiveOffer } from './catalog'
import { primaryOfferSlug } from './page-offer'

/**
 * A página do código da instituição (29/11/2026, Famílias e Escolas, lote 14; contrato em
 * `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 2 e 7.1 a 7.3). `/codigo` tem UM
 * campo e envia por POST a `/api/codigo`; `/codigo/<CÓDIGO>` é a página pública que a escola, a
 * clínica ou o projeto espalha. Sem sessão: a conta, a criança e o pagamento acontecem no app Kids.
 *
 * A página é uma função pura da consulta do código e das ofertas do catálogo (`codigoPage`):
 * preço, garantia e prazos vêm SEMPRE das ofertas; sem elas a página não abre ("não conseguimos
 * conferir"). A página pública nunca mostra pessoas, só o nome e o tipo da instituição.
 */

type Log = (event: string, meta?: Record<string, unknown>) => void

/** O exemplo de código das frases (o formato que a pessoa reconhece). */
export const CODIGO_EXEMPLO = 'GIRASSOL-CRIAR'

/** As frases fixas das telas (seções 7.1 e 7.3 do contrato). */
export const CODIGO_TEXTOS = {
  campo: {
    titulo: 'Digite o código que você recebeu',
    texto:
      'A escola, a clínica ou o projeto educativo passa um código para as famílias. Com ele, vocês entram no plano da família pelo preço do código.',
    rotulo: 'Código que você recebeu',
    botao: 'Continuar',
    formato: `Confira o código: ele tem letras, números e hífen, como ${CODIGO_EXEMPLO}.`,
  },
  naoEncontrado: {
    titulo: 'Não encontramos este código',
    texto: `Confira o código com quem passou para você. Ele tem letras, números e hífen, como ${CODIGO_EXEMPLO}.`,
  },
  limite: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  foraDoAr: 'Não conseguimos conferir o código agora. Tente de novo em instantes.',
  titulo: 'Inscrição pelo código | Sistema Zero',
} as const

/** O resultado da consulta do código no `institutions`, já lido. */
export type InstitutionCodeLookup =
  | { kind: 'found'; code: InstitutionCodePublicView }
  | { kind: 'not-found' }
  | { kind: 'rate-limited' }
  | { kind: 'unavailable' }

const publicViewSchema = z.object({
  kind: z.literal('instituicao'),
  code: z.string(),
  institutionName: z.string().min(1).max(200),
  institutionKind: z.enum(INSTITUTION_KINDS),
  state: z.enum(INSTITUTION_CODE_PUBLIC_STATES),
})

function errorCode(body: unknown): string | null {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code : null
}

/**
 * Lê a resposta de `POST /institutions/internal/codes/lookup`. O 404 só é "não encontrado" com o
 * código do serviço (`INSTITUTION_CODE_NOT_FOUND`): o 404 genérico da borda é a rota ausente
 * (produção sem o módulo das instituições) e vira "não conseguimos conferir". Um `kind` que esta
 * página não conhece (o `bilhete` do lote 28, por exemplo) é "não encontramos".
 */
export function parseInstitutionCodeLookup(
  result: GatewayResult,
  code: string,
): InstitutionCodeLookup {
  if (result.status === 429) return { kind: 'rate-limited' }
  if (result.status === 404 && errorCode(result.body) === 'INSTITUTION_CODE_NOT_FOUND')
    return { kind: 'not-found' }
  if (result.status !== 200) return { kind: 'unavailable' }
  const raw = (result.body as { code?: unknown } | null)?.code
  const kind = (raw as { kind?: unknown } | null)?.kind
  if (typeof kind === 'string' && kind !== 'instituicao') return { kind: 'not-found' }
  const parsed = publicViewSchema.safeParse(raw)
  if (!parsed.success || parsed.data.code !== code) return { kind: 'unavailable' }
  return { kind: 'found', code: parsed.data }
}

/** Os preços do plano pelo código, das duas ofertas do catálogo. */
export interface CodePlanPrices {
  monthlyCents: number
  pixCents: number
  pixMonths: number
  /** A garantia da oferta mensal; `null` = sem garantia (a frase sai). */
  guaranteeDays: number | null
}

/**
 * As duas ofertas do plano: a mensal (`CODE_PLAN_DEFAULT_OFFER_SLUG`, assinatura de 1 mês no
 * cartão) e a irmã do alternador dela (pagamento único com prazo em meses, no Pix). Qualquer coisa
 * fora disso (oferta pausada, de outro produto, sem prazo em meses) → `null`: a página não abre
 * sem preço.
 */
export function codePlanPrices(
  monthly: CatalogOfferView | null,
  pix: CatalogOfferView | null,
): CodePlanPrices | null {
  if (
    !monthly ||
    monthly.productSku !== CODE_PLAN_PRODUCT_SKU ||
    monthly.pricingMode !== 'subscription' ||
    monthly.billingIntervalMonths !== 1 ||
    monthly.priceCents <= 0
  )
    return null
  if (
    !pix ||
    pix.productSku !== CODE_PLAN_PRODUCT_SKU ||
    pix.pricingMode !== 'one_time' ||
    pix.accessMode !== 'fixed' ||
    pix.accessDurationUnit !== 'months' ||
    !pix.accessDurationValue ||
    pix.accessDurationValue < 1 ||
    pix.priceCents <= 0
  )
    return null
  return {
    monthlyCents: monthly.priceCents,
    pixCents: pix.priceCents,
    pixMonths: pix.accessDurationValue,
    guaranteeDays:
      monthly.guaranteeDays && monthly.guaranteeDays > 0 ? monthly.guaranteeDays : null,
  }
}

/** Lê as duas ofertas do plano no catálogo (a mensal e a irmã do alternador dela). */
export async function readCodePlanPrices(
  gateway: Pick<GatewayClient, 'getOffer'>,
  log?: Log,
): Promise<CodePlanPrices | null> {
  const monthly = await getActiveOffer(gateway, CODE_PLAN_DEFAULT_OFFER_SLUG, { log })
  const sibling = monthly?.altOffer?.slug
  const pix = sibling ? await getActiveOffer(gateway, sibling, { log }) : null
  const prices = codePlanPrices(monthly, pix)
  if (!prices)
    log?.('codigo_page.offers_unavailable', { monthly: Boolean(monthly), pix: Boolean(pix) })
  return prices
}

/**
 * O preço mensal da Comunidade Kids (o "R$ 97" das frases): a oferta principal da página dela, só
 * quando é a assinatura mensal. Sem ela, a frase diz "o plano completo".
 */
export async function readCommunityMonthlyCents(
  gateway: Pick<GatewayClient, 'getOffer' | 'getProductBySku'>,
  log?: Log,
): Promise<number | null> {
  const funnel = getFunnelByKey('kids/comunidade-dos-criadores')
  if (!funnel) return null
  const slug = await primaryOfferSlug(gateway, funnel.productSku, { log })
  const offer = slug ? await getActiveOffer(gateway, slug, { log }) : null
  return offer && offer.pricingMode === 'subscription' && offer.billingIntervalMonths === 1
    ? offer.priceCents
    : null
}

/** O valor em reais, com centavos só quando houver: R$ 399 ou R$ 69,90. */
export function formatarPreco(cents: number): string {
  return Math.round(cents) % 100 === 0 ? formatBRLFromCents(cents) : formatBRLFromCents2(cents)
}

/** As iniciais das duas primeiras palavras do nome ("Clínica Girassol" → "CG"). */
export function institutionInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('pt-BR')
}

export interface CodigoSelo {
  iniciais: string
  nome: string
}

export interface CodigoDisponivelView {
  kind: 'disponivel'
  status: 200
  escola: boolean
  code: string
  selo: CodigoSelo
  h1: string
  texto: string
  /** "1. O código da clínica" (clínica e parceira); a escola não tem o passo. */
  passoCodigo: { titulo: string; linha: string; ok: string } | null
  continuar: { href: string; label: string; nota: string }
  cartao: { titulo: string; preco: string; alternativa: string; itens: string[] }
  jaTemPlano: { titulo: string; texto: string; link: { href: string; label: string } }
  pagamento: { titulo: string; texto: string }
  letraMiuda: string
}

export type CodigoPageView =
  | CodigoDisponivelView
  | { kind: 'estado'; status: 200; selo: CodigoSelo; texto: string }
  | { kind: 'nao-encontrado'; status: 404; titulo: string; texto: string }
  | { kind: 'limite'; status: 429; texto: string }
  | { kind: 'fora-do-ar'; status: 503; texto: string }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Os endereços do app Kids que a página usa (a conta e a inscrição moram lá). */
export function kidsCodeLinks(kidsUrl: string, code: string): { conta: string; entrar: string } {
  const base = kidsUrl.replace(/\/+$/, '')
  const entrar = new URL(`${base}/login/responsavel`)
  entrar.searchParams.set('next', `/pais/codigo/${code}`)
  return { conta: `${base}/codigo/${code}`, entrar: entrar.href }
}

/**
 * A página de `/codigo/<CÓDIGO>`: os estados da 7.3 e a E1 (clínica e parceira) ou a B3 (escola)
 * da 7.2. Nenhuma frase usa artigo ou pronome para a criança; o artigo da instituição sai de
 * `institutionPhrase`.
 */
export function codigoPage(input: {
  lookup: InstitutionCodeLookup
  prices: CodePlanPrices | null
  communityMonthlyCents: number | null
  kidsUrl: string
}): CodigoPageView {
  const { lookup } = input
  if (lookup.kind === 'not-found')
    return { kind: 'nao-encontrado', status: 404, ...CODIGO_TEXTOS.naoEncontrado }
  if (lookup.kind === 'rate-limited')
    return { kind: 'limite', status: 429, texto: CODIGO_TEXTOS.limite }
  if (lookup.kind === 'unavailable')
    return { kind: 'fora-do-ar', status: 503, texto: CODIGO_TEXTOS.foraDoAr }
  const view = lookup.code
  const nome = view.institutionName.replace(/\s+/g, ' ').trim()
  const selo = { iniciais: institutionInitials(nome), nome }
  if (view.state !== 'disponivel')
    return {
      kind: 'estado',
      status: 200,
      selo,
      texto: institutionCodeStateMessage(view.state, nome),
    }
  const prices = input.prices
  // A página nunca abre sem preço.
  if (!prices) return { kind: 'fora-do-ar', status: 503, texto: CODIGO_TEXTOS.foraDoAr }
  const escola = view.institutionKind === 'escola'
  const clinica = view.institutionKind === 'clinica'
  const sujeito = institutionPhrase(nome, 'sujeito')
  const de = institutionPhrase(nome, 'de')
  const em = institutionPhrase(nome, 'em')
  const links = kidsCodeLinks(input.kidsUrl, view.code)
  const doLugar = escola ? 'da escola' : clinica ? 'da clínica' : 'do projeto'
  const p97 =
    input.communityMonthlyCents !== null ? formatarPreco(input.communityMonthlyCents) : null
  const garantia =
    prices.guaranteeDays === null
      ? ''
      : prices.guaranteeDays === 1
        ? ' No primeiro dia, devolvemos o valor inteiro.'
        : ` Nos primeiros ${prices.guaranteeDays} dias, devolvemos o valor inteiro.`
  const comum = {
    kind: 'disponivel' as const,
    status: 200 as const,
    escola,
    code: view.code,
    selo,
    continuar: {
      href: links.conta,
      label: 'Continuar a inscrição',
      nota: escola
        ? 'Você entra com a sua conta do Sistema Zero ou cria uma. Depois cadastra a criança, lê o que a escola vê e escolhe como pagar.'
        : 'Você entra com a sua conta do Sistema Zero ou cria uma. Depois cadastra a criança, autoriza o acompanhamento e escolhe como pagar.',
    },
    pagamento: {
      titulo: 'Para onde vai o pagamento',
      texto: `O pagamento é feito ao Sistema Zero. ${sujeito} não recebe nenhum valor pela sua inscrição.`,
    },
    letraMiuda: `Você pode cancelar quando quiser, na área dos pais, e a criança usa até o fim do mês pago.${garantia} No Pix, o acesso vale pelos ${plural(prices.pixMonths, 'mês pago', 'meses pagos')}.`,
  }
  const cartao = {
    titulo: `O plano da família, com o código ${doLugar}`,
    preco: `${formatarPreco(prices.monthlyCents)} por mês`,
    alternativa: `ou ${plural(prices.pixMonths, 'mês', 'meses')} por ${formatarPreco(prices.pixCents)} no Pix`,
  }
  const entrar = { href: links.entrar, label: 'Entrar com a minha conta' }
  // Lote 15 (seção 9.4; a regra adotada 22 do lote 14 saiu): a troca para o plano pelo código existe,
  // na tela Planos, e acontece no fim do período pago.
  const troca =
    'Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.'
  if (escola)
    return {
      ...comum,
      h1: `Criação de Jogos no contraturno ${de}`,
      texto: 'As crianças aprendem a pensar criando os próprios jogos. A participação é opcional.',
      passoCodigo: null,
      cartao: {
        ...cartao,
        itens: [
          'Todos os cursos da Jornada do Criador',
          'Estúdio, Pinta, Pensa e Molda livres, para criar à vontade',
          'O encontro semanal na escola e o uso em casa',
          'Os cursos para pais e a área dos pais para você',
          'O mesmo valor cobre até 2 filhos',
        ],
      },
      jaTemPlano: {
        titulo: p97 ? `Já paga os ${p97}?` : 'Já paga o plano completo?',
        texto: p97
          ? `Você continua nos ${p97}, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. ${troca}`
          : `Você continua no plano completo, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. ${troca}`,
        link: entrar,
      },
    }
  return {
    ...comum,
    h1: `${sujeito} convidou a sua família para o Sistema Zero`,
    texto: `Aqui a criança aprende a pensar criando os próprios jogos. ${clinica ? 'Quem atende' : 'Quem acompanha'} a criança ${em} combina um plano com vocês e acompanha o que a criança pratica. A participação é opcional.`,
    passoCodigo: {
      titulo: clinica ? '1. O código da clínica' : '1. O código do projeto',
      linha: `Código que ${clinica ? 'a clínica' : 'o projeto'} passou: ${view.code}`,
      ok: `Tudo certo: ${nome}.`,
    },
    cartao: {
      ...cartao,
      itens: [
        'Todos os cursos da Jornada do Criador',
        'Estúdio, Pinta, Pensa e Molda livres, para criar à vontade',
        `O acompanhamento ${de}, com o que vocês combinarem`,
        'Os cursos para pais e a área dos pais para você',
        'O mesmo valor cobre até 2 filhos',
      ],
    },
    jaTemPlano: {
      titulo: 'Já tem o plano da família?',
      texto: `Entre com a sua conta. Quem já tem o plano pelo código de uma escola ou instituição não paga de novo. ${
        p97
          ? `Quem paga ${p97} continua nos ${p97} e não paga nada a mais.`
          : 'Quem paga o plano completo continua nele e não paga nada a mais.'
      } ${troca}`,
      link: entrar,
    },
  }
}

/**
 * `POST /api/codigo`: normaliza o código digitado e manda à página dele. O formulário da página
 * envia JSON pelo script (o `checkOrigin` do Astro recusa o POST de formulário atrás do proxy, onde
 * a URL vista pelo servidor não é a do navegador) e recebe `{ location }`; o POST de formulário
 * (sem script) recebe o 303. Não chama a borda.
 */
export async function handleCodigoSubmit(request: Request): Promise<Response> {
  const isJson = (request.headers.get('content-type') ?? '').includes('application/json')
  let raw: unknown = null
  if (isJson) raw = ((await safeJson(request)) as { codigo?: unknown } | null)?.codigo
  else {
    try {
      raw = (await request.formData()).get('codigo')
    } catch {
      raw = null
    }
  }
  // ⚠️ Lote 28: o ramo do bilhete (código de uso único) entra AQUI, ANTES do ramo da instituição,
  // e o código do bilhete nunca vai à URL. Por isso o envio é POST, nunca GET.
  const code = typeof raw === 'string' && raw.length <= 100 ? normalizeInstitutionCode(raw) : null
  const headers = { 'cache-control': 'no-store' }
  if (!code)
    return isJson
      ? jsonError(CODIGO_TEXTOS.campo.formato, 400, 'INVALID_CODE')
      : new Response(null, {
          status: 303,
          headers: { ...headers, location: '/codigo?erro=formato' },
        })
  const location = `/codigo/${code}`
  return isJson
    ? json({ location }, 200, headers)
    : new Response(null, { status: 303, headers: { ...headers, location } })
}
