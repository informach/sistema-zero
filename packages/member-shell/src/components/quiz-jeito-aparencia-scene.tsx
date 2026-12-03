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
import { JeitoAparenciaRegraStage } from './scene-jeito-aparencia-regra'

/** As cenas de previsão da Aula 1 de O Jogo do Meu Jeito ("Um jogo do seu jeito", 29/11/2026). */
export type JeitoAparenciaQuizScene = 'jeito-troca-nave' | 'jeito-troca-titulo' | 'jeito-meta-menor'

const START = { scene: 'jeito-aparencia-regra' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const ENTER: SceneAction = { type: 'jeito-aparencia-enter' }
const ACERTAR: SceneAction = { type: 'jeito-aparencia-acertar' }
const BATIDA: SceneAction = { type: 'jeito-aparencia-batida' }
const CAIXA: SceneAction = { type: 'jeito-aparencia-caixa', on: true }
const ARRAIA: SceneAction = { type: 'jeito-aparencia-nave', nave: 'arraia' }
const TITULO: SceneAction = { type: 'jeito-aparencia-titulo', titulo: 'ROTA DO MEU JEITO' }
const META_5: SceneAction = { type: 'jeito-aparencia-meta', meta: 5 }
const QUATRO = [ACERTAR, ACERTAR, ACERTAR, ACERTAR]

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-aparencia-regra`).
 * - `jeito-troca-nave`: antes do teste, a partida com a Falcão Azul e a caixa à vista. Depois, a
 *   Arraia Lilás no lugar, e uma pedra bate nela: a mesma caixa, uma vida a menos.
 * - `jeito-troca-titulo`: antes do teste, a tela de início com o título ROTA DO MEU JEITO. Depois,
 *   o Enter: a partida começa sem título.
 * - `jeito-meta-menor`: antes do teste, a meta 5 e a partida com 4 acertos. Depois, o quinto
 *   acerto: a vitória.
 */
export function jeitoAparenciaQuizState(
  scene: JeitoAparenciaQuizScene,
  revealed: boolean,
): SceneState {
  if (scene === 'jeito-troca-nave')
    return run([ENTER, CAIXA, ...(revealed ? [ARRAIA, BATIDA] : [])])
  if (scene === 'jeito-troca-titulo') return run([TITULO, ...(revealed ? [ENTER] : [])])
  return run([META_5, ENTER, ...QUATRO, ...(revealed ? [ACERTAR] : [])])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoAparenciaQuizScene, readonly [string, string]> = {
  'jeito-troca-nave': [
    'A partida está com a Falcão Azul, e a caixa de colisão está à vista: 42 por 48. Agora a nave vai trocar para a Arraia Lilás, do mesmo tamanho, e uma pedra vem na direção da nave.',
    'Com a Arraia Lilás, a caixa de colisão continuou com 42 por 48, e a pedra bateu na nave: 2 vidas.',
  ],
  'jeito-troca-titulo': [
    'A tela de início mostra o título ROTA DO MEU JEITO. Agora o Enter vai começar a partida.',
    'A partida começou, e o título não aparece mais: o título fica só na tela de início.',
  ],
  'jeito-meta-menor': [
    'A meta do jogo agora é 5, e a partida está com 4 acertos. Agora o tiro vai acertar mais uma pedra.',
    'O quinto acerto chegou na meta, e a vitória apareceu.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoAparenciaQuizScene({
  scene,
  result,
}: {
  scene: JeitoAparenciaQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoAparenciaRegraStage
          state={jeitoAparenciaQuizState(scene, result)}
          cast={JEITO_CAST}
        />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
