import type { FaiscaCatalogActivity } from './catalog'
import { EXPLORADOR_ANO_INTERMEDIARIO_ACTIVITIES } from './catalog-explorador-ano-intermediario'
import { EXPLORADOR_I1_ACTIVITIES } from './catalog-explorador-i1'
import { EXPLORADOR_I2_ACTIVITIES } from './catalog-explorador-i2'
import { EXPLORADOR_I3_ACTIVITIES } from './catalog-explorador-i3'
import { EXPLORADOR_I4_ACTIVITIES } from './catalog-explorador-i4'
import { EXPLORADOR_I5_ACTIVITIES } from './catalog-explorador-i5'

/**
 * Catálogo editorial da Matemática · Explorador · Intermediário (versão 2, canvas “Matemática ·
 * Explorador · Intermediário — proposta interativa”): os 32 jogos, na ordem do curso, juntados dos
 * oito acampamentos. Privado (leva as soluções).
 */
export const EXPLORADOR_INTERMEDIARIO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  ...EXPLORADOR_I1_ACTIVITIES,
  ...EXPLORADOR_I2_ACTIVITIES,
  ...EXPLORADOR_I3_ACTIVITIES,
  ...EXPLORADOR_I4_ACTIVITIES,
  ...EXPLORADOR_I5_ACTIVITIES,
  ...EXPLORADOR_ANO_INTERMEDIARIO_ACTIVITIES,
]
