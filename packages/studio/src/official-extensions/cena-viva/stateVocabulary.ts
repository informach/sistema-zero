/**
 * Estados concretos da Cena Viva. Catálogo e motor usam as mesmas escolhas fechadas:
 * nada aqui declara variável, expressão livre ou condição composta.
 */
export const CENA_MAX_STARS = 3

/** Inclinação da segunda pose para uma figura que só tem um desenho. */
export const CENA_POSE_TILT = 24

export const CENA_CONDITION_IDS = [
  'luz-acesa',
  'luz-apagada',
  'estrelas-0',
  'estrelas-1',
  'estrelas-2',
  'estrelas-3',
] as const
export type CenaCondition = (typeof CENA_CONDITION_IDS)[number]

export const CENA_SIGNAL_IDS = ['sol', 'lua', 'coracao'] as const
export type CenaSignal = (typeof CENA_SIGNAL_IDS)[number]

/** Limites de execução, não metas pedagógicas. A pausa não consome tempo ativo. */
export const CENA_MAX_UNTIL_ITERATIONS = 1_000
export const CENA_MAX_UNTIL_ACTIVE_MS = 60_000

/** Uma chamada não pode multiplicar entregas nem ocupar a fila sem limite. */
export const CENA_MAX_SIGNAL_DELIVERIES = 128
export const CENA_MAX_PENDING_SIGNALS = 128
