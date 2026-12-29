// O “Ver exemplo” de cada jogo, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = [
  {
    como: 2,
    q: '(2 × 10⁶) × (8 × 10³) = 1,6 × 10ⁿ. Qual é o valor de n?',
    r: '10',
    dados: { ns: [2, 6, 8, 3] },
    passos: [
      { fala: 'Primeiro multiplique os números: 2 × 8 = 16.', tela: { k: 0 } },
      { fala: 'Depois junte as potências. Os expoentes se somam: 6 + 3 = 9.', tela: { k: 1 } },
      { fala: 'O 16 é 1,6 vezes 10. O expoente aumenta 1: 9 + 1 = 10.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 16,
    q: 'Qual é o resto de 3⁷ dividido por 5?',
    r: '2',
    dados: { ns: [3, 5, 7] },
    passos: [
      { fala: 'Os restos de 3, 9 e 27 na divisão por 5 são 3, 4 e 2.', tela: { v: 3 } },
      { fala: 'O próximo resto é 1. Depois a lista recomeça: 3, 4, 2, 1.', tela: { v: 4 } },
      {
        fala: 'O expoente 7 dá uma lista inteira e mais 3 lugares. O terceiro da lista é o 2.',
        tela: { v: 7 },
        fim: true,
      },
    ],
  },
  {
    como: 40,
    q: 'Três luzes piscam juntas agora. Elas repetem a cada 6, 8 e 9 segundos. Em quantos segundos piscam juntas de novo?',
    r: '72',
    dados: { ns: [6, 8, 9] },
    passos: [
      { fala: 'A luz de 6 e a de 9 piscam juntas a cada 18 segundos.', tela: { v: 18 } },
      {
        fala: 'Teste os múltiplos de 18 na luz de 8. O 18, o 36 e o 54 não servem.',
        tela: { v: 54 },
      },
      {
        fala: 'O próximo é 72, e 72 ÷ 8 = 9, sem sobra. A resposta é 72 segundos.',
        tela: { v: 72 },
        fim: true,
      },
    ],
  },
  {
    como: 52,
    q: 'Há 4 litros de tinta com 50% de azul. Quantos litros de tinta com 20% de azul é preciso juntar para ficar com 30%?',
    r: '8',
    dados: { ns: [4, 50, 20, 30], cap: 'Junte tinta com 20% de azul', partes: ['azul', 'branco'] },
    passos: [
      {
        fala: 'A tinta forte passa da meta: 50 − 30 = 20. A fraca fica abaixo: 30 − 20 = 10.',
        tela: { v: 0 },
      },
      {
        fala: '20 é o dobro de 10. Então são 2 litros da fraca para cada litro da forte.',
        tela: { v: 4 },
      },
      { fala: 'Para 4 litros da forte, são 2 × 4 = 8 litros da fraca.', tela: { v: 8 }, fim: true },
    ],
  },
  {
    como: 84,
    q: 'R$ 2.000 rendem 10% ao mês. Depois de 2 meses, juros sobre juros dão quantos reais a mais que juros simples?',
    r: '20',
    dados: { ns: [2000, 10, 2] },
    passos: [
      {
        fala: 'No primeiro mês, os dois jeitos rendem igual: 10% de 2.000 são 200 reais.',
        tela: { v: 1 },
      },
      {
        fala: 'No segundo mês, o simples rende 200 de novo. O outro rende 10% de 2.200, que são 220.',
        tela: { v: 2 },
      },
      {
        fala: 'A diferença é 220 − 200 = 20 reais.',
        tela: { v: 2 },
        fim: true,
        desenho: () => desk() + big('220 − 200 = 20'),
      },
    ],
  },
  {
    como: 92,
    q: 'Uma escada tem 5 degraus. Você sobe 1 ou 2 degraus por passo. De quantos jeitos dá para chegar ao topo?',
    r: '8',
    dados: { ns: [5] },
    passos: [
      {
        fala: 'Com 1 degrau há 1 jeito. Com 2 degraus há 2: um de cada vez ou os dois juntos.',
        tela: { v: 2 },
      },
      {
        fala: 'Cada número é a soma dos dois de antes. Com 3 são 2 + 1 = 3, e com 4 são 3 + 2 = 5.',
        tela: { v: 4 },
      },
      { fala: 'Com 5 degraus são 5 + 3 = 8 jeitos.', tela: { v: 5 }, fim: true },
    ],
  },
  {
    como: 110,
    q: '√72 = k√2. Quanto vale k?',
    r: '6',
    passos: [
      {
        fala: 'Procure um quadrado perfeito que divide 72. O 4 serve, mas sobra 18.',
        tela: { v: 2 },
      },
      { fala: 'O 36 também serve, e sobra só o 2: 72 = 36 × 2.', tela: { v: 6 } },
      {
        fala: 'A raiz de 36 é 6. Então √72 é 6√2, e o k vale 6.',
        tela: { v: 6 },
        fim: true,
        desenho: () => desk() + big('√72 = 6√2'),
      },
    ],
  },
  {
    como: 139,
    q: 'Um estacionamento tem 15 veículos, só carros e motos. Ao todo, são 44 rodas. Quantos são os carros?',
    r: '7',
    dados: { ns: [15, 4, 2, 44], cap: 'Teste quantos são carros', nome: 'Carros' },
    passos: [
      { fala: 'Se todos fossem motos, seriam 15 × 2 = 30 rodas.', tela: { v: 0 } },
      {
        fala: 'Faltam 44 − 30 = 14 rodas. Cada carro tem 2 rodas a mais que uma moto.',
        tela: { v: 4 },
      },
      { fala: 'Então são 14 ÷ 2 = 7 carros.', tela: { v: 7 }, fim: true },
    ],
  },
  {
    como: 154,
    q: 'Alugar uma bicicleta custa R$ 10 na 1ª hora e R$ 4 por hora a mais. Hora começada conta inteira. Quanto custam 4h10, em reais?',
    r: '26',
    dados: { ns: [10, 4] },
    passos: [
      { fala: 'A primeira hora custa 10 reais.', tela: { v: 1 } },
      {
        fala: 'Com 4h10, a 5ª hora já começou. São 5 horas cobradas: a primeira e mais 4.',
        tela: { v: 5 },
      },
      {
        fala: 'As outras 4 horas custam 4 × 4 = 16. Ao todo, 10 + 16 = 26 reais.',
        tela: { v: 5 },
        fim: true,
        desenho: () => desk() + big('10 + 16 = 26'),
      },
    ],
  },
  {
    como: 178,
    q: 'Uma vela tem 22 cm e queima 3 cm por hora. Outra tem 14 cm e queima 1 cm por hora. Em quantas horas elas ficam do mesmo tamanho?',
    r: '4',
    dados: { ns: [22, 3, 14, 1] },
    passos: [
      { fala: 'No começo, uma é maior que a outra: 22 − 14 = 8 cm.', tela: { v: 0 } },
      {
        fala: 'A maior queima 3 cm por hora, e a menor, 1 cm. A diferença diminui 2 cm por hora.',
        tela: { v: 2 },
      },
      {
        fala: 'Os 8 cm somem em 8 ÷ 2 = 4 horas. As duas ficam com 10 cm.',
        tela: { v: 4 },
        fim: true,
      },
    ],
  },
  {
    como: 203,
    q: 'Uma bola segue a altura h = 8t − 2t², em metros. Qual é a maior altura a que ela chega?',
    r: '8',
    dados: { quadro: 'bola', ns: [8, 2] },
    passos: [
      { fala: 'A bola está no chão em t = 0 e em t = 4.', tela: { v: 4 } },
      {
        fala: 'A curva é igual dos dois lados. O ponto mais alto fica no meio: t = 2.',
        tela: { v: 2 },
      },
      {
        fala: 'Troque o t por 2: 8 × 2 − 2 × 4 = 8. A bola chega a 8 metros.',
        tela: { v: 2 },
        fim: true,
        desenho: () => desk() + big('16 − 8 = 8'),
      },
    ],
  },
  {
    como: 222,
    q: 'Qual é o resto da divisão de x³ − 2x + 5 por x − 3?',
    r: '26',
    dados: {
      quadro: 'contas',
      contas: [
        'Coloque x = 3 na conta',
        ['Parte', 'Vale'],
        [
          ['x³', '3 × 3 × 3 = 27'],
          ['x³ − 2x', '27 − 6 = 21'],
          ['x³ − 2x + 5', '21 + 5 = 26'],
        ],
      ],
    },
    passos: [
      { fala: 'O resto da divisão por x − 3 é o valor do polinômio com x = 3.', tela: { k: 0 } },
      { fala: 'O x³ vale 27. Tire 2 × 3 = 6: fica 27 − 6 = 21.', tela: { k: 1 } },
      { fala: 'Some o 5: 21 + 5 = 26. O resto é 26.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 247,
    q: 'Quanto é 23 × 17, usando (20 + 3) × (20 − 3)?',
    r: '391',
    dados: { quadro: 'somaDiferenca', meio: [20, 3] },
    passos: [
      {
        fala: 'O 23 e o 17 ficam à mesma distância do 20. Comece com 20 × 20 = 400.',
        tela: { k: 0 },
      },
      { fala: 'A distância é 3, e 3 × 3 = 9.', tela: { k: 1 } },
      {
        fala: 'O produto é o quadrado do meio menos esse 9: 400 − 9 = 391.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 259,
    q: 'As retas y = x + 1 e y = 9 − x se cruzam em um ponto. Qual é o x dele?',
    r: '4',
    dados: {
      quadro: 'cruzaRetas',
      retas: [
        [1, 1],
        [-1, 9],
      ],
    },
    passos: [
      { fala: 'Teste o x = 1. A primeira reta está em 2, e a segunda, em 8.', tela: { v: 1 } },
      {
        fala: 'No cruzamento, os dois valores são iguais. Junte os x de um lado: 2x vale 8.',
        tela: { v: 3 },
      },
      {
        fala: 'Reparta: 8 ÷ 2 = 4. Com x = 4, as duas retas estão em 5.',
        tela: { v: 4 },
        fim: true,
      },
    ],
  },
  {
    como: 273,
    q: 'A porta está aberta, e a luz está apagada. A frase “a porta está aberta ou a luz está acesa” é verdadeira?',
    r: 'sim',
    dados: {
      quadro: 'contas',
      contas: [
        'Olhe uma parte de cada vez',
        ['Frase', 'É'],
        [
          ['A porta está aberta', 'verdadeira'],
          ['A luz está acesa', 'falsa'],
          ['Uma ou a outra', 'verdadeira'],
        ],
      ],
    },
    passos: [
      { fala: 'A primeira parte é verdadeira: a porta está mesmo aberta.', tela: { k: 0 } },
      { fala: 'A segunda parte é falsa: a luz está apagada.', tela: { k: 1 } },
      {
        fala: 'Com “ou”, basta uma parte ser verdadeira. A resposta é sim.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 299,
    q: '“Todo número positivo que se divide por 3 é ímpar.” Qual é o menor número que derruba essa frase?',
    r: '6',
    dados: {
      quadro: 'contas',
      contas: [
        'Teste em ordem',
        ['Número', 'Como é'],
        [
          ['A frase diz', 'todos são ímpares'],
          ['3', 'ímpar: a frase continua de pé'],
          ['6', 'par: a frase cai'],
        ],
      ],
    },
    passos: [
      { fala: 'Para derrubar um “todo”, basta um caso que falha.', tela: { k: 0 } },
      { fala: 'O 3 se divide por 3 e é ímpar. Ele não derruba a frase.', tela: { k: 1 } },
      {
        fala: 'O próximo é o 6. Ele se divide por 3 e é par. O menor é 6.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 343,
    q: 'Uma gaveta tem muitas camisetas de 5 cores. No mínimo, quantas você tira para ter certeza de 3 da mesma cor?',
    r: '11',
    dados: { cap: 'Tire camisetas: uma coluna por cor', gavetas: { nomes: 5, cada: 2 } },
    passos: [
      { fala: 'Pense no azar: cada camiseta sai de uma cor diferente.', tela: { v: 5 } },
      {
        fala: 'Com 2 de cada cor, são 5 × 2 = 10 camisetas, e nenhuma cor chega a 3.',
        tela: { v: 10 },
      },
      {
        fala: 'A próxima completa 3 de alguma cor: 10 + 1 = 11 camisetas.',
        tela: { v: 11 },
        fim: true,
      },
    ],
  },
  {
    como: 349,
    q: 'Um código tem 4 letras, tiradas de A, B e C. Letras vizinhas não podem ser iguais. Quantos códigos existem?',
    r: '24',
    passos: [
      { fala: 'Na 1ª casa pode ir qualquer uma das 3 letras.', tela: { c0: 3 } },
      {
        fala: 'A casa seguinte só não pode repetir a vizinha. Sobram 2 letras.',
        tela: { c0: 3, c1: 2 },
      },
      {
        fala: 'É assim até o fim: 3 × 2 × 2 × 2 = 24 códigos.',
        tela: { c0: 3, c1: 2, c2: 2, c3: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 365,
    q: 'De (0, 0) até (3, 3), só para a direita e para cima. Quantos caminhos passam pelo ponto (2, 1)?',
    r: '9',
    dados: { ns: [3, 3, 2, 1] },
    passos: [
      {
        fala: 'Até o ponto amarelo são 2 passos para a direita e 1 para cima. Há 3 caminhos.',
        tela: { k: 0 },
      },
      {
        fala: 'Do amarelo até o fim falta 1 para a direita e 2 para cima. São mais 3 caminhos.',
        tela: { k: 1 },
      },
      {
        fala: 'Cada começo combina com cada final: 3 × 3 = 9 caminhos.',
        tela: { k: 1 },
        fim: true,
      },
    ],
  },
  {
    como: 383,
    q: 'De 1 a 60, quantos números não se dividem nem por 3 nem por 4?',
    r: '30',
    passos: [
      {
        fala: 'Por 3 são 60 ÷ 3 = 20 números. Por 4 são 60 ÷ 4 = 15.',
        desenho: () =>
          panel(
            'Quem se divide por 3 ou por 4',
            doisGrupos('por 3: 20', 'por 4: 15', '', '', '', ''),
          ),
      },
      {
        fala: 'Os múltiplos de 12 entraram nos dois grupos: 60 ÷ 12 = 5.',
        desenho: () =>
          panel(
            'Quem se divide por 3 ou por 4',
            doisGrupos('por 3: 20', 'por 4: 15', 15, 5, 10, ''),
          ),
      },
      {
        fala: 'Nos grupos há 15 + 5 + 10 = 30 números. De fora ficam 60 − 30 = 30.',
        fim: true,
        desenho: () =>
          panel(
            'Quem se divide por 3 ou por 4',
            doisGrupos('por 3: 20', 'por 4: 15', 15, 5, 10, 'fora 30'),
          ),
      },
    ],
  },
  {
    como: 410,
    q: 'Uma prova vale peso 3, e um trabalho, peso 2. As notas foram 7 e 9, nessa ordem. Qual é a média?',
    r: '7,8',
    dados: { ns: [7, 3, 9, 2] },
    passos: [
      { fala: 'O 7 conta 3 vezes: 3 × 7 = 21.', tela: { k: 0 } },
      { fala: 'O 9 conta 2 vezes: 2 × 9 = 18. São 3 + 2 = 5 notas contadas.', tela: { k: 2 } },
      { fala: 'Some e reparta: 21 + 18 = 39, e 39 ÷ 5 = 7,8.', tela: { k: 3 }, fim: true },
    ],
  },
  {
    como: 434,
    q: 'Dois dados são lançados. Qual é a chance de a soma dar 5? Responda com uma fração.',
    r: '1/9',
    dados: { quadro: 'doisDados', ns: [2, 5, 5] },
    passos: [
      { fala: 'Cada dado tem 6 números. Juntos, são 6 × 6 = 36 resultados.', tela: { v: 2 } },
      { fala: 'Somam 5: 1 e 4, 2 e 3, 3 e 2, 4 e 1. São 4 resultados.', tela: { v: 5 } },
      {
        fala: 'A chance é 4 em 36, que é o mesmo que 1/9.',
        tela: { v: 5 },
        fim: true,
        desenho: () => desk() + big('4/36 = 1/9'),
      },
    ],
  },
  {
    como: 437,
    q: 'Uma urna tem 6 peças A e 6 peças B. Saem duas, sem voltar. Qual é a chance de serem de tipos diferentes? Responda com uma fração.',
    r: '6/11',
    passos: [
      { fala: 'A primeira peça pode ser de qualquer tipo.', tela: { k: 0 } },
      { fala: 'Depois dela sobram 11 peças, e 6 são do outro tipo.', tela: { k: 1 } },
      {
        fala: 'A chance é 6 em 11, ou 6/11.',
        tela: { k: 1 },
        fim: true,
        desenho: () => desk() + big('6/11'),
      },
    ],
  },
  {
    como: 457,
    q: 'Qual é a distância entre os pontos (−1, 2) e (8, 14)?',
    r: '15',
    dados: {
      pontos: [
        [-1, 2],
        [8, 14],
      ],
      lim: { lo: -2, hi: 14 },
    },
    passos: [
      { fala: 'Do −1 até o 8, o x anda 9. Do 2 até o 14, o y anda 12.', tela: { k: 0 } },
      { fala: 'Faça o triângulo e use Pitágoras: 9 × 9 + 12 × 12 = 225.', tela: { k: 1 } },
      {
        fala: 'A raiz de 225 é 15, porque 15 × 15 = 225. A distância é 15.',
        tela: { k: 1 },
        fim: true,
        desenho: () => desk() + big('√225 = 15'),
      },
    ],
  },
  {
    como: 487,
    q: 'Três ruas paralelas cortam duas avenidas. Numa, os quarteirões medem 5 e 4. Na outra, o que fica ao lado do 5 mede 10. Quanto mede o seguinte?',
    r: '8',
    dados: { ns: [5, 4, 10] },
    passos: [
      { fala: 'As ruas paralelas guardam a mesma razão entre os pedaços.', tela: { v: 12 } },
      { fala: 'O pedaço de 10 é o dobro do de 5: 10 ÷ 5 = 2.', tela: { v: 10 } },
      { fala: 'O seguinte também é o dobro do vizinho: 2 × 4 = 8.', tela: { v: 8 }, fim: true },
    ],
  },
  {
    como: 491,
    q: 'Uma foto de 24 por 16 ganha uma moldura de largura 3 em toda a volta. Qual é a área só da moldura?',
    r: '276',
    dados: { ns: [3, 24, 16] },
    passos: [
      { fala: 'A foto tem 24 × 16 = 384 de área.', tela: { k: 0 } },
      { fala: 'A moldura soma 3 em cada lado. Fica 30 por 22, e 30 × 22 = 660.', tela: { k: 1 } },
      { fala: 'Tire a foto: 660 − 384 = 276.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 508,
    q: 'Quantos graus tem cada canto de dentro de um decágono regular (10 lados)?',
    r: '144',
    passos: [
      {
        fala: 'Andando em volta dele, você gira 360° em 10 cantos: 360 ÷ 10 = 36.',
        tela: { k: 0 },
      },
      {
        fala: 'Esse giro e o canto de dentro formam uma linha reta, que tem 180°.',
        tela: { k: 1 },
      },
      { fala: 'Então o canto de dentro tem 180 − 36 = 144 graus.', tela: { k: 1 }, fim: true },
    ],
  },
  {
    como: 515,
    q: 'Um anel tem raio de dentro 3 e raio de fora 5. A área é k × π. Quanto vale k?',
    r: '16',
    dados: { ns: [3, 5] },
    passos: [
      { fala: 'O círculo grande tem raio 5. Como 5 × 5 = 25, a área dele é 25π.', tela: { k: 0 } },
      { fala: 'O de dentro tem raio 3. Como 3 × 3 = 9, a área dele é 9π.', tela: { k: 1 } },
      {
        fala: 'Tire o de dentro: 25 − 9 = 16. A área é 16π, e o k vale 16.',
        tela: { k: 1 },
        fim: true,
        desenho: () => desk() + big('25π − 9π = 16π'),
      },
    ],
  },
  {
    como: 536,
    q: 'Um cabo esticado de 600 m sobe com 30° em relação ao chão. A que altura fica a ponta dele, em metros?',
    r: '300',
    dados: { ns: [30, 600] },
    passos: [
      {
        fala: 'O cabo é a hipotenusa. A altura fica em frente ao ângulo de 30°.',
        tela: { v: 100 },
      },
      { fala: 'O seno de 30° é 0,5. A altura é a metade do cabo.', tela: { v: 200 } },
      { fala: 'Então 600 × 0,5 = 300. A ponta fica a 300 metros.', tela: { v: 300 }, fim: true },
    ],
  },
  {
    como: 542,
    q: 'Dois lados de um triângulo medem 8 e 15 e formam 60°. Quanto mede o terceiro lado?',
    r: '13',
    dados: { quadro: 'leiCossenos', ns: [8, 15, 60] },
    passos: [
      { fala: 'Some os quadrados dos dois lados: 64 + 225 = 289.', tela: { k: 0 } },
      { fala: 'Com 60°, o cosseno é 0,5. Tire 2 × 8 × 15 × 0,5 = 120. Ficam 169.', tela: { k: 1 } },
      { fala: 'A raiz de 169 é 13. O terceiro lado mede 13.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 556,
    q: 'Dois lados de um triângulo medem 7 e 12 e formam 30°. Qual é a área?',
    r: '21',
    dados: { quadro: 'metadeSeno', ns: [7, 12, 30] },
    passos: [
      { fala: 'O seno de 30° é 0,5. A altura é 7 × 0,5 = 3,5.', tela: { k: 0 } },
      { fala: 'Base vezes altura: 12 × 3,5 = 42.', tela: { k: 1 } },
      { fala: 'O triângulo é a metade: 42 ÷ 2 = 21.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 569,
    q: 'Uma caixa sem tampa tem fundo de 6 por 6 e altura 4. Qual é a área de papelão, sem sobras?',
    r: '132',
    passos: [
      { fala: 'O fundo tem 6 × 6 = 36. Não há tampa.', tela: { k: 0 } },
      { fala: 'Cada lateral tem 6 × 4 = 24. As quatro têm 4 × 24 = 96.', tela: { k: 2 } },
      { fala: 'Some tudo: 36 + 96 = 132.', tela: { k: 3 }, fim: true },
    ],
  },
  {
    como: 584,
    q: 'Um prisma tem 8 de altura. A base é um triângulo retângulo com lados 5, 12 e 13. Qual é o volume?',
    r: '240',
    dados: { ns: [5, 12, 13, 8] },
    passos: [
      { fala: 'Os lados 5 e 12 formam o ângulo reto. A base tem 5 × 12 ÷ 2 = 30.', tela: { k: 0 } },
      { fala: 'Para cada 1 de altura há uma camada igual à base. São 8 camadas.', tela: { k: 1 } },
      { fala: 'Multiplique: 30 × 8 = 240. O volume é 240.', tela: { k: 1 }, fim: true },
    ],
  },
  {
    como: 600,
    q: 'Qual é a distância do ponto (2, 3, 6) até a origem (0, 0, 0)?',
    r: '7',
    passos: [
      { fala: 'Primeiro no chão, com Pitágoras: 2 × 2 + 3 × 3 = 13.', tela: { k: 0 } },
      { fala: 'Agora suba 6. O quadrado de 6 é 36, e 13 + 36 = 49.', tela: { k: 1 } },
      { fala: 'A raiz de 49 é 7. A distância é 7.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 606,
    q: 'Um bloco tem 2 por 3 por 4 cubinhos. Quantos quadradinhos aparecem do lado de fora?',
    r: '52',
    dados: {
      quadro: 'contas',
      contas: [
        'As faces aparecem em pares',
        ['Faces', 'Quadradinhos'],
        [
          ['Duas de 2 por 3', '2 × 6 = 12'],
          ['Duas de 2 por 4', '2 × 8 = 16'],
          ['Duas de 3 por 4', '2 × 12 = 24'],
          ['Ao todo', '12 + 16 + 24 = 52'],
        ],
      ],
    },
    passos: [
      {
        fala: 'A frente e a de trás são iguais. Cada uma tem 2 × 3 = 6, e as duas têm 12.',
        tela: { k: 0 },
      },
      { fala: 'As outras duplas têm 2 × 8 = 16 e 2 × 12 = 24.', tela: { k: 2 } },
      { fala: 'Some os três pares: 12 + 16 + 24 = 52 quadradinhos.', tela: { k: 3 }, fim: true },
    ],
  },
]
