import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'
import { CREATIVE_TOOLS, type CreativeToolKey } from './tool-lock'

/**
 * "O cadeado que mostra valor" (proposta Família, Avulsos e cadeados): "Cadeado só aparece para
 * recurso realmente não adquirido"; "Para o comprador avulso, o cadeado apresenta o pacote e o
 * crédito elegível"; "Um botão para a assinatura e outro para voltar ao curso. Cancelamento pela
 * conta, dito ali mesmo." A página é `/pacote`; este módulo só tem regras puras: de onde a pessoa
 * veio (lido da URL com lista fechada), o endereço de cada cadeado, a linha do crédito e a volta
 * ao curso.
 */
export const PACKAGE_LOCK_PATH = '/pacote'

export type PackageLockOrigin =
  | { kind: 'course'; slug: string }
  | { kind: 'tool'; tool: CreativeToolKey }
  | { kind: 'mural' }
  | { kind: 'community' }
  | { kind: 'general' }

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/
const PLACES = { mural: 'mural', comunidade: 'community' } as const

function isTool(value: string): value is CreativeToolKey {
  return Object.hasOwn(CREATIVE_TOOLS, value)
}

/** O endereço do cadeado para cada origem; nada da pessoa vai na URL. */
export function packageLockHref(origin: PackageLockOrigin): string {
  if (origin.kind === 'course')
    return `${PACKAGE_LOCK_PATH}?curso=${encodeURIComponent(origin.slug)}`
  if (origin.kind === 'tool') return `${PACKAGE_LOCK_PATH}?ferramenta=${origin.tool}`
  if (origin.kind === 'mural') return `${PACKAGE_LOCK_PATH}?de=mural`
  if (origin.kind === 'community') return `${PACKAGE_LOCK_PATH}?de=comunidade`
  return PACKAGE_LOCK_PATH
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** Lê a origem da URL; qualquer coisa fora da lista vira o cadeado geral. */
export function readPackageLockOrigin(params: {
  curso?: string | string[]
  ferramenta?: string | string[]
  de?: string | string[]
}): PackageLockOrigin {
  const course = first(params.curso)
  if (course && SLUG.test(course)) return { kind: 'course', slug: course }
  const tool = first(params.ferramenta)
  if (tool && isTool(tool)) return { kind: 'tool', tool }
  const place = first(params.de)
  if (place && Object.hasOwn(PLACES, place)) return { kind: PLACES[place as keyof typeof PLACES] }
  return { kind: 'general' }
}

/**
 * Os cursos avulsos da conta que ainda podem abater a primeira cobrança: o acesso não terminou
 * ("dentro do teto e do prazo original do curso"). Quem decide de verdade é a cotação; aqui só
 * se escolhe se a linha do crédito aparece.
 */
export function creditCourseNames(
  view: FamilyAccountCourseCreditsView | null,
  now: Date,
): string[] {
  if (!view) return []
  return view.courses
    .filter(
      (course) => course.accessEndsAt === null || Date.parse(course.accessEndsAt) > now.getTime(),
    )
    .map((course) => course.name)
}

/** A linha do crédito: o nome do curso quando é um só; nunca um valor que a cotação não deu. */
export function creditLine(names: readonly string[]): string | null {
  if (names.length === 0) return null
  const which = names.length === 1 ? `do seu curso “${names[0]}”` : 'de um dos seus cursos avulsos'
  return `Quer todos os cursos? O valor ${which} pode virar desconto na primeira cobrança da assinatura, dentro do limite e do prazo do curso. O valor exato aparece antes de você confirmar.`
}

export type CourseBackLink = { href: string; label: string }

/**
 * "Outro [botão] para voltar ao curso": o curso comprado avulso; com mais de um, a lista dos
 * cursos. Sem curso avulso, a volta é para Aprender.
 */
export function courseBackLink(
  courses: readonly { courseSlug: string; accessReason?: string }[] | null,
): CourseBackLink {
  const owned = (courses ?? []).filter((course) => course.accessReason === 'direct-purchase')
  if (owned.length === 1 && owned[0])
    return {
      href: `/cursos/${encodeURIComponent(owned[0].courseSlug)}`,
      label: 'Voltar ao meu curso',
    }
  if (owned.length > 1) return { href: '/aprender', label: 'Voltar aos meus cursos' }
  return { href: '/aprender', label: 'Voltar para Aprender' }
}

/**
 * O Mural aberto pelo hub para a conta, com publicar e comentar (`canInteract`): a oferta do curso
 * avulso que inclui o Mural. Com o hub fora, não oferece o atalho (quem decide é o hub).
 */
export function muralOpen(
  space: { status: number; body?: { locked?: boolean; canInteract?: boolean } | null } | null,
): boolean {
  return space?.status === 200 && space.body?.locked !== true && space.body?.canInteract === true
}

/**
 * O primeiro nome do outro adulto da família, pela leitura dos adultos que o payments já faz para
 * Compras (`/payments/my/family-subscriptions`, a família vem do Auth). Melhor esforço: leitura
 * fora, sem família ou sem o segundo adulto dão `null` (a frase volta ao "outro adulto da casa").
 */
export function otherAdultFirstName(
  read: {
    status: number
    body?: { adults?: readonly { firstName?: unknown; isYou?: unknown }[] } | null
  } | null,
): string | null {
  if (read?.status !== 200 || !Array.isArray(read.body?.adults)) return null
  const outro = read.body.adults.find((adult) => adult.isYou === false)
  const nome = typeof outro?.firstName === 'string' ? outro.firstName.trim() : ''
  return nome || null
}
