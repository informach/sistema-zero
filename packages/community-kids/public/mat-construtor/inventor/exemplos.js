// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = [
  {
    como: 3,
    q: 'Dedé usou um quarto de uma fita de 28 cm. Quantos centímetros sobraram?',
    r: '21',
    dados: {
      fig: { t: 'faixa', cap: 'A fita em 4 partes iguais', todo: 28, n: 4, unid: ' cm', max: 10 },
    },
    passos: [
      {
        fala: 'Um quarto é uma de 4 partes iguais. Reparta os 28 cm em 4 partes.',
        tela: { fv: 0 },
      },
      { fala: 'Faça a divisão: 28 ÷ 4 = 7. Cada parte mede 7 cm.', tela: { fv: 7 } },
      {
        fala: 'Dedé usou 1 parte. Sobraram 3 partes de 7 cm: 3 × 7 = 21 cm.',
        tela: { fv: 7, fm: [1, 2, 3] },
      },
    ],
  },
  {
    como: 10,
    q: 'Dos 40 livros do carrinho, 3/5 são de aventura. Quantos são de aventura?',
    r: '24',
    passos: [
      {
        fala: 'O 5 de baixo diz para repartir os 40 livros em 5 partes iguais.',
        desenho: () => ribbon(40, 5, 1, 0, '1', 0),
      },
      {
        fala: 'Faça a divisão: 40 ÷ 5 = 8. Cada parte tem 8 livros.',
        desenho: () => ribbon(40, 5, 1, 0, '1', 8),
      },
      {
        fala: 'O 3 de cima pede 3 partes: 3 × 8 = 24. São 24 livros de aventura.',
        tela: { pa: [0, 1, 2] },
        desenho: () => ribbon(40, 5, 1, 0, '1', 8),
      },
    ],
  },
  {
    como: 20,
    q: 'A faixa inteira mede 1 metro. Quanto mede um quarto dela, em metros?',
    r: '0,25',
    dados: { lab: { first: { whole: 1, pieces: [2, 2, 3, 1] } } },
    passos: [
      { fala: 'Some os trechos: 2 + 2 + 3 + 1 = 8. A faixa toda vale 8.', tela: { pa: [] } },
      {
        fala: 'Um quarto é uma de 4 partes iguais: 8 ÷ 4 = 2. Pinte um trecho que vale 2.',
        tela: { pa: [0] },
      },
      {
        fala: 'Divida o metro do mesmo jeito: 1 ÷ 4 = 0,25. A parte pintada mede 0,25 metro.',
        tela: { pa: [0] },
        desenho: () => tool() + big('1 ÷ 4 = 0,25'),
      },
    ],
  },
  {
    como: 32,
    q: 'Para cada 3 peças claras há 5 escuras. Se há 9 claras, quantas escuras mantêm a razão?',
    r: '15',
    dados: {
      fig: {
        t: 'razao',
        cap: 'As duas cores crescem juntas',
        nomes: ['Claras', 'Escuras'],
        a: 3,
        b: 5,
        max: 5,
      },
    },
    passos: [
      { fala: 'Cada grupo tem 3 peças claras e 5 escuras.', tela: { fu: 1 } },
      {
        fala: 'Com 2 grupos, são 6 claras e 10 escuras. As duas cores aumentam juntas.',
        tela: { fu: 2 },
      },
      {
        fala: 'Para ter 9 claras, faça 3 grupos: 9 ÷ 3 = 3. As escuras são 3 × 5 = 15.',
        tela: { fu: 3 },
      },
    ],
  },
  {
    como: 44,
    q: 'Um doce tem 1 massa e 1 calda. Há 3 massas e 3 caldas, mas a massa de coco não sai com calda de uva. Quantos doces dá para montar?',
    r: '8',
    dados: {
      fig: {
        t: 'pares',
        cap: 'Massa com calda',
        lins: ['Coco', 'Milho', 'Cacau'],
        cols: ['Uva', 'Mel', 'Limão'],
        nota: 'Cada casa é um par: uma massa e uma calda.',
      },
    },
    passos: [
      { fala: 'Cada massa pode sair com 3 caldas. São 3 × 3 = 9 pares ao todo.', tela: { fm: [] } },
      { fala: 'Marque os pares que podem. Coco com uva fica de fora.', tela: { fm: [1, 2] } },
      {
        fala: 'Só 1 par é proibido: 9 − 1 = 8. Dá para montar 8 doces.',
        tela: { fm: [1, 2, 3, 4, 5, 6, 7, 8] },
      },
    ],
  },
  {
    como: 56,
    q: 'Júlio comprou uma bola de R$ 14,65 e uma corda de R$ 21,78. Quanto ele gastou, em reais?',
    r: '36,43',
    dados: {
      fig: {
        t: 'soma',
        cap: 'Vírgula embaixo de vírgula',
        a: 1465,
        b: 2178,
        nomes: ['Dezena', 'Unidade', 'Décimo', 'Centésimo'],
        virg: 2,
      },
    },
    passos: [
      {
        fala: 'Comece pelos centésimos: 5 + 8 = 13. Fica 3, e 1 vai para a coluna ao lado.',
        tela: { fv: 0 },
      },
      { fala: 'Décimos: 6 + 7 + 1 = 14. Fica 4, e 1 vai para a unidade.', tela: { fv: 1 } },
      { fala: 'Unidades: 4 + 1 + 1 = 6. Dezenas: 1 + 2 = 3. O total é R$ 36,43.', tela: { fv: 2 } },
    ],
  },
  {
    como: 64,
    q: 'Qual é o quociente inteiro de 952 dividido por 6?',
    r: '158',
    passos: [
      {
        fala: 'Quociente é quantos grupos de 6 cabem em 952. Teste 150: 6 × 150 = 900.',
        tela: { test: 150 },
      },
      {
        fala: 'Sobram 52, então cabem mais grupos. Teste 155: 6 × 155 = 930. Ainda sobram 22.',
        tela: { test: 155 },
      },
      {
        fala: 'Teste 158: 6 × 158 = 948. Sobram 4, e 4 é menor que 6. O quociente é 158.',
        tela: { test: 158 },
      },
    ],
  },
  {
    como: 68,
    q: 'Dividindo 26 por 7, qual é o resto?',
    r: '5',
    passos: [
      { fala: 'Tire um grupo de 7: 26 − 7 = 19. Ainda cabem mais grupos.', tela: { v: 1 } },
      { fala: 'Cabem 3 grupos de 7. Eles usam 3 × 7 = 21 peças.', tela: { v: 3 } },
      {
        fala: 'Sobraram 26 − 21 = 5 peças. Não dá outro grupo de 7, então o resto é 5.',
        tela: { v: 3 },
        fim: true,
      },
    ],
  },
  {
    como: 79,
    q: 'Qual é o máximo divisor comum de 20 e 28?',
    r: '4',
    passos: [
      {
        fala: 'O 2 divide os dois sem sobra: 20 = 2 × 10 e 28 = 2 × 14. Procure um maior.',
        tela: { u: 2 },
      },
      { fala: 'O 5 divide o 20, mas no 28 sobram 3. Ele não serve.', tela: { u: 5 } },
      {
        fala: 'O 4 serve: 20 = 4 × 5 e 28 = 4 × 7. Nenhum maior divide os dois. A resposta é 4.',
        tela: { u: 4 },
      },
    ],
  },
  {
    como: 91,
    q: 'Hoje é segunda-feira. Que dia da semana será daqui a 16 dias?',
    r: 'quarta-feira',
    passos: [
      { fala: 'A cada 7 dias, a semana recomeça. No dia 7, é segunda de novo.', tela: { v: 7 } },
      {
        fala: 'Tire as semanas inteiras: 2 × 7 = 14. No dia 14 também é segunda.',
        tela: { v: 0 },
      },
      {
        fala: 'Faltam 16 − 14 = 2 dias. Ande 2 casas: terça, quarta. Será quarta-feira.',
        tela: { v: 2 },
      },
    ],
  },
  {
    como: 105,
    q: 'A sequência começa em 4 e soma 5 a cada posição. Que número fica na posição 6?',
    r: '29',
    dados: { lab: { start: 4, step: 5, position: 6 } },
    passos: [
      {
        fala: 'O 4 já está na posição 1. Até a posição 3 são 2 aumentos: 4 + 5 + 5 = 14.',
        tela: { position: 3 },
        fim: true,
      },
      {
        fala: 'Até a posição 6 são 5 aumentos de 5, um a menos que a posição: 5 × 5 = 25.',
        tela: { position: 6 },
      },
      {
        fala: 'Junte o começo: 4 + 25 = 29. Na posição 6 fica o 29.',
        tela: { position: 6 },
        fim: true,
      },
    ],
  },
  {
    como: 111,
    q: 'Resolva 3x + 8 = 26.',
    r: '6',
    passos: [
      {
        fala: '3x quer dizer 3 vezes x. Teste 4: 3 × 4 + 8 = 20. É menos que 26.',
        tela: { v: 4 },
      },
      {
        fala: 'Agora desfaça a conta. Tire o 8 dos dois lados: 26 − 8 = 18. Então 3x vale 18.',
        tela: { v: 4 },
        desenho: () => tool() + big('3x = 18'),
      },
      { fala: 'Divida por 3: 18 ÷ 3 = 6. Confira: 3 × 6 + 8 = 26. O x vale 6.', tela: { v: 6 } },
    ],
  },
  {
    como: 115,
    q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 27. Na primeira linha já estão 12 e 5. Que número falta?',
    r: '10',
    passos: [
      { fala: 'Some o que já está na linha: 12 + 5 = 17.', tela: { v: 0 } },
      { fala: 'Teste 8: 17 + 8 = 25. Ainda é menos que 27.', tela: { v: 8 } },
      { fala: 'Veja quanto falta: 27 − 17 = 10. O número é 10.', tela: { v: 10 } },
    ],
  },
  {
    como: 124,
    q: 'Debinha, Dedé e Júlio tocam flauta, tambor e violão, um cada um. Dedé não toca flauta nem tambor. Debinha não toca flauta. Quem toca flauta?',
    r: 'Júlio',
    dados: {
      fig: {
        t: 'pistas',
        cap: 'Um instrumento para cada pessoa',
        nomes: ['Debinha', 'Dedé', 'Júlio'],
        cols: ['flauta', 'tambor', 'violão'],
      },
    },
    passos: [
      {
        fala: 'Marque ✗ no que as pistas proíbem. Dedé não toca flauta nem tambor.',
        tela: { fp: { '1-0': 1, '1-1': 1 } },
      },
      {
        fala: 'Para Dedé só sobra o violão. E Debinha não toca flauta.',
        tela: { fp: { '1-0': 1, '1-1': 1, '1-2': 2, '0-0': 1 } },
      },
      {
        fala: 'A flauta não é de Dedé nem de Debinha. Quem toca flauta é Júlio.',
        tela: { fp: { '1-0': 1, '1-1': 1, '1-2': 2, '0-0': 1, '2-0': 2 } },
      },
    ],
  },
  {
    como: 128,
    q: 'O ponto (3,5) anda quatro unidades para a direita. Qual fica sendo sua coordenada horizontal?',
    r: '7',
    passos: [
      {
        fala: 'No ponto (3,5), o 3 é a posição para o lado, e o 5 é a altura.',
        tela: { a: 0 },
      },
      {
        fala: 'Para a direita, só o primeiro número cresce. Com 2 passos: 3 + 2 = 5.',
        tela: { a: 2 },
      },
      {
        fala: 'Com 4 passos: 3 + 4 = 7. A coordenada horizontal é 7, e a altura não mudou.',
        tela: { a: 4 },
      },
    ],
  },
  {
    como: 134,
    q: 'Vá de A até B andando 1 passo para a direita e 3 para cima, em qualquer ordem. Quantos caminhos diferentes existem?',
    r: '4',
    dados: { fig: { t: 'caminho', cap: 'Faça um caminho e guarde', lados: [1, 3] } },
    passos: [
      {
        fala: 'Faça um caminho: primeiro para a direita, depois três para cima. Guarde.',
        tela: { fg: ['DCCC'] },
      },
      {
        fala: 'Agora mude só a hora de ir para a direita: depois de 1 passo para cima, ou de 2.',
        tela: { fg: ['DCCC', 'CDCC'], fc: 'CCD' },
      },
      {
        fala: 'A direita pode ser o 1º, o 2º, o 3º ou o 4º passo. São 4 caminhos.',
        tela: { fg: ['DCCC', 'CDCC', 'CCDC', 'CCCD'] },
      },
    ],
  },
  {
    como: 141,
    q: 'Um retângulo tem lados 3 cm e 7 cm. Qual é o perímetro?',
    r: '20',
    passos: [
      { fala: 'Perímetro é a medida da volta toda. Comece por cima: 7 cm.', tela: { pa: [0] } },
      { fala: 'Vire no canto e some o outro lado: 7 + 3 = 10 cm.', tela: { pa: [0, 1] } },
      {
        fala: 'Feche a volta com os dois lados que faltam: 7 + 3 + 7 + 3 = 20 cm.',
        tela: { pa: [0, 1, 2, 3] },
        fim: true,
      },
    ],
  },
  {
    como: 154,
    q: 'Um triângulo tem ângulos de 50° e 72°. Quanto mede o terceiro?',
    r: '58',
    passos: [
      { fala: 'Os três ângulos de um triângulo sempre somam 180°.' },
      {
        fala: 'Junte os dois que você já sabe: 50 + 72 = 122.',
        desenho: () => tool() + big('50° + 72° = 122°'),
      },
      { fala: 'Veja quanto falta: 180 − 122 = 58. O terceiro mede 58°.', tela: { v: 58 } },
    ],
  },
  {
    como: 165,
    q: 'Um triângulo tem só dois lados iguais. Quantos eixos de simetria ele tem?',
    r: '1',
    dados: {
      fig: {
        t: 'figura',
        cap: 'Só dois lados iguais',
        lados: [8, 6.8],
        malha: false,
        pol: [
          [
            [
              [2.2, 0.4],
              [5.8, 0.4],
              [4, 6.4],
            ],
            'var(--ground)',
          ],
        ],
        riscos: [[4, 0.4, 4, 6.4]],
        outra: { riscos: [[2.2, 0.4, 4.9, 3.4]] },
        botao: ['Testar outra dobra', 'Voltar à 1ª dobra'],
      },
    },
    passos: [
      {
        fala: 'Dobre da ponta de cima até o meio do lado de baixo. Os dois lados se encaixam: é um eixo.',
      },
      {
        fala: 'Agora dobre a partir de uma ponta de baixo. Os lados são diferentes e não se encaixam.',
        tela: { fo: true },
      },
      {
        fala: 'Na outra ponta de baixo acontece o mesmo. Só uma dobra serve: 1 eixo de simetria.',
        desenho: () => tool() + big('1 eixo'),
      },
    ],
  },
  {
    como: 174,
    q: 'O ponto (4, 2) é refletido num espelho vertical. Onde fica o reflexo?',
    r: '(−4, 2)',
    passos: [
      {
        fala: 'O espelho é a linha em pé, no meio. O ponto está 4 passos à direita dela.',
        desenho: () => mirror(4, 2, false, 0),
      },
      {
        fala: 'O reflexo fica do outro lado, também a 4 passos. A altura é a mesma.',
        desenho: () => mirror(4, 2, false, 1),
      },
      {
        fala: 'O ponto (4, 2) virou (−4, 2). Só o x, o primeiro número, trocou de sinal.',
        desenho: () => mirror(4, 2, false, 1) + big('(4, 2) → (−4, 2)'),
      },
    ],
  },
  {
    como: 177,
    q: 'Um dado comum e equilibrado tem faces de 1 a 6. Qual é a chance de sair um número maior que 4?',
    r: '1/3',
    passos: [
      { fala: 'O dado tem 6 faces, e todas têm a mesma chance. O total é 6.', tela: { pa: [] } },
      { fala: 'Marque as faces maiores que 4: o 5 e o 6. São 2 faces.', tela: { pa: [4, 5] } },
      {
        fala: 'São 2 faces em 6: a chance é 2/6. Divida os dois números por 2 e fica 1/3.',
        tela: { pa: [4, 5] },
        desenho: () => tool() + big('2/6 = 1/3'),
      },
    ],
  },
  {
    como: 182,
    q: 'Uma urna tem 3 fichas vermelhas e 5 amarelas. Todas têm a mesma chance de sair. Qual é a chance de sair vermelha?',
    r: '3/8',
    passos: [
      {
        fala: 'Conte todas as fichas: 3 + 5 = 8. O total vai embaixo na fração.',
        tela: { pa: [] },
      },
      {
        fala: 'Agora conte só as vermelhas: são 3. Esse número vai em cima.',
        tela: { pa: [0, 1, 2] },
      },
      {
        fala: 'A chance é 3/8. Embaixo vão todas as fichas, e não só as 5 amarelas.',
        tela: { pa: [0, 1, 2] },
        fim: true,
      },
    ].map((passo) => ({
      ...passo,
      desenho: () => chance(19, 0, 3, 5) + (win ? big('Chance de vermelha: 3/8') : ''),
    })),
  },
  {
    como: 190,
    q: 'Três caixas têm 2, 6 e 4 lápis. Se todas tivessem a mesma quantidade, quantos lápis haveria em cada uma?',
    r: '4',
    dados: {
      fig: {
        t: 'colunas',
        cap: 'Lápis em cada caixa',
        rot: ['1ª', '2ª', '3ª'],
        val: [2, 6, 4],
        esc: 1,
        ate: 7,
        nivel: true,
        toca: false,
      },
    },
    passos: [
      { fala: 'Na altura 3, passam 4 lápis da linha e falta só 1. Suba a linha.', tela: { fn: 3 } },
      {
        fala: 'Na altura 4, passam 2 e faltam 2. O que passa preenche o que falta.',
        tela: { fn: 4 },
      },
      {
        fala: 'Na conta: 2 + 6 + 4 = 12, e 12 ÷ 3 = 4. A média é 4 lápis.',
        tela: { fn: 4 },
        desenho: () => tool() + big('12 ÷ 3 = 4'),
      },
    ],
  },
  {
    como: 194,
    q: 'Um bloco tem 4 cubinhos de comprimento, 3 de largura e 3 de altura, sem vazios. Quantos cubinhos há?',
    r: '36',
    passos: [
      { fala: 'Conte a camada de baixo: 4 × 3 = 12 cubinhos.', tela: { u: 1 } },
      { fala: 'A segunda camada tem outros 12: 12 + 12 = 24.', tela: { u: 2 } },
      { fala: 'São 3 camadas iguais: 3 × 12 = 36 cubinhos.', tela: { u: 3 } },
    ],
  },
  {
    como: 202,
    q: 'Este cubo está aberto. Quando ele fechar, que número fica de frente para o 1?',
    r: '4',
    dados: {
      fig: {
        t: 'rede',
        cap: 'O cubo aberto',
        casas: [
          [0, 1, 1],
          [1, 1, 3],
          [2, 1, 4],
          [3, 1, 6],
          [1, 0, 2],
          [1, 2, 5],
        ],
        nota: 'Na fileira, a face de frente fica pulando uma.',
      },
    },
    passos: [
      {
        fala: 'O 1 e o 3 são vizinhos: eles se encostam numa dobra. O 3 não fica de frente para o 1.',
        tela: { fm: [0, 1] },
      },
      {
        fala: 'Siga a fileira 1, 3, 4, 6. Quando ela fecha, o 4 fica do outro lado do 3.',
        tela: { fm: [1, 2] },
      },
      {
        fala: 'Pule uma casa a partir do 1: é o 4. O 4 fica de frente para o 1.',
        tela: { fm: [0, 2] },
      },
    ],
  },
]
