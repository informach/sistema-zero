/**
 * O apelido do convidado gratuito do Multiplayer (Etapa 5.4, MP-15, purpose `sponsored-play`).
 * O apelido é MONTADO de palavras de listas fechadas: um bicho, uma cor e um número de 1 a 99
 * ("Raposa Roxa 14"). Nunca é texto livre: não carrega nome real, escola, idade ou lugar.
 *
 * ⚠️ Sem zod e sem imports: a borda (`core/security`) e o navegador leem este arquivo.
 * As listas são a versão inicial, curta e própria para crianças de 5 a 17 anos; a equipe
 * pedagógica revisa depois. Id novo entra no fim; nunca renomear nem tirar um id (os convidados
 * guardados usam o id, e o apelido de um token vivo precisa continuar lido).
 */

export type SponsoredGuestGender = 'f' | 'm'

export const SPONSORED_GUEST_ANIMALS = [
  { id: 'raposa', label: 'Raposa', gender: 'f' },
  { id: 'coruja', label: 'Coruja', gender: 'f' },
  { id: 'tartaruga', label: 'Tartaruga', gender: 'f' },
  { id: 'baleia', label: 'Baleia', gender: 'f' },
  { id: 'girafa', label: 'Girafa', gender: 'f' },
  { id: 'zebra', label: 'Zebra', gender: 'f' },
  { id: 'abelha', label: 'Abelha', gender: 'f' },
  { id: 'lontra', label: 'Lontra', gender: 'f' },
  { id: 'panda', label: 'Panda', gender: 'm' },
  { id: 'tucano', label: 'Tucano', gender: 'm' },
  { id: 'golfinho', label: 'Golfinho', gender: 'm' },
  { id: 'coelho', label: 'Coelho', gender: 'm' },
  { id: 'pinguim', label: 'Pinguim', gender: 'm' },
  { id: 'esquilo', label: 'Esquilo', gender: 'm' },
  { id: 'polvo', label: 'Polvo', gender: 'm' },
  { id: 'gato', label: 'Gato', gender: 'm' },
] as const satisfies readonly { id: string; label: string; gender: SponsoredGuestGender }[]

/** A cor concorda com o bicho ("Raposa Roxa", "Panda Roxo"); `f` e `m` iguais = invariável. */
export const SPONSORED_GUEST_COLORS = [
  { id: 'azul', f: 'Azul', m: 'Azul' },
  { id: 'verde', f: 'Verde', m: 'Verde' },
  { id: 'roxo', f: 'Roxa', m: 'Roxo' },
  { id: 'amarelo', f: 'Amarela', m: 'Amarelo' },
  { id: 'vermelho', f: 'Vermelha', m: 'Vermelho' },
  { id: 'laranja', f: 'Laranja', m: 'Laranja' },
  { id: 'rosa', f: 'Rosa', m: 'Rosa' },
  { id: 'dourado', f: 'Dourada', m: 'Dourado' },
  { id: 'prateado', f: 'Prateada', m: 'Prateado' },
  { id: 'turquesa', f: 'Turquesa', m: 'Turquesa' },
] as const satisfies readonly { id: string; f: string; m: string }[]

export type SponsoredGuestAnimal = (typeof SPONSORED_GUEST_ANIMALS)[number]['id']
export type SponsoredGuestColor = (typeof SPONSORED_GUEST_COLORS)[number]['id']
export const SPONSORED_GUEST_ANIMAL_IDS = SPONSORED_GUEST_ANIMALS.map((animal) => animal.id) as [
  SponsoredGuestAnimal,
  ...SponsoredGuestAnimal[],
]
export const SPONSORED_GUEST_COLOR_IDS = SPONSORED_GUEST_COLORS.map((color) => color.id) as [
  SponsoredGuestColor,
  ...SponsoredGuestColor[],
]
export const SPONSORED_GUEST_NUMBER_MIN = 1
export const SPONSORED_GUEST_NUMBER_MAX = 99

export interface SponsoredGuestNicknameParts {
  readonly animal: SponsoredGuestAnimal
  readonly color: SponsoredGuestColor
  readonly number: number
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= SPONSORED_GUEST_NUMBER_MIN &&
  value <= SPONSORED_GUEST_NUMBER_MAX

/** As partes são de verdade das listas (o servidor confere; nunca confie na tela). */
export function isSponsoredGuestNicknameParts(
  value: unknown,
): value is SponsoredGuestNicknameParts {
  if (!value || typeof value !== 'object') return false
  const parts = value as Record<string, unknown>
  return (
    Object.keys(parts).length === 3 &&
    SPONSORED_GUEST_ANIMALS.some((animal) => animal.id === parts.animal) &&
    SPONSORED_GUEST_COLORS.some((color) => color.id === parts.color) &&
    isNumber(parts.number)
  )
}

/** "Raposa Roxa 14". Partes fora das listas lançam (`RangeError`): nunca há apelido inventado. */
export function sponsoredGuestNickname(parts: SponsoredGuestNicknameParts): string {
  if (!isSponsoredGuestNicknameParts(parts)) throw new RangeError('Apelido de convidado inválido.')
  const animal = SPONSORED_GUEST_ANIMALS.find((item) => item.id === parts.animal)
  const color = SPONSORED_GUEST_COLORS.find((item) => item.id === parts.color)
  if (!animal || !color) throw new RangeError('Apelido de convidado inválido.')
  return `${animal.label} ${color[animal.gender]} ${parts.number}`
}

/**
 * Lê um apelido já montado e devolve as partes, ou `null` fora da forma exata (maiúsculas,
 * espaços simples, a cor concordando com o bicho, número sem zero à esquerda). A borda e o
 * Multiplayer usam para conferir o rótulo que vem assinado no token.
 */
export function parseSponsoredGuestNickname(value: unknown): SponsoredGuestNicknameParts | null {
  if (typeof value !== 'string' || value.length > 40) return null
  const match = /^(\S+) (\S+) ([1-9][0-9]?)$/u.exec(value)
  if (!match) return null
  const [, animalLabel, colorLabel, digits] = match
  const animal = SPONSORED_GUEST_ANIMALS.find((item) => item.label === animalLabel)
  if (!animal) return null
  const color = SPONSORED_GUEST_COLORS.find((item) => item[animal.gender] === colorLabel)
  if (!color) return null
  return { animal: animal.id, color: color.id, number: Number(digits) }
}
