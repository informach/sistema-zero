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
import { JeitoVersaoPublicadaStage } from './scene-jeito-versao-publicada'

/** As cenas de previsão da Aula 8 de O Jogo do Meu Jeito ("Teste e compartilhe", 29/11/2026). */
export type JeitoPublicadaQuizScene =
  | 'jeito-publicada-antiga'
  | 'jeito-republicar'
  | 'jeito-reinicio'

const START = { scene: 'jeito-versao-publicada' } as const
const run = (actions: SceneAction[]) =>
  actions.reduce<SceneState>((s, a) => stepScene(START, s, a), openScene(START))
const PUBLICAR: SceneAction = { type: 'jeito-publicada-publicar' }
const FRASE_NOVA: SceneAction = {
  type: 'jeito-publicada-frase',
  frase: 'Voei com a minha nave do meu jeito!',
}
const ENTER: SceneAction = { type: 'jeito-publicada-enter' }
const VITORIA: SceneAction[] = Array.from({ length: 20 }, () => ({
  type: 'jeito-publicada-acertar' as const,
}))

/**
 * O caso de cada pergunta, rodado no MESMO motor da experiência (`jeito-versao-publicada`).
 * - `jeito-publicada-antiga`: antes do teste, o jogo publicado (o projeto e o Mural iguais).
 *   Depois, a frase da vitória muda no projeto: o Mural continua com a antiga.
 * - `jeito-republicar`: antes do teste, a frase nova no projeto e a antiga no Mural. Depois,
 *   enviar a versão nova e compartilhar outra vez: o Mural mostra a frase nova (versão 2).
 * - `jeito-reinicio`: antes do teste, o projeto na tela da vitória, com 20 acertos. Depois, o
 *   Enter: a abertura de volta, com zero acertos e três vidas.
 */
export function jeitoPublicadaQuizState(
  scene: JeitoPublicadaQuizScene,
  revealed: boolean,
): SceneState {
  if (scene === 'jeito-publicada-antiga') return run([PUBLICAR, ...(revealed ? [FRASE_NOVA] : [])])
  if (scene === 'jeito-republicar')
    return run([PUBLICAR, FRASE_NOVA, ...(revealed ? [PUBLICAR] : [])])
  return run([PUBLICAR, ENTER, ...VITORIA, ...(revealed ? [ENTER] : [])])
}

/** O que cada caso mostra, antes e depois do teste (a mesma frase vai ao leitor de tela). */
const DESCRICOES: Record<JeitoPublicadaQuizScene, readonly [string, string]> = {
  'jeito-publicada-antiga': [
    'O jogo foi enviado e compartilhado: o projeto e o Mural têm a mesma frase da vitória, "Boa viagem, comandante!". Agora a frase vai mudar no projeto.',
    'A frase do projeto virou "Voei com a minha nave do meu jeito!", e o Mural continuou com "Boa viagem, comandante!", a frase do instante em que o jogo foi compartilhado.',
  ],
  'jeito-republicar': [
    'O projeto tem a frase "Voei com a minha nave do meu jeito!", e o Mural ainda mostra "Boa viagem, comandante!". Agora a versão nova vai ser enviada à equipe e compartilhada outra vez.',
    'Com a versão nova enviada e compartilhada, a cópia do Mural trocou pela versão 2, com a frase "Voei com a minha nave do meu jeito!".',
  ],
  'jeito-reinicio': [
    'O projeto está na tela da vitória, com 20 acertos e 3 vidas. Agora o Enter vai ser usado na tela do resultado.',
    'O Enter recomeçou o jogo: a abertura voltou, com zero acertos e três vidas.',
  ],
}

/** A demonstração é a mesma para qualquer resposta; quem corrige é o servidor. */
export function JeitoPublicadaQuizScene({
  scene,
  result,
}: {
  scene: JeitoPublicadaQuizScene
  result: boolean
}) {
  return (
    <div className="sz-discovery-quiz-scene" aria-live="polite" data-jeito-quiz={scene}>
      <SceneCenarioProvider cenario="nave">
        <JeitoVersaoPublicadaStage
          state={jeitoPublicadaQuizState(scene, result)}
          cast={JEITO_CAST}
        />
      </SceneCenarioProvider>
      <Note label={result ? 'O que aconteceu' : 'Antes do teste'}>
        {DESCRICOES[scene][result ? 1 : 0]}
      </Note>
    </div>
  )
}
