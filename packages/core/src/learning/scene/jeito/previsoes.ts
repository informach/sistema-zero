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
  // Aula 1, "Um jogo do seu jeito" (motor `jeito-aparencia-regra`).
  'jeito-troca-nave': 'Meu Jeito, Aula 1: a Arraia Lilás no lugar da Falcão Azul',
  'jeito-troca-titulo': 'Meu Jeito, Aula 1: o título novo depois do Enter',
  'jeito-meta-menor': 'Meu Jeito, Aula 1: o quinto acerto com a meta 5',
  // Aula 8, "Teste e compartilhe" (motor `jeito-versao-publicada`).
  'jeito-publicada-antiga': 'Meu Jeito, Aula 8: o Mural depois de mudar o projeto',
  'jeito-republicar': 'Meu Jeito, Aula 8: o Mural depois de enviar e compartilhar outra vez',
  'jeito-reinicio': 'Meu Jeito, Aula 8: o Enter na tela do resultado',
  // Aula 2, "A sua nave em pixel art" (motor `jeito-pixel-grade`).
  'jeito-espelho': 'Meu Jeito, Aula 2: o espelho lado a lado na asa',
  'jeito-balde-vaza': 'Meu Jeito, Aula 2: o balde de tinta com um buraco na borda',
  'jeito-ampliada': 'Meu Jeito, Aula 2: a nave de 32 por 32 ampliada no jogo',
  // Aula 3, "O motor que pulsa" (motor `jeito-quadros`).
  'jeito-quadros-iguais': 'Meu Jeito, Aula 3: a Prévia com os dois quadros iguais',
  'jeito-corpo-mexeu': 'Meu Jeito, Aula 3: a nave inteira para o lado no quadro 2',
  'jeito-fps-dobro': 'Meu Jeito, Aula 3: a velocidade de 8 para 16 quadros por segundo',
  // Aula 7, "As suas pedras nascem animadas" (motor `jeito-pedras-animadas`).
  'jeito-relogio-lento': 'Meu Jeito, Aula 7: o relógio das pedras de 1,5 para 3 segundos',
  'jeito-sem-animar': 'Meu Jeito, Aula 7: as pedras sem o Animar sprite',
  'jeito-caixa-da-pedra': 'Meu Jeito, Aula 7: o tiro na borda com a caixa de 100%',
  // Aula 4, "Um asteroide com formas" (motor `jeito-vetor-formas`).
  'jeito-caminho-aberto': 'Meu Jeito, Aula 4: o caminho da pedra aberto',
  'jeito-sem-contorno': 'Meu Jeito, Aula 4: o contorno da pedra em Sem cor',
  'jeito-vetor-ampliado': 'Meu Jeito, Aula 4: a pedra de vetor ampliada',
  // Aula 5, "Chamas atrás, crateras que mudam" (motor `jeito-camadas`).
  'jeito-chama-na-frente': 'Meu Jeito, Aula 5: a chama no alto da lista Camadas',
  'jeito-so-pontas': 'Meu Jeito, Aula 5: o quadro 2 com só as crateras e as pontas',
  'jeito-pedra-pula': 'Meu Jeito, Aula 5: o quadro 2 com a pedra inteira em outro lugar',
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
