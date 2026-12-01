'use client'
import {
  openScene,
  type SceneAction,
  type SceneCast,
  type SceneState,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { SceneCenarioProvider } from './scene-cenario-context'
import { Note } from './scene-discovery-frame'
import { JeitoFolhaQuadrosStage } from './scene-jeito-folha-quadros'

/** As cenas de previsão da Aula 6 de O Jogo do Meu Jeito ("A sua nave no jogo", 29/11/2026). */
export type JeitoFolhaQuizScene =
  | 'jeito-folha-espremida'
  | 'jeito-quadro-errado'
  | 'jeito-caixa-da-nave'

/** O elenco da aula: a nave (a de antes é a figura do herói) e o asteroide. */
export const JEITO_CAST: SceneCast = {
  hero: { name: 'nave', gender: 'f' },
  obstacle: { name: 'asteroide', gender: 'm' },
}

const START = { scene: 'jeito-folha-quadros' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const SIMPLES: SceneAction = { type: 'jeito-folha-simples' }
const QUADRO_32: SceneAction = { type: 'jeito-folha-carregar', quadro: 32 }
const QUADRO_16: SceneAction = { type: 'jeito-folha-carregar', quadro: 16 }
const CAIXA: SceneAction = { type: 'jeito-folha-caixa', on: true }

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-folha-quadros`: a imagem de
 * antes; a imagem nova como imagem simples ou folha de quadros; a caixa de colisão em 75%).
 * - `jeito-folha-espremida`: antes do teste, a nave com a imagem de antes. Depois, a imagem
 *   minha-nave como imagem simples: as duas naves espremidas no tamanho de uma.
 * - `jeito-quadro-errado`: antes do teste, a folha no Quadro 32 (uma nave inteira por quadro).
 *   Depois, o Quadro 16: oito quadros, cada um com um pedaço da nave.
 * - `jeito-caixa-da-nave`: antes do teste, a imagem de antes com a caixa à vista. Depois, a folha
 *   nova no Quadro 32: o desenho mudou e a caixa continua 42 por 48.
 */
export function jeitoFolhaQuizState(scene: JeitoFolhaQuizScene, revealed: boolean): SceneState {
  if (scene === 'jeito-folha-espremida') return run(revealed ? [SIMPLES] : [])
  if (scene === 'jeito-quadro-errado') return run([QUADRO_32, ...(revealed ? [QUADRO_16] : [])])
  return run([CAIXA, ...(revealed ? [QUADRO_32] : [])])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoFolhaQuizScene, readonly [string, string]> = {
  'jeito-folha-espremida': [
    'A nave do jogo ainda usa a imagem de antes. A imagem minha-nave tem duas naves lado a lado, e agora a imagem minha-nave vai entrar no jogo como imagem simples, sem folha de quadros.',
    'Como imagem simples, a nave mostrou a imagem inteira: as duas naves juntas, espremidas no tamanho de uma nave só.',
  ],
  'jeito-quadro-errado': [
    'A folha está carregada com quadros de 32 por 32: 2 quadros, cada um com uma nave inteira. Agora o tamanho do quadro vai mudar para 16.',
    'Com quadros de 16 por 16, a folha virou 8 quadros, e cada quadro pegou só um pedaço da nave. A nave do jogo apareceu em pedaços.',
  ],
  'jeito-caixa-da-nave': [
    'A nave usa a imagem de antes, e a caixa de colisão está à vista: 42 por 48. Agora a nave vai trocar de desenho e usar a folha minha-nave.',
    'O desenho da nave mudou, mas a caixa de colisão continuou com 42 por 48: 75% do tamanho da nave no jogo.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoFolhaQuizScene({
  scene,
  result,
}: {
  scene: JeitoFolhaQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoFolhaQuadrosStage state={jeitoFolhaQuizState(scene, result)} cast={JEITO_CAST} />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
