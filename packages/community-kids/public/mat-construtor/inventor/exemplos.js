// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = [
  {
    como: 6,
    q: 'Uma fita de 42 cm é repartida em seis partes iguais. Quanto mede cada parte?',
    r: '7',
    passos: [
      { fala: 'A fita toda mede 42 cm. São 6 partes do mesmo tamanho.', tela: { v: 0 } },
      { fala: 'Teste 5 cm em cada parte: 6 × 5 = 30. Ainda faltam 12 cm.', tela: { v: 5 } },
      { fala: 'Com 7 cm a conta fecha: 6 × 7 = 42. Cada parte mede 7 cm.', tela: { v: 7 } },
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
    passos: [
      { fala: 'Cada grupo tem 3 peças claras e 5 escuras.', tela: { u: 1 } },
      {
        fala: 'Com 2 grupos, são 6 claras e 10 escuras. As duas cores aumentam juntas.',
        tela: { u: 2 },
      },
      {
        fala: 'Para ter 9 claras, faça 3 grupos: 9 ÷ 3 = 3. As escuras são 3 × 5 = 15.',
        tela: { u: 3 },
      },
    ],
  },
  {
    como: 44,
    q: 'Há 3 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
    r: '15',
    passos: [
      {
        fala: 'O primeiro símbolo pode usar cada uma das 5 molduras. São 5 pares.',
        tela: { pa: range(5) },
      },
      {
        fala: 'O segundo símbolo forma outros 5 pares: 5 + 5 = 10.',
        tela: { pa: range(10) },
      },
      {
        fala: 'São 3 símbolos com 5 pares cada um: 3 × 5 = 15 pares.',
        tela: { pa: range(15) },
      },
    ],
  },
  {
    como: 56,
    q: 'Calcule 1265 + 2378, mostrando as trocas entre ordens.',
    r: '3643',
    passos: [
      {
        fala: 'Unidades: 5 + 8 = 13. Fica 3, e 1 dezena vai para a coluna ao lado.',
        tela: { v: 0 },
      },
      {
        fala: 'Dezenas: 6 + 7 + 1 = 14. Fica 4, e 1 centena vai para a coluna ao lado.',
        tela: { v: 1 },
      },
      {
        fala: 'Centenas: 2 + 3 + 1 = 6. Milhares: 1 + 2 = 3. O total é 3643.',
        tela: { v: 2 },
      },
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
    como: 123,
    q: 'Há 13 pessoas em fila. Uma está em sexto lugar da esquerda. Quantas estão antes dela?',
    r: '5',
    passos: [
      { fala: 'Conte da esquerda até o sexto lugar. A estrela está ali.', tela: { pa: [] } },
      { fala: 'Antes dela estão os lugares 1, 2, 3, 4 e 5.', tela: { pa: range(5) } },
      {
        fala: 'A pessoa da estrela não conta: 6 − 1 = 5. Há 5 pessoas antes dela.',
        tela: { pa: range(5) },
        fim: true,
      },
    ].map((passo) => ({
      ...passo,
      desenho: () =>
        panel(
          'Da esquerda para a direita',
          grid(8, 2, (k) =>
            k > 12 ? '<span></span>' : btn(k === 5 ? '★' : k + 1, '', S.pa.includes(k)),
          ),
          win ? big('6 − 1 = 5') : '',
        ),
    })),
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
    como: 139,
    q: 'Este caminho vai de A até B, e cada passo tem 5 metros. Quantos metros ele tem?',
    r: '20',
    dados: {
      lab: { start: { x: 0, y: 0 }, target: { x: 3, y: 1 }, commands: [], heading: 0, unit: 5 },
    },
    passos: [
      { fala: 'A saída é no A, e a chegada é no B. Cada passo vale 5 metros.' },
      { fala: 'Ande 2 passos para a direita: 2 × 5 = 10 metros.', tela: { commands: [1, 1] } },
      {
        fala: 'Mais um para a direita e um para cima. São 4 passos: 4 × 5 = 20 metros.',
        tela: { commands: [1, 1, 1, 0] },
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
    como: 162,
    q: 'Qual é a área dividida por π de um círculo de raio 3?',
    r: '9',
    passos: [
      { fala: 'A área do círculo é raio × raio × π. O raio deste mede 3.', tela: { v: 0 } },
      { fala: 'Raio × raio é o quadrado amarelo: 3 × 3 = 9.', tela: { v: 1 } },
      {
        fala: 'A área é 9 × π. Quando você divide por π, fica só o 9.',
        tela: { v: 1 },
        desenho: () => tool() + big('9 × π ÷ π = 9'),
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
    como: 192,
    q: 'Os dois dados foram lançados 30 vezes. Em que fração dos lançamentos a soma deu 6?',
    r: '1/6',
    dados: { lab: { faces: 6, sum: 6, trials: 30, seed: 1016 } },
    passos: [
      { fala: 'Cada casa mostra a soma de um lançamento. São 30 casas.', tela: { pa: [] } },
      {
        fala: 'Marque todas as casas com 6. A soma 6 saiu 5 vezes.',
        tela: { pa: [12, 13, 18, 22, 29] },
      },
      {
        fala: 'São 5 em 30: a fração é 5/30. Divida os dois números por 5 e fica 1/6.',
        tela: { pa: [12, 13, 18, 22, 29] },
        desenho: () => tool() + big('5/30 = 1/6'),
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
    q: 'Três peças têm 4, 5 e 3 cubos e enchem uma caixa de dois andares. Quantas casas tem cada andar?',
    r: '6',
    passos: [
      {
        fala: 'Junte os cubos das três peças: 4 + 5 + 3 = 12.',
        desenho: () =>
          panel(
            'Os cubos das três peças',
            flex([4, 5, 3].map((n, k) => `<span class="pair">${dots(n, k % 2)}</span>`).join('')) +
              big('4 + 5 + 3 = 12'),
          ),
      },
      {
        fala: 'A caixa cheia tem 12 cubos em 2 andares iguais.',
        desenho: () => panel('A caixa cheia', blocks(3, 2, 2) + big('12 cubos')),
      },
      {
        fala: 'Divida pelos andares: 12 ÷ 2 = 6. Cada andar tem 6 casas.',
        desenho: () => panel('Um andar', blocks(3, 2, 1) + big('12 ÷ 2 = 6')),
      },
    ],
  },
]
