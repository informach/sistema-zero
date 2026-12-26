/**
 * Apelido público do adulto (proposta Família, 03/12/2026): o adulto escolhe e revisa antes da
 * primeira participação pública; e-mail e nome completo nunca viram apelido sozinhos; a equipe
 * pode moderar; o id interno continua o mesmo.
 *
 * ⚠️ Sem zod e sem outros imports: o app Família lê estas réguas no navegador (o formulário
 * mostra a mesma frase que o Auth devolve).
 */

export const ADULT_NICKNAME_MIN = 3
export const ADULT_NICKNAME_MAX = 24

/** As três respostas gravadas do "para quem é" das boas-vindas; só organizam a tela Início. */
export const FAMILY_WELCOME_AUDIENCES = ['just_me', 'me_and_child_now', 'child_later'] as const
export type FamilyWelcomeAudience = (typeof FAMILY_WELCOME_AUDIENCES)[number]

/** Como a resposta aparece para a pessoa. */
export const FAMILY_WELCOME_AUDIENCE_LABELS: Readonly<Record<FamilyWelcomeAudience, string>> = {
  just_me: 'Aprender e criar',
  me_and_child_now: 'Acompanhar uma criança',
  child_later: 'Acompanhar uma criança mais para frente',
}

/**
 * A pergunta das boas-vindas no redesenho pelo perfil Realizador (12/12/2026): "O que você quer
 * fazer por aqui?", com várias respostas marcáveis. Começa pelo propósito da pessoa e não exige
 * o papel de pai ou mãe (Guia de Perfis Pedagógicos, Realizador).
 */
export const FAMILY_WELCOME_PURPOSES = ['aprender', 'criar', 'acompanhar'] as const
export type FamilyWelcomePurpose = (typeof FAMILY_WELCOME_PURPOSES)[number]

/** O que fica gravado: só adia o cadastro quem marcou acompanhar e pediu para fazer depois. */
export function welcomeAudienceForPurposes(
  purposes: ReadonlySet<FamilyWelcomePurpose>,
  timing?: FamilyWelcomeAudience | null,
): FamilyWelcomeAudience | null {
  if (purposes.size === 0) return null
  if (!purposes.has('acompanhar')) return 'just_me'
  return timing === 'child_later' ? 'child_later' : 'me_and_child_now'
}

/** A resposta gravada de volta nas marcações (quem volta às boas-vindas vê o que escolheu). */
export function purposesForWelcomeAudience(
  audience: FamilyWelcomeAudience | null,
  saved?: readonly FamilyWelcomePurpose[],
): Set<FamilyWelcomePurpose> {
  if (saved?.length) return new Set(saved)
  // Contas anteriores à gravação das escolhas ordenadas também podem ter adiado.

  if (audience === 'me_and_child_now' || audience === 'child_later')
    return new Set(['aprender', 'acompanhar'])
  if (audience === 'just_me') return new Set(['aprender'])
  return new Set()
}

export function isFamilyWelcomeAudience(value: unknown): value is FamilyWelcomeAudience {
  return (
    typeof value === 'string' && (FAMILY_WELCOME_AUDIENCES as readonly string[]).includes(value)
  )
}

export const ADULT_NICKNAME_ISSUES = {
  length: `O apelido precisa ter de ${ADULT_NICKNAME_MIN} a ${ADULT_NICKNAME_MAX} caracteres.`,
  characters:
    'Use letras, números, espaço, ponto, hífen ou sublinhado, começando por letra ou número.',
  contact: 'O apelido não pode ter e-mail, telefone ou endereço de site.',
  email: 'Escolha um apelido diferente do seu e-mail.',
  fullName: 'Escolha um apelido diferente do seu nome completo.',
  reserved: 'Esse apelido lembra a equipe do Sistema Zero. Escolha outro.',
} as const
export type AdultNicknameIssue = keyof typeof ADULT_NICKNAME_ISSUES

/** NFC, aparado e com espaços internos colapsados: a forma que o Auth guarda. */
export function normalizeAdultNickname(raw: string): string {
  return raw.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

/** Chave de comparação: sem acento, minúscula e só letras e números. */
export function adultNicknameKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')
}

const ALLOWED = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u
/** Chaves (sem acento e espaço) que fariam o apelido passar pela equipe na Comunidade. */
const RESERVED_CONTAINS = ['sistemazero', 'moderador', 'moderacao', 'suporte'] as const
const RESERVED_PREFIX = ['equipe', 'admin'] as const
const CONTACT = /@|\d{5,}|https?:|www\.|\.(?:com|net|org|br)\b/iu

export type AdultNicknameOwner = Readonly<{
  email: string
  firstName: string
  lastName: string
}>

/**
 * A régua única do apelido (Auth no servidor, formulário no navegador). Devolve `null` quando
 * vale. O primeiro nome sozinho é permitido quando a própria pessoa o escolhe; o nome completo e
 * o e-mail, não. Recebe o texto JÁ normalizado.
 */
export function adultNicknameIssue(
  nickname: string,
  owner?: AdultNicknameOwner,
): AdultNicknameIssue | null {
  const length = [...nickname].length
  if (length < ADULT_NICKNAME_MIN || length > ADULT_NICKNAME_MAX) return 'length'
  if (CONTACT.test(nickname)) return 'contact'
  if (!ALLOWED.test(nickname)) return 'characters'
  const key = adultNicknameKey(nickname)
  if (
    RESERVED_CONTAINS.some((word) => key.includes(word)) ||
    RESERVED_PREFIX.some((word) => key.startsWith(word))
  )
    return 'reserved'
  if (!owner) return null
  const first = adultNicknameKey(owner.firstName)
  const last = adultNicknameKey(owner.lastName)
  if (first && last && (key === first + last || key === last + first)) return 'fullName'
  const full = adultNicknameKey(`${owner.firstName} ${owner.lastName}`)
  if (full && key === full) return 'fullName'
  const emailLocal = adultNicknameKey(owner.email.split('@')[0] ?? '')
  if (emailLocal && (key === emailLocal || (emailLocal.length >= 6 && key.includes(emailLocal))))
    return 'email'
  return null
}

/** `pa***@exemplo.com.br`: a dica do convite pendente, sem mostrar o e-mail inteiro. */
export function maskFamilyInvitationEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@')
  const keep = local.length <= 3 ? 1 : 2
  return `${local.slice(0, keep)}***@${domain}`
}
