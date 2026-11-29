import type { JeitoSceneId, SceneReading } from '@sistemazero/core/learning/scene'

/**
 * ⭐ Os exemplos da faixa e da frase das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026),
 * que o `scene-display-samples.ts` espalha. Textos para medir a moldura, não passos do motor.
 * ⚠️ Módulo folha (só tipos): o `scene-display-samples` monta a tabela na carga do módulo.
 */
export const AMOSTRAS_DO_JEITO: Readonly<
  Record<JeitoSceneId, { readouts: readonly SceneReading[]; situations: readonly string[] }>
> = {
  'jeito-folha-quadros': {
    readouts: [
      { label: 'imagem', value: 'folha de quadros', tone: 'a' },
      { label: 'quadro', value: '16 por 16 · 8 quadros', tone: 'b' },
      { label: 'caixa de colisão', value: '42 por 48', tone: 'plain' },
    ],
    situations: [
      'A nave usa a imagem de antes. A animação está parada.',
      'A imagem minha-nave entrou como imagem simples: a nave mostra a imagem inteira, com as duas naves lado a lado no tamanho de uma.',
      'A folha foi cortada em quadros de 64 por 64: 1 quadro, maior que a imagem, com as duas naves dentro.',
      'A folha está cortada em quadros de 32 por 32: 2 quadros. A animação está ligada, com 12 quadros por segundo. A caixa de colisão aparece: 42 por 48.',
    ],
  },
  'jeito-pixel-grade': {
    readouts: [
      { label: 'espelho', value: 'desligado', tone: 'a' },
      { label: 'borda', value: 'com buraco', tone: 'b' },
      { label: 'nave', value: '56 por 64', tone: 'plain' },
    ],
    situations: [
      'O Espelho lado a lado está desligado. A grade do espelho está vazia. A borda da forma está fechada. A forma está sem tinta. A nave aparece em 32 por 32.',
      'O Lápis pintou três quadradinhos na asa esquerda, com o Espelho lado a lado desligado.',
      'O Espelho lado a lado está ligado. As duas asas têm o traço. A borda da forma tem um buraco. 73 quadradinhos estão com tinta. A nave aparece em 56 por 64.',
    ],
  },
  'jeito-quadros': {
    readouts: [
      { label: 'quadro 2', value: 'a nave inteira muda', tone: 'a' },
      { label: 'Prévia', value: 'tocando', tone: 'b' },
      { label: 'velocidade', value: '16 quadros por segundo', tone: 'plain' },
    ],
    situations: [
      'Os dois quadros estão iguais. A Prévia está parada, com a velocidade em 8 quadros por segundo.',
      'No quadro 2, a nave inteira foi para o lado 2 quadradinhos, junto com o fogo mais comprido.',
      'No quadro 2, a nave inteira está mais para o lado. A Prévia está tocando, com 16 quadros por segundo.',
    ],
  },
  // ⭐ A próxima cena `jeito-*` AQUI.
}
