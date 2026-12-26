// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `dados` troca os números dele; `tela` é o que muda a cada passo.
const contasDoExemplo = (cap, ...linhas) => panel(cap, linhas.map((x) => big(x)).join(''))
const exemplos = [
  {
    como: 3,
    q: '0,0062 = 6,2 × 10 elevado a quanto?',
    r: '−3',
    dados: { vis: { t: 'power', m: 6.2, goal: '0,0062', min: -7, max: 4 } },
    passos: [
      { fala: 'Comece no 6,2. O 0,0062 é menor. Então a vírgula anda para a esquerda.' },
      { fala: 'Com 2 casas para a esquerda, dá 0,062. Ainda falta uma.', tela: { v: -2 } },
      {
        fala: 'Com 3 casas, dá 0,0062. Para a esquerda, o número do alto é negativo: −3.',
        tela: { v: -3 },
        fim: true,
      },
    ],
  },
  {
    como: 11,
    q: 'Quanto é −6 − (−10)?',
    r: '4',
    dados: { vis: { t: 'jump', a: -6, min: -12, max: 8 } },
    passos: [
      { fala: 'Tirar um número negativo é o mesmo que somar. A conta vira −6 + 10.' },
      { fala: 'Saia do −6 e ande para a direita. Com 6 casas, você chega ao 0.', tela: { v: 6 } },
      {
        fala: 'Das 10 casas, faltam 4. Do 0, ande mais 4 e pare no 4.',
        tela: { v: 10 },
        fim: true,
      },
    ],
  },
  {
    como: 19,
    q: '(x + 2) × (x + 9) = x² + □x + 18. Que número vai no □?',
    r: '11',
    dados: {
      vis: {
        t: 'split',
        rows: ['x', '+2'],
        cols: ['x', '+9'],
        show: [
          ['x²', '9x'],
          ['2x', '18'],
        ],
      },
    },
    passos: [
      {
        fala: 'Cada parte de cima vezes cada parte do lado. A primeira é x × x, que dá x².',
        tela: { pa: [0] },
      },
      { fala: 'Duas partes têm um x só: x × 9 e 2 × x. São 9x e 2x.', tela: { pa: [0, 1, 2] } },
      {
        fala: 'Junte essas duas: 9x mais 2x são 11x. No □ vai o 11.',
        tela: { pa: [0, 1, 2, 3] },
        fim: true,
      },
    ],
  },
  {
    como: 34,
    q: 'Escreva 0,272727… como uma fração. O 27 se repete sem fim.',
    r: '3/11',
    dados: { vis: { t: 'tenx', digits: '27' } },
    passos: [
      { fala: 'Chame o número de x. São 2 algarismos que se repetem: o 2 e o 7.' },
      {
        fala: 'Multiplique por 100: a vírgula anda 2 casas e o fim continua igual.',
        tela: { v: 1 },
      },
      {
        fala: 'Na subtração, o fim some: 99x = 27. Então x = 27/99, que é 3/11.',
        tela: { v: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 40,
    q: 'Qual é o maior número que divide 28 e 42 sem sobra? Ele se chama máximo divisor comum (MDC).',
    r: '14',
    dados: { n: [28, 42] },
    passos: [
      { fala: 'Escreva os divisores de cada número: todos os que dividem sem sobra.' },
      {
        fala: 'Procure os que estão nas duas linhas. O 7 está, mas pode haver um maior.',
        tela: { v: 7 },
      },
      {
        fala: 'O 14 também: 28 ÷ 14 = 2 e 42 ÷ 14 = 3. O 28 não divide 42. O MDC é 14.',
        tela: { v: 14 },
        fim: true,
      },
    ],
  },
  {
    como: 44,
    q: 'Uma caixa mede 40 cm × 30 cm × 20 cm por dentro. Quantos litros cabem nela? Um cubo de 10 cm de lado guarda 1 litro.',
    r: '24',
    dados: { vis: { t: 'tank', c: 4, l: 3, h: 2 } },
    passos: [
      { fala: 'Meça em cubos de 10 cm: 4 no comprimento, 3 na largura e 2 na altura.' },
      { fala: 'Uma camada no fundo tem 4 × 3 = 12 cubos.', tela: { v: 1 } },
      {
        fala: 'São 2 camadas: 12 × 2 = 24 cubos. A caixa guarda 24 litros.',
        tela: { v: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 54,
    q: 'Quanto é 130% de 60?',
    r: '78',
    dados: { vis: { t: 'percent', base: 60, max: 150, d: 5 } },
    passos: [
      { fala: 'O 60 inteiro é 100%. Pedem 130%, então a resposta passa de 60.', tela: { v: 100 } },
      { fala: 'Calcule só os 30%. 10% de 60 são 6, e 3 × 6 = 18.', tela: { v: 30 } },
      { fala: 'Junte os 100% com os 30%: 60 + 18 = 78.', tela: { v: 130 }, fim: true },
    ],
  },
  {
    como: 65,
    q: 'Uma máquina enche 35 garrafas em 5 minutos. Quantas garrafas ela enche em 12 minutos?',
    r: '84',
    dados: { vis: { t: 'ratio', x: 'Minutos', y: 'Garrafas', k: 7, max: 12 } },
    passos: [
      { fala: 'Em 5 minutos são 35 garrafas. O ritmo é sempre o mesmo.', tela: { v: 5 } },
      { fala: 'Descubra 1 minuto: 35 ÷ 5 = 7 garrafas.', tela: { v: 1 } },
      { fala: 'Em 12 minutos, são 12 × 7 = 84 garrafas.', tela: { v: 12 }, fim: true },
    ],
  },
  {
    como: 70,
    q: 'Um trem anda a 120 km/h. Quantos quilômetros ele percorre em 25 minutos?',
    r: '50',
    dados: { vis: { t: 'ratio', x: 'Minutos', y: 'Quilômetros', k: 2, max: 60 } },
    passos: [
      { fala: '120 km/h quer dizer 120 km em 1 hora, que são 60 minutos.', tela: { v: 60 } },
      { fala: 'Em 1 minuto, ele anda 120 ÷ 60 = 2 km.', tela: { v: 1 } },
      { fala: 'Em 25 minutos, ele anda 25 × 2 = 50 km.', tela: { v: 25 }, fim: true },
    ],
  },
  {
    como: 77,
    q: 'Numa maquete, cada 1 cm vale 200 cm de verdade (escala 1:200). Um muro tem 18 m. Quantos centímetros ele tem na maquete?',
    r: '9',
    dados: {
      vis: {
        t: 'ratio',
        x: 'Centímetros na maquete',
        y: 'Metros de verdade',
        k: 2,
        max: 10,
        goal: '18 metros',
      },
    },
    passos: [
      {
        fala: 'Use a mesma medida: 200 cm são 2 m. Cada 1 cm da maquete vale 2 m.',
        tela: { v: 1 },
      },
      { fala: 'Teste 5 cm na maquete: 5 × 2 = 10 m. Ainda falta.', tela: { v: 5 } },
      {
        fala: 'O muro tem 18 m, e 18 ÷ 2 = 9. Na maquete, ele tem 9 cm.',
        tela: { v: 9 },
        fim: true,
      },
    ],
  },
  {
    como: 92,
    q: '7x − 4 = 3x + 20. Quanto vale x?',
    r: '6',
    dados: {
      vis: {
        t: 'test',
        cap: 'Procure o x que iguala os dois lados',
        l: 'x',
        max: 12,
        rows: [
          ['7 × {v} − 4', '7*v-4'],
          ['3 × {v} + 20', '3*v+20'],
        ],
      },
    },
    passos: [
      { fala: 'O x está dos dois lados. Tire 3x de cada lado: fica 4x − 4 = 20.' },
      { fala: 'Some 4 dos dois lados: 4x = 24.', tela: { v: 3 } },
      {
        fala: 'Divida por 4: 24 ÷ 4 = 6. Com x = 6, os dois lados dão 38.',
        tela: { v: 6 },
        fim: true,
      },
    ],
  },
  {
    como: 101,
    q: 'Num sítio há 12 animais, entre galinhas e coelhos. Ao todo são 34 patas. Quantos são os coelhos?',
    r: '5',
    dados: {
      vis: {
        t: 'test',
        cap: 'Troque galinhas por coelhos',
        l: 'Coelhos',
        max: 12,
        rows: [['4 × {v} + 2 × galinhas', '2*v+24', 34]],
      },
    },
    passos: [
      { fala: 'Se os 12 fossem galinhas, seriam 12 × 2 = 24 patas.' },
      { fala: 'Troque 1 galinha por 1 coelho: entram 2 patas a mais.', tela: { v: 1 } },
      {
        fala: 'Faltavam 34 − 24 = 10 patas. São 10 ÷ 2 = 5 trocas: 5 coelhos.',
        tela: { v: 5 },
        fim: true,
      },
    ],
  },
  {
    como: 113,
    q: 'Qual é o último algarismo de 3³⁰?',
    r: '9',
    dados: {
      vis: {
        t: 'seq',
        vals: [3, 9, 27, 81, 243, 729, 2187, 6561],
        names: ['3¹', '3²', '3³', '3⁴', '3⁵', '3⁶', '3⁷', '3⁸'],
      },
    },
    passos: [
      { fala: 'Olhe só o último algarismo de cada potência: 3, 9, 7 e 1.', tela: { v: 4 } },
      { fala: 'Depois ele se repete: 3, 9, 7, 1. O ciclo tem 4 lugares.', tela: { v: 8 } },
      {
        fala: '30 dividido por 4 dá 7 ciclos inteiros e sobram 2. O 2º do ciclo é o 9.',
        tela: { v: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 116,
    q: 'Uma máquina multiplica o número por 3 e depois soma 10. Saiu 4. Que número entrou?',
    r: '−2',
    dados: {
      vis: {
        t: 'test',
        cap: 'Teste a entrada',
        l: 'Entrada',
        min: -10,
        max: 10,
        rows: [['3 × {v} + 10', '3*v+10', 4]],
      },
    },
    passos: [
      { fala: 'Se entra 0, sai 10. Precisa sair 4: o número que entrou é menor que 0.' },
      { fala: 'Desfaça o último passo. Antes de somar 10, o número era −6.', tela: { v: -1 } },
      {
        fala: 'Desfaça a multiplicação. Que número vezes 3 dá −6? É o −2.',
        tela: { v: -2 },
        fim: true,
      },
    ],
  },
  {
    como: 127,
    q: 'Quanto vale x² − 4x quando x = −5?',
    r: '45',
    passos: [
      {
        fala: 'Troque cada x por −5. A primeira parte é (−5) × (−5). Menos vezes menos dá mais: 25.',
        desenho: () => contasDoExemplo('Troque o x por −5', '(−5)² = 25'),
      },
      {
        fala: 'A segunda parte é 4 × (−5). Mais vezes menos dá menos: −20.',
        desenho: () => contasDoExemplo('Troque o x por −5', '(−5)² = 25', '4 × (−5) = −20'),
      },
      {
        fala: 'Tirar −20 é o mesmo que somar 20. Então 25 + 20 = 45.',
        desenho: () =>
          contasDoExemplo('Troque o x por −5', '(−5)² = 25', '4 × (−5) = −20', '25 − (−20) = 45'),
      },
    ],
  },
  {
    como: 130,
    q: 'Some três números pares seguidos: 2 + 4 + 6, 4 + 6 + 8, 6 + 8 + 10… Qual é o maior número que divide todas essas somas?',
    r: '6',
    passos: [
      {
        fala: 'Faça as primeiras somas. Elas dão 12, 18 e 24.',
        desenho: () =>
          contasDoExemplo(
            'As primeiras somas',
            '2 + 4 + 6 = 12',
            '4 + 6 + 8 = 18',
            '6 + 8 + 10 = 24',
          ),
      },
      {
        fala: 'A soma é sempre 3 vezes o número do meio. E o do meio é par.',
        desenho: () =>
          contasDoExemplo('O número do meio', '12 = 3 × 4', '18 = 3 × 6', '24 = 3 × 8'),
      },
      {
        fala: '3 vezes um par divide por 6. Mais que 6 não dá: o 12 e o 18 não deixam.',
        desenho: () =>
          contasDoExemplo('Todas dividem por 6', '12 = 6 × 2', '18 = 6 × 3', '24 = 6 × 4'),
      },
    ],
  },
  {
    como: 142,
    q: 'São 31 lápis em 7 estojos. De qualquer jeito, o estojo mais cheio tem pelo menos quantos?',
    r: '5',
    dados: { vis: { t: 'bins', n: 31, boxes: 7, name: 'lápis', box: 'Estojo' } },
    passos: [
      {
        fala: 'Reparta do jeito mais igual que der. Uma volta completa usa 7 lápis.',
        tela: { bins: [1, 1, 1, 1, 1, 1, 1] },
      },
      {
        fala: 'Com 4 voltas, você usa 4 × 7 = 28 lápis. Sobram 3.',
        tela: { bins: [4, 4, 4, 4, 4, 4, 4] },
      },
      {
        fala: 'Os 3 que sobram entram em estojos que já têm 4. Algum fica com 5.',
        tela: { bins: [5, 5, 5, 4, 4, 4, 4] },
        fim: true,
      },
    ],
  },
  {
    como: 152,
    q: 'Um código tem 2 letras diferentes, de A a F, e depois 1 algarismo, de 1 a 5. Quantos códigos existem?',
    r: '150',
    dados: { vis: { t: 'slots', names: ['1ª letra', '2ª letra', 'Algarismo'], max: 10 } },
    passos: [
      { fala: 'De A a F são 6 letras. Na 1ª letra, qualquer uma serve.', tela: { p0: 6 } },
      { fala: 'A 2ª letra precisa ser diferente da 1ª. Sobram 5.', tela: { p0: 6, p1: 5 } },
      {
        fala: 'O algarismo tem 5 opções. São 6 × 5 × 5 = 150 códigos.',
        tela: { p0: 6, p1: 5, p2: 5 },
        fim: true,
      },
    ],
  },
  {
    como: 160,
    q: 'Quantas diagonais tem um heptágono, a figura de 7 lados?',
    r: '14',
    dados: { vis: { t: 'fan', n: 7, all: true, name: '7 lados' } },
    passos: [
      {
        fala: 'De cada canto saem 4 diagonais. Ele não se liga a si mesmo nem aos 2 vizinhos.',
        tela: { v: 4 },
      },
      {
        fala: 'São 7 cantos com 4 cada: 7 × 4 = 28. Mas isso conta diagonal repetida.',
        tela: { v: 7 },
      },
      {
        fala: 'Cada diagonal foi contada nas duas pontas: 28 ÷ 2 = 14 diagonais.',
        tela: { v: 14 },
        fim: true,
      },
    ],
  },
  {
    como: 170,
    q: 'Uma roleta para em azul com chance 1/2, em verde com chance 2/5 ou em rosa. Qual é a chance de parar em rosa? Responda com uma fração.',
    r: '1/10',
    dados: {
      vis: {
        t: 'test',
        cap: 'Junte as chances em décimos',
        l: 'Rosa',
        max: 10,
        rows: [['5 décimos + 4 décimos + {v} décimos', '9+v', 10]],
      },
    },
    passos: [
      {
        fala: 'Troque por frações com o mesmo número embaixo: 1/2 é 5/10 e 2/5 é 4/10.',
        desenho: () => contasDoExemplo('Tudo em décimos', '1/2 = 5/10', '2/5 = 4/10'),
      },
      { fala: 'Azul e verde juntos: 5 décimos mais 4 décimos são 9 décimos.' },
      {
        fala: 'A roleta inteira são 10 décimos. Sobra 1 para o rosa: a chance é 1/10.',
        tela: { v: 1 },
        fim: true,
      },
    ],
  },
  {
    como: 182,
    q: 'Qual é o ponto médio, o que fica bem no meio, entre (1, 8) e (7, 2)?',
    r: '(4, 5)',
    dados: {
      vis: {
        t: 'poly',
        pts: [
          [1, 8],
          [7, 8],
          [7, 2],
        ],
        w: 8,
        h: 9,
        open: true,
        cap: 'O meio de cada caminho',
      },
    },
    passos: [
      { fala: 'De x = 1 até x = 7 são 6 casas. A metade são 3. O x do meio é 1 + 3 = 4.' },
      {
        fala: 'De y = 8 até y = 2 são 6 casas. A metade são 3. O y do meio é 8 − 3 = 5.',
        tela: { v: 1 },
      },
      {
        fala: 'Junte os dois: o ponto médio é (4, 5).',
        desenho: () =>
          scenes.poly({
            ...D.vis,
            pts: [
              [1, 8],
              [4, 5],
              [7, 2],
            ],
            cap: 'O ponto do meio',
          }),
      },
    ],
  },
  {
    como: 195,
    q: 'Uma escada de 25 m está apoiada em um prédio. O pé dela fica a 7 m do prédio. A que altura ela encosta, em metros?',
    r: '24',
    dados: {
      vis: {
        t: 'test',
        cap: 'Teste a altura',
        l: 'Altura',
        max: 25,
        rows: [['7² + {v}²', '49+v*v', 625]],
      },
    },
    passos: [
      {
        fala: 'A escada é o lado maior do triângulo. O quadrado dela é 25 × 25 = 625.',
        tela: { v: 0 },
      },
      { fala: 'O pé vale 7 × 7 = 49. Para a altura sobra 625 − 49 = 576.', tela: { v: 20 } },
      {
        fala: 'Que número vezes ele mesmo dá 576? É o 24, porque 24 × 24 = 576.',
        tela: { v: 24 },
        fim: true,
      },
    ],
  },
  {
    como: 206,
    q: 'Um robô anda 1 m, gira 30° e repete até fechar a figura. Quantos lados ela tem?',
    r: '12',
    dados: { vis: { t: 'turtle', turn: 30, max: 12 } },
    passos: [
      {
        fala: 'A cada lado, o robô gira 30°. Com 3 lados, já girou 3 × 30 = 90 graus.',
        tela: { v: 3 },
      },
      { fala: 'Para fechar, ele precisa dar uma volta inteira: 360 graus.', tela: { v: 7 } },
      {
        fala: 'Quantos giros de 30 cabem em 360? 360 ÷ 30 = 12. São 12 lados.',
        tela: { v: 12 },
        fim: true,
      },
    ],
  },
  {
    como: 215,
    q: 'Um disco de raio 13 cm tem um furo no meio, de raio 5 cm. A área que sobra é quantas vezes π?',
    r: '144',
    dados: { vis: { t: 'ring', R: 13, r: 5, unit: ' cm' } },
    passos: [
      { fala: 'A área do círculo é raio × raio × π. Aqui há dois círculos: o disco e o furo.' },
      { fala: 'O disco inteiro tem 13 × 13 = 169 vezes π.', tela: { v: 1 } },
      {
        fala: 'O furo tem 5 × 5 = 25 vezes π. Sobra 169 − 25 = 144 vezes π.',
        tela: { v: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 224,
    q: 'Um bloco de 6 × 4 × 3 cubinhos é pintado por fora e desmontado. Quantos cubinhos não têm nenhuma tinta?',
    r: '8',
    dados: { vis: { t: 'painted', a: 6, b: 4, c: 3 } },
    passos: [
      { fala: 'Na camada de cima e na de baixo, todos os cubinhos têm tinta.', tela: { v: 1 } },
      {
        fala: 'Na camada do meio, só a borda tem tinta. Procure os que mostram 0.',
        tela: { v: 2 },
      },
      {
        fala: 'Tire a borda dos dois lados: de 6 sobram 4, e de 4 sobram 2. 4 × 2 = 8 cubinhos.',
        tela: { v: 2 },
        desenho: () => tool() + big('Sem tinta: 4 × 2 = 8'),
      },
    ],
  },
]
