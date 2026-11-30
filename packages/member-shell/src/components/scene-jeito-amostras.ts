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
  'jeito-aparencia-regra': {
    readouts: [
      { label: 'acertos', value: '19 de 20', tone: 'a' },
      { label: 'vidas', value: '3', tone: 'b' },
      { label: 'velocidade da nave', value: '5', tone: 'plain' },
    ],
    situations: [
      'O jogo está na tela de início, com o título NAVE CONTRA ASTEROIDES. A nave é a Falcão Azul, no cenário Aurora.',
      'A partida está em andamento. A nave é a Exploradora Coral, no cenário Nebulosa. 19 acertos de 20, 1 vida. A caixa de colisão aparece: 42 por 48.',
      'O título agora é PEDRAS DO ESPAÇO, mas a tela de agora não mostra título.',
      'A meta virou 5, e os acertos já chegaram nela: a vitória apareceu.',
    ],
  },
  'jeito-versao-publicada': {
    readouts: [
      { label: 'acertos', value: '20 de 20', tone: 'a' },
      { label: 'vidas', value: '3', tone: 'b' },
      { label: 'versão no Mural', value: 'nenhuma', tone: 'plain' },
    ],
    situations: [
      'A frase da vitória no projeto é "Boa viagem, comandante!". O Mural ainda não tem o jogo. O projeto está na tela de início.',
      'A frase da vitória no projeto é "Voei com a minha nave do meu jeito!". O Mural mostra a versão 12, com a frase "Rota livre, até a próxima!". O projeto está na tela de fim de jogo: 19 acertos, 0 vidas.',
      'A versão nova foi enviada e compartilhada: a cópia do Mural trocou pela versão de agora.',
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
  'jeito-pedras-animadas': {
    readouts: [
      { label: 'relógio de nascer', value: 'a cada 1,5 segundo', tone: 'a' },
      { label: 'animação', value: 'desligada · 16 quadros por segundo', tone: 'b' },
      { label: 'caixa de colisão', value: 'medida no desenho, 37 por 46', tone: 'plain' },
    ],
    situations: [
      'As pedras nascem a cada 1,5 segundo. Ainda não nasceu nenhuma pedra. Cada pedra nova ganha a animação, com 8 quadros por segundo.',
      'Passaram 6 segundos: nasceram 4 pedras, uma a cada 1,5 segundo. Cada pedra nova ganhou a animação, com 16 quadros por segundo.',
      'As pedras nascem a cada 3 segundos. Há 2 pedras na tela, nenhuma animada. As pedras novas nascem sem a animação. A caixa de colisão aparece: medida no desenho, 37 por 46.',
      'As pedras novas vão nascer sem a animação. As pedras que já estão na tela continuam como estavam.',
    ],
  },
  'jeito-vetor-formas': {
    readouts: [
      { label: 'caminho', value: 'fechado · 6 pontos suaves', tone: 'a' },
      { label: 'cores', value: 'preenchimento marrom · contorno Sem cor', tone: 'b' },
      { label: 'tamanho', value: '192 por 192', tone: 'plain' },
    ],
    situations: [
      'A pedra tem 6 pontos e 64 por 64. Todos os pontos são cantos. O caminho está fechado. Preenchimento cinza, contorno escuro.',
      'O ponto 1 ficou suave, mas é uma ponta do caminho aberto: a curva só aparece com o caminho fechado.',
      'A pedra tem 6 pontos e 192 por 192. 6 pontos são suaves. O caminho está aberto entre o ponto 6 e o ponto 1. Preenchimento Sem cor, contorno laranja.',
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
