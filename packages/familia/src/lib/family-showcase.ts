import {
  type FamilyShowcaseItem,
  type FamilyShowcaseView,
  FamilyShowcaseViewSchema,
} from '@sistemazero/core/family-membership'

/**
 * Mural "Da minha família" (proposta Família, tela "Criar jogos: Mural"). Regras puras da tela:
 * o que a leitura do Hub virou, a legenda de cada cartão, o destino do jogo e o recado do cadeado.
 * Quem decide quem é da família é o Hub (com o Auth); aqui nada amplia o que veio.
 */

export type FamilyShowcaseState =
  | { kind: 'ready'; view: FamilyShowcaseView }
  /** 403: a sessão não é a regular de um adulto (suporte, perfil). */
  | { kind: 'refused' }
  /** Hub ou Auth fora do ar, resposta fora do contrato, rede. */
  | { kind: 'unavailable' }

export function readFamilyShowcase(
  response: { status: number; body: unknown } | null,
): FamilyShowcaseState {
  if (!response) return { kind: 'unavailable' }
  if (response.status === 403) return { kind: 'refused' }
  if (response.status !== 200) return { kind: 'unavailable' }
  const parsed = FamilyShowcaseViewSchema.safeParse(response.body)
  return parsed.success ? { kind: 'ready', view: parsed.data } : { kind: 'unavailable' }
}

const TIME_ZONE = 'America/Sao_Paulo'

/** "3 de dez." no ano corrente; "3 de dez. de 2025" fora dele (dia civil de São Paulo). */
export function publishedDayText(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const year = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, year: 'numeric' }).format(d)
  const sameYear = year(date) === year(now)
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
}

/** "Mariana · seu projeto" para o próprio adulto; senão "Theo · publicado em 3 de dez.". */
export function familyShowcaseCaption(item: FamilyShowcaseItem, now: Date = new Date()): string {
  return item.isViewer
    ? `${item.displayName} · seu projeto`
    : `${item.displayName} · publicado em ${publishedDayText(item.createdAt, now)}`
}

/**
 * O jogo do adulto abre no próprio Família (`/jogar`); o da criança abre no Kids, onde ele foi
 * publicado. Sem o endereço do Kids configurado, o cartão da criança fica sem link (nunca um
 * link quebrado).
 */
export function familyShowcaseHref(
  item: FamilyShowcaseItem,
  kidsBase: string | null,
): string | null {
  const path = `/jogar/${encodeURIComponent(item.playId)}`
  if (item.authorKind === 'adult') return path
  if (!kidsBase) return null
  return new URL(path, kidsBase).toString()
}

const NEUTRAL = 'Criador(a)'

/**
 * "Só os adultos da sua família veem esta aba. Os projetos de Theo e Lia não aparecem para
 * outros pais." Os nomes são os apelidos das crianças que já aparecem no Mural; sem nenhum, a
 * frase fala das crianças da família.
 */
export function familyShowcaseLockNote(items: readonly FamilyShowcaseItem[]): string {
  const names = [
    ...new Set(
      items
        .filter((item) => item.authorKind === 'child' && item.displayName !== NEUTRAL)
        .map((item) => item.displayName),
    ),
  ]
  const whose =
    names.length > 0
      ? `Os projetos de ${new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(names)}`
      : 'Os projetos das crianças da família'
  return `Só os adultos da sua família veem esta aba. ${whose} não aparecem para outras famílias.`
}

/** A capa sem imagem: um degradê estável por jogo (decorativo, nunca diz o que o jogo é). */
export const FAMILY_SHOWCASE_GRADIENTS = [
  'from-[#1b5cf3] to-[#0f2f8f]',
  'from-[#0e9f6e] to-[#07664a]',
  'from-[#e08a00] to-[#a65c00]',
  'from-[#7b52d6] to-[#4b2bb3]',
  'from-[#c23b78] to-[#8a1d55]',
  'from-[#121a30] to-[#2d3a66]',
] as const

export function familyShowcaseGradient(playId: string): string {
  let sum = 0
  for (const char of playId) sum = (sum + char.charCodeAt(0)) % 997
  return FAMILY_SHOWCASE_GRADIENTS[sum % FAMILY_SHOWCASE_GRADIENTS.length] as string
}
