// O “Ver exemplo” de cada jogo, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = [
  {
    como: 3,
    q: 'Uma senha usa 3 letras diferentes, tiradas de A, B, C, D e E. Quantas senhas existem?',
    r: '60',
    passos: [
      { fala: 'Na 1ª casa pode ir qualquer uma das 5 letras.', tela: { c0: 5 } },
      { fala: 'Uma letra já foi usada. Sobram 4 para a 2ª casa.', tela: { c0: 5, c1: 4 } },
      {
        fala: 'Na 3ª casa sobram 3 letras. São 5 × 4 × 3 = 60 senhas.',
        tela: { c0: 5, c1: 4, c2: 3 },
        fim: true,
      },
    ],
  },
  {
    como: 14,
    q: 'Uma balança está em equilíbrio. De um lado há 4 caixas iguais e 3 kg. Do outro, 2 caixas e 15 kg. Quantos quilos tem cada caixa?',
    r: '6',
    passos: [
      {
        fala: 'Tire 2 caixas de cada lado. Sobram 2 caixas e 3 kg de um lado, e 15 kg do outro.',
        tela: { v: 1 },
      },
      { fala: 'Tire 3 kg dos dois lados: 15 − 3 = 12. As 2 caixas pesam 12 kg.', tela: { v: 4 } },
      {
        fala: 'Reparta entre as 2 caixas: 12 ÷ 2 = 6. Cada uma tem 6 kg.',
        tela: { v: 6 },
        fim: true,
      },
    ],
  },
  {
    como: 30,
    q: 'Com 30% de desconto, um tênis sai por R$ 210. Quantos reais ele custava antes?',
    r: '300',
    passos: [
      { fala: 'Com 30% de desconto, a pessoa paga 70% do preço antigo.', tela: { v: 210 } },
      { fala: '70% são 210 reais. Então 10% são 210 ÷ 7 = 30 reais.', tela: { v: 250 } },
      {
        fala: 'O preço inteiro tem 10 partes dessas: 10 × 30 = 300 reais.',
        tela: { v: 300 },
        fim: true,
      },
    ],
  },
  {
    como: 39,
    q: 'De 1 a 50, quantos números deixam resto 2 na divisão por 4?',
    r: '13',
    passos: [
      { fala: 'O primeiro é o 2. Depois vêm 6, 10, 14… Eles andam de 4 em 4.', tela: { v: 1 } },
      { fala: 'Do 2 ao 50 são 48, e 48 ÷ 4 = 12 passos.', tela: { v: 2 } },
      { fala: 'Falta contar o primeiro número: 12 + 1 = 13.', tela: { v: 13 }, fim: true },
    ],
  },
  {
    como: 52,
    q: 'Uma torneira enche o tanque em 4 horas. Outra enche em 12 horas. Com as duas abertas, em quantas horas o tanque enche?',
    r: '3',
    passos: [
      { fala: 'Em 1 hora, a primeira enche 1/4 do tanque, e a segunda, 1/12.', tela: { v: 1 } },
      {
        fala: '1/4 é o mesmo que 3/12. Juntas, elas enchem 4/12 em 1 hora, que é 1/3.',
        tela: { v: 2 },
      },
      { fala: 'Se enchem 1/3 por hora, o tanque inteiro leva 3 horas.', tela: { v: 3 }, fim: true },
    ],
  },
  {
    como: 64,
    q: 'São 5 times. Cada time joga uma vez com cada um dos outros. Quantos jogos há ao todo?',
    r: '10',
    passos: [
      { fala: 'O primeiro time joga com os outros 4. São 4 jogos.', tela: { v: 1 } },
      { fala: 'O segundo já jogou com o primeiro. Ele traz só 3 jogos novos.', tela: { v: 2 } },
      { fala: 'Continue até o fim: 4 + 3 + 2 + 1 = 10 jogos.', tela: { v: 5 }, fim: true },
    ],
  },
  {
    como: 71,
    q: 'O ponto (5, 2) gira 90° em volta da origem, no sentido contrário ao do relógio. Qual é o y do novo ponto?',
    r: '5',
    passos: [
      { fala: 'O ponto está 5 para a direita e 2 para cima.', tela: { v: 0 } },
      { fala: 'No giro, o que estava para a direita vai para cima.', tela: { v: 45 } },
      {
        fala: 'Depois de 90°, ele fica 5 para cima e 2 para a esquerda: (−2, 5). O y é 5.',
        tela: { v: 90 },
        fim: true,
      },
    ],
  },
  {
    como: 82,
    q: 'Há 4 caixas. Quantos livros garantem que alguma caixa tenha 4 ou mais?',
    r: '13',
    passos: [
      { fala: 'Pense no pior caso: os livros bem espalhados pelas caixas.', tela: { v: 4 } },
      {
        fala: 'Com 3 em cada caixa cabem 4 × 3 = 12 livros, e nenhuma chega a 4.',
        tela: { v: 12 },
      },
      {
        fala: 'O próximo livro faz uma caixa chegar a 4: 12 + 1 = 13 livros.',
        tela: { v: 13 },
        fim: true,
      },
    ],
  },
  {
    como: 92,
    q: 'Dois dados foram lançados, e a soma deu 9. Qual é a chance de um deles ser 5? Responda com uma fração.',
    r: '1/2',
    dados: { ns: [2, 5, 9] },
    passos: [
      { fala: 'A soma já saiu. Só importam os pares que somam 9.', tela: { v: 5 } },
      { fala: 'São 4 pares: 3 e 6, 4 e 5, 5 e 4, 6 e 3.', tela: { v: 9 } },
      {
        fala: 'O 5 aparece em 2 desses 4 pares. A chance é 2/4, que é 1/2.',
        tela: { v: 9 },
        fim: true,
        desenho: () => desk() + linhas(['Pares com um 5', '2 de 4']),
      },
    ],
  },
  {
    como: 95,
    q: 'Todo ônibus desta linha é azul. Passou um ônibus vermelho. Ele pode ser desta linha?',
    r: 'não',
    passos: [
      {
        fala: 'Os ônibus desta linha ficam todos dentro do grupo dos azuis.',
        desenho: () =>
          panel(
            'Um grupo dentro do outro',
            svg(
              circle(170, 92, 80, blue) +
                circle(170, 104, 42, teal) +
                txt(170, 32, 'azuis') +
                txt(170, 108, 'desta linha'),
            ),
          ),
      },
      {
        fala: 'O ônibus vermelho fica fora do grupo dos azuis.',
        desenho: () =>
          panel(
            'Um grupo dentro do outro',
            svg(
              circle(170, 92, 80, blue) +
                circle(170, 104, 42, teal) +
                txt(170, 32, 'azuis') +
                txt(170, 108, 'desta linha') +
                point(310, 92, 9, pink) +
                txt(310, 122, 'vermelho'),
            ),
          ),
      },
      {
        fala: 'Fora do grupo maior, ele também está fora do menor. A resposta é não.',
        fim: true,
        desenho: () =>
          panel(
            'Fora dos azuis, fora da linha',
            svg(
              circle(170, 92, 80, blue) +
                circle(170, 104, 42, teal) +
                txt(170, 32, 'azuis') +
                txt(170, 108, 'desta linha') +
                point(310, 92, 9, pink) +
                txt(310, 122, 'vermelho') +
                txt(310, 62, 'não é desta linha'),
            ),
          ),
      },
    ],
  },
  {
    como: 105,
    q: 'f(x) = 3x + 2 e g(x) = x². Quanto vale f(g(2))?',
    r: '14',
    dados: { ns: [3, 2, 2, 2] },
    passos: [
      { fala: 'Comece pela função de dentro. O 2 entra na g.', tela: { k: 0 } },
      { fala: 'A g faz o quadrado: 2 × 2 = 4. Esse 4 entra na f.', tela: { k: 1 } },
      { fala: 'Na f, troque o x por 4: 3 × 4 + 2 = 14.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 116,
    q: '2x + 3y = 19 e x − y = 2. Quanto vale x?',
    r: '5',
    passos: [
      { fala: 'Pela segunda conta, x é 2 a mais que y.', tela: { a: 3, b: 1 } },
      {
        fala: 'Troque x por y + 2 na primeira. Fica 5y + 4 = 19, e y vale 3.',
        tela: { a: 4, b: 3 },
      },
      { fala: 'Volte ao x, que é 2 a mais: 3 + 2 = 5.', tela: { a: 5, b: 3 }, fim: true },
    ],
  },
  {
    como: 128,
    q: 'Quanto vale 27 elevado a 2/3?',
    r: '9',
    dados: { ns: [27, 2, 3] },
    passos: [
      { fala: 'O 3 de baixo pede a raiz cúbica. O 2 de cima pede o quadrado.', tela: { k: 0 } },
      { fala: 'A raiz cúbica de 27 é 3, porque 3 × 3 × 3 = 27.', tela: { k: 1 } },
      { fala: 'Agora faça o quadrado: 3 × 3 = 9.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 133,
    q: 'P(x) = x² − 5x + k, e P(3) = 0. Quanto vale k?',
    r: '6',
    passos: [
      { fala: 'P(3) quer dizer: ponha o 3 no lugar de cada x.', tela: { v: 0 } },
      { fala: 'Fica 9 − 15 + k, que é −6 + k.', tela: { v: 3 } },
      {
        fala: 'Para dar zero, o k precisa cancelar o −6. Então k vale 6.',
        tela: { v: 6 },
        fim: true,
      },
    ],
  },
  {
    como: 141,
    q: '5 máquinas fazem um pedido em 6 horas. Em quantas horas 3 máquinas fazem o mesmo pedido?',
    r: '10',
    passos: [
      { fala: 'Com menos máquinas, o pedido demora mais.', tela: { v: 6 } },
      { fala: 'Uma máquina sozinha levaria 5 × 6 = 30 horas.', tela: { v: 8 } },
      {
        fala: 'Três máquinas dividem esse trabalho: 30 ÷ 3 = 10 horas.',
        tela: { v: 10 },
        fim: true,
      },
    ],
  },
  {
    como: 157,
    q: 'Numa PA, o 3º termo é 14 e o 8º é 39. Qual é o 1º?',
    r: '4',
    passos: [
      {
        fala: 'PA é uma sequência que soma sempre o mesmo número. Do 3º ao 8º, subiu 39 − 14 = 25.',
        tela: { a: 0, b: 1 },
      },
      {
        fala: 'São 5 passos, e 25 ÷ 5 = 5. Cada passo vale 5: essa é a razão.',
        tela: { a: 0, b: 5 },
      },
      {
        fala: 'Volte 2 passos do 14: 14 − 2 × 5 = 4. O 1º termo é 4.',
        tela: { a: 4, b: 5 },
        fim: true,
      },
    ],
  },
  {
    como: 163,
    q: 'Quantos múltiplos de 6 existem entre 50 e 200?',
    r: '25',
    dados: { quadro: 'listaResto', ns: [50, 200, 54, 6] },
    passos: [
      {
        fala: 'O primeiro múltiplo de 6 depois de 50 é 54. O último antes de 200 é 198.',
        tela: { v: 1 },
      },
      { fala: 'Do 54 ao 198 são 144, e 144 ÷ 6 = 24 passos.', tela: { v: 2 } },
      { fala: 'Conte também o primeiro: 24 + 1 = 25 múltiplos.', tela: { v: 25 }, fim: true },
    ],
  },
  {
    como: 176,
    q: 'Quanto dá 11 + 13 + 15 + … + 29?',
    r: '200',
    passos: [
      { fala: 'De 1 até 29 há 15 ímpares. Eles somam 15 × 15 = 225.', tela: { k: 0 } },
      { fala: 'Os 5 ímpares de 1 até 9 não entram. Eles somam 5 × 5 = 25.', tela: { k: 1 } },
      {
        fala: 'Tire essa parte: 225 − 25 = 200.',
        tela: { k: 1 },
        fim: true,
        desenho: () => desk() + big('225 − 25 = 200'),
      },
    ],
  },
  {
    como: 184,
    q: 'Duas retas se cruzam. Dois ângulos vizinhos medem 3x + 20 e x graus. Quanto vale x?',
    r: '40',
    dados: {
      partes: [
        [3, 20],
        [1, 0],
      ],
    },
    passos: [
      { fala: 'Os vizinhos formam uma linha reta. Juntos, têm 180°.', tela: { v: 10 } },
      { fala: 'Some os dois: 4x + 20 = 180. Então 4x vale 160.', tela: { v: 30 } },
      { fala: 'Reparta em 4 partes: 160 ÷ 4 = 40. O x vale 40.', tela: { v: 40 }, fim: true },
    ],
  },
  {
    como: 193,
    q: 'O lado de um quadrado aumentou 20%. Quantos por cento a área aumentou?',
    r: '44',
    passos: [
      { fala: 'Comece com lado 10. A área é 10 × 10 = 100.', tela: { v: 0 } },
      { fala: 'Com 20% a mais, o lado vira 12. A área é 12 × 12 = 144.', tela: { v: 20 } },
      {
        fala: 'A área foi de 100 para 144: cresceu 44%.',
        tela: { v: 20 },
        fim: true,
        desenho: () => desk() + big('100 → 144'),
      },
    ],
  },
  {
    como: 207,
    q: 'A área de um círculo é 25π cm². O contorno dele mede k × π cm. Quanto vale k?',
    r: '10',
    passos: [
      { fala: 'A área é raio × raio × π. Que raio dá 25?', tela: { v: 3 } },
      { fala: 'O raio é 5, porque 5 × 5 = 25.', tela: { v: 5 } },
      {
        fala: 'O contorno usa o diâmetro: 2 × 5 = 10. Então k vale 10.',
        tela: { v: 5 },
        fim: true,
        desenho: () => desk() + linhas(['Diâmetro', 10]),
      },
    ],
  },
  {
    como: 211,
    q: 'Num triângulo retângulo, a hipotenusa mede 10 cm, e um cateto, 6 cm. Quanto mede o outro cateto, em cm?',
    r: '8',
    passos: [
      {
        fala: 'A hipotenusa é o lado maior. O quadrado dela é a soma dos outros dois quadrados.',
        tela: { v: 4 },
      },
      { fala: 'Os quadrados são 100 e 36. A diferença é 100 − 36 = 64.', tela: { v: 6 } },
      { fala: 'Como 8 × 8 = 64, o cateto mede 8 cm.', tela: { v: 8 }, fim: true },
    ],
  },
  {
    como: 227,
    q: 'Dois lados de um triângulo medem 7 e 15 e formam um ângulo de 60°. Quanto mede o lado oposto a esse ângulo?',
    r: '13',
    passos: [
      { fala: 'Com 90°, bastava somar os quadrados: 49 + 225 = 274.', tela: { v: 90 } },
      {
        fala: 'Com 60°, tire 2 × 7 × 15 × cos 60°. O cosseno vale 0,5, e isso dá 105.',
        tela: { v: 75 },
      },
      {
        fala: 'Sobra 274 − 105 = 169. Como 13 × 13 = 169, o lado mede 13.',
        tela: { v: 60 },
        fim: true,
      },
    ],
  },
  {
    como: 231,
    q: 'Um cubo de 5 por 5 por 5 cubinhos foi pintado por fora. Quantos cubinhos têm só 2 faces pintadas?',
    r: '36',
    passos: [
      {
        fala: 'Eles ficam nas arestas, entre os cantos. Os cantos têm 3 faces pintadas.',
        tela: { v: 1 },
      },
      { fala: 'Cada aresta tem 5 cubinhos. Sem os 2 cantos, são 5 − 2 = 3.', tela: { v: 2 } },
      { fala: 'O cubo tem 12 arestas: 12 × 3 = 36 cubinhos.', tela: { v: 5 }, fim: true },
    ],
  },
  {
    como: 243,
    q: 'Três pilhas em fila têm 2, 3 e 1 cubos. Quantos quadradinhos a vista de cima mostra?',
    r: '3',
    passos: [
      {
        fala: 'De frente, você vê a altura de cada pilha: 2, 3 e 1.',
        desenho: () =>
          panel(
            'Vista de frente',
            svg(
              [2, 3, 1]
                .map((n, i) =>
                  range(n)
                    .map((k) => box(135 + i * 44, 130 - k * 44, 42, 42, teal))
                    .join(''),
                )
                .join(''),
            ),
          ),
      },
      {
        fala: 'De cima, a altura some. Cada pilha vira 1 quadradinho.',
        desenho: () =>
          panel(
            'Vista de cima',
            svg([2, 3, 1].map((_, i) => box(135 + i * 44, 74, 42, 42, gold)).join('')),
          ),
      },
      {
        fala: 'São 3 pilhas. A vista de cima mostra 3 quadradinhos.',
        fim: true,
        desenho: () =>
          panel(
            'De frente e de cima',
            svg(
              [2, 3, 1]
                .map(
                  (n, i) =>
                    range(n)
                      .map((k) => box(50 + i * 44, 130 - k * 44, 42, 42, teal))
                      .join('') + box(220 + i * 44, 130, 42, 42, gold),
                )
                .join(''),
            ),
          ),
      },
    ],
  },
]
