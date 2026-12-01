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
import { JeitoPedrasAnimadasStage } from './scene-jeito-pedras-animadas'

/** As cenas de previsão da Aula 7 de O Jogo do Meu Jeito ("As suas pedras nascem animadas"). */
export type JeitoPedrasQuizScene =
  | 'jeito-relogio-lento'
  | 'jeito-sem-animar'
  | 'jeito-caixa-da-pedra'

const START = { scene: 'jeito-pedras-animadas' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const TEMPO: SceneAction = { type: 'jeito-pedras-tempo' }
const NASCER_3: SceneAction = { type: 'jeito-pedras-nascer', segundos: 3 }
const TIRAR: SceneAction = { type: 'jeito-pedras-animar', on: false }
const MOSTRAR: SceneAction = { type: 'jeito-pedras-mostrar-caixa', on: true }
const CHEIA: SceneAction = { type: 'jeito-pedras-caixa', caixa: 'cheia' }

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-pedras-animadas`: o relógio
 * de nascer, a velocidade da animação, a animação de cada pedra nova e a caixa de colisão).
 * - `jeito-relogio-lento`: antes do teste, 6 segundos com o relógio de 1,5 s (4 pedras animadas a 8).
 *   Depois, mais 6 segundos com o relógio de 3 s e a mesma animação: 2 pedras, as crateras e as chamas
 *   mexendo no mesmo ritmo.
 * - `jeito-sem-animar`: antes do teste, 6 segundos com as pedras animadas. Depois, mais 6 segundos
 *   sem a animação logo depois de criar: as pedras novas espremidas e paradas.
 * - `jeito-caixa-da-pedra`: antes do teste, a caixa medida no desenho à vista (o tiro na borda passa).
 *   Depois, a caixa de 100%: o quadrado inteiro, 48 por 48, e o tiro na borda acerta.
 */
export function jeitoPedrasQuizState(scene: JeitoPedrasQuizScene, revealed: boolean): SceneState {
  if (scene === 'jeito-relogio-lento') return run([TEMPO, ...(revealed ? [NASCER_3, TEMPO] : [])])
  if (scene === 'jeito-sem-animar') return run([TEMPO, ...(revealed ? [TIRAR, TEMPO] : [])])
  return run([MOSTRAR, ...(revealed ? [CHEIA] : [])])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoPedrasQuizScene, readonly [string, string]> = {
  'jeito-relogio-lento': [
    'As pedras nascem a cada 1,5 segundo: em 6 segundos, nasceram 4 pedras, cada uma animada com 8 quadros por segundo: as crateras e as chamas mexem. Agora o relógio de nascer vai passar para 3 segundos, e a animação continua com 8 quadros por segundo.',
    'Com o relógio de 3 segundos, nasceram só 2 pedras nos mesmos 6 segundos, e as crateras e as chamas de cada uma continuaram mexendo com 8 quadros por segundo.',
  ],
  'jeito-sem-animar': [
    'Cada pedra nasce com a imagem minha-pedra e ganha a animação logo depois: nas 4 pedras, as crateras e as chamas mexem. Agora as pedras novas vão nascer sem a animação.',
    'Sem a animação, cada pedra nova mostrou a folha inteira, com os dois quadros espremidos no quadrado da pedra, parada.',
  ],
  'jeito-caixa-da-pedra': [
    'A pedra desenhada tem espaço vazio em volta. A caixa à vista é a medida no desenho, 37 por 46, e um tiro passa perto da borda do quadrado da pedra. Agora cada pedra vai nascer com a caixa de 100%.',
    'Com a caixa de 100%, a área que bate é o quadrado inteiro da pedra, 48 por 48, e o tiro na borda acertou a pedra.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoPedrasQuizScene({
  scene,
  result,
}: {
  scene: JeitoPedrasQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoPedrasAnimadasStage state={jeitoPedrasQuizState(scene, result)} cast={JEITO_CAST} />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
