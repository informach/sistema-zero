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
  'jeito-vetor-formas': {
    readouts: [
      { label: 'caminho', value: 'fechado · 6 curvas', tone: 'a' },
      { label: 'cores', value: 'preenchimento marrom · contorno Sem cor', tone: 'b' },
      { label: 'tamanho', value: '192 por 192', tone: 'plain' },
    ],
    situations: [
      'A pedra tem 6 pontos e 64 por 64. Todos os pontos são cantos. O caminho está fechado. Preenchimento cinza, contorno escuro.',
      'O ponto 1 virou curva, mas é uma ponta do caminho aberto: a curva só aparece com o caminho fechado.',
      'A pedra tem 6 pontos e 192 por 192. 6 pontos estão em curva. O caminho está aberto entre o ponto 6 e o ponto 1. Preenchimento Sem cor, contorno laranja.',
    ],
  },
  'jeito-camadas': {
    readouts: [
      { label: 'lista Camadas', value: 'Crateras, Pedra, Chama', tone: 'a' },
      { label: 'quadro 2', value: 'Só as crateras e as pontas', tone: 'b' },
      { label: 'Prévia', value: 'tocando', tone: 'plain' },
    ],
    situations: [
      'No alto da lista Camadas está a chama; no fim, a pedra. O quadro 2 é igual ao quadro 1. A Prévia está parada.',
      'No quadro 2, as crateras foram um pouquinho para o lado, e as pontas das chamas subiram um pouco.',
      'No alto da lista Camadas estão as crateras; no fim, a chama. No quadro 2, só as crateras e as pontas das chamas mudaram. A Prévia está tocando.',
    ],
  },
  // ⭐ A próxima cena `jeito-*` AQUI.
}
