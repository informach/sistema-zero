'use client'
import {
  openScene,
  type SceneAction,
  type SceneState,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { JEITO_CAST } from './quiz-jeito-folha-scene'
import { SceneCenarioProvider } from './scene-cenario-context'
import { Note } from './scene-discovery-frame'
import { JeitoPixelGradeStage } from './scene-jeito-pixel-grade'

/** As cenas de previsão da Aula 2 de O Jogo do Meu Jeito ("A sua nave em pixel art", 29/11/2026). */
export type JeitoPixelQuizScene = 'jeito-espelho' | 'jeito-balde-vaza' | 'jeito-ampliada'

const START = { scene: 'jeito-pixel-grade' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const ESPELHO: SceneAction = { type: 'jeito-pixel-espelho', on: true }
const PINTAR: SceneAction = { type: 'jeito-pixel-pintar' }
const BURACO: SceneAction = { type: 'jeito-pixel-borda', buraco: true }
const BALDE: SceneAction = { type: 'jeito-pixel-balde' }
const JOGO: SceneAction = { type: 'jeito-pixel-tamanho', tamanho: 'jogo' }

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-pixel-grade`: o Espelho lado
 * a lado na grade de 16, o Balde de tinta na forma, a nave no tamanho do desenho ou do jogo).
 * - `jeito-espelho`: antes do teste, o espelho ligado e a grade vazia. Depois, "Pintar a asa": os
 *   três quadradinhos da asa esquerda e a cópia na direita.
 * - `jeito-balde-vaza`: antes do teste, a borda com o buraco e a forma sem tinta. Depois, o balde: a
 *   tinta escapa e pinta também o lado de fora.
 * - `jeito-ampliada`: antes do teste, a nave no tamanho do desenho (32 por 32). Depois, no tamanho
 *   do jogo (56 por 64): maior, com os bloquinhos maiores.
 */
export function jeitoPixelQuizState(scene: JeitoPixelQuizScene, revealed: boolean): SceneState {
  if (scene === 'jeito-espelho') return run([ESPELHO, ...(revealed ? [PINTAR] : [])])
  if (scene === 'jeito-balde-vaza') return run([BURACO, ...(revealed ? [BALDE] : [])])
  return run(revealed ? [JOGO] : [])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoPixelQuizScene, readonly [string, string]> = {
  'jeito-espelho': [
    'O Espelho lado a lado está ligado, e a grade está vazia. Agora o Lápis vai pintar três quadradinhos na asa esquerda da nave.',
    'Os três quadradinhos pintados na asa esquerda apareceram também na asa direita, do outro lado do meio.',
  ],
  'jeito-balde-vaza': [
    'A borda da forma tem um buraco de um quadradinho, no lado direito. Agora o Balde de tinta vai ser usado dentro da forma.',
    'A tinta escapou pelo buraco da borda e pintou também o lado de fora da forma.',
  ],
  'jeito-ampliada': [
    'A nave está no tamanho do desenho: 32 por 32 quadradinhos. Agora a nave vai aparecer no tamanho do jogo, 56 por 64.',
    'A nave ficou maior, e cada quadradinho virou um bloquinho maior: a borda continuou em degraus, sem ficar mais lisa.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoPixelQuizScene({
  scene,
  result,
}: {
  scene: JeitoPixelQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoPixelGradeStage state={jeitoPixelQuizState(scene, result)} cast={JEITO_CAST} />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
