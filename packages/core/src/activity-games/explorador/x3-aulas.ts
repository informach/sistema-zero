import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 3 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E10-Caminhos`,
 * `E11-Area`, `E12-Crescer` e `E13-Caixas`.
 */
export const X3_AULAS: AulasFaiscaDoGrupo = {
  // E10 · Os caminhos da malha
  10: [
    {
      prompt: 'Leve o lápis até a estrela. Só vale para a direita ou para cima.',
      hints: [
        'Toque no ponto ao lado: para a direita ou para cima.',
        'Cada risco entre dois pontos é um passo.',
      ],
      rever: 'No vídeo: fazer curva não deixa o caminho mais longo.',
      config: {
        mechanic: 'aula_exp_caminhos',
        momento: 1,
        direita: 2,
        cima: 2,
        meta: 2,
        cartas: [3, 4, 5],
      },
      solution: {
        mechanic: 'aula_exp_caminhos',
        passos: 4,
        whys: [
          {
            value: 3,
            text: 'Faltou um. Cada risco é um passo: conte os números do caminho.',
            marca: 'numeros',
          },
          {
            value: 5,
            text: '5 são os pontos. Conte os riscos entre eles: cada risco é um passo.',
            marca: 'numeros',
          },
        ],
        proximo: 'Isso, 4 passos! Agora faça outro caminho, com curvas.',
        repetido: 'Esse caminho você já fez. Faça outro, com curvas.',
        explanation: 'Com curvas ou sem, são 4 passos: 2 para a direita e 2 para cima.',
      },
    },
    {
      // Adaptado: o roteiro pede 4 para a direita e 2 para cima (15 caminhos), longo demais.
      prompt: 'Ache TODOS os caminhos até a estrela. Cada um vai para a galeria.',
      hints: [
        'Comece pelos caminhos que sobem primeiro. Depois os que sobem no meio.',
        'Cada caminho tem 2 passos para a direita e 2 para cima.',
      ],
      rever:
        'No vídeo: para não esquecer nenhum, eu penso em quando ela sobe: logo no começo, no meio ou no fim.',
      config: { mechanic: 'aula_exp_caminhos', momento: 2, direita: 2, cima: 2, meta: 6 },
      solution: {
        mechanic: 'aula_exp_caminhos',
        repetido: 'Esse caminho já está guardado. Faça um diferente.',
        explanation: 'Seis caminhos diferentes, todos com 4 passos.',
      },
    },
  ],
  // E11 · Cobrir e contar a área
  11: [
    {
      prompt: 'Cubra o retângulo com as 3 peças: sem buraco e sem passar da borda.',
      hints: [
        'Toque numa peça e depois num quadradinho. Toque de novo na peça para girar.',
        'Ficou algum buraco? Uma peça passou da borda?',
      ],
      rever:
        'No vídeo: não ficou buraco, nada passou da borda e nenhuma peça ficou em cima da outra.',
      config: {
        mechanic: 'aula_exp_area',
        momento: 1,
        colunas: 3,
        linhas: 4,
        pecas: [
          { w: 3, h: 1, cor: 'azul' },
          { w: 1, h: 3, cor: 'laranja' },
          { w: 3, h: 2, cor: 'amarela' },
        ],
        cartas: [7, 12, 14],
      },
      solution: {
        mechanic: 'aula_exp_area',
        area: 12,
        whys: [
          {
            value: 14,
            text: '14 é o contorno. A área conta os quadradinhos de dentro.',
            marca: 'contorno',
          },
          {
            value: 7,
            text: 'Some todos os quadradinhos, não só uma linha e uma coluna.',
            marca: 'linha',
          },
        ],
        explanation: 'Isso! 4 linhas de 3: 12 quadradinhos. A área é 12.',
      },
    },
    {
      prompt: 'Quantos quadradinhos tem o retângulo todo, de 7 por 6?',
      hints: ['Conte uma linha: 7. Quantas linhas de 7 há?', 'Tirar o pedaço diminui o que sobra.'],
      rever: 'No vídeo: conte uma linha: cinco. Tirar um pedaço diminui o que sobra.',
      config: {
        mechanic: 'aula_exp_area',
        momento: 2,
        colunas: 7,
        linhas: 6,
        pedaco: { x: 4, y: 0, w: 3, h: 2 },
        cartas: [13, 42, 48],
        cartasSobra: [36, 42, 48],
      },
      solution: {
        mechanic: 'aula_exp_area',
        area: 42,
        whys: [
          {
            value: 13,
            text: '7 mais 6 não conta os quadradinhos: são 6 linhas de 7.',
            marca: 'linhas',
          },
          {
            value: 48,
            text: '48 passou. Cada linha tem 7 quadradinhos: conte as linhas.',
            marca: 'linhas',
          },
        ],
        proximo: 'Isso, 42! Agora tire o pedaço: arraste para fora ou toque nele.',
        sobra: 36,
        whysSobra: [
          { value: 42, text: '42 era antes de tirar.', marca: 'buraco' },
          { value: 48, text: 'Tirar diminui. O pedaço saiu do retângulo.', marca: 'buraco' },
        ],
        explanation: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
      },
    },
  ],
  // E12 · A figura que cresce
  12: [
    {
      prompt: 'Monte a figura 4. Leve as peças que chegam para as casas tracejadas.',
      hints: [
        'Olhe o laranja das figuras: chegam 3 peças de cada vez.',
        'Toque numa peça e depois numa casa tracejada.',
      ],
      rever: 'No vídeo: eu pinto de laranja só os bloquinhos novos.',
      config: {
        mechanic: 'aula_exp_crescer',
        momento: 1,
        base: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [2, 1],
        ],
        chega: [
          [3, 0],
          [4, 0],
          [4, 1],
        ],
        anda: 2,
        figuras: 3,
        montinho: 5,
      },
      solution: {
        mechanic: 'aula_exp_crescer',
        explanation: 'Isso! A figura 3 tinha 11. Chegaram 3: a figura 4 tem 14 peças.',
      },
    },
    {
      prompt: 'Começa em 4 e cresce de 3 em 3. Quantos saltos da figura 1 até a 10?',
      hints: [
        'Conte os saltos, não as figuras. Da 1 até a 4 são 3 saltos.',
        'Cada toque em +3 é um salto.',
      ],
      rever: 'No vídeo: para uma figura distante, conte os saltos e o que cada salto traz.',
      config: {
        mechanic: 'aula_exp_crescer',
        momento: 2,
        inicio: 4,
        passo: 3,
        alvo: 10,
        cartasSaltos: [9, 10],
        cartas: [30, 31, 34],
      },
      solution: {
        mechanic: 'aula_exp_crescer',
        saltos: 9,
        whysSaltos: [
          {
            value: 10,
            text: 'Da 1 até a 4 são 3 saltos, não 4. Conte os saltos, não as figuras.',
            marca: 'saltos',
          },
        ],
        proximo: 'Isso, 9 saltos! Toque em +3 para dar cada salto.',
        resposta: 31,
        whys: [
          { value: 34, text: 'Você deu um salto a mais. Olhe a figura 9 e dê só mais um.' },
          {
            value: 30,
            text: '30 não está na conta de 3 em 3. Olhe a figura 9 e dê mais um salto.',
          },
        ],
        explanation: 'Isso! 9 saltos de 3 a partir do 4: a figura 10 tem 31 peças.',
      },
    },
  ],
  // E13 · O pior caso nas caixas
  13: [
    {
      prompt: 'Tente NÃO repetir: ponha as peças sem deixar duas na mesma caixa.',
      hints: ['Ponha uma peça em cada caixa vazia.', 'Toque numa peça e depois numa caixa.'],
      rever:
        'No vídeo: vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta.',
      config: { mechanic: 'aula_exp_caixas', momento: 1, caixas: 5, limite: 1, pecas: 6 },
      solution: {
        mechanic: 'aula_exp_caixas',
        espalhar: 'Assim é fácil repetir. Tente espalhar.',
        explanation: 'Não tem como fugir: alguma caixa fica com 2.',
      },
    },
    {
      prompt:
        'Toque nas caixas para distribuir as peças. Tente colocar o máximo possível sem chegar a 4 em nenhuma caixa.',
      hints: [
        'Encha todas as caixas por igual: uma de cada vez.',
        'Com todas com 3, o que faz a próxima peça?',
      ],
      rever: 'No vídeo: para ter certeza, pense no pior caso: espalhar o máximo antes de repetir.',
      config: {
        mechanic: 'aula_exp_caixas',
        momento: 2,
        caixas: 4,
        limite: 3,
        pecas: 16,
        cartas: [12, 13, 16],
      },
      solution: {
        mechanic: 'aula_exp_caixas',
        espalhar: 'Com 4 numa caixa ficou fácil. Espalhe.',
        proximo: 'Qual é o menor total de peças que garante pelo menos 4 em uma mesma caixa?',
        resposta: 13,
        whys: [
          { value: 12, text: 'Com 12 você deixou todas com 3.' },
          {
            value: 16,
            text: 'Com 16 também dá certo. Será que dá para garantir 4 numa caixa com menos peças?',
          },
        ],
        explanation:
          'Isso! Com 12 dá para deixar 3 em cada caixa. A 13ª peça precisa entrar em uma delas.',
      },
    },
  ],
}
