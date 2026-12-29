import type { FaiscaCatalogActivity } from './catalog'
import { EXPLORADOR_ANO_AVANCADO_ACTIVITIES } from './catalog-explorador-ano-avancado'
import { EXPLORADOR_V1_ACTIVITIES } from './catalog-explorador-v1'
import { EXPLORADOR_V2_ACTIVITIES } from './catalog-explorador-v2'
import { EXPLORADOR_V3_ACTIVITIES } from './catalog-explorador-v3'
import { EXPLORADOR_V4_ACTIVITIES } from './catalog-explorador-v4'
import { EXPLORADOR_V5_ACTIVITIES } from './catalog-explorador-v5'

/**
 * Catálogo editorial da Matemática · Explorador · Avançado (versão 2, canvas “Matemática ·
 * Explorador · Avançado — proposta interativa”): os 32 jogos, na ordem do curso, juntados dos
 * oito acampamentos. Privado (leva as soluções).
 */
export const EXPLORADOR_AVANCADO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  ...EXPLORADOR_V1_ACTIVITIES,
  ...EXPLORADOR_V2_ACTIVITIES,
  ...EXPLORADOR_V3_ACTIVITIES,
  ...EXPLORADOR_V4_ACTIVITIES,
  ...EXPLORADOR_V5_ACTIVITIES,
  ...EXPLORADOR_ANO_AVANCADO_ACTIVITIES,
]
