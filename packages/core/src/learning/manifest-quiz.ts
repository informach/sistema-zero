import { isSkillList } from '../skills'
import {
  CENA_VIVA_PREDICTION_SCENE,
  type CenaVivaPredictionScene,
  type CenaVivaPredictionStage,
  isCenaVivaPredictionStage,
} from './scene/cena-viva-previsao'
import { JEITO_PREDICTION_SCENE_IDS, type JeitoPredictionScene } from './scene/jeito/previsoes'

// ⭐ A Cena Viva no bloco de previsão (Explorador, 11/12/2026): o id `cena-viva` e o palco parado
// (`predictionStage`). O porquê de a lista continuar fechada está em `scene/cena-viva-previsao.ts`.
export {
  CENA_VIVA_PREDICTION_SCENE,
  CENA_VIVA_PREDICTION_SCENE_NAME,
  CENA_VIVA_PREVISAO_CENARIOS,
  CENA_VIVA_PREVISAO_COLUNAS,
  CENA_VIVA_PREVISAO_LINHAS,
  CENA_VIVA_PREVISAO_MAX_ELENCO,
  CENA_VIVA_PREVISAO_MAX_ESTRELAS,
  CENA_VIVA_PREVISAO_PERSONAGENS,
  type CenaVivaPredictionScene,
  type CenaVivaPredictionStage,
  type CenaVivaPrevisaoAtor,
  type CenaVivaPrevisaoCenario,
  type CenaVivaPrevisaoPersonagem,
  cenaVivaPredictionStageInicial,
  copiaDoPalcoDaPrevisao,
  isCenaVivaPredictionStage,
} from './scene/cena-viva-previsao'
// ⭐ As cenas de previsão de O Jogo do Meu Jeito (29/11/2026): a lista ÚNICA, lida pelo members, pelo
// member-shell e pelo admin pelo `@sistemazero/core/learning`.
export {
  isJeitoPredictionScene,
  JEITO_PREDICTION_SCENE_IDS,
  JEITO_PREDICTION_SCENES,
  type JeitoPredictionScene,
} from './scene/jeito/previsoes'

/** Same Markdown fields as the native lesson quiz; validated again by members on import. */
export interface ManifestQuiz {
  kind: 'quiz'
  passingScore: number
  questions: Array<{
    id: string
    predictionScene?:
      | 'garden-touch'
      | 'garden-count'
      | 'garden-repeat'
      | 'lighthouse-order'
      | 'lighthouse-memory'
      | 'lighthouse-door'
      | 'lighthouse-retest'
      | 'island-view'
      | 'island-position'
      | 'island-height'
      | 'island-retest'
      | 'moedas-poucas'
      | 'moedas-igual'
      | 'moedas-volta'
      | 'cabana-so-chave'
      | 'cabana-ou'
      | 'cabana-ordem'
      | 'ponte-a-tempo'
      | 'ponte-atrasado'
      | 'ponte-de-novo'
      | 'simbolos-ordem'
      | 'simbolos-fora'
      | 'simbolos-recomeca'
      | 'escudo-protege'
      | 'escudo-acabou'
      | 'escudo-renova'
      | 'escudo-sem-guarda'
      | 'triplo-juntos'
      | 'triplo-leque'
      | 'triplo-um'
      | 'triplo-grupos'
      | 'inimigo-meio'
      | 'inimigo-segue'
      | 'inimigo-acerta'
      | 'inimigo-limpeza'
      | 'chefao-um-tiro'
      | 'chefao-sem-retirada'
      | 'chefao-sem-guarda'
      | 'chefao-guarda'
      | 'arma-trancada'
      | 'arma-plasma'
      | 'arma-reinicio'
      | 'arma-placar'
      // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista mora em `scene/jeito/previsoes.ts`.
      | JeitoPredictionScene
      // ⭐ A Cena Viva (11/12/2026): o palco parado vem do `predictionStage`.
      | CenaVivaPredictionScene
    /** O palco da Cena Viva antes da previsão: só com `predictionScene: 'cena-viva'`, e obrigatório nela. */
    predictionStage?: CenaVivaPredictionStage
    prompt: string
    choices: { id: string; label: string }[]
    correctChoiceIds: string[]
    explanation?: string
    /** As habilidades que a questão pratica (Mapa de habilidades; nunca vai à criança). */
    skills?: import('../skills').SkillId[]
  }>
}
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= max

/** Quiz formativo com escolha única; cada pergunta pode ter sua própria demonstração. */
export function validatePredictionQuiz(
  questions: readonly {
    predictionScene?: string
    predictionStage?: unknown
    correctChoiceIds?: readonly string[]
  }[],
): string | null {
  if (
    questions.some(
      (q) => q.predictionStage !== undefined && q.predictionScene !== CENA_VIVA_PREDICTION_SCENE,
    )
  )
    return 'O palco da previsão só vale com a cena da Cena Viva'
  if (
    questions.some(
      (q) =>
        q.predictionScene === CENA_VIVA_PREDICTION_SCENE &&
        !isCenaVivaPredictionStage(q.predictionStage),
    )
  )
    return 'Monte o palco da Cena Viva da previsão (cenário e ao menos um personagem, cada um numa casa)'
  if (!questions.some((q) => q.predictionScene !== undefined)) return null
  if (
    questions.some(
      (q) =>
        q.predictionScene !== undefined &&
        ![
          'garden-touch',
          'garden-count',
          'garden-repeat',
          'lighthouse-order',
          'lighthouse-memory',
          'lighthouse-door',
          'lighthouse-retest',
          'island-view',
          'island-position',
          'island-height',
          'island-retest',
          'moedas-poucas',
          'moedas-igual',
          'moedas-volta',
          'cabana-so-chave',
          'cabana-ou',
          'cabana-ordem',
          'ponte-a-tempo',
          'ponte-atrasado',
          'ponte-de-novo',
          'simbolos-ordem',
          'simbolos-fora',
          'simbolos-recomeca',
          'escudo-protege',
          'escudo-acabou',
          'escudo-renova',
          'escudo-sem-guarda',
          'triplo-juntos',
          'triplo-leque',
          'triplo-um',
          'triplo-grupos',
          'inimigo-meio',
          'inimigo-segue',
          'inimigo-acerta',
          'inimigo-limpeza',
          'chefao-um-tiro',
          'chefao-sem-retirada',
          'chefao-sem-guarda',
          'chefao-guarda',
          'arma-trancada',
          'arma-plasma',
          'arma-reinicio',
          'arma-placar',
          ...JEITO_PREDICTION_SCENE_IDS,
          CENA_VIVA_PREDICTION_SCENE,
        ].includes(q.predictionScene ?? ''),
    )
  )
    return 'Cena da previsão inválida'
  if (questions.some((q) => q.correctChoiceIds !== undefined && q.correctChoiceIds.length !== 1))
    return 'Uma previsão precisa de uma única alternativa correta'
  return null
}
export function isManifestQuiz(v: unknown): v is ManifestQuiz {
  if (
    !record(v) ||
    v.kind !== 'quiz' ||
    typeof v.passingScore !== 'number' ||
    !Number.isFinite(v.passingScore) ||
    v.passingScore <= 0 ||
    v.passingScore > 100 ||
    !Array.isArray(v.questions) ||
    v.questions.length < 1 ||
    v.questions.length > 30
  )
    return false
  const ids = new Set<string>()
  const valid = v.questions.every((q) => {
    if (
      !record(q) ||
      !text(q.id, 64) ||
      ids.has(q.id) ||
      !text(q.prompt, 5000) ||
      (q.predictionScene !== undefined &&
        ![
          'garden-touch',
          'garden-count',
          'garden-repeat',
          'lighthouse-order',
          'lighthouse-memory',
          'lighthouse-door',
          'lighthouse-retest',
          'island-view',
          'island-position',
          'island-height',
          'island-retest',
          'moedas-poucas',
          'moedas-igual',
          'moedas-volta',
          'cabana-so-chave',
          'cabana-ou',
          'cabana-ordem',
          'ponte-a-tempo',
          'ponte-atrasado',
          'ponte-de-novo',
          'simbolos-ordem',
          'simbolos-fora',
          'simbolos-recomeca',
          'escudo-protege',
          'escudo-acabou',
          'escudo-renova',
          'escudo-sem-guarda',
          'triplo-juntos',
          'triplo-leque',
          'triplo-um',
          'triplo-grupos',
          'inimigo-meio',
          'inimigo-segue',
          'inimigo-acerta',
          'inimigo-limpeza',
          'chefao-um-tiro',
          'chefao-sem-retirada',
          'chefao-sem-guarda',
          'chefao-guarda',
          'arma-trancada',
          'arma-plasma',
          'arma-reinicio',
          'arma-placar',
          ...JEITO_PREDICTION_SCENE_IDS,
          CENA_VIVA_PREDICTION_SCENE,
        ].includes(q.predictionScene as string)) ||
      !Array.isArray(q.choices) ||
      q.choices.length < 2 ||
      q.choices.length > 20 ||
      !Array.isArray(q.correctChoiceIds) ||
      q.correctChoiceIds.length < 1 ||
      (q.explanation !== undefined && !text(q.explanation, 5000)) ||
      (q.skills !== undefined && !isSkillList(q.skills))
    )
      return false
    ids.add(q.id)
    const choices = new Set<string>()
    if (
      !q.choices.every((c) => {
        if (!record(c) || !text(c.id, 64) || !text(c.label, 2000) || choices.has(c.id)) return false
        choices.add(c.id)
        return true
      })
    )
      return false
    return (
      new Set(q.correctChoiceIds).size === q.correctChoiceIds.length &&
      q.correctChoiceIds.every((id) => typeof id === 'string' && choices.has(id))
    )
  })
  return valid && validatePredictionQuiz(v.questions) === null
}
