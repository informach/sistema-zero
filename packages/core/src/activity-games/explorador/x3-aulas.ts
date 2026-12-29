import { rodadaDoAno } from './ano-rodadas'
import { type AulasExploradorDoGrupo, DESAFIO } from './aulas-tipos'

/**
 * Os momentos de cada aula do grupo 3 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E10-Caminhos`,
 * `E11-Area`, `E12-Crescer` e `E13-Caixas`.
 */
export const X3_AULAS: AulasExploradorDoGrupo = {
  // E10 · Os caminhos da malha
  10: [
    {
      prompt: 'Do lápis até a estrela, toque no ponto vizinho à direita ou acima.',
      hints: [
        'Toque no ponto ao lado: para a direita ou para cima.',
        'Cada risco entre dois pontos é um passo.',
      ],
      rever: 'No vídeo: neste mapa, cada quarteirão mede o mesmo.',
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
        proximo: 'Isso, 4 passos! Agora mude a ordem dos passos e faça outro caminho.',
        repetido: 'Esse caminho já está guardado. Experimente subir em outro momento.',
        explanation: 'Nos dois caminhos são 4 passos. Dois para a direita e dois para cima.',
      },
    },
    {
      // Adaptado: o roteiro pede 4 para a direita e 2 para cima (15 caminhos), longo demais.
      prompt: 'Complete as seis vagas da galeria com caminhos diferentes até a estrela.',
      hints: [
        'Comece pelos caminhos que sobem primeiro. Depois os que sobem no meio.',
        'Cada caminho tem 2 passos para a direita e 2 para cima.',
      ],
      rever: 'No vídeo: ela pode subir logo no começo, no meio ou no fim.',
      config: { mechanic: 'aula_exp_caminhos', momento: 2, direita: 2, cima: 2, meta: 6 },
      solution: {
        mechanic: 'aula_exp_caminhos',
        repetido: 'Esse caminho já está guardado. Faça um diferente.',
        explanation: 'Seis caminhos diferentes, todos com 4 passos.',
      },
    },
    // O trajeto com pontos de referência (EF03MA12 e EF02MA13).
    {
      prompt:
        'Da seta verde, passe pela gota de água e chegue à seta vermelha. Toque em um quadradinho vizinho por vez.',
      hints: [
        'Toque num quadradinho vizinho de cada vez. Desvie das árvores e das mesas.',
        'Chegue primeiro ao bebedouro. Depois procure a saída.',
      ],
      rever: 'No vídeo: para explicar um caminho, diga por onde você passa.',
      ...rodadaDoAno(
        {
          tipo: 'planta',
          modo: 'caminho',
          colunas: 7,
          linhas: 5,
          fixos: [
            { nome: 'entrada', desenho: 'portao', casa: 28, papel: 'entrada' },
            { nome: 'saída', desenho: 'portao', casa: 6, papel: 'saida' },
            { nome: 'bebedouro', desenho: 'bebedouro', casa: 17, papel: 'passa' },
            { nome: 'árvore', desenho: 'arvore', casa: 15, papel: 'movel' },
            { nome: 'árvore', desenho: 'arvore', casa: 24, papel: 'movel' },
            { nome: 'mesa', desenho: 'mesa', casa: 12, papel: 'movel' },
            { nome: 'mesa', desenho: 'mesa', casa: 2, papel: 'movel' },
          ],
        },
        'Isso! Entrada, bebedouro, saída: os pontos conhecidos explicam o caminho.',
        {
          depois: 'Neste mapa, onde fica a saída, olhando do bebedouro?',
          cartas: [
            ['À esquerda e para baixo', 'Para esse lado fica a entrada.'],
            ['À direita e para cima', ''],
            ['À direita e para baixo', 'O lado está certo. Agora olhe: é para cima ou para baixo?'],
          ],
        },
      ),
    },
  ],
  // E11 · Cobrir e contar a área
  11: [
    {
      prompt: 'Toque numa peça e depois num espaço vazio. Cubra todo o retângulo.',
      hints: [
        'Para virar a peça, toque nela e depois em Girar.',
        'Se precisar recomeçar, toque numa peça do retângulo e depois na bandeja.',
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
      prompt: 'Quantos quadradinhos há ao todo, incluindo os laranjas?',
      hints: [
        'Conte os quadradinhos de uma linha. Quantas linhas iguais a ela há?',
        'Quando o laranja sair, conte só os quadradinhos que ficaram.',
      ],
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
            text: '7 mais 6 não conta os quadradinhos. Conte as linhas de 7.',
            marca: 'linhas',
          },
          {
            value: 48,
            text: '48 passou. Cada linha tem 7 quadradinhos: conte as linhas.',
            marca: 'linhas',
          },
        ],
        proximo: 'Isso, 42! Agora toque no pedaço laranja para tirar.',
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
      prompt: 'Monte a figura 4. Toque numa peça laranja e depois numa casa com tracinhos.',
      hints: [
        'Olhe o laranja das figuras: quantas peças chegam de uma para a outra?',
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
      prompt: 'A figura 1 tem 5 peças. Cada salto traz 3. Quantos saltos até a figura 10?',
      hints: [
        'Conte os saltos, não as figuras. Da 1 até a 4 são 3 saltos.',
        'Cada toque em +3 é um salto.',
      ],
      rever: 'No vídeo: para uma figura distante, conte os saltos e o que cada salto traz.',
      config: {
        mechanic: 'aula_exp_crescer',
        momento: 2,
        inicio: 5,
        passo: 3,
        alvo: 10,
        cartasSaltos: [9, 10],
        cartas: [30, 32, 35],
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
        resposta: 32,
        whys: [
          { value: 35, text: 'Você deu um salto a mais. Olhe a figura 9 e dê só mais um.' },
          {
            value: 30,
            text: 'Você somou só 1. Olhe a figura 9 e junte mais 3.',
          },
        ],
        explanation: 'Isso! 9 saltos de 3 a partir do 5: a figura 10 tem 32 peças.',
      },
    },
    // A fila que diminui e o número que falta (EF02MA09, EF02MA11, EF03MA10).
    {
      nome: DESAFIO,
      prompt: 'Olhe a fila: 40, 36, 32, ?, 24. Leve o pino até o número que falta.',
      hints: [
        'De 40 para 36, quanto a fila mudou? E de 36 para 32?',
        'Os números estão diminuindo. Ande para o lado do 24.',
      ],
      rever: 'No vídeo: uma fila também pode diminuir. Cada passo tira o mesmo tanto.',
      ...rodadaDoAno(
        {
          tipo: 'reta',
          min: 20,
          max: 40,
          marcas: 4,
          inicio: 32,
          alvo: 28,
          saltos: [4],
          mostraAlvo: false,
        },
        'Isso! 40, 36, 32, 28, 24. Cada passo tira 4.',
        {
          depois: 'Qual é a regra desta fila?',
          cartas: [
            ['juntar 4', 'Os números diminuem. A regra é de tirar.'],
            ['tirar 2', 'De 40 para 36 não são só 2. Conte de novo.'],
            ['tirar 4', ''],
          ],
        },
      ),
    },
  ],
  // E13 · O pior caso nas caixas
  13: [
    {
      prompt: 'Ponha uma peça em cada caixa. Depois, guarde a que sobrou.',
      hints: ['Ponha uma peça em cada caixa vazia.', 'Toque numa peça e depois numa caixa.'],
      rever:
        'No vídeo: vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta.',
      config: { mechanic: 'aula_exp_caixas', momento: 1, caixas: 5, limite: 1, pecas: 6 },
      solution: {
        mechanic: 'aula_exp_caixas',
        espalhar: 'Ainda há caixas vazias. Toque em uma delas para mover a última peça.',
        explanation: 'Não tem como fugir: alguma caixa fica com 2.',
      },
    },
    {
      prompt: 'Ponha 2 peças em cada caixa. Depois, coloque mais uma em qualquer caixa.',
      hints: [
        'Encha todas as caixas por igual: uma de cada vez.',
        'Quando todas estiverem no máximo, para onde vai a próxima peça?',
      ],
      rever: 'No vídeo: para ter certeza, pense no pior caso: espalhar o máximo antes de repetir.',
      config: {
        mechanic: 'aula_exp_caixas',
        momento: 2,
        caixas: 4,
        limite: 2,
        pecas: 12,
        cartas: [8, 9, 12],
      },
      solution: {
        mechanic: 'aula_exp_caixas',
        espalhar: 'Essa já tem 3. Toque em outra que tenha menos de 2 para mover a última peça.',
        proximo: 'Quantas peças, no mínimo, garantem 3 numa mesma caixa?',
        resposta: 9,
        whys: [
          { value: 8, text: 'Com 8 você deixou todas com 2.' },
          {
            value: 12,
            text: 'Com 12 também dá certo. Será que dá para garantir 3 numa caixa com menos peças?',
          },
        ],
        explanation:
          'Isso! Com 8 dá para deixar 2 em cada caixa. A 9ª peça precisa entrar em uma delas.',
      },
    },
  ],
}
