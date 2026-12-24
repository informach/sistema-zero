import type { FaiscaCatalogActivity } from './catalog'
import { EXPLORADOR_ANO_BASICO_ACTIVITIES } from './catalog-explorador-ano-basico'
import { EXPLORADOR_M1_ACTIVITIES } from './catalog-explorador-m1'
import { EXPLORADOR_M2_ACTIVITIES } from './catalog-explorador-m2'
import { EXPLORADOR_M3_ACTIVITIES } from './catalog-explorador-m3'
import { EXPLORADOR_M4_ACTIVITIES } from './catalog-explorador-m4'
import { EXPLORADOR_M5_ACTIVITIES } from './catalog-explorador-m5'

/**
 * Catálogo editorial da Matemática · Explorador · Básico (versão 2, canvas de 16/12/2026): os 32
 * jogos, na ordem do curso, juntados dos oito acampamentos. Privado (leva as soluções).
 */
export const EXPLORADOR_BASICO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  ...EXPLORADOR_M1_ACTIVITIES,
  ...EXPLORADOR_M2_ACTIVITIES,
  ...EXPLORADOR_M3_ACTIVITIES,
  ...EXPLORADOR_M4_ACTIVITIES,
  ...EXPLORADOR_M5_ACTIVITIES,
  ...EXPLORADOR_ANO_BASICO_ACTIVITIES,
]
