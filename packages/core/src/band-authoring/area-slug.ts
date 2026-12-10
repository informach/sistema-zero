import { z } from 'zod'

/**
 * O identificador permanente de uma área (trilhas por faixa, T5). Módulo leve à parte: a ficha da
 * atividade o usa no navegador sem carregar o catálogo da BNCC.
 */
export const LEARNING_AREA_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const LearningAreaSlugSchema = z
  .string()
  .min(2)
  .max(40)
  .regex(LEARNING_AREA_SLUG_PATTERN, 'Use letras minúsculas, números e hífens.')
export type LearningAreaSlug = z.infer<typeof LearningAreaSlugSchema>
