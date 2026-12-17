import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 2 (arquivo do agente deste grupo), como os protótipos
 * aprovados `A05-Gira`, `A06-Passos`, `A07-Montar` e `A08-Fitas`: o `prompt` é a fala de abertura
 * do momento, as dicas são as do protótipo (com uma segunda curta), `rever` é a frase-chave do
 * vídeo e a `explanation` é a fala da festa.
 */
export const A2_AULAS: AulasFaiscaDoGrupo = {
  // A05 · A forma continua quando gira
  5: [
    {
      prompt: 'Toque em cada lado do triângulo. Vamos contar!',
      hints: [
        'Toque em cada lado reto do triângulo. Conte junto.',
        'Depois de contar, aperte Girar.',
        'Girar não muda os lados. Se quiser, conte de novo.',
      ],
      rever:
        'No vídeo: vire a ponta do triângulo para outro lado. Ele continua com três lados retos e três cantos.',
      config: {
        mechanic: 'aula_gira',
        momento: 1,
        pontos: [
          [60, 320],
          [366, 320],
          [150, 70],
        ],
        cartas: [2, 3, 4],
      },
      solution: {
        mechanic: 'aula_gira',
        lados: 3,
        explanation: 'Girou e continua com três lados. Ainda é um triângulo!',
      },
    },
    {
      prompt: 'Toque em todos os triângulos, até os que viraram.',
      hints: [
        'Conte os lados de cada figura. Triângulo tem três.',
        'Ponta para cima, para baixo ou deitado: todos têm três lados.',
      ],
      rever:
        'No vídeo: gire um quadrado e passe o dedo pelos quatro lados. Girar não muda os lados.',
      config: {
        mechanic: 'aula_gira',
        momento: 2,
        figuras: [
          {
            forma: 'triangulo',
            nome: 'triângulo de ponta para cima',
            cor: 'laranja',
            pontos: [
              [100, 14],
              [186, 166],
              [14, 166],
            ],
          },
          {
            forma: 'quadrado',
            nome: 'quadrado girado',
            cor: 'azul',
            pontos: [
              [100, 8],
              [184, 90],
              [100, 172],
              [16, 90],
            ],
          },
          { forma: 'circulo', nome: 'círculo', cor: 'rosa' },
          {
            forma: 'retangulo',
            nome: 'retângulo',
            cor: 'ciano',
            pontos: [
              [8, 44],
              [192, 44],
              [192, 136],
              [8, 136],
            ],
          },
          {
            forma: 'triangulo',
            nome: 'triângulo deitado',
            cor: 'roxo',
            pontos: [
              [22, 14],
              [22, 166],
              [190, 104],
            ],
          },
          {
            forma: 'triangulo',
            nome: 'triângulo de ponta para baixo',
            cor: 'verde',
            pontos: [
              [14, 20],
              [186, 20],
              [116, 170],
            ],
          },
        ],
      },
      solution: {
        mechanic: 'aula_gira',
        triangulos: [0, 4, 5],
        explanation: 'Você achou os três triângulos, até os que viraram! Aula feita!',
      },
    },
  ],
  // A06 · Do começo até o destino
  6: [
    {
      prompt: 'Avance dois espaços: leve a Debinha até onde ela chega.',
      hints: [
        'A Debinha está no começo. Pule uma pedra de cada vez: um passo, dois passos.',
        'A pedra do começo não é passo.',
      ],
      rever:
        'No vídeo: este é o começo, ainda não dei nenhum passo. Avancei dois espaços e cheguei ao terceiro lugar.',
      config: { mechanic: 'aula_passos', momento: 1, pedras: 6, inicio: 0, passos: 2 },
      solution: {
        mechanic: 'aula_passos',
        chegada: 2,
        explanation: 'Isso! Dois passos: ela chegou na terceira pedra.',
      },
    },
    {
      prompt: 'Avance cinco espaços: leve a Debinha até onde ela chega.',
      hints: [
        'Comece a contar no primeiro pulo, não na pedra do começo.',
        'Cada pulo para a pedra vizinha é um passo.',
      ],
      rever: 'No vídeo: a pedra do começo não conta. Cada pulo para a pedra vizinha é um passo.',
      config: { mechanic: 'aula_passos', momento: 2, pedras: 7, inicio: 0, passos: 5 },
      solution: {
        mechanic: 'aula_passos',
        chegada: 5,
        explanation: 'Cinco passos! A pedra do começo não conta. Aula feita!',
      },
    },
  ],
  // A07 · Peças que formam outra figura
  7: [
    {
      prompt: 'Cubra o quadrado tracejado com as duas peças.',
      hints: [
        'Arraste as peças para o lugar tracejado, uma do lado da outra.',
        'Toque na peça e depois no lugar onde ela vai.',
      ],
      rever: 'No vídeo: duas peças iguais, lado a lado, formam uma figura maior sem buraco.',
      config: {
        mechanic: 'aula_montar',
        momento: 1,
        grade: [5, 4],
        alvo: { x: 1, y: 1, w: 2, h: 2 },
        pecas: [
          { w: 1, h: 2, cor: 'laranja' },
          { w: 1, h: 2, cor: 'azul' },
        ],
      },
      solution: {
        mechanic: 'aula_montar',
        explanation: 'Isso! As duas peças formaram um quadrado, sem buraco.',
      },
    },
    {
      prompt: 'Agora cubra este retângulo com as três peças.',
      hints: [
        'Uma peça precisa ficar em pé. Toque na peça duas vezes para girar.',
        'Sem buraco e sem ficar uma em cima da outra.',
      ],
      rever: 'No vídeo: ficou algum buraco? Uma peça ficou em cima da outra?',
      config: {
        mechanic: 'aula_montar',
        momento: 2,
        grade: [5, 4],
        alvo: { x: 1, y: 1, w: 3, h: 2 },
        pecas: [
          { w: 2, h: 1, cor: 'laranja' },
          { w: 2, h: 1, cor: 'azul' },
          { w: 2, h: 1, cor: 'rosa' },
        ],
      },
      solution: {
        mechanic: 'aula_montar',
        explanation: 'Três peças, um retângulo sem buraco. Aula feita!',
      },
    },
  ],
  // A08 · Comparar com o mesmo começo
  8: [
    {
      prompt: 'Encoste as duas fitas na linha de partida.',
      hints: [
        'Arraste cada fita até encostar na linha. Depois compare as pontas.',
        'Com o mesmo começo, a mais comprida vai mais longe.',
      ],
      rever:
        'No vídeo: coloque as duas fitas começando na mesma linha. A de seis blocos é mais comprida que a de quatro.',
      config: {
        mechanic: 'aula_fitas',
        momento: 1,
        fitas: [
          { tamanho: 6, inicio: 1, cor: 'verde' },
          { tamanho: 4, inicio: 6, cor: 'rosa' },
        ],
      },
      solution: {
        mechanic: 'aula_fitas',
        maisComprida: 0,
        explanation: 'Isso! Com o mesmo começo, a fita de seis blocos vai mais longe.',
      },
    },
    {
      prompt: 'Meça as fitas: ponha blocos debaixo de cada uma.',
      hints: [
        'Ponha blocos debaixo de cada fita, sem deixar espaço.',
        'Depois conte só os blocos que passam da primeira fita.',
      ],
      rever: 'No vídeo: alinhe os começos e cubra cada fita com blocos iguais.',
      config: {
        mechanic: 'aula_fitas',
        momento: 2,
        fitas: [
          { tamanho: 5, inicio: 0, cor: 'rosa' },
          { tamanho: 7, inicio: 0, cor: 'verde' },
        ],
        cartas: [1, 2, 3, 7],
      },
      solution: {
        mechanic: 'aula_fitas',
        diferenca: 2,
        explanation: 'Dois blocos a mais! Medimos com o mesmo começo. Aula feita!',
      },
    },
  ],
}
