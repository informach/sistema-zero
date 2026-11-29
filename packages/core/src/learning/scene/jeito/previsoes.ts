/**
 * ⭐ As cenas de previsão dos quizzes de O Jogo do Meu Jeito reescrito (29/11/2026): três por aula,
 * todas com o prefixo `jeito-`. O member-shell as desenha rodando o motor da experiência da aula
 * (`quiz-jeito-scene.tsx`), antes e depois do teste.
 *
 * Esta lista é a ÚNICA: o tipo `predictionScene` do core, do members, do member-shell e do admin, o
 * validador do manifesto, o DTO do members, a importação e o construtor de quiz do admin leem daqui.
 * O texto é o nome da opção no construtor de quiz do admin.
 *
 * ⚠️ Módulo FOLHA: o `manifest-quiz.ts` o reexporta pelo `@sistemazero/core/learning`.
 */
export const JEITO_PREDICTION_SCENES = {
  // Aula 6, "A sua nave no jogo" (motor `jeito-folha-quadros`).
  'jeito-folha-espremida': 'Meu Jeito, Aula 6: a imagem de dois quadros sem folha',
  'jeito-quadro-errado': 'Meu Jeito, Aula 6: a folha com o quadro de 16',
  'jeito-caixa-da-nave': 'Meu Jeito, Aula 6: a caixa de colisão com o desenho novo',
  // Aula 7, "As suas pedras nascem animadas" (motor `jeito-pedras-animadas`).
  'jeito-relogio-lento': 'Meu Jeito, Aula 7: o relógio das pedras de 1,5 para 3 segundos',
  'jeito-sem-animar': 'Meu Jeito, Aula 7: as pedras sem o Animar sprite',
  'jeito-caixa-da-pedra': 'Meu Jeito, Aula 7: o tiro na borda com a caixa de 100%',
  // ⭐ Acrescente as cenas de previsão da próxima aula AQUI, no fim.
} as const
export type JeitoPredictionScene = keyof typeof JEITO_PREDICTION_SCENES
export const JEITO_PREDICTION_SCENE_IDS = Object.keys(JEITO_PREDICTION_SCENES) as [
  JeitoPredictionScene,
  ...JeitoPredictionScene[],
]

/** A cena de previsão é uma das do Meu Jeito? */
export function isJeitoPredictionScene(scene: unknown): scene is JeitoPredictionScene {
  return typeof scene === 'string' && Object.hasOwn(JEITO_PREDICTION_SCENES, scene)
}
