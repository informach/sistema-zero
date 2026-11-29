'use client'
import { isJeitoPredictionScene, type JeitoPredictionScene } from '@sistemazero/core/learning'
import type { ComponentType } from 'react'
import { JeitoAparenciaQuizScene } from './quiz-jeito-aparencia-scene'
import { JeitoFolhaQuizScene } from './quiz-jeito-folha-scene'
import { JeitoPedraQuizScene } from './quiz-jeito-pedra-scene'
import { JeitoPedrasQuizScene } from './quiz-jeito-pedras-scene'
import { JeitoPixelQuizScene } from './quiz-jeito-pixel-scene'
import { JeitoPublicadaQuizScene } from './quiz-jeito-publicada-scene'
import { JeitoQuadrosQuizScene } from './quiz-jeito-quadros-scene'

/**
 * ⭐ O REGISTRO das cenas de previsão de O Jogo do Meu Jeito reescrito (29/11/2026). O
 * `prediction-quiz.tsx` manda para cá toda cena com o prefixo `jeito-`; cada aula desenha as suas
 * num arquivo próprio (`quiz-jeito-<aula>-scene.tsx`), rodando o motor da experiência dela antes e
 * depois do teste.
 *
 * Cena nova: o id em `core/src/learning/scene/jeito/previsoes.ts` (a lista única) e uma linha AQUI
 * (o `Record` reprova a cena sem desenho). ⚠️ Só componentes declarados com `function`.
 */
type CenaDePrevisao = ComponentType<{ scene: never; result: boolean }>

const CENAS_DE_PREVISAO_DO_JEITO: Readonly<Record<JeitoPredictionScene, CenaDePrevisao>> = {
  // Aula 6, "A sua nave no jogo".
  'jeito-folha-espremida': JeitoFolhaQuizScene,
  'jeito-quadro-errado': JeitoFolhaQuizScene,
  'jeito-caixa-da-nave': JeitoFolhaQuizScene,
  // Aula 1, "Um jogo do seu jeito".
  'jeito-troca-nave': JeitoAparenciaQuizScene,
  'jeito-troca-titulo': JeitoAparenciaQuizScene,
  'jeito-meta-menor': JeitoAparenciaQuizScene,
  // Aula 8, "Teste e compartilhe".
  'jeito-publicada-antiga': JeitoPublicadaQuizScene,
  'jeito-republicar': JeitoPublicadaQuizScene,
  'jeito-reinicio': JeitoPublicadaQuizScene,
  // Aula 2, "A sua nave em pixel art".
  'jeito-espelho': JeitoPixelQuizScene,
  'jeito-balde-vaza': JeitoPixelQuizScene,
  'jeito-ampliada': JeitoPixelQuizScene,
  // Aula 3, "O motor que pulsa".
  'jeito-quadros-iguais': JeitoQuadrosQuizScene,
  'jeito-corpo-mexeu': JeitoQuadrosQuizScene,
  'jeito-fps-dobro': JeitoQuadrosQuizScene,
  // Aula 7, "As suas pedras nascem animadas".
  'jeito-relogio-lento': JeitoPedrasQuizScene,
  'jeito-sem-animar': JeitoPedrasQuizScene,
  'jeito-caixa-da-pedra': JeitoPedrasQuizScene,
  // Aula 4, "Um asteroide com formas".
  'jeito-caminho-aberto': JeitoPedraQuizScene,
  'jeito-sem-contorno': JeitoPedraQuizScene,
  'jeito-vetor-ampliado': JeitoPedraQuizScene,
  // Aula 5, "Chamas atrás, crateras que mudam".
  'jeito-chama-na-frente': JeitoPedraQuizScene,
  'jeito-so-pontas': JeitoPedraQuizScene,
  'jeito-pedra-pula': JeitoPedraQuizScene,
  // ⭐ As da próxima aula AQUI.
}

/** As cenas que este registro desenha (o `quiz-cenas-do-manifesto.test.ts` as compara com o core). */
export const JEITO_QUIZ_SCENES = Object.keys(CENAS_DE_PREVISAO_DO_JEITO) as JeitoPredictionScene[]

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoQuizScene({ scene, result }: { scene: string; result: boolean }) {
  if (!isJeitoPredictionScene(scene)) return null
  const Cena = CENAS_DE_PREVISAO_DO_JEITO[scene] as ComponentType<{
    scene: JeitoPredictionScene
    result: boolean
  }>
  return <Cena scene={scene} result={result} />
}
