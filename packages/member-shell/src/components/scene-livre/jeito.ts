import type { JeitoSceneId } from '@sistemazero/core/learning/scene'
import type { ComponentType } from 'react'
import { LivreJeitoAparenciaRegra } from './jeito-aparencia-regra'
import { LivreJeitoCamadas } from './jeito-camadas'
import { LivreJeitoFolhaQuadros } from './jeito-folha-quadros'
import { LivreJeitoPedrasAnimadas } from './jeito-pedras-animadas'
import { LivreJeitoPixelGrade } from './jeito-pixel-grade'
import { LivreJeitoQuadros } from './jeito-quadros'
import { LivreJeitoVersaoPublicada } from './jeito-versao-publicada'
import { LivreJeitoVetorFormas } from './jeito-vetor-formas'

/**
 * ⭐ As telas livres das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026). O
 * `TELAS_LIVRES` (`index.ts`) as espalha numa linha só; cena nova é uma linha AQUI.
 */
export const TELAS_LIVRES_DO_JEITO: Readonly<Record<JeitoSceneId, ComponentType>> = {
  'jeito-folha-quadros': LivreJeitoFolhaQuadros,
  'jeito-aparencia-regra': LivreJeitoAparenciaRegra,
  'jeito-versao-publicada': LivreJeitoVersaoPublicada,
  'jeito-pixel-grade': LivreJeitoPixelGrade,
  'jeito-quadros': LivreJeitoQuadros,
  'jeito-pedras-animadas': LivreJeitoPedrasAnimadas,
  'jeito-vetor-formas': LivreJeitoVetorFormas,
  'jeito-camadas': LivreJeitoCamadas,
  // ⭐ A próxima cena `jeito-*` AQUI.
}
