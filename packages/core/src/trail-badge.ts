import { z } from 'zod'

export const TRAIL_BADGES = {
  games: 'Controle de jogo',
  code: 'Computador',
  maths: 'Calculadora',
  art: 'Paleta de cores',
  books: 'Livros',
  ficha: 'Ficha',
  picole: 'Picolé',
  feira: 'Feira',
  bola: 'Bola',
  estrela: 'Estrela',
  casa: 'Casa',
  lapis: 'Lápis',
  solzinho: 'Sol',
  science: 'Microscópio',
  goal: 'Alvo',
  test: 'Prancheta',
  rocket: 'Foguete',
  blocks: 'Peças',
} as const
export type TrailBadgeId = keyof typeof TRAIL_BADGES

/** Só arte editorial da galeria ou WebP enviado pelo Admin. Nunca aceitar URLs de terceiros. */
export const TRAIL_BADGE_PATTERN = `^(?:${Object.keys(TRAIL_BADGES).join('|')}|https://(?:cdn\\.sistemazero\\.com\\.br|media\\.sistemazero\\.com\\.br|pub-02366636d03f4612aae5881ac9c585d8\\.r2\\.dev)/admin/badges/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\\.webp)$`
export const TrailBadgeSchema = z
  .string()
  .max(200)
  .regex(new RegExp(TRAIL_BADGE_PATTERN))
  .nullable()
  .optional()

/** A sugestão visual é estável e independente da posição, do progresso e do perfil. */
export function suggestedTrailBadge(
  title: string,
  kind: 'course' | 'library' | 'activity',
): TrailBadgeId {
  if (/brincar de comprar/i.test(title)) return 'picole'
  if (/na feira/i.test(title)) return 'feira'
  if (/guardar para depois/i.test(title)) return 'bola'
  if (/financeira/i.test(title) && kind === 'library' && !/simulado/i.test(title)) {
    if (/básico/i.test(title)) return 'picole'
    if (/intermediário/i.test(title)) return 'feira'
    if (/avançado/i.test(title)) return 'bola'
  }
  if (/simulado|avaliação|prova/i.test(title)) return 'test'
  if (/básico|iniciante/i.test(title)) return 'blocks'
  if (/intermediário/i.test(title)) return 'goal'
  if (/avançado/i.test(title)) return 'rocket'
  if (/financeira|dinheiro/i.test(title)) return 'ficha'
  if (/matemática|número|contar/i.test(title)) return 'maths'
  if (/jogo|game/i.test(title)) return 'games'
  if (/computação|programação|python|código/i.test(title)) return 'code'
  if (/desenho|pintura|arte\b/i.test(title)) return 'art'
  if (/ciência|laboratório/i.test(title)) return 'science'
  return kind === 'library' ? 'books' : kind === 'activity' ? 'blocks' : 'estrela'
}
