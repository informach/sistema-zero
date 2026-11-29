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
import { JeitoQuadrosStage } from './scene-jeito-quadros'

/** As cenas de previsão da Aula 3 de O Jogo do Meu Jeito ("O motor que pulsa", 29/11/2026). */
export type JeitoQuadrosQuizScene = 'jeito-quadros-iguais' | 'jeito-corpo-mexeu' | 'jeito-fps-dobro'

const START = { scene: 'jeito-quadros' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const TOCAR: SceneAction = { type: 'jeito-quadros-tocar', on: true }
const CORPO: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'corpo' }
const FOGO: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'fogo' }
const DOBRO: SceneAction = { type: 'jeito-quadros-fps', fps: 16 }

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-quadros`: os dois quadros da
 * animação voando, a Prévia e a velocidade). No palco, a Prévia troca os quadros enquanto toca.
 * - `jeito-quadros-iguais`: antes do teste, os quadros iguais e a Prévia parada. Depois, a Prévia
 *   tocando: a nave parada.
 * - `jeito-corpo-mexeu`: antes do teste, a nave inteira para o lado no quadro 2 e a Prévia parada.
 *   Depois, a Prévia tocando: a nave treme de um lado para o outro.
 * - `jeito-fps-dobro`: antes do teste, só o fogo mudando e a Prévia tocando a 8 quadros por segundo.
 *   Depois, 16: o motor pulsa duas vezes mais rápido.
 */
export function jeitoQuadrosQuizState(scene: JeitoQuadrosQuizScene, revealed: boolean): SceneState {
  if (scene === 'jeito-quadros-iguais') return run(revealed ? [TOCAR] : [])
  if (scene === 'jeito-corpo-mexeu') return run([CORPO, ...(revealed ? [TOCAR] : [])])
  return run([FOGO, TOCAR, ...(revealed ? [DOBRO] : [])])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoQuadrosQuizScene, readonly [string, string]> = {
  'jeito-quadros-iguais': [
    'Os dois quadros da animação voando estão iguaizinhos, e a Prévia está parada. Agora a Prévia vai tocar.',
    'A Prévia trocou um quadro pelo outro, mas a nave ficou parada: com quadros iguais, não há movimento para ver.',
  ],
  'jeito-corpo-mexeu': [
    'No quadro 2, a nave inteira foi arrastada dois quadradinhos para o lado, junto com o fogo. Agora a Prévia vai tocar.',
    'A nave pulou de um lado para o outro, sem parar, e pareceu tremer. Para o motor pulsar, só o fogo muda.',
  ],
  'jeito-fps-dobro': [
    'Só o fogo muda no quadro 2, e a Prévia toca 8 quadros por segundo. Agora a velocidade vai para 16.',
    'Com 16 quadros por segundo, cada quadro ficou metade do tempo na tela, e o motor pulsou duas vezes mais rápido.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoQuadrosQuizScene({
  scene,
  result,
}: {
  scene: JeitoQuadrosQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoQuadrosStage state={jeitoQuadrosQuizState(scene, result)} cast={JEITO_CAST} />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
