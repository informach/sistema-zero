import type { JeitoSceneId } from '@sistemazero/core/learning/scene'
import type { ComponentType } from 'react'
import { LivreJeitoFolhaQuadros } from './jeito-folha-quadros'
import { LivreJeitoPixelGrade } from './jeito-pixel-grade'
import { LivreJeitoQuadros } from './jeito-quadros'

/**
 * ⭐ As telas livres das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026). O
 * `TELAS_LIVRES` (`index.ts`) as espalha numa linha só; cena nova é uma linha AQUI.
 */
export const TELAS_LIVRES_DO_JEITO: Readonly<Record<JeitoSceneId, ComponentType>> = {
  'jeito-folha-quadros': LivreJeitoFolhaQuadros,
  'jeito-pixel-grade': LivreJeitoPixelGrade,
  'jeito-quadros': LivreJeitoQuadros,
  // ⭐ A próxima cena `jeito-*` AQUI.
}
