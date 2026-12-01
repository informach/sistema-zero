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
import { JeitoCamadasStage } from './scene-jeito-camadas'
import { JeitoVetorFormasStage } from './scene-jeito-vetor-formas'

/**
 * As cenas de previsão das Aulas 4 e 5 de O Jogo do Meu Jeito ("Um asteroide com formas" e "Chamas
 * atrás, crateras que mudam", 29/11/2026): a pedra de vetor e as camadas da pedra.
 */
export type JeitoPedraQuizScene =
  | 'jeito-caminho-aberto'
  | 'jeito-sem-contorno'
  | 'jeito-vetor-ampliado'
  | 'jeito-chama-na-frente'
  | 'jeito-so-pontas'
  | 'jeito-pedra-pula'

const VETOR = { scene: 'jeito-vetor-formas' } as const
const CAMADAS = { scene: 'jeito-camadas' } as const
const run = (start: typeof VETOR | typeof CAMADAS, actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(start, s, a), openScene(start))
const ABRIR: SceneAction = { type: 'jeito-vetor-caminho', aberto: true }
const SEM_CONTORNO: SceneAction = { type: 'jeito-vetor-contorno', cor: 'sem-cor' }
const AMPLIAR: SceneAction = { type: 'jeito-vetor-tamanho', tamanho: 192 }
const CHAMA_NO_FUNDO: SceneAction[] = [{ type: 'jeito-camadas-fundo' }]
const CHAMA_NA_FRENTE: SceneAction = { type: 'jeito-camadas-frente' }
const DETALHES: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'detalhes' }
const INTEIRA: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'inteira' }
const REPRODUZIR: SceneAction = { type: 'jeito-camadas-previa', on: true }

const DAS_CAMADAS = new Set<JeitoPedraQuizScene>([
  'jeito-chama-na-frente',
  'jeito-so-pontas',
  'jeito-pedra-pula',
])

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência da aula.
 * - `jeito-caminho-aberto` (`jeito-vetor-formas`): antes do teste, a pedra fechada, cinza, com o
 *   contorno escuro. Depois, o caminho aberto: a pedra continua cinza por dentro, e a linha do
 *   contorno não passa mais entre o ponto 6 e o ponto 1 (o Pinta real).
 * - `jeito-sem-contorno`: antes, a pedra cinza com o Contorno escuro. Depois, o Contorno em Sem cor:
 *   cinza, sem a linha da borda.
 * - `jeito-vetor-ampliado`: antes, a pedra em 64 por 64. Depois, em 192 por 192, com a borda lisa.
 * - `jeito-chama-na-frente` (`jeito-camadas`): antes, a chama no fim da lista Camadas. Depois, a
 *   chama de volta ao alto da lista, como a desenhada por último: na frente da pedra.
 * - `jeito-so-pontas`: a chama atrás da pedra e o quadro 2 com só as crateras e as pontas mudadas;
 *   antes, a Prévia parada; depois, tocando.
 * - `jeito-pedra-pula`: o mesmo, com a pedra inteira levada para baixo no quadro 2.
 */
export function jeitoPedraQuizState(scene: JeitoPedraQuizScene, revealed: boolean): SceneState {
  const depois = (a: SceneAction) => (revealed ? [a] : [])
  switch (scene) {
    case 'jeito-caminho-aberto':
      return run(VETOR, depois(ABRIR))
    case 'jeito-sem-contorno':
      return run(VETOR, depois(SEM_CONTORNO))
    case 'jeito-vetor-ampliado':
      return run(VETOR, depois(AMPLIAR))
    case 'jeito-chama-na-frente':
      return run(CAMADAS, [...CHAMA_NO_FUNDO, ...depois(CHAMA_NA_FRENTE)])
    case 'jeito-so-pontas':
      return run(CAMADAS, [...CHAMA_NO_FUNDO, DETALHES, ...depois(REPRODUZIR)])
    case 'jeito-pedra-pula':
      return run(CAMADAS, [...CHAMA_NO_FUNDO, INTEIRA, ...depois(REPRODUZIR)])
  }
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoPedraQuizScene, readonly [string, string]> = {
  'jeito-caminho-aberto': [
    'A pedra de vetor está com o caminho fechado, o Preenchimento cinza e o Contorno escuro. Agora o caminho vai ser aberto entre o ponto 6 e o ponto 1.',
    'Com o caminho aberto, a pedra continuou cinza por dentro, mas a linha do contorno não passa mais entre o ponto 6 e o ponto 1.',
  ],
  'jeito-sem-contorno': [
    'A pedra de vetor está com o Preenchimento cinza e o Contorno escuro. Agora o Contorno vai ficar em Sem cor.',
    'Com o Contorno em Sem cor, a pedra continuou cinza por dentro, só sem a linha escura da borda.',
  ],
  'jeito-vetor-ampliado': [
    'A pedra de vetor está com 64 por 64, o tamanho do quadro em que foi desenhada. Agora a pedra vai ficar com 192 por 192.',
    'Com 192 por 192, a borda da pedra continuou lisinha: os pontos e as curvas foram desenhados de novo no tamanho novo.',
  ],
  'jeito-chama-na-frente': [
    'A chama está no fim da lista Camadas. Agora a chama vai para o alto da lista, como quando é desenhada por último.',
    'No alto da lista Camadas, a chama apareceu na frente da pedra, cobrindo um pedaço da pedra.',
  ],
  'jeito-so-pontas': [
    'No quadro 2, só as crateras e as pontas das chamas mudaram um pouquinho. Agora a Prévia vai tocar.',
    'A Prévia tocou: a pedra ficou no lugar, e as crateras e as chamas mexeram. A pedra parece viva.',
  ],
  'jeito-pedra-pula': [
    'No quadro 2, a pedra inteira foi levada para baixo, com as chamas e as crateras. Agora a Prévia vai tocar.',
    'A Prévia tocou: a pedra inteira pulou para cima e para baixo a cada troca de quadro.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoPedraQuizScene({
  scene,
  result,
}: {
  scene: JeitoPedraQuizScene
  result: boolean
}) {
  const state = jeitoPedraQuizState(scene, result)
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        {DAS_CAMADAS.has(scene) ? (
          <JeitoCamadasStage state={state} cast={JEITO_CAST} />
        ) : (
          <JeitoVetorFormasStage state={state} cast={JEITO_CAST} />
        )}
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
