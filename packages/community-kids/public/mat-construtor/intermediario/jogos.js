// Nos laboratórios quem corrige é a tela: `quase` diz o engano de cada número.
let quase = null
// As trocas do jogo 1: o que está no prato, em que cada coisa vira e o nome dela.
const NOMES = {
    pera: 'pera',
    maca: 'maçã',
    ameixa: 'ameixa',
    cubo: 'cubo',
    bolinha: 'bolinha',
    bola: 'bola',
    dado: 'dado',
    botao: 'botão',
    abacaxi: 'abacaxi',
    laranja: 'laranja',
    melao: 'melão',
    melancia: 'melancia',
    gato: 'gato',
    coelho: 'coelho',
    hamster: 'hamster',
    cachorro: 'cachorro',
    grande: 'pacote grande',
    pequeno: 'pacote pequeno',
    'caixa:A': 'caixa A',
    'caixa:B': 'caixa B',
    'peso:5 kg': 'peso de 5 kg',
  },
  PLURAL = {
    botao: 'botões',
    abacaxi: 'abacaxis',
    melao: 'melões',
    hamster: 'hamsters',
    pequeno: 'pacotes pequenos',
    'caixa:B': 'caixas B',
    'peso:5 kg': 'pesos de 5 kg',
  },
  FRUTAS = { pera: ['ameixa', 2], maca: ['ameixa', 3] },
  TROCAS = {
    0: [['pera', 'pera', 'maca'], FRUTAS],
    17: [['pera', 'pera', 'maca'], FRUTAS],
    1: [['cubo', 'cubo'], { cubo: ['bolinha', 4] }],
    7: [['bola'], { bola: ['dado', 3], dado: ['botao', 2] }],
    2: [['melao'], { melao: ['abacaxi', 2], abacaxi: ['laranja', 3] }],
    29: [['melancia'], { melancia: ['melao', 3], melao: ['maca', 2] }],
    5: [['cachorro'], { cachorro: ['gato', 3], gato: ['coelho', 2], coelho: ['hamster', 4] }],
    6: [['grande', 'grande', 'pequeno'], { grande: ['pequeno', 3] }],
    32: [['caixa:A'], { 'caixa:A': ['caixa:B', 4], 'caixa:B': ['peso:5 kg', 1] }],
  },
  // O que vale cada peça escondida: [peças, peso solto] dos dois lados, desenho, medida e passo.
  PESOS = {
    8: [1, [300], 0, [500, 200], 'saco', 'g no saco', 100],
    9: [2, [], 0, [900], 'pote', 'g em cada pote', 50],
    11: [1, [100, 100], 2, [], 'grande', 'g em cada pacote', 50],
    28: [1, [3], 0, [11], 'caixa', 'kg na caixa', 1],
    31: [2, [], 0, [18], 'caixa', 'kg em cada caixa', 1],
    10: [3, [], 1, [800], 'caixa', 'g em cada caixa', 100],
    12: [6, [200], 0, [1400], 'laranja', 'g em cada laranja', 50],
    14: [2, [300], 1, [900], 'saco', 'g em cada saco', 100],
    18: [1, [7], 0, [15], 'cartao', 'no cartão', 1],
    19: [3, [], 0, [24], 'caixa', 'em cada caixa', 1],
    20: [4, [], 0, [36], 'cartao', 'em cada cartão', 1],
    22: [3, [], 1, [10], 'estrela', 'em cada estrela', 1],
    21: [2, [5], 1, [12], 'caixa', 'em cada caixa', 1],
    297: [3, [4], 1, [16], 'caixa', 'em cada caixa', 1],
    299: [2, [4], 1, [12], 'caixa', 'em cada caixa', 1],
    282: [2, [3], 0, [11], 'caixa', 'em cada caixa', 1],
    283: [2, [200], 0, [1200], 'caixa', 'g em cada caixa', 100],
  },
  // As tabelas de pares: o que vai nas linhas, o que vai nas colunas e o que o enunciado proíbe.
  PARES = {
    118: [
      ['Azul', 'Verde'],
      ['Preta', 'Cinza', 'Branca'],
    ],
    119: [
      ['Suco 1', 'Suco 2', 'Suco 3', 'Suco 4'],
      ['Pão 1', 'Pão 2', 'Pão 3'],
    ],
    124: [
      ['Gato', 'Cão', 'Peixe'],
      ['Azul', 'Rosa', 'Verde'],
    ],
    349: [
      ['Estrela', 'Círculo'],
      ['1', '2', '3', '4', '5', '6'],
    ],
    350: [
      ['Azul 0', 'Azul 1', 'Azul 2'],
      ['Verde 0', 'Verde 1', 'Verde 2'],
    ],
    351: [
      ['Estrela', 'Losango', 'Círculo', 'Triângulo'],
      ['1', '2', '3', '4'],
    ],
    120: [
      ['Vermelho', 'Azul', 'Amarelo'],
      ['Vermelho', 'Azul', 'Amarelo'],
    ],
    121: [
      ['Debinha', 'Dedé', 'Helena'],
      ['Debinha', 'Dedé', 'Helena'],
    ],
    123: [
      ['Uva', 'Coco', 'Limão', 'Manga'],
      ['Uva', 'Coco', 'Limão', 'Manga'],
    ],
    352: [
      ['A', 'B', 'C', 'D', 'E'],
      ['A', 'B', 'C', 'D', 'E'],
    ],
    122: [
      ['A', 'B'],
      ['1', '2', '3', '4'],
    ],
    125: [
      ['1', '2', '3'],
      ['1', '2', '3'],
    ],
  },
  // Os grupos do jogo 5: nome do grupo, o que vai dentro, total, quantos cabem e se o último pode
  // ficar com lugar vazio.
  GRUPOS = {
    110: ['página', 'figurinha', 17, 5, false],
    111: ['grupo', 'crianca', 23, 4, false],
    112: ['estojo', 'lapis', 30, 6, false],
    114: ['saquinho', 'bala', 26, 8, false],
    131: ['grupo', 'figurinha', 34, 10, false],
    132: ['grupo', 'figurinha', 34, 5, false],
    361: ['caixa', 'bola', 13, 6, true],
    362: ['viagem', 'crianca', 10, 3, true],
    116: ['viagem', 'crianca', 40, 9, true],
    363: ['página', 'figurinha', 17, 4, true],
    364: ['mesa', 'crianca', 26, 5, true],
    133: ['página', 'figurinha', 34, 8, true],
  },
  // As malhas e os tabuleiros do robô: a última coluna e a última linha contam a partir do zero.
  MALHAS = {
    36: { w: 2, h: 2, alvo: [2, 2], guarda: 'todos' },
    39: { w: 3, h: 1, alvo: [3, 1], guarda: 'todos' },
    43: { w: 2, h: 2, alvo: [2, 2], guarda: 'todos', nomes: true },
    55: { w: 2, h: 1, alvo: [2, 1], guarda: 'todos', fechadas: ['0,1'] },
    50: { w: 2, h: 2, alvo: [2, 2], guarda: 'rosa', rosa: [1, 1] },
    51: { w: 2, h: 2, alvo: [2, 2], guarda: 'sem', rosa: [1, 1] },
    57: { w: 3, h: 2, alvo: [3, 2], guarda: 'rosa', rosa: [1, 1] },
    69: { w: 2, h: 2, alvo: [2, 2], guarda: 'todos' },
    353: { w: 2, h: 2, alvo: [2, 2], guarda: 'todos', fechadas: ['2,0'] },
    354: { w: 3, h: 2, alvo: [3, 2], guarda: 'todos' },
    355: { w: 3, h: 2, alvo: [3, 2], guarda: 'rosa', rosa: [2, 1] },
    278: { w: 2, h: 2, alvo: [2, 2], casas: true },
    279: { w: 2, h: 2, alvo: [2, 2], casas: true },
    280: { w: 2, h: 2, alvo: [2, 2], casas: true, fechadas: ['1,0', '1,1'] },
    281: { w: 2, h: 2, alvo: [2, 2], casas: true },
    145: { w: 5, h: 4, inicio: [1, 1], casas: true, nomes: true },
    146: { w: 3, h: 3, casas: true, nomes: true },
    147: { w: 4, h: 3, casas: true },
    148: { w: 6, h: 0, inicio: [2, 0], casas: true, quem: 'crianca' },
    149: { w: 3, h: 3, casas: true, quem: 'formiga' },
    150: { w: 4, h: 3, casas: true, nomes: true },
    151: { w: 3, h: 4, inicio: [2, 0], casas: true, nomes: true },
    152: { w: 3, h: 3, casas: true, nomes: true },
    163: { w: 8, h: 0, casas: true },
    166: { w: 8, h: 0, casas: true, quem: 'crianca' },
    81: { w: 5, h: 3, alvo: [5, 3], casas: true },
    84: { w: 7, h: 2, inicio: [7, 2], casas: true, lugares: [['', 'B', 0, 0]] },
    46: { w: 3, h: 3, alvo: [3, 2], rosa: [0, 3], casas: true, nomes: true },
  },
  // Os caminhos do jogo 9: nome, pedaços e o que mais importa para escolher.
  ROTAS = {
    42: [
      [
        ['Pela rua A', [300, 200]],
        ['Pela rua B', [150, 150, 250]],
      ],
      'm',
    ],
    44: [
      [
        ['Pela casa 1', [400, 300]],
        ['Direto à casa 2', [600]],
      ],
      'm',
    ],
    45: [
      [
        ['Reto', [500]],
        ['Com duas curvas', [200, 200, 200]],
      ],
      'm',
    ],
    47: [
      [
        ['Passando por B', [4, 5]],
        ['Sem passar por B', [10]],
      ],
      'passos',
    ],
    49: [
      [
        ['Uma curva', [400, 300]],
        ['Três curvas', [150, 200, 100, 150]],
      ],
      'm',
    ],
    71: [
      [
        ['Pelo parque', [400, 300]],
        ['Direto', [500]],
      ],
      'm',
    ],
    70: [
      [
        ['Caminho A', [600], '10 minutos'],
        ['Caminho B', [500], '12 minutos'],
      ],
      'm',
    ],
    72: [
      [
        ['Direto', [400], 'sem padaria'],
        ['Pela rua de cima', [300, 300], 'com padaria'],
      ],
      'm',
    ],
    73: [
      [
        ['Pela serra', [1200], 'aberto'],
        ['Pela ponte', [900], 'fechado'],
        ['Pela vila', [1500], 'aberto'],
      ],
      'm',
    ],
    76: [
      [
        ['Direto', [300], 'sem loja'],
        ['Rua de cima', [250, 250], 'com loja'],
        ['Rua de baixo', [200, 200], 'com loja'],
      ],
      'm',
    ],
    77: [
      [
        ['Pela avenida', [500], '12 minutos'],
        ['Pela ciclovia', [600], '10 minutos'],
      ],
      'm',
    ],
  },
  // Os padrões que se repetem.
  BLOCOS = {
    169: ['vermelha', 'amarela', 'verde', 'azul'],
    176: ['azul', 'verde', 'amarela', 'rosa'],
    178: ['azul', 'verde', 'amarela', 'rosa'],
    180: ['flor', 'folha', 'folha'],
    183: ['azul', 'verde', 'amarela', 'vermelha'],
    172: ['1', '2', '3', '4', '5'],
    301: ['estrela', 'círculo', 'quadrado'],
    304: ['estrela', 'círculo', 'quadrado'],
  },
  // As tabelas dos jogos 17 e 18: títulos das colunas e linhas. O ? é o número que falta.
  TABELAS = {
    185: [
      ['Dia', 'Maçãs', 'Peras'],
      [
        ['Segunda', 12, 8],
        ['Terça', 15, 10],
        ['Quarta', 9, 14],
      ],
    ],
    187: [
      ['Ônibus', 'Sai', 'Chega'],
      [
        ['1', '7h', '8h'],
        ['2', '9h', '10h30'],
        ['3', '13h', '14h'],
      ],
    ],
    188: [
      ['Time', '1º jogo', '2º jogo'],
      [
        ['Azul', 3, 1],
        ['Verde', 0, 3],
        ['Amarelo', 1, 1],
      ],
    ],
    190: [
      ['Turma', 'Meninas', 'Meninos', 'Total'],
      ['A', 'B', 'C', 'D'].map((t) => [t, '·', '·', '·']),
    ],
    191: [
      ['Lanche', 'Reais'],
      [
        ['Suco', 4],
        ['Sanduíche', 7],
        ['Bolo', 5],
      ],
    ],
    192: [
      ['Dia', 'Livros'],
      [
        ['Segunda', 9],
        ['Terça', 8],
        ['Quarta', 5],
      ],
    ],
    201: [['Turma', 'Meninas', 'Meninos', 'Total'], [['A', 14, '?', 27]]],
    202: [
      ['Pacotes', 'Reais'],
      [
        [1, 3],
        [2, 6],
        [3, 9],
        [5, '?'],
      ],
    ],
    203: [['Tempo', '1º', '2º', 'Total'], [['Gols', 2, '?', 5]]],
    204: [['Dia', '1', '2', '3', 'Total'], [['Lanches', 10, 12, '?', 35]]],
    205: [
      ['Bicicletas', 'Rodas'],
      [
        [1, 2],
        [2, 4],
        [3, 6],
        [8, '?'],
      ],
    ],
    206: [
      ['Quem', 'Turma A', 'Turma B', 'Total'],
      [
        ['Meninas', 6, '?', 15],
        ['Meninos', '', 11, ''],
        ['Total', '', 20, ''],
      ],
    ],
    208: [
      ['Quem', 'Turma A', 'Turma B', 'Total'],
      [
        ['Meninas', 6, '?', 15],
        ['Meninos', 8, 11, 19],
        ['Total', 14, 20, 34],
      ],
    ],
    193: [
      ['Dia', 'Pipocas', 'Sucos'],
      [
        ['Sexta', 20, 15],
        ['Sábado', 35, 25],
        ['Domingo', 30, 20],
      ],
    ],
    195: [
      ['Quem', '1ª rodada', '2ª rodada', '3ª rodada'],
      [
        ['Debinha', 8, 6, 9],
        ['Dedé', 7, 10, 5],
      ],
    ],
    196: [
      ['Quem', 'Março', 'Abril'],
      [
        ['Dedé', 4, 6],
        ['Debinha', 7, 2],
      ],
    ],
    197: [
      ['Cercado', 'Galinhas', 'Patos'],
      [
        ['1', 12, 3],
        ['2', 8, 9],
      ],
    ],
    199: [
      ['Mês', 'Milímetros'],
      [
        ['Janeiro', 120],
        ['Fevereiro', 90],
        ['Março', 60],
      ],
    ],
    200: [
      ['Quem', 'Março', 'Abril', 'Total'],
      [
        ['Dedé', 4, 6, 10],
        ['Debinha', 7, 2, 9],
      ],
    ],
    211: [
      ['Quem', 'Ano passado', 'Agora'],
      [
        ['Debinha', 128, 135],
        ['Dedé', 131, 136],
      ],
    ],
    212: [
      ['Hora do dia', 'Sorvetes'],
      [
        ['Manhã', 40],
        ['Tarde', 95],
        ['Noite', 65],
      ],
    ],
    213: [
      ['Turma', 'Março', 'Abril'],
      [
        ['A', 3, 9],
        ['B', 6, 6],
      ],
    ],
    214: [
      ['Equipe', '1ª prova', '2ª prova', '3ª prova'],
      [
        ['Sol', 15, 20, 10],
        ['Lua', 12, 18, 21],
      ],
    ],
    215: [
      ['Material', 'Reais'],
      [
        ['Caderno', 8],
        ['Lápis', 2],
        ['Borracha', 1],
      ],
    ],
    216: [
      ['Árvore', 'Hoje', 'Daqui a 3 anos'],
      [
        ['Ipê', 9, '?'],
        ['Mangueira', 11, '?'],
        ['Goiabeira', 8, '?'],
        ['Jabuticabeira', 12, '?'],
      ],
    ],
    217: [
      ['Dia', 'Alunos'],
      [
        ['Segunda', 80],
        ['Terça', 75],
        ['Quarta', 90],
        ['Quinta', 85],
        ['Sexta', 60],
      ],
    ],
    218: [
      ['Dia', 'Pipocas', 'Sucos'],
      [
        ['Sexta', 20, 15],
        ['Sábado', 35, 25],
        ['Domingo', 30, 20],
      ],
    ],
    220: [
      ['Dia', 'Pipocas'],
      [
        ['Sexta', 20],
        ['Sábado', 35],
        ['Domingo', 30],
      ],
    ],
    289: [
      ['Livros', '1ª semana', '2ª semana', 'Total'],
      [
        ['Turma A', 8, '?', 20],
        ['Turma B', 6, 9, 15],
        ['Turma C', 14, 10, 24],
      ],
    ],
    134: [
      ['O que', 'Começa', 'Acaba'],
      [
        ['Natação', '8h', '8h40'],
        ['Almoço', '12h', '12h30'],
        ['Desenho', '15h10', '16h'],
        ['Leitura', '19h', '19h20'],
      ],
    ],
  },
  MESMA = { 186: 185, 194: 193, 198: 197, 210: 211 },
  // Os relógios do jogo 21: a hora de saída, em minutos, e os saltos que a criança pode dar.
  RELOGIOS = {
    221: [480, [5, 30, 60]],
    222: [900, [5, 15, 60]],
    223: [460, [5, 10, 20]],
    246: [460, [5, 10, 20]],
    224: [705, [5, 15]],
    225: [980, [10, 40]],
    226: [180, [30]],
    228: [650, [5, 10]],
    309: [500, [5, 10, 40, 60]],
    310: [505, [5, 10, 35, 60]],
    311: [510, [5, 10, 30, 60]],
    312: [515, [5, 10, 25, 60]],
    267: [875, [5, 20, 25]],
    270: [600, [5, 25, 60]],
    261: [540, [5, 20, 60]],
    381: [585, [5, 15, 55]],
    382: [585, [15, 60]],
    383: [665, [-5, -15, -60]],
    384: [585, [5, 10, 15, 60]],
  },
  // Os casos em que a tela não escreve a hora de chegada: é ela que a pergunta quer.
  HORA_ESCONDIDA = [222, 224, 225, 226, 228, 270, 381, 382, 383, 384],
  // Capacidade e peso do jogo 24: total, o que já há, cada porção, medida e nome da porção.
  MEDIDAS = {
    248: ['A jarra de 2 litros', 2000, 0, [[250, '1 copo']], 'mL'],
    269: ['A jarra de 2 litros', 2000, 0, [[200, '1 copo']], 'mL'],
    253: [
      'O balde de 10 litros',
      10000,
      0,
      [
        [500, '1 caneca'],
        [2500, '5 canecas'],
      ],
      'mL',
    ],
    257: ['O pacote de 1 quilo', 1000, 0, [[250, '1 receita']], 'g'],
    259: [
      'A piscina, até 600 litros',
      600,
      0,
      [
        [30, '1 minuto'],
        [150, '5 minutos'],
      ],
      'L',
    ],
    274: ['A vasilha de 2 litros', 2000, 0, [[250, '1 copo']], 'mL'],
    249: ['A caixa na balança', 1200, 300, [[200, '1 lata']], 'g'],
    377: ['A caixa aguenta 2 quilos', 2000, 1650, [[50, '50 g']], 'g'],
    379: ['A sacola aguenta 4 quilos', 4000, 3650, [[100, '1 pacote']], 'g'],
    380: ['A caixa aguenta 5 quilos', 5000, 4650, [[500, 'o livro']], 'g'],
  },
  // Os números que a criança monta com as cartas.
  MONTA = [293, 294]
// Os brinquedos de um caso só: cada um devolve o desenho, a instrução e o que ainda falta fazer.
const milhares = (t) => t.toLocaleString('pt-BR', { useGrouping: 'always' }),
  reais = (t) => 'R$ ' + t.toFixed(2).replace('.', ','),
  somar = (lista, falta) =>
    note(
      lista.length > 1
        ? lista.map(milhares).join(' + ') + ' = ?'
        : lista.length
          ? milhares(lista[0]) + ' + …'
          : falta,
    ),
  // Uma sequência que cresce: mostra o lugar de cada número.
  sequencia = (comeco, passo, ate) => {
    const q = Math.min(ate, 3 + s.n)
    return (
      cards(
        rep(q, (j) => num(j + 1 + 'º: ' + milhares(comeco + passo * j))) +
          (cardMode ? num('…') : ''),
      ) +
      cards(
        tap('Somar ' + milhares(passo), 's.n++', false, q < ate ? '' : 'disabled') +
          tap('Desfazer', 's.n--', false, s.n ? '' : 'disabled'),
      )
    )
  },
  // A régua de 0 a 12 com a fita. `de` é onde ela começa, e `b` guarda os pedaços já andados.
  reguaDaFita = (de, ate) => {
    const X = (t) => 25 + t * 28,
      andou = s.b.reduce((x, y) => x + y, 0)
    return (
      svg(
        386,
        112,
        rect(11, 38, 364, 60, '#ffdc85') +
          rep(
            25,
            (j) =>
              path('M' + X(j / 2) + ' 38v' + (j % 2 ? 12 : 23)) +
              (j % 2 ? '' : tx(X(j / 2), 84, j / 2, 15)),
          ) +
          (ate ? rect(X(de), 8, X(ate) - X(de), 24, mint, 3) : path('M' + X(de) + ' 4v34')) +
          (andou ? rect(X(de), 12, 28 * andou, 16, gold, 3) : ''),
      ) +
      cards(
        [1, 0.5]
          .map((t) =>
            tap(
              'Andar ' + milhares(t) + ' cm',
              's.b.push(' + t + ')',
              false,
              de + andou + t > (ate || 12) ? 'disabled' : '',
            ),
          )
          .join('') + tap('Desfazer', 's.b.pop()', false, s.b.length ? '' : 'disabled'),
      ) +
      somar(s.b, 'A fita começa na marca 2,5.')
    )
  },
  // Partes iguais entre dois números: a criança anda uma parte por vez até a interrogação.
  partesDaReta = (de, ate, partes, onde) => {
    const vale = (ate - de) / partes
    return (
      reta(
        de,
        ate,
        partes,
        { 0: milhares(de), [partes]: milhares(ate) },
        [[de + vale * onde, red, '?']],
        s.n ? [[de, de + vale * s.n, gold, '']] : [],
      ) +
      cards(
        tap('Andar 1 parte', 's.n++', false, s.n < onde ? '' : 'disabled') +
          tap('Voltar', 's.n--', false, s.n ? '' : 'disabled'),
      ) +
      note(
        s.n
          ? (de ? milhares(de) + ' + ' : '') +
              range(s.n)
                .map(() => milhares(vale))
                .join(' + ') +
              ' = ?'
          : 'Reparta a distância de ' +
              milhares(de) +
              ' a ' +
              milhares(ate) +
              ' em ' +
              partes +
              ' partes. Quanto vale uma?',
      )
    )
  },
  // Os algarismos do jogo 20: as cartas de cada caso e o nome dos lugares, da direita para a esquerda.
  CARTAS = { 293: [0, 3, 5, 7], 294: [0, 2, 4, 7, 9], 295: [0, 2, 5, 6, 8] },
  LUGARES = ['Unidades', 'Dezenas', 'Centenas', 'Milhares', 'Dezenas de milhar'],
  montarNumero = () => {
    const cartas = CARTAS[i],
      { a } = s,
      numero = Number(a.join(''))
    if (a.some((t) => !cartas.includes(t))) s.a = []
    return [
      mat(
        grid(
          cartas.length,
          LUGARES.slice(0, cartas.length)
            .reverse()
            .map((t) => '<b>' + t + '</b>')
            .join('') + rep(cartas.length, (j) => num(a[j] ?? '□', a[j] != null)),
          96,
        ) + cards(cartas.map((t) => btn(t, 'toggle(' + t + ')', a.includes(t))).join('')),
      ) +
        (i === 295 && a.length === cartas.length
          ? note('De ' + milhares(numero) + ' até 60.000: ' + milhares(Math.abs(60000 - numero)))
          : ''),
      'Toque nas cartas na ordem do número. Toque de novo para tirar.',
      a.length < cartas.length
        ? 'O número ainda não está pronto. Use as ' + cartas.length + ' cartas.'
        : a[0] === 0
          ? 'Com zero na frente, o número é só ' + milhares(numero) + '. Troque a primeira carta.'
          : '',
    ]
  }
const SO_UM = {
  298: () => [
    mat(
      barra('Verde', 6, [[1, s.n || '?', mint]]) +
        barra(
          'Azul: o dobro do verde',
          6,
          range(2).map(() => [1, s.n || '?', '#a6ceff']),
        ) +
        barra('Rosa: 2 a mais que o azul', 6, [
          ...range(2).map(() => [1, s.n || '?', '#ffb7d5']),
          [0.5, '+2', gold],
        ]) +
        note(
          s.n
            ? s.n +
                ' + ' +
                2 * s.n +
                ' + ' +
                (2 * s.n + 2) +
                ' = ' +
                (5 * s.n + 2) +
                '. Precisa dar 37.'
            : 'As três partes juntas somam 37.',
        ) +
        counter('no verde', 'n', 12),
    ),
    'Teste um valor para o verde. As outras partes mudam junto.',
  ],
  374: () => {
    const resta = Math.max(0, 12300 - 1000 * s.n)
    return [
      mat(
        cap('12.300 pessoas, 1.000 em cada viagem') +
          cards(
            num(s.n + (s.n === 1 ? ' viagem' : ' viagens')) +
              num(resta ? 'Esperando: ' + milhares(resta) : 'Ninguém esperando', true),
          ) +
          cards(
            tap('+10 viagens', 's.n+=10', false, resta > 9000 ? '' : 'disabled') +
              tap('+1 viagem', 's.n++', false, resta ? '' : 'disabled'),
          ) +
          cards(
            tap('−10', 's.n-=10', false, s.n < 10 ? 'disabled' : '') +
              tap('−1', 's.n--', false, s.n ? '' : 'disabled'),
          ),
      ),
      'Faça viagens até não sobrar ninguém esperando. A última também conta.',
    ]
  },
  376: () => {
    const sobra = 20 - 4.5 * s.n
    window.pagar = () => {
      if (sobra < 4.5) {
        pose(1)
        return msg('O dinheiro que sobrou não paga outra volta.')
      }
      s.n++
      change()
    }
    return [
      mat(
        barra('Os 20 reais de Dedé', 20, [
          ...range(s.n).map((j) => [4.5, '4,50', j % 2 ? gold : mint]),
          ...(s.n ? [] : [[20, 'R$ 20,00', '#a6ceff']]),
        ]) +
          cards(num('Ainda tem: ' + reais(sobra), true)) +
          cards(
            btn('Pagar 1 volta', 'pagar()') +
              tap('Desfazer', 's.n--', false, s.n ? '' : 'disabled'),
          ),
      ),
      'Pague uma volta por vez, até o dinheiro não dar mais. Depois conte as voltas.',
    ]
  },
  342: () => {
    const h = ((2 + s.n) % 12) + 1
    return [
      comLargura(230, clockAt(60 * h)) +
        cards(
          tap('Voltar 1 hora', 's.n=(s.n+11)%12') +
            num(h + 'h') +
            tap('Avançar 1 hora', 's.n=(s.n+1)%12'),
        ),
      'Às 3 horas os ponteiros formam um canto reto. Ande de hora em hora e procure outro.',
    ]
  },
  344: () => {
    // Sem números, para a criança olhar a posição dos ponteiros.
    const relogio = (h, noEspelho) =>
        '<div style="width:190px;max-width:100%;margin:auto' +
        (noEspelho ? ';transform:scaleX(-1)' : '') +
        '">' +
        svg(
          200,
          200,
          pt(100, 100, 94, noEspelho ? '#e3f1ff' : 'white') +
            rep(12, (j) => {
              const [x, y] = [Math.sin((j * Math.PI) / 6), -Math.cos((j * Math.PI) / 6)]
              return path('M' + [100 + 80 * x, 100 + 80 * y] + 'L' + [100 + 88 * x, 100 + 88 * y])
            }) +
            '<g stroke-width="8">' +
            path(
              'M100 100L' +
                [100 + 44 * Math.sin((h * Math.PI) / 6), 100 - 44 * Math.cos((h * Math.PI) / 6)],
            ) +
            '</g><g stroke="#1b5cf3" stroke-width="5">' +
            path('M100 100V34') +
            '</g>' +
            pt(100, 100, 7, gold),
        ) +
        '</div>',
      h = cardMode ? 8 : ((s.n + 11) % 12) + 1
    return [
      cardMode
        ? cap('No espelho') + relogio(h, true)
        : emPares(
            '<div>' + cap('De verdade: ' + h + 'h') + relogio(h) + '</div>',
            '<div>' + cap('No espelho') + relogio(h, true) + '</div>',
          ) +
          cards(tap('Voltar 1 hora', 's.n=(s.n+11)%12') + tap('Avançar 1 hora', 's.n=(s.n+1)%12')),
      'Mude o relógio de verdade até o espelho mostrar 4 horas.',
    ]
  },
  334: () => {
    const lados = [
      ['Em cima', 2.5, 'M70 40H290', 180, 28],
      ['Direita', 2, 'M290 40V200', 330, 126],
      ['Embaixo', 2.5, 'M70 200H290', 180, 228],
      ['Esquerda', 2, 'M70 40V200', 30, 126],
    ]
    return [
      svg(
        360,
        236,
        rect(70, 40, 220, 160, '#def6ed', 0) +
          lados
            .map(([nome, mede, d, x, y], j) => {
              const on = s.a.includes(j)
              return alvo(
                'lado' + j,
                nome + ', ' + milhares(mede) + ' metros',
                'toggle(' + j + ')',
                '<path d="' +
                  d +
                  '" stroke="transparent" stroke-width="30"/><path d="' +
                  d +
                  '" stroke="' +
                  (on ? '#db4e24' : '#172541') +
                  '" stroke-width="' +
                  (on ? 9 : 4) +
                  '"/>' +
                  tx(x, y, milhares(mede) + ' m', 17),
                on,
              )
            })
            .join(''),
      ) +
        somar(
          s.a.map((j) => lados[j][1]),
          'Toque nos lados, um por um.',
        ),
      'Toque nos quatro lados do tapete. Some as medidas para dar a volta toda.',
    ]
  },
  370: () => [
    cardMode
      ? comLargura(250, construcao(Array(9).fill(3)))
      : comLargura(150, construcao(Array(9).fill(3))) +
        '<div style="display:grid;grid-template-columns:repeat(3,auto);gap:16px;justify-content:center">' +
        ['De cima', 'Do meio', 'De baixo']
          .map(
            (nome, z) =>
              '<div>' +
              cap(nome) +
              grid(
                3,
                rep(9, (k) => {
                  const j = z * 9 + k,
                    pintados = [z, Math.floor(k / 3), k % 3].filter((t) => t !== 1).length
                  return btn(
                    s.a.includes(j) ? pintados : '·',
                    'toggle(' + j + ')',
                    s.a.includes(j),
                    'aria-label="Camada ' + nome.toLowerCase() + ', cubinho ' + (k + 1) + '"',
                  )
                }),
                46,
              ) +
              '</div>',
          )
          .join('') +
        '</div>',
    'Estas são as 3 camadas do cubo. Toque em um cubinho para ver quantos lados dele têm tinta.',
  ],
  302: () => [mat(sequencia(8, 4, 12)), 'Some 4 de cada vez. Em que lugar aparece o 40?'],
  303: () => [mat(sequencia(0.5, 0.5, 8)), 'Some 0,5 de cada vez. O 9º número é você quem acha.'],
  346: () => {
    const cores = [blue, red, mint],
      bolas = [0, 1, 0, 2, 0, 1, 0, 0],
      fila = [0, 0, 0]
    return [
      svg(
        360,
        206,
        s.n
          ? ['Azuis', 'Vermelhas', 'Verdes'].map((t, k) => tx(62, 46 + k * 62, t, 18)).join('') +
              bolas.map((k) => pt(144 + 42 * fila[k]++, 40 + k * 62, 17, cores[k])).join('')
          : path('M120 34Q60 196 120 196H240Q300 196 240 34L254 10H106ZM120 34H240', '#e6cfa2') +
              bolas
                .map((k, j) =>
                  pt(
                    138 + (j % 3) * 42 + (j > 5 ? 21 : 0),
                    168 - Math.floor(j / 3) * 40,
                    17,
                    cores[k],
                  ),
                )
                .join(''),
      ) + cards(tap(s.n ? 'Pôr de volta no saco' : 'Separar por cor', 's.n=1-s.n')),
      'Separe as bolinhas por cor. De que cor há mais bolinhas para sair?',
    ]
  },
  391: () => {
    const azul = [0, 3, 5],
      ponto = (t, r) => [
        120 + r * Math.sin((t * Math.PI) / 4),
        122 - r * Math.cos((t * Math.PI) / 4),
      ]
    let conta = 0
    return [
      comLargura(
        240,
        svg(
          240,
          232,
          rep(8, (j) => {
            const cor = azul.includes(j),
              conto = s.k === 2 || (s.k === 1 && cor),
              [x, y] = ponto(j + 0.5, 68)
            return (
              path(
                'M120 122L' + ponto(j, 102) + 'A102 102 0 0 1 ' + ponto(j + 1, 102) + 'Z',
                cor ? blue : gold,
              ) + (conto ? tx(x, y + 8, ++conta, 24) : '')
            )
          }) + path('M108 6H132L120 34Z', red),
        ),
      ) +
        cards(
          tap('Contar as azuis', 's.k=s.k===1?0:1', s.k === 1) +
            tap('Contar todas as partes', 's.k=s.k===2?0:2', s.k === 2),
        ),
      'Conte primeiro as partes azuis. Depois conte todas as partes da roleta.',
    ]
  },
  393: () => {
    const sabores = [
        ['uva', 5, '#9056c4'],
        ['limão', 3, '#a8d64f'],
      ],
      sairam = sabores.map((_, k) => s.a.filter((t) => t === k).length),
      bala = (x, y, cor) =>
        path('M' + (x - 9) + ' ' + y + 'l-9 -8v16ZM' + (x + 9) + ' ' + y + 'l9 -8v16Z', cor) +
        rect(x - 10, y - 9, 20, 18, cor, 8)
    return [
      svg(
        380,
        cardMode ? 104 : 168,
        sabores
          .map(
            ([nome, q, cor], k) =>
              tx(66, 34 + k * 48, nome, 19) +
              rep(q - sairam[k], (j) => bala(140 + j * 46, 28 + k * 48, cor)),
          )
          .join('') +
          (cardMode
            ? ''
            : path('M14 108H366') +
              (s.a.length
                ? s.a.map((k, j) => bala(32 + j * 45, 140, sabores[k][2])).join('')
                : tx(190, 146, 'As balas que saírem ficam aqui', 16))),
      ) +
        cards(
          sabores
            .map(([nome, q], k) =>
              tap(
                'Sai uma de ' + nome,
                's.a.push(' + k + ')',
                false,
                sairam[k] < q ? '' : 'disabled',
              ),
            )
            .join('') + tap('Desfazer', 's.a.pop()', false, s.a.length ? '' : 'disabled'),
        ) +
        note(
          sairam.every(Boolean)
            ? 'Já saiu uma de cada sabor.'
            : 'Ainda não saíram os dois sabores.',
        ),
      'Pense no maior azar: quantas balas podem sair antes de aparecer o segundo sabor?',
    ]
  },
  293: montarNumero,
  294: montarNumero,
  295: montarNumero,
  296: () => {
    const partes = [
      ['3 centenas de milhar', 300000],
      ['4 milhares', 4000],
      ['12 dezenas', 120],
      ['5 unidades', 5],
    ]
    return [
      mat(
        '<div class=notes>' +
          partes
            .map(([nome, vale], j) => {
              const texto = nome + (s.a.includes(j) ? ': ' + milhares(vale) : '')
              return cardMode
                ? num(texto, s.a.includes(j))
                : btn(texto, 'toggle(' + j + ')', s.a.includes(j))
            })
            .join('') +
          '</div>' +
          (cardMode
            ? ''
            : somar(
                s.a.map((j) => partes[j][1]),
                'Toque em cada parte para ver quanto ela vale.',
              )),
      ),
      'Toque nas quatro partes. Depois junte tudo em um número só.',
    ]
  },
  367: () => [
    mat(
      reta(
        40000,
        50000,
        10,
        { 0: '40.000', 5: '45.000', 10: '50.000' },
        [[47630, red, '']],
        [
          ...(s.a.includes(0) ? [[40000, 47630, '#a6ceff', '7.630']] : []),
          ...(s.a.includes(1) ? [[47630, 50000, gold, '2.370']] : []),
        ],
      ) +
        cards(
          btn('Distância até 40.000', 'toggle(0)', s.a.includes(0)) +
            btn('Distância até 50.000', 'toggle(1)', s.a.includes(1)),
        ),
    ),
    'O ponto vermelho é o 47.630. Compare as duas distâncias.',
  ],
  368: () => {
    const lista = data[368][1],
      ultimo = lista[s.a.at(-1)]
    return [
      mat(
        reta(
          58000,
          62000,
          8,
          { 0: '58.000', 2: '59.000', 4: '60.000', 6: '61.000', 8: '62.000' },
          s.a.map((j) => [lista[j], red, '']),
          ultimo ? [[Math.min(ultimo, 60000), Math.max(ultimo, 60000), gold, '']] : [],
        ) +
          note(
            ultimo
              ? 'Entre ' + milhares(ultimo) + ' e 60.000: ' + milhares(Math.abs(60000 - ultimo))
              : 'Cada tracinho vale 500.',
          ) +
          selectMark(lista.map(milhares)),
      ),
      'Toque em um número para pôr na reta. Compare a distância de cada um até 60.000.',
    ]
  },
  313: () => [
    mat(reguaDaFita(2.5, 9)),
    'Ande sobre a fita, do começo ao fim. Depois some os pedaços.',
  ],
  314: () => [
    mat(reguaDaFita(2.5)),
    'Ande 6 centímetros a partir da marca 2,5. Leia a marca onde parou.',
  ],
  315: () => [
    mat(
      reta(
        0,
        1,
        8,
        { 0: '0', 8: '1' },
        s.n ? [[s.n / 8, red, '']] : [],
        s.k ? range(4).map((j) => [j / 4, (j + 1) / 4, j < 3 ? gold : 'white', '1/4']) : [],
      ) +
        counter(s.n === 1 ? 'tracinho andado' : 'tracinhos andados', 'n', 8) +
        cards(tap(s.k ? 'Esconder os quartos' : 'Mostrar os quartos', 's.k=1-s.k')),
    ),
    '3/4 são 3 das 4 partes iguais da reta. Leve o ponto até o fim da terceira parte.',
  ],
  316: () => [
    mat(partesDaReta(0, 1, 10, 7)),
    'Ande uma parte por vez até a interrogação. Some as partes.',
  ],
  326: () => [
    mat(partesDaReta(3, 4, 5, 2)),
    'Descubra quanto vale cada parte. Depois ande até a interrogação.',
  ],
  378: () => [
    mat(
      [
        [
          'Arroz: 2,5 kg',
          [
            [2, '2 kg'],
            [0.5, '500 g'],
          ],
          2.5,
        ],
        [
          'Feijão: 3,75 kg',
          [
            [3, '3 kg'],
            [0.75, '750 g'],
          ],
          3.75,
        ],
      ]
        .map(
          ([nome, partes, total], j) =>
            (cardMode ? cap(nome) : btn(nome, 'toggle(' + j + ')', s.a.includes(j))) +
            tape(
              s.a.includes(j)
                ? partes.map(([t, texto], r) => [t, r ? gold : mint, texto])
                : [[total, '#a6ceff', '']],
              4,
            ),
        )
        .join('') + note('1 quilo são 1.000 gramas.'),
    ),
    'Toque em cada pacote para separar os quilos inteiros do resto. Some os dois tipos.',
  ],
  321: () => [
    mat(
      barra(
        'Dedé comeu 1/2',
        8,
        s.n
          ? range(8).map((j) => [1, '', j < 4 ? gold : 'white'])
          : [
              [4, '1/2', gold],
              [4, '', 'white'],
            ],
      ) +
        barra(
          'Debinha comeu 3/8',
          8,
          range(8).map((j) => [1, '', j < 3 ? gold : 'white']),
        ) +
        cards(tap(s.n ? 'Juntar as partes de Dedé' : 'Cortar a de Dedé em 8 partes', 's.n=1-s.n')),
    ),
    'As barras são iguais. O amarelo é o que cada um comeu. Corte a de Dedé e compare.',
  ],
  319: () => [
    mat(
      barra(
        'A barra de Debinha',
        8,
        range(8).map((j) => [1, '', j < 6 ? gold : 'white']),
      ) +
        barra(
          'A barra de Dedé',
          4,
          range(4).map((j) => [1, '', j < s.n ? gold : 'white']),
        ) +
        counter(s.n === 1 ? 'parte pintada' : 'partes pintadas', 'n', 4),
    ),
    'Pinte a barra de Dedé até o amarelo ficar do mesmo tamanho nas duas.',
  ],
  324: () => [
    mat(
      barra(
        'O preço: 60 reais',
        10,
        range(10).map((j) => [1, s.n ? (j ? '6' : '−6') : '', s.n && !j ? gold : mint]),
      ) +
        (s.m
          ? barra('Os 100 reais de Dedé', 100, [
              [54, 'a mochila', mint],
              [46, 'troco: ?', gold],
            ])
          : '') +
        cards(
          tap('Separar 10%', 's.n=1', false, s.n ? 'disabled' : '') +
            tap('Pagar com 100 reais', 's.m=1', false, s.n && !s.m ? '' : 'disabled') +
            tap('Desfazer', 's.m?s.m=0:s.n=0', false, s.n ? '' : 'disabled'),
        ),
    ),
    '10% é 1 de 10 partes iguais. Tire o desconto e depois ache o troco.',
  ],
  189: () => {
    const graus = [18, 27, 21],
      X = (j) => 92 + j * 116,
      Y = (t) => 190 - (t - 10) * 7.5
    return [
      cap('Temperatura do dia, em graus') +
        svg(
          390,
          228,
          rep(
            5,
            (j) =>
              path('M46 ' + Y(10 + 5 * j) + 'H374').replace('<path', '<path stroke="#c3cfe4"') +
              tx(24, Y(10 + 5 * j) + 6, 10 + 5 * j, 15),
          ) +
            '<path d="M' +
            graus.map((t, j) => X(j) + ' ' + Y(t)).join('L') +
            '" stroke="#1b5cf3" stroke-width="4"/>' +
            graus
              .map((t, j) =>
                alvo(
                  'ponto' + j,
                  ['Manhã', 'Tarde', 'Noite'][j] + ', ' + t + ' graus',
                  'toggle(' + j + ')',
                  pt(X(j), Y(t), 22, 'transparent').replace('<circle', '<circle stroke="none"') +
                    pt(X(j), Y(t), 9, s.a.includes(j) ? gold : 'white') +
                    tx(X(j), Y(t) - 17, t, 18),
                  s.a.includes(j),
                ),
              )
              .join('') +
            ['Manhã', 'Tarde', 'Noite'].map((t, j) => tx(X(j), 220, t, 16)).join(''),
        ),
      'Toque no ponto mais alto e no ponto mais baixo da linha. Compare os dois números.',
    ]
  },
  207: () => {
    const dias = [
      ['Segunda', 20],
      ['Terça', 25],
      ['Quarta', 15],
      ['Quinta', 0],
    ]
    return [
      cap('Minutos de leitura de Dedé. Total: 80') +
        svg(
          390,
          212,
          path('M20 180H372') +
            dias
              .map(([nome, t], j) =>
                t
                  ? alvo(
                      'dia' + j,
                      nome + ', ' + t + ' minutos',
                      'toggle(' + j + ')',
                      rect(36 + j * 84, 180 - t * 5.6, 58, t * 5.6, s.a.includes(j) ? gold : blue) +
                        tx(65 + j * 84, 174 - t * 5.6, t, 18) +
                        tx(65 + j * 84, 203, nome, 15),
                      s.a.includes(j),
                    )
                  : rect(36 + j * 84, 90, 58, 90, 'none').replace(
                      '<rect',
                      '<rect stroke-dasharray="7 6"',
                    ) +
                    tx(65 + j * 84, 144, '?', 28) +
                    tx(65 + j * 84, 203, nome, 15),
              )
              .join(''),
        ) +
        somar(
          s.a.map((j) => dias[j][1]),
          'Toque nas barras que você vai somar.',
        ),
      'Some os três dias que aparecem. Quanto falta para o total?',
    ]
  },
}
function render() {
  const [texto, v, exp, hints, opts, , kind, title] = data[i],
    { n, m, a, b, k, l } = s,
    L = a.length,
    g = game,
    lab = kind === 'lab',
    // Quando o caso tem tabela, os dados moram nela e a pergunta fica só com a última parte.
    partes = texto.split('\n\n'),
    titulo = partes.length > 1 ? partes[0].split('. ')[0] : ''
  let q = partes.at(-1),
    H = '',
    ins = '',
    // Nos laboratórios: as alternativas e o que cada engano mostra.
    enganos = null
  correct = null
  why = exp
  need = ''
  quase = null
  dicas = hints
  sortMode = kind === 'ordering'
  cardMode = round === 2 && !trial && !sortMode && i !== 395
  const milhar = (t) => t.toLocaleString('pt-BR', { useGrouping: 'always' }),
    conta = (lista) =>
      lista.length ? lista.map(milhar).join(' + ') + ' = ?' : 'Toque nos números.'
  if (sortMode) {
    if (new Set(a).size !== L || a.some((j) => !(j in opts))) s.a = []
    H = chooseSteps(opts)
    ins = 'Toque nos passos na ordem certa. Toque de novo para tirar.'
    need = s.a.length !== opts.length ? 'Ainda há passos sem número. Toque em todos.' : ''
    if (i === 130) {
      // Do mais leve para o mais pesado, com os nomes que estão nos cartões.
      const peso = { Clipe: 1, Lápis: 2, Moeda: 3, Borracha: 4, Caderno: 5 },
        desenho = {
          Clipe: 'clipe',
          Lápis: 'lapis',
          Moeda: 'moeda',
          Borracha: 'borracha',
          Caderno: 'caderno',
        },
        [um, dois] = s.p
      window.pesar = (j) => {
        s.p = s.p.includes(j) ? s.p.filter((t) => t !== j) : [...s.p.slice(-1), j]
        change()
      }
      H =
        balanca(
          um == null ? [] : [desenho[opts[um]]],
          dois == null ? [] : [desenho[opts[dois]]],
          um == null ? 0 : dois == null ? -1 : peso[opts[dois]] - peso[opts[um]],
        ) +
        cards(
          opts
            .map((t, j) => btn('Pesar: ' + t.toLowerCase(), 'pesar(' + j + ')', s.p.includes(j)))
            .join(''),
        ) +
        cap('A sua ordem') +
        cards(
          opts
            .map((t, j) =>
              btn(
                (a.includes(j) ? a.indexOf(j) + 1 + '. ' : '') + t,
                'toggle(' + j + ')',
                a.includes(j),
              ),
            )
            .join(''),
        )
      ins =
        'Pese dois objetos por vez. Depois toque nos nomes embaixo, do mais leve para o mais pesado.'
      need =
        s.a.length !== opts.length
          ? 'Ainda há objetos sem número. Toque nos cinco nomes de baixo.'
          : ''
    }
  } else if (SO_UM[i]) {
    ;[H, ins, need = ''] = SO_UM[i]()
  } else if (TROCAS[i]) {
    const [inicio, regras] = TROCAS[i],
      lista = s.p.length ? s.p : inicio
    window.trocar = (de) => {
      const nova = [...lista],
        [para, quantas] = regras[de]
      nova.splice(nova.indexOf(de), 1, ...Array(quantas).fill(para))
      s.p = nova
      change()
    }
    const botoes = cards(
      Object.entries(regras)
        .map(([de, [para, quantas]]) =>
          btn(
            'Trocar 1 ' +
              NOMES[de] +
              ' por ' +
              quantas +
              ' ' +
              (quantas > 1 ? (PLURAL[para] ?? NOMES[para] + 's') : NOMES[para]),
            "trocar('" + de + "')",
            false,
            lista.includes(de) ? '' : 'disabled',
          ),
        )
        .join('') + tap('Desfazer as trocas', 's.p=[]', false, s.p.length ? '' : 'disabled'),
    )
    if (i === 17) {
      H = balanca(lista, Array(5).fill('ameixa'), -1) + botoes
      ins = 'À direita estão as 5 ameixas de Dedé. Troque as frutas da esquerda e compare.'
    } else {
      H = balanca(inicio, lista) + botoes
      ins = 'Troque o que está no prato da direita. A balança continua reta. Conte no fim.'
    }
  } else if (i === 3) {
    const tirou = n > 0
    H =
      balanca(tirou ? ['pera'] : ['pera', 'ameixa'], Array(tirou ? 2 : 3).fill('ameixa')) +
      cards(
        tap('Tirar 1 ameixa de cada prato', 's.n=1', false, tirou ? 'disabled' : '') +
          tap('Pôr de volta', 's.n=0', false, tirou ? '' : 'disabled'),
      )
    ins = 'Tire o que é igual dos dois pratos. O que sobra com a pera?'
  } else if (i === 4) {
    window.maisCaixa = () => {
      if (n < 5) {
        pose(1)
        return msg('Antes, reparta as 10 latas entre as 2 caixas.')
      }
      s.m = 1
      change()
    }
    H =
      potinhos({
        grupos: Array(2 + m).fill(n),
        cabe: 6,
        tipo: 'lata',
        nome: 'caixa',
        fora: 10 - 2 * n,
      }) +
      cards(
        tap('Pôr 1 lata em cada caixa', 's.n++', false, n < 5 ? '' : 'disabled') +
          btn('Pôr mais 1 caixa igual', 'maisCaixa()', false, m ? 'disabled' : '') +
          tap('Recomeçar a divisão', 's.n=0;s.m=0', false, n ? '' : 'disabled'),
      )
    ins =
      'As 10 latas pesam o mesmo que 2 caixas. Reparta as latas e depois ponha a terceira caixa.'
  } else if (PESOS[i]) {
    const [esq, soltoE, dir, soltoD, tipo, medida, passo] = PESOS[i],
      E = esq - m,
      D = dir - m,
      soma = (t) => t.reduce((x, y) => x + y, 0),
      tira = soma(soltoE),
      semPeso = k > 0,
      peca = tipo + ':' + (n || '?') + (tipo === 'caixa' ? ':#ffdc85' : ''),
      valor = (pecas, solto) => pecas * n + solto - (semPeso ? tira : 0),
      esquerda = [
        ...(semPeso ? [] : i === 12 ? ['cesta:200'] : soltoE.map((t) => 'peso:' + milhar(t))),
        ...Array(E).fill(peca),
      ],
      sobraD = semPeso
        ? lab
          ? ['peso:' + milhar(soma(soltoD) - tira)]
          : ['peso:' + soltoD.map(milhar).join('+') + '−' + milhar(tira)]
        : soltoD.map((t) => 'peso:' + milhar(t)),
      nome = { saco: 'saco', pote: 'pote', caixa: 'caixa', grande: 'pacote', estrela: 'estrela' }[
        tipo
      ],
      caixas = (c, p) => [...Array(c).fill('□'), ...p.map(milhar)].join(' + ')
    H =
      balanca(
        esquerda,
        [...sobraD, ...Array(D).fill(peca)],
        n ? valor(D, soma(soltoD)) - valor(E, tira) : 0,
      ) +
      (g === 2
        ? cap(
            caixas(E, semPeso ? [] : soltoE) +
              ' = ' +
              (semPeso && !lab
                ? caixas(D, soltoD) + ' − ' + milhar(tira)
                : caixas(D, semPeso ? [soma(soltoD) - tira] : soltoD)),
          )
        : '') +
      cards(
        (dir ? tap('Tirar 1 ' + nome + ' de cada lado', 's.m=1', false, m ? 'disabled' : '') : '') +
          (tira && soltoD.length
            ? tap(
                'Tirar ' +
                  milhar(tira) +
                  (g === 1 ? (passo === 1 ? ' kg' : ' g') : i === 283 ? ' g' : '') +
                  ' de cada lado',
                's.k=1',
                false,
                k ? 'disabled' : '',
              )
            : '') +
          (dir || (tira && soltoD.length)
            ? tap('Pôr de volta', 's.m=0;s.k=0', false, m || k ? '' : 'disabled')
            : ''),
      ) +
      counter(medida, 'n', passo * 40, passo)
    ins =
      dir || (tira && soltoD.length)
        ? 'Tire o que é igual dos dois lados. Depois teste um valor com + e −.'
        : 'Teste um valor com + e −. A balança fica reta quando os dois lados pesam o mesmo.'
    if (i === 282) {
      q = 'Duas caixas iguais e mais 3 equilibram 11. Quanto vale cada caixa?'
      correct = 4
      enganos = {
        8: '8 é o que as duas caixas valem juntas. A pergunta quer uma só.',
        7: '7 reparte 14 ao meio. O 3 sai dos 11, não entra.',
        5: 'Com 5 em cada caixa, 5 + 5 + 3 = 13. Precisa dar 11.',
      }
      why = 'Tirando 3 dos dois lados: 11 − 3 = 8. As duas caixas valem 8, e cada uma vale 4.'
    }
    if (i === 283) {
      q =
        'Duas caixas iguais e um peso de 200 g equilibram 1.200 g. Quantos gramas pesa cada caixa?'
      correct = 500
      enganos = {
        1000: '1.000 g é o peso das duas caixas juntas.',
        700: '700 reparte 1.400 ao meio. Os 200 g saem dos 1.200, não entram.',
        600: '600 é a metade de 1.200. Antes, tire o peso de 200 g.',
      }
      why = 'Tirando 200 g dos dois lados: 1.200 − 200 = 1.000. Cada caixa pesa 500 g.'
    }
  } else if (i === 27) {
    const tirouUma = k === 1
    H =
      balanca(
        Array(m || tirouUma ? 3 : 4).fill('caixa'),
        ['peso:900', ...(m ? [] : ['caixa'])],
        tirouUma ? 1 : 0,
      ) +
      cards(
        tap('Tirar 1 caixa só da esquerda', 's.k=1;s.m=0', tirouUma) +
          tap('Tirar 1 caixa de cada lado', 's.m=1;s.k=0', m > 0) +
          tap('Pôr de volta', 's.m=0;s.k=0', false, m || k ? '' : 'disabled'),
      )
    ins = 'Teste os dois jeitos de tirar caixas. Em qual a balança continua reta?'
  } else if (i === 13) {
    H =
      balanca(
        m ? ['maca'] : ['abacaxi', 'maca'],
        m ? ['maca', 'maca', 'maca'] : ['abacaxi', 'maca', 'maca', 'maca'],
      ) +
      cards(
        tap('Tirar 1 abacaxi de cada lado', 's.m=1', false, m ? 'disabled' : '') +
          tap('Pôr de volta', 's.m=0', false, m ? '' : 'disabled'),
      )
    ins = 'Tire o que é igual dos dois lados. O que sobrou pode ficar reto?'
  } else if (i === 15 || i === 25) {
    // Tirar dos dois lados mantém a balança reta. Tirar de um lado só, não.
    const cheio = i === 25 ? 6 : 5,
      esquerda = i === 25 ? 6 - n : 2 - n,
      direita = cheio - m
    H =
      balanca(
        [...(i === 25 ? [] : ['saco:?']), ...Array(Math.max(0, esquerda)).fill('bolinha')],
        Array(Math.max(0, direita)).fill('bolinha'),
        n - m,
      ) +
      cards(
        tap('Tirar 1 de cada lado', 's.n++;s.m++', false, esquerda && direita ? '' : 'disabled') +
          tap('Tirar 1 só da direita', 's.m++', false, direita ? '' : 'disabled') +
          tap('Pôr de volta', 's.n=0;s.m=0', false, n || m ? '' : 'disabled'),
      )
    ins = 'Teste os botões. Quando a balança continua reta?'
  } else if (i === 30 || i === 33) {
    const [x, y, z] =
        i === 30
          ? ['caixa::#44d4b1', 'caixa::#5e9bff', 'caixa::#ffc02e']
          : ['caixa:R', 'caixa:S', 'caixa:T'],
      nomes = i === 30 ? ['verde e azul', 'azul e amarelo'] : ['R e S', 'S e T'],
      lado = i === 30 ? -1 : 1
    H =
      (k ? balanca(k === 1 ? [x] : [y], k === 1 ? [y] : [z], lado) : balanca([], [])) +
      cards(nomes.map((t, j) => tap('Pesar ' + t, 's.k=' + (j + 1), k === j + 1)).join(''))
    ins = 'Pese cada par. O lado mais pesado desce.'
  } else if (i === 128) {
    const [lapis, moeda] = [a.includes(0), a.includes(1)]
    H =
      balanca(
        lapis ? ['lapis'] : [],
        moeda ? ['moeda'] : [],
        moeda - lapis || (lapis && moeda ? 1 : 0),
      ) +
      cards(
        btn(lapis ? 'Tirar o lápis' : 'Pôr o lápis', 'toggle(0)', lapis) +
          btn(moeda ? 'Tirar a moeda' : 'Pôr a moeda', 'toggle(1)', moeda),
      )
    ins = 'Ponha os dois na balança. O lado mais pesado desce.'
  } else if (i === 129) {
    H =
      balanca(['borracha'], Array(n).fill('moeda'), n - 4) +
      cards(
        tap('Tirar 1 moeda', 's.n--', false, n ? '' : 'disabled') +
          tap('Pôr 1 moeda', 's.n++', false, n < 7 ? '' : 'disabled'),
      )
    ins = 'Ponha uma moeda por vez até a balança ficar reta. Depois conte as moedas.'
  } else if (i === 24 || i === 300) {
    // A máquina: o número entra, passa pelas contas e sai.
    const contas =
        i === 24
          ? [['tira 6', (t) => t - 6]]
          : [
              ['dobra', (t) => t * 2],
              ['tira 5', (t) => t - 5],
            ],
      sai = i === 24 ? 9 : 15,
      saiu = contas.reduce((t, [, faz]) => faz(t), n),
      seta = (x) => path('M' + x + ' 78h26M' + (x + 18) + ' 68l10 10l-10 10'),
      larga = contas.length > 1
    H =
      svg(
        390,
        142,
        pt(32, 78, 28, mint) +
          tx(32, 87, n || '?', 26) +
          tx(32, 131, 'entra', 16) +
          (larga
            ? contas
                .map(
                  ([t], j) =>
                    seta(66 + j * 114) +
                    rect(99 + j * 114, 42, 78, 72, '#c7dbff', 12) +
                    tx(138 + j * 114, 86, t, 20),
                )
                .join('') + seta(294)
            : seta(78) +
              rect(118, 38, 124, 80, '#c7dbff', 12) +
              tx(180, 87, contas[0][0], 25) +
              seta(256)) +
          pt(358 - (larga ? 0 : 30), 78, 28, n && saiu === sai ? mint : gold) +
          tx(358 - (larga ? 0 : 30), 87, cardMode || !n ? sai : saiu < 0 ? '–' : saiu, 26) +
          tx(358 - (larga ? 0 : 30), 131, 'sai', 16),
      ) +
      counter('entra', 'n', 30) +
      note(
        !n
          ? 'Tem que sair ' + sai + '.'
          : saiu < 0
            ? 'Com ' + n + ' não dá para tirar.'
            : saiu === sai
              ? 'Saiu ' + sai + '!'
              : 'Saiu ' + saiu + '. Tem que sair ' + sai + '.',
      )
    ins = 'Mude o número que entra. Ache o que faz sair ' + sai + '.'
  } else if (i === 23) {
    H = mat(
      cap('sol + 4 = 11') +
        cards(num(n || 'sol', n > 0) + '+' + num(4) + '=' + num(n ? n + 4 : 11, n === 7)) +
        note(
          !n
            ? 'Ponha um número no lugar do sol.'
            : n === 7
              ? 'Deu 11!'
              : 'Deu ' + (n + 4) + '. Precisa dar 11.',
        ) +
        counter('no sol', 'n', 15) +
        cap('lua = sol + 3') +
        cards(num(n === 7 ? 7 : 'sol') + '+' + num(3) + '=' + num('?')),
    )
    ins = 'Ache primeiro o valor do sol. Depois faça a conta da lua.'
  } else if (PARES[i]) {
    const [linhas, colunas] = PARES[i],
      c = colunas.length,
      proibido = (x, y) => (i === 349 && !x && !y) || (i === 351 && !x && y < 2),
      recusa = (x, y) =>
        i === 350
          ? x === y
            ? x + ' a ' + y + ' é empate.'
            : x < y
              ? 'Azul ' + x + ' e Verde ' + y + ': quem venceu foi o Verde.'
              : ''
          : [120, 125, 121, 123, 352].includes(i) && x === y
            ? {
                120: 'As duas listras ficariam da mesma cor.',
                125: 'O ' + linhas[x] + ' apareceria duas vezes no mesmo número.',
                121: 'Ninguém aperta a própria mão.',
                123: 'O pote leva dois sabores diferentes.',
                352: 'Um time não joga contra ele mesmo.',
              }[i]
            : [121, 123, 352].includes(i) && x > y
              ? linhas[y] +
                ' e ' +
                linhas[x] +
                ' já têm lugar na tabela. Toque na linha ' +
                linhas[y] +
                '.'
              : ''
    window.par = (x, y) => {
      const t = recusa(x, y)
      if (t) {
        pose(1)
        return msg(t)
      }
      toggle(x * c + y)
    }
    H = mat(
      cap(
        {
          118: 'Camisetas e bermudas',
          119: 'Sucos e pães',
          120: 'Listra de cima e listra de baixo',
          121: 'Quem aperta a mão de quem',
          122: 'Letra e número',
          123: 'Os dois sabores do pote',
          124: 'Animal e cor',
          125: 'Primeiro e segundo algarismo',
          349: 'Desenhos e molduras',
          350: 'Gols do Azul e gols do Verde',
          351: 'Desenhos e molduras',
          352: 'Quem joga contra quem',
        }[i],
      ) +
        grid(
          c + 1,
          '<b></b>' +
            colunas.map((t) => '<b>' + t + '</b>').join('') +
            linhas
              .map(
                (t, x) =>
                  '<b>' +
                  t +
                  '</b>' +
                  colunas
                    .map((u, y) =>
                      btn(
                        proibido(x, y) ? '×' : a.includes(x * c + y) ? '✓' : '·',
                        'par(' + x + ',' + y + ')',
                        a.includes(x * c + y),
                        (proibido(x, y) ? 'disabled ' : '') +
                          'aria-label="' +
                          t +
                          ' com ' +
                          u +
                          (proibido(x, y) ? ', não pode' : '') +
                          '"',
                      ),
                    )
                    .join(''),
              )
              .join(''),
          c > 5 ? 64 : 88,
        ),
    )
    ins =
      i === 350
        ? 'Cada quadradinho é um placar. Marque só os que o Azul venceu.'
        : i === 349 || i === 351
          ? 'Toque nos encontros que podem. O × é o que não pode. Depois conte as marcas.'
          : 'Cada quadradinho é um par. Marque uma linha por vez e depois conte as marcas.'
  } else if (GRUPOS[i]) {
    const [nome, tipo, total, cabe, comVaga] = GRUPOS[i],
      dentro = Math.min(total, n * cabe),
      fora = total - dentro,
      um = ['página', 'caixa', 'viagem', 'mesa'].includes(nome) ? 'uma' : 'um',
      [verbo, faca] = { viagem: ['Fazer', 'Faça'], grupo: ['Formar', 'Forme'] }[nome] ?? [
        'Encher',
        'Encha',
      ]
    window.maisUm = () => {
      if (!fora || (!comVaga && fora < cabe)) {
        pose(1)
        return msg(
          fora
            ? 'O que sobrou não enche mais ' + um + ' ' + nome + '.'
            : 'Não ficou nada de fora. Agora conte.',
        )
      }
      s.n++
      change()
    }
    H =
      potinhos({
        grupos: range(n).map((j) => Math.min(cabe, total - j * cabe)),
        cabe,
        tipo,
        nome,
        fora,
        vagas: comVaga,
      }) +
      cards(
        btn(verbo + ' ' + um + ' ' + nome, 'maisUm()') +
          tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
      )
    ins =
      faca +
      ' ' +
      um +
      ' ' +
      nome +
      ' por vez' +
      (comVaga ? ', até ' + (tipo === 'crianca' ? 'ninguém' : 'nada') + ' ficar de fora.' : '.') +
      ' Depois conte.'
  } else if (i === 113) {
    // Uma bolinha de cada vez: a sobra cresce até o saquinho encher e voltar a zero.
    const total = 14 + n
    H =
      potinhos({
        grupos: range(Math.floor(total / 7)).map(() => 7),
        cabe: 7,
        tipo: 'bolinha',
        nome: 'saquinho',
        fora: total % 7,
      }) +
      note(total % 7 ? 'As de baixo ainda não enchem um saquinho.' : 'Nenhuma bolinha sobrando.') +
      cards(
        tap('Tirar uma', 's.n--', false, n ? '' : 'disabled') +
          tap('Mais uma bolinha', 's.n++', false, n < 14 ? '' : 'disabled'),
      )
    ins = 'Junte uma bolinha por vez. Com 7, o saquinho enche.'
  } else if (i === 115) {
    H =
      potinhos({
        grupos: Array(4).fill(n),
        cabe: 6,
        tipo: 'flor',
        nome: 'vaso',
        fora: 20 - 4 * n,
      }) +
      cards(
        tap('Pôr 1 flor em cada vaso', 's.n++', false, n < 5 ? '' : 'disabled') +
          tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
      )
    ins = 'Reparta até não ficar nenhuma flor de fora. Depois conte um vaso.'
  } else if (i === 117) {
    H =
      [3, 6]
        .map(
          (t) =>
            cap('Grupos de ' + t) +
            potinhos(
              a.includes(t)
                ? { grupos: Array(18 / t).fill(t), cabe: t, tipo: 'bolinha' }
                : { grupos: [], cabe: t, tipo: 'bolinha', fora: 18 },
            ),
        )
        .join('') +
      cards(
        [3, 6]
          .map((t) => btn('Juntar de ' + t + ' em ' + t, 'toggle(' + t + ')', a.includes(t)))
          .join(''),
      )
    ins = 'São as mesmas 18 bolinhas. Junte dos dois jeitos e compare os grupos.'
  } else if (g === 4) {
    const total = { 373: 1046, 375: 1084 }[i],
      resta = total - 7 * n,
      nome = 'pacote'
    window.formar = (t) => {
      if (7 * t > resta) {
        pose(1)
        return msg(
          'Faltam adesivos para ' +
            (t > 1 ? 'mais ' + t + ' ' + nome + 's' : 'mais um ' + nome) +
            '.',
        )
      }
      s.n = Math.max(0, n + t)
      change()
    }
    H = mat(
      cap(milhar(total) + ' adesivos, 7 em cada ' + nome) +
        cards(
          num(n + (n === 1 ? ' ' + nome : ' ' + nome + 's')) +
            num(
              resta < 7
                ? milhar(total) + ' − ' + milhar(7 * n) + ' = ?'
                : 'De fora: ' + milhar(resta),
              true,
            ),
        ) +
        cards(
          [100, 10, 1]
            .map((t) => btn('+' + t + (t > 1 ? ' ' + nome + 's' : ' ' + nome), 'formar(' + t + ')'))
            .join(''),
        ) +
        cards(
          [100, 10, 1]
            .map((t) => btn('−' + t, 'formar(-' + t + ')', false, n < t ? 'disabled' : ''))
            .join(''),
        ),
    )
    ins = 'Encha muitos ' + nome + 's de uma vez. Pare quando ficarem menos de 7 de fora.'
  } else if (i === 52 || i === 85) {
    H = mapaDasRuas(
      [
        ['casa', 'Casa', 45, 86],
        ['escola', 'Escola', 335, 86],
      ],
      [i === 52 ? [0, 1, 3, [1]] : [0, 1, 5, [0, 1, 2]]],
      [[0]],
      i === 85 ? ['Caminho'] : undefined,
    )
    ins =
      i === 52
        ? 'Toque nas ruas por onde Debinha pode ir.'
        : 'Os três caminhos da ponte estão fechados. Toque nos que continuam abertos.'
  } else if (i === 56) {
    const fila = ['A', ...a.map((j) => 'BC'[j])]
    window.ordem = (j) => {
      if (a.includes(j)) a.splice(a.indexOf(j), 1)
      else a.push(j)
      const feita = 'A' + a.map((t) => 'BC'[t]).join('')
      if (a.length === 2 && !b.includes(feita)) b.push(feita)
      change()
    }
    H = mat(
      cap('Ordem do passeio') +
        cards(
          rep(3, (j) => num(fila[j] || '?', j === 0)).replaceAll('</span><span', '</span> → <span'),
        ) +
        cards(
          btn('Praça B', 'ordem(0)', a.includes(0)) + btn('Praça C', 'ordem(1)', a.includes(1)),
        ) +
        (cardMode
          ? ''
          : note(b.length ? 'Ordens que você já achou' : 'As ordens que você montar ficam aqui.') +
            (b.length ? cards(b.map((t) => num([...t].join(' → '))).join('')) : '')),
    )
    ins = 'O passeio começa em A. Toque nas outras praças na ordem da visita.'
  } else if (g === 5) {
    const tres = (x, y, z) => [
        [...x, 40, 86],
        [...y, 190, 86],
        [...z, 340, 86],
      ],
      ABC = tres(['', 'A'], ['', 'B'], ['', 'C']),
      cidade = tres(['casa', 'Casa'], ['praca', 'Praça'], ['escola', 'Escola']),
      dois = (p, q, f1, f2) => [
        [0, 1, p, f1],
        [1, 2, q, f2],
      ],
      porCima = [
        [0, 1],
        [2, 3],
      ]
    const mapa = {
      34: [cidade, dois(2, 3)],
      59: [cidade, dois(2, 3)],
      35: [
        tres(['bandeira', 'Fora'], ['praca', 'Parque'], ['bandeira', 'Fora']),
        dois(2, 4),
        ['Entrada', 'Saída'],
      ],
      37: [ABC, dois(3, 1), ['Estrada', 'Estrada']],
      40: [
        tres(['porta', 'Sala'], ['porta', 'Corredor'], ['praca', 'Jardim']),
        dois(3, 4),
        ['Porta', 'Porta'],
      ],
      53: [ABC, dois(2, 3, [], [2])],
      54: [
        tres(['carta', 'Correio'], ['casa', 'Casa 2'], ['bandeira', 'Fim']),
        dois(5, 3),
        ['Caminho', 'Caminho'],
      ],
      80: [cidade, dois(2, 5)],
      82: [tres(['casa', 'Casa'], ['praca', 'Praça'], ['predio', 'Clube']), dois(4, 2, [3])],
      83: [
        tres(['predio', 'Salão'], ['porta', 'Corredor'], ['bandeira', 'Fora']),
        dois(3, 3),
        ['Porta', 'Escada'],
      ],
      38: [
        [
          ['folha', 'Folha', 38, 120],
          ['pedra', 'Pedra', 190, 34],
          ['galho', 'Galho', 190, 206],
          ['flor', 'Flor', 342, 120],
        ],
        [
          [0, 1, 2],
          [1, 3, 2],
          [0, 2, 1],
          [2, 3, 3],
        ],
        ['Caminho', 'Caminho', 'Caminho', 'Caminho'],
        porCima,
      ],
      41: [
        [
          ['', 'A', 38, 120],
          ['', 'B', 190, 34],
          ['', 'D', 190, 206],
          ['', 'C', 342, 120],
        ],
        [
          [0, 1, 2],
          [1, 3, 2],
          [0, 2, 1],
          [2, 3, 2],
        ],
        null,
        porCima,
      ],
    }[i]
    H = mapaDasRuas(mapa[0], mapa[1], mapa[3] || [[0, 1]], mapa[2])
    ins =
      i === 38 || i === 41
        ? 'Toque em um caminho de cada pedaço, por cima ou por baixo. Conte os que achou.'
        : 'Toque em um caminho de cada pedaço. Troque um deles para achar outro. Depois conte.'
  } else if (MALHAS[i]) {
    const mapa = MALHAS[i],
      { alvo, rosa, guarda, fechadas = [] } = mapa,
      // Só no caso das duas formigas o segundo caminho fica em `b`.
      duas = i === 149,
      chave = duas && k ? 'b' : 'a',
      trilha = trilhaDe(s[chave], mapa),
      [x, y] = trilha.at(-1),
      chegou = alvo && x === alvo[0] && y === alvo[1]
    window.andar = (j) => {
      const [u, t] = PASSOS[j]
      if (fechadas.includes(x + u + ',' + (y + t))) {
        pose(1)
        return msg(
          i === 280
            ? 'Aí tem uma pedra. Tente outro lado.'
            : 'Esse ponto está fechado. Vá por outro lado.',
        )
      }
      s[chave].push(j)
      const [p, q] = [x + u, y + t]
      let fala = ''
      if (guarda && p === alvo[0] && q === alvo[1]) {
        const passou = [...trilha, [p, q]].some(([c, d]) => rosa && c === rosa[0] && d === rosa[1]),
          feito = s.a.join('')
        if (guarda === 'rosa' && !passou)
          fala = 'Este caminho não passa pelo ponto rosa. Tente outro.'
        else if (guarda === 'sem' && passou)
          fala = 'Este passa pelo ponto rosa. Ache os que não passam.'
        else if (s.b.includes(feito)) fala = 'Esse caminho você já achou. Tente outro.'
        else s.b.push(feito)
      }
      change()
      if (fala) {
        pose(1)
        msg(fala)
      }
    }
    const setas = [0, 1, 2, 3]
      .filter((j) => !guarda || j < 2)
      .filter((j) => mapa.h || j === 0 || j === 3)
      .map((j) => {
        const [u, t] = PASSOS[j],
          fora = x + u < 0 || x + u > mapa.w || y + t < 0 || y + t > mapa.h
        return btn(
          SETAS[j],
          'andar(' + j + ')',
          false,
          (fora || (guarda && chegou) ? 'disabled ' : '') +
            'aria-label="' +
            ['Direita', 'Cima', 'Baixo', 'Esquerda'][j] +
            '"',
        )
      })
      .join('')
    H =
      malha(mapa, i === 150 ? null : duas ? [trilhaDe(a, mapa), trilhaDe(b, mapa)] : [trilha]) +
      (i === 150
        ? ''
        : cards(
            setas +
              tap('Desfazer', 's.' + chave + '.pop()', false, s[chave].length ? '' : 'disabled') +
              (guarda ? tap('Começar outro', 's.a=[]', false, L ? '' : 'disabled') : '') +
              (duas
                ? tap(k ? 'Mover a formiga azul' : 'Mover a formiga laranja', 's.k=1-s.k')
                : ''),
          )) +
      (guarda && !cardMode
        ? note(b.length ? 'Caminhos que você já achou' : 'Os caminhos que você achar ficam aqui.') +
          (b.length ? cards(b.map((t) => num([...t].map((j) => SETAS[j]).join(''))).join('')) : '')
        : '')
    ins =
      i === 150
        ? 'Conte as casas de uma fileira. Quantas fileiras iguais há?'
        : guarda
          ? {
              rosa: 'Leve o robô até a estrela passando pelo ponto rosa. Ache todos os caminhos.',
              sem: 'Leve o robô até a estrela sem passar pelo ponto rosa. Ache todos.',
            }[guarda] || 'Leve o robô até a estrela. Ache todos os caminhos e depois conte.'
          : {
              149: 'Mova uma formiga e depois a outra. Compare onde elas param.',
              46: 'Passe primeiro pelo ponto rosa. Depois leve o robô até a estrela e conte os passos.',
              81: 'Leve o robô até a estrela. Conte os passos do caminho azul.',
              84: 'Leve o robô até o ponto B. Conte os passos do caminho azul.',
            }[i] || 'Use as setas para mover o robô. A casa amarela é o começo.'
    if (i === 148) ins = 'Use as setas para mover o jogador. A casa amarela é o começo.'
    if (i === 166) ins = 'Para a frente é →. Para trás é ←. A casa amarela é a marca no chão.'
    if (lab) {
      // Cada passo do rastro azul conta, também os de voltar.
      const andou = trilha.length - 1,
        subiu = trilha.slice(1).filter(([, t], j) => t !== trilha[j][1]).length,
        lados = andou - subiu
      if (!chegou) need = 'O robô ainda não chegou à estrela. Use as setas.'
      if (i === 278) {
        q = 'Leve o robô até a estrela. Cada passo mede 2 metros. Quantos metros ele andou?'
        correct = andou * 2
        enganos = {
          [andou]: andou + ' é o número de passos. Cada passo mede 2 metros.',
          [andou * 2 + 2]: 'A casa da partida não conta. Conte só os passos.',
          [andou + 2]: 'Você somou 2 uma vez só. São 2 metros em cada passo.',
        }
        why = 'São ' + andou + ' passos de 2 metros: ' + andou * 2 + ' metros.'
      } else if (i === 281) {
        q =
          'Leve o robô até a estrela. Cada passo para o lado gasta 1 ponto. Cada passo para cima ou para baixo gasta 2. Quantos pontos ele gastou?'
        correct = lados + 2 * subiu
        enganos = {
          [andou]: andou + ' é o número de passos. Subir e descer gasta 2 pontos.',
          [andou * 2]: 'Você contou 2 pontos em todos os passos. Para o lado gasta só 1.',
          [correct + 1]: 'Passou 1. A casa da partida não gasta ponto.',
        }
        why =
          lados +
          ' para o lado e ' +
          subiu +
          ' para cima ou para baixo: ' +
          lados +
          ' + ' +
          2 * subiu +
          ' = ' +
          correct +
          ' pontos.'
      } else {
        q =
          i === 279
            ? 'Leve o robô até a estrela. Quantos passos ele deu?'
            : 'Leve o robô até a estrela sem passar pelas pedras. Quantos passos ele deu?'
        correct = andou
        enganos = {
          [andou + 1]: 'Você contou a casa da partida. Conte só os passos.',
          [andou - 1]: 'Falta 1 passo. Conte também o que chega à estrela.',
          [andou + 2]: 'São menos passos. Siga o rastro azul devagar.',
        }
        why = 'O rastro azul tem ' + andou + ' passos. A casa da partida não conta.'
      }
      // As respostas só aparecem quando há um caminho inteiro para contar.
      if (!chegou) enganos = null
      ins =
        i === 280
          ? 'As casas escuras são pedras. Leve o robô por fora delas e conte os passos.'
          : 'Use as setas até a estrela. Depois conte os passos do rastro azul.'
    }
  } else if (i === 66) {
    H = mat(
      cap('As escolhas do robô') +
        (L
          ? cards(a.map((j) => num('←→'[j])).join(''))
          : note('Cada escolha vira uma seta aqui.')) +
        cards(
          tap('← Esquerda', 's.a.push(0)', false, L < 6 ? '' : 'disabled') +
            tap('Direita →', 's.a.push(1)', false, L < 6 ? '' : 'disabled') +
            tap('Desfazer', 's.a.pop()', false, L ? '' : 'disabled'),
        ),
    )
    ins = 'Leia a pergunta de novo. Ponha uma seta para cada divisão.'
  } else if (i === 61 || i === 65) {
    const niveis = i === 61 ? [2, 2, 2] : [3, 2],
      fim = L === niveis.length,
      agora = niveis[fim ? 0 : L],
      nomes = agora === 3 ? ['← Esquerda', '↑ Em frente', 'Direita →'] : ['← Esquerda', 'Direita →']
    window.virar = (j) => {
      if (fim) s.a = []
      s.a.push(j)
      const feito = s.a.join('')
      if (s.a.length === niveis.length && !s.b.includes(feito)) s.b.push(feito)
      change()
    }
    H =
      arvore(niveis, a, b) +
      cards(
        nomes.map((t, j) => btn(t, 'virar(' + j + ')')).join('') +
          tap('Desfazer', 's.a.pop()', false, L ? '' : 'disabled'),
      )
    ins = 'Leve o robô até o fim de cada passagem. Marque todos os finais e depois conte.'
  } else if (i === 63) {
    const trechos = [
      ['Até o beco', 5, mint],
      ['De volta', 5, gold],
      ['Até a saída', 8, '#accbff'],
    ]
    H = mat(
      cap('O caminho de Debinha') +
        tape(
          a.map((j) => [trechos[j][1], trechos[j][2], trechos[j][1]]),
          18,
        ) +
        cards(
          trechos
            .map(([t, p], j) => btn(t + ': ' + p, 'toggle(' + j + ')', a.includes(j)))
            .join(''),
        ) +
        note(conta(a.map((j) => trechos[j][1]))),
    )
    ins = 'Toque em cada pedaço que ela andou. A volta também conta.'
  } else if (g === 7) {
    // O labirinto: na 1ª divisão a esquerda dá num beco. Na 2ª, a saída é à esquerda.
    const noBeco = i === 62 || i === 79,
      lugarAgora = l ? a.join('') : noBeco ? '11' : '',
      beco = lugarAgora === '0' || lugarAgora === '11',
      saida = lugarAgora === '10',
      ONDE = {
        '': [162, 170],
        0: [60, 62],
        1: [245, 112],
        10: [178, 34],
        11: [312, 34],
      }
    window.virar = (j) => {
      const novo = lugarAgora + j
      s.a = [...novo].map(Number)
      s.l = 1
      change()
      if (s.b.includes(novo)) {
        pose(1)
        msg('Aqui tem a sua marca de giz: esse lado já deu em beco.')
      }
    }
    window.volta = () => {
      s.a = [...lugarAgora.slice(0, -1)].map(Number)
      s.l = 1
      change()
    }
    window.marca = () => {
      if (!s.b.includes(lugarAgora)) s.b.push(lugarAgora)
      s.a = [...lugarAgora.slice(0, -1)].map(Number)
      s.l = 1
      change()
    }
    const giz = (c, x, y) =>
      b.includes(c)
        ? '<path d="M' +
          (x - 9) +
          ' ' +
          (y - 9) +
          'l18 18m0 -18l-18 18" stroke="#d3332f" stroke-width="5"/>'
        : ''
    H =
      svg(
        370,
        214,
        '<g transform="translate(0 14)"><g stroke="#a9b8d3" stroke-width="17">' +
          path('M162 170V112H60V62M162 112H245V74H178V34M245 74H312V34') +
          '</g><g stroke="white" stroke-width="12">' +
          path('M162 170V112H60V62M162 112H245V74H178V34M245 74H312V34') +
          '</g>' +
          tx(60, 34, 'Beco', 16) +
          tx(178, 5, 'Saída', 16) +
          tx(312, 5, 'Beco', 16) +
          tx(162, 197, 'Entrada', 16) +
          giz('0', 100, 112) +
          giz('11', 280, 74) +
          robo(...ONDE[lugarAgora]) +
          '</g>',
      ) +
      cards(
        beco
          ? btn('Voltar à última divisão', 'volta()') + btn('Marcar com giz e voltar', 'marca()')
          : saida
            ? tap('Voltar à entrada', 's.a=[];s.l=1')
            : btn('← Esquerda', 'virar(0)') +
              btn('Direita →', 'virar(1)') +
              (lugarAgora ? btn('Voltar 1 divisão', 'volta()') : ''),
      ) +
      note(
        beco
          ? 'É um beco sem saída.'
          : saida
            ? 'O robô chegou à saída!'
            : 'O robô está numa divisão.',
      )
    ins =
      {
        60: 'Leve o robô até a saída. Veja que lado ele escolheu em cada divisão.',
        62: 'O robô está num beco. Tire o robô de lá e tente outro lado.',
        79: 'O robô está num beco. Volte uma divisão e veja o que ainda dá para tentar.',
      }[i] || 'Ande pelo labirinto. No beco, use o giz. O que a marca mostra depois?'
  } else if (ROTAS[i]) {
    const [rotas, unidade] = ROTAS[i],
      maior = Math.max(...rotas.map(([, partes]) => partes.reduce((x, y) => x + y)))
    H = mat(
      rotas
        .map(([nome, partes, extra], j) => {
          const marcados = partes.filter((_, t) => a.includes(j * 10 + t)),
            titulo = cap(nome + (extra ? ' (' + extra + ')' : '')),
            // Com três rotas, o nome vai na linha dos botões, para as três caberem na tela.
            juntos = rotas.length > 2
          return (
            (juntos ? '' : titulo) +
            tape(
              partes.map((t, r) => [
                t,
                a.includes(j * 10 + r) ? [mint, gold, '#a6ceff', red][r] : '#edf2f9',
                milhar(t),
              ]),
              maior,
            ) +
            cards(
              (juntos ? titulo : '') +
                partes
                  .map((t, r) =>
                    btn(
                      milhar(t) + ' ' + unidade,
                      'toggle(' + (j * 10 + r) + ')',
                      a.includes(j * 10 + r),
                    ),
                  )
                  .join('') +
                (partes.length > 1 && marcados.length ? num(conta(marcados)) : ''),
            )
          )
        })
        .join(''),
    )
    ins =
      {
        70: 'Compare os minutos, não só os metros.',
        73: 'Olhe só os caminhos que estão abertos.',
        49: 'Some os pedaços de cada caminho. O de menos curvas é o mais curto?',
        72: 'Veja quais caminhos passam pela padaria.',
        76: 'Veja quais caminhos passam pela loja. Depois compare esses.',
        77: 'O mais curto e o mais rápido são o mesmo caminho?',
      }[i] || 'Toque nos pedaços de um caminho e some. Faça o mesmo com o outro.'
  } else if (i === 74) {
    const roda = (x, y, giro) =>
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      giro +
      ')">' +
      pt(-13, -10, 9, 'white') +
      pt(13, -10, 9, 'white') +
      path('M-13 -10L-3 -24H9L13 -10M-3 -24L2 -10H-13M9 -24V-30H15') +
      '</g>'
    H =
      svg(
        400,
        112,
        path('M20 84H380') +
          rep(5, (j) => path('M' + (20 + j * 90) + ' 78V90')) +
          rep(4, (j) => tx(65 + j * 90, 106, j + 1, 15)) +
          roda(65, 83, 0),
      ) +
      cap('4 quarteirões planos') +
      svg(
        400,
        150,
        path('M65 130L335 22V130Z', '#d8e87a') +
          rep(4, (j) => path('M' + (65 + j * 90) + ' ' + (124 - j * 36) + 'v12')) +
          rep(3, (j) => tx(110 + j * 90, 148, j + 1, 15)) +
          roda(112, 110, -22),
      ) +
      cap('3 quarteirões de ladeira')
    ins = 'Olhe os dois caminhos. Em qual a bicicleta pede mais força?'
  } else if (i === 48) {
    const flores = [0, 2, 5, 9],
      X = (t) => 30 + t * 40
    H =
      svg(
        420,
        122,
        path('M30 78H390') +
          rep(10, (j) => path('M' + X(j) + ' 71V85') + tx(X(j), 104, j, 15)) +
          rect(12, 34, 36, 30, gold, 12) +
          pt(30, 52, 6, '#172541') +
          flores
            .slice(1)
            .map((t) => coisa('flor', X(t), 50, 1))
            .join('') +
          '<path d="M30 78H' +
          X(flores[n]) +
          '" stroke="#1b63ee" stroke-width="7"/>' +
          pt(X(flores[n]), 26, 9, gold) +
          pt(X(flores[n]) - 6, 17, 6, 'white') +
          pt(X(flores[n]) + 6, 17, 6, 'white'),
      ) +
      cards(
        tap('Voar até a próxima flor', 's.n++', false, n < 3 ? '' : 'disabled') +
          tap('Voltar à colmeia', 's.n=0', false, n ? '' : 'disabled'),
      )
    ins = 'Cada número mostra a distância até a colmeia, em metros. Siga a linha azul.'
  } else if (i === 75) {
    const cantos = [
        [70, 130, 'Loja'],
        [70, 34, '1º ponto'],
        [330, 34, '2º ponto'],
        [330, 130, '3º ponto'],
      ],
      km = [2, 1, 1, 2],
      meio = [
        [36, 88],
        [200, 24],
        [368, 88],
        [200, 152],
      ]
    window.trecho = (j) => {
      if (j > L) {
        pose(1)
        return msg('Siga a ordem da viagem. Comece pela loja.')
      }
      if (j === L) s.a.push(j)
      else s.a = a.slice(0, j)
      change()
    }
    H =
      svg(
        400,
        176,
        rep(4, (j) => {
          const [x, y] = cantos[j],
            [u, t] = cantos[(j + 1) % 4]
          return (
            '<path d="M' +
            x +
            ' ' +
            y +
            'L' +
            u +
            ' ' +
            t +
            '" stroke="' +
            (a.includes(j) ? '#1b63ee' : '#a9b8d3') +
            '" stroke-width="7"/>' +
            tx(...meio[j], km[j] + ' km', 16)
          )
        }) +
          cantos
            .map(
              ([x, y, t], j) =>
                pt(x, y, 12, j ? 'white' : gold) +
                tx(x + (x < 200 ? 44 : -48), y + 24 * (y < 80 ? 1 : -1) + 4, t, 15),
            )
            .join(''),
      ) +
      cards(
        ['Loja ao 1º', '1º ao 2º', '2º ao 3º', '3º à loja']
          .map((t, j) => btn(t, 'trecho(' + j + ')', a.includes(j)))
          .join(''),
      ) +
      note(conta(a.map((j) => km[j])))
    ins = 'Faça a viagem inteira, na ordem. A volta à loja também conta.'
  } else if (g === 10) {
    const FILAS = { 138: [9], 143: [12, 5, 9], 305: [12], 307: [14], 308: [15] }[i]
    if (i === 306) {
      const partes = [n, m, k]
      const mais = (nome, chave) =>
        cards(
          tap(
            '−',
            's.' + chave + '=Math.max(0,s.' + chave + '-1)',
            false,
            'aria-label="Tirar ' + nome + '"',
          ) +
            num(s[chave] + ' ' + nome) +
            tap(
              '+',
              's.' + chave + '=Math.min(8,s.' + chave + '+1)',
              false,
              'aria-label="Pôr ' + nome + '"',
            ),
        )
      H =
        filaDeCriancas(n + m + k + 2, { [n + 1]: 'Debinha', [n + m + 2]: 'Dedé' }, []) +
        cards(mais('antes', 'n') + mais('entre', 'm') + mais('depois', 'k'))
      ins = partes.every((t) => !t)
        ? 'Monte a fila da pergunta com os botões +.'
        : 'Monte a fila da pergunta. Depois conte todas as crianças.'
    } else if (i === 138) {
      window.contar = (j) => (j === 4 ? change() : toggle(j))
      H = filaDeCriancas(9, { 4: 'Dedé' }, a, 'contar')
      ins = 'Conte a partir da direita até chegar a Dedé. Toque nas crianças para marcar.'
    } else if (FILAS) {
      const quem = i === 308 ? ['Dedé'] : ['Debinha', 'Dedé'],
        vez = quem.findIndex((_, j) => j === m) < 0 ? 0 : m,
        nomes = {}
      quem.forEach((t, j) => {
        if (s.p[j]) nomes[s.p[j]] = t
      })
      window.lugarNaFila = (j) => {
        if (quem.some((_, t) => t !== vez && s.p[t] === j)) {
          pose(1)
          return msg('Esse lugar já é de ' + nomes[j] + '.')
        }
        s.p[vez] = j
        if (quem.length > 1 && !s.p[1 - vez]) s.m = 1 - vez
        change()
      }
      const prontos = quem.every((_, j) => s.p[j])
      H =
        filaDeCriancas(FILAS[0], nomes, [], 'lugarNaFila') +
        cards(
          quem
            .map((t, j) =>
              tap(
                (s.p[j] ? 'Mudar ' : 'Pôr ') + (j || quem.length === 1 ? 'o ' : 'a ') + t,
                's.m=' + j,
                vez === j,
              ),
            )
            .join(''),
        )
      ins = prontos
        ? i === 308
          ? 'Há o mesmo tanto de crianças dos dois lados de Dedé? Confira.'
          : 'Agora conte só as crianças que ficaram entre os dois.'
        : 'Toque no lugar ' + (quem[vez] === 'Dedé' ? 'de Dedé' : 'de Debinha') + ' na fila.'
    } else if (i === 127) {
      const passo = 60,
        X = (j) => 34 + j * passo
      H = svg(
        8 * passo + 8,
        96,
        path('M12 76H' + 8 * passo) +
          rep(8, (j) => coisa('crianca', X(j), 52, 0.95)) +
          rep(7, (j) =>
            alvo(
              'vao' + j,
              'Espaço ' + (j + 1),
              'toggle(' + j + ')',
              '<rect x="' +
                (X(j) + 12) +
                '" y="10" width="36" height="76" fill="transparent" stroke="none"/>' +
                rect(X(j) + 21, 40, 18, 24, a.includes(j) ? gold : 'white', 5),
              a.includes(j),
            ),
          ),
      )
      ins = 'Toque em cada espaço que há entre duas crianças. Depois conte.'
    } else if (i === 137) {
      H = mat(
        cap('A prateleira, da esquerda para a direita') +
          cards(
            ['Urso', 'Boneca', 'Carrinho', 'Bola']
              .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
              .join(''),
          ),
      )
      ins = 'Marque a boneca e a bola. O que ficou no meio das duas?'
    } else if (i === 140) {
      const nomes = ['Pratos', 'Copos', 'Panelas']
      window.guardar = (j) => {
        s.p = s.p.map((t) => (t === j ? null : t))
        s.p[m] = j
        const falta = nomes.findIndex((_, t) => s.p[t] == null)
        if (falta >= 0) s.m = falta
        change()
      }
      H = mat(
        cards(nomes.map((t, j) => tap(t, 's.m=' + j, m === j)).join('')) +
          grid(
            1,
            rep(3, (j) =>
              btn(
                nomes[s.p.indexOf(j)] ?? '(vazia)',
                'guardar(' + j + ')',
                s.p.includes(j),
                'aria-label="Prateleira ' + ['de cima', 'do meio', 'de baixo'][j] + '"',
              ),
            ),
            260,
          ),
      )
      ins = 'Escolha um nome e toque na prateleira dele. As duas pistas precisam dar certo.'
    } else if (i === 141) {
      H = mat(
        grid(
          2,
          rep(
            5,
            (j) =>
              '<b>' +
              (5 - j) +
              'º andar</b>' +
              btn(
                j === 3 ? 'Jogos' : a.includes(j) ? '✓' : '·',
                'toggle(' + j + ')',
                a.includes(j),
                'aria-label="' + (5 - j) + 'º andar"',
              ),
          ),
          150,
        ),
      )
      ins = 'O 1º andar é o de baixo. Marque os andares que ficam acima dos jogos.'
    } else {
      H = svg(
        300,
        246,
        pt(150, 126, 66, '#dce9ff') +
          rep(6, (j) => {
            const u = 150 + 98 * Math.sin((j * Math.PI) / 3),
              t = 122 - 92 * Math.cos((j * Math.PI) / 3),
              nome = { 0: 'Debinha', 3: 'Dedé' }[j]
            return nome
              ? pt(u, t, 23, mint) + tx(u + 60, t + 6, nome, 16)
              : alvo(
                  'cadeira' + j,
                  'Cadeira ' + j,
                  'toggle(' + j + ')',
                  pt(u, t, 23, a.includes(j) ? gold : 'white'),
                  a.includes(j),
                )
          }),
      )
      ins = 'Vá de Debinha até Dedé por um lado da mesa. Marque quem está no caminho.'
    }
  } else if (g === 11) {
    const comeco = { 155: 1, 164: 2, 167: 3, 154: 3 }[i] || 0
    if (i === 139 || i === 162) {
      const dela = i === 139
      H =
        pessoa(
          'Dedé ' + (m ? 'de costas' : 'de frente'),
          m,
          dela ? ['Esquerda', 'de Debinha'] : ['Seu lado', 'esquerdo'],
          dela ? ['Direita', 'de Debinha'] : ['Seu lado', 'direito'],
        ) + cards(tap(m ? 'Virar de frente' : 'Virar de costas', 's.m=1-s.m'))
      ins = dela
        ? 'É assim que Debinha vê Dedé. De que lado do desenho está a mão?'
        : 'Vire Dedé de costas e compare. A mão direita mudou de lado para você?'
    } else if (i === 142) {
      const janela = (x, cor) =>
        rect(x, 62, 54, 50, cor, 3) + path('M' + (x + 27) + ' 62v50M' + x + ' 87h54')
      H =
        svg(
          380,
          190,
          rect(50, 38, 280, 130, m ? '#fff3d6' : '#ffe2b0', 3) +
            (m ? '' : path('M34 40L190 4L346 40Z', red)) +
            janela(82, m ? mint : blue) +
            rect(164, 74, 52, 94, '#d9a066', 3) +
            pt(m ? 174 : 206, 122, 3, gold) +
            janela(244, m ? blue : mint) +
            tx(109, 134, m ? 'verde' : 'azul', 15) +
            tx(271, 134, m ? 'azul' : 'verde', 15) +
            tx(28, 100, '←', 22) +
            tx(352, 100, '→', 22),
        ) +
        note(m ? 'Por dentro, olhando para a porta.' : 'Por fora, olhando para a porta.') +
        cards(tap(m ? 'Sair da casa' : 'Entrar na casa', 's.m=1-s.m'))
      ins = 'Entre na casa e olhe para a porta. As janelas trocaram de lado?'
    } else if (i === 341 || i === 343) {
      const cabines = [blue, gold, red, mint]
      H =
        svg(
          330,
          250,
          path('M165 122L112 240M165 122L218 240M96 240H234') +
            pt(165, 122, 80, 'white') +
            cabines
              .map((cor, k) => {
                const v = ((k + n) * Math.PI) / 2,
                  X = 165 + 80 * Math.sin(v),
                  Y = 122 - 80 * Math.cos(v)
                return (
                  path('M165 122L' + X + ' ' + Y) +
                  rect(X - 26, Y - 15, 52, 32, cor, 8) +
                  (k ? '' : tx(X, Y + 7, 'azul', 18))
                )
              })
              .join('') +
            pt(165, 122, 9, '#dfe7f3') +
            path('M243 45A110 110 0 0 1 274 100M264 90l10 12l9 -13'),
        ) +
        cards(
          tap('Voltar 1', 's.n--', false, n ? '' : 'disabled') +
            (cardMode ? '' : num(n + (n === 1 ? ' toque' : ' toques'))) +
            tap('Girar 1 vez', 's.n++') +
            tap('Girar 4 vezes', 's.n+=4'),
        )
      ins = 'Gire a roda e siga a cabine azul. O que acontece a cada 4 toques?'
    } else {
      // Cada giro fica guardado em `b`: 1 para a direita, -1 para a esquerda.
      const giro = comeco + b.reduce((x, y) => x + y, 0),
        relogio = i === 154 || i === 160,
        bailarina = i === 157,
        letra = i === 159,
        lados =
          i === 156 ? ['Cima', 'Direita', 'Baixo', 'Esquerda'] : ['Norte', 'Leste', 'Sul', 'Oeste'],
        feitos = []
      b.forEach((t, j) => {
        if (j % 4 === 0) feitos.push('')
        feitos[feitos.length - 1] += t > 0 ? '↷' : '↶'
      })
      H =
        (letra
          ? svg(
              220,
              220,
              '<g transform="rotate(' +
                90 * giro +
                ' 110 110)">' +
                path('M58 32H94V152H165V188H58Z', blue) +
                '</g>',
            )
          : svg(
              330,
              250,
              pt(165, 125, 90, '#e1ebff') +
                (i === 154
                  ? '<path d="M165 125V49A76 76 0 1 1 89 125Z" fill="#ffe6a3" stroke="none"/>'
                  : '') +
                (relogio
                  ? tx(165, 62, '12', 22) +
                    tx(236, 133, '3', 22) +
                    tx(165, 204, '6', 22) +
                    tx(94, 133, '9', 22)
                  : bailarina
                    ? tx(165, 25, 'vista de cima', 15)
                    : tx(165, 25, lados[0]) +
                      tx(299, 131, lados[1], 16) +
                      tx(165, 238, lados[2]) +
                      tx(31, 131, lados[3], 16)) +
                '<g transform="rotate(' +
                90 * giro +
                ' 165 125)">' +
                (relogio
                  ? path('M159 128L165 72L171 128Z', red)
                  : bailarina
                    ? // De cima: a saia, os braços, a cabeça e o laço na frente.
                      path('M165 125L104 92M165 125L226 92') +
                      pt(102, 91, 7, '#8a5a34') +
                      pt(228, 91, 7, '#8a5a34') +
                      pt(165, 125, 47, '#ffb7d5') +
                      pt(165, 125, 20, '#8a5a34') +
                      path('M165 82L143 68V96ZM165 82L187 68V96Z', '#eb447f') +
                      pt(165, 82, 6, '#ffb7d5')
                    : path('M165 49L195 147L165 132L135 147Z', red)) +
                pt(165, 125, bailarina ? 0 : 7, gold) +
                '</g>',
            )) +
        cards(
          (relogio || bailarina
            ? ''
            : tap(
                '↶ Girar para a esquerda',
                's.b.push(-1)',
                false,
                b.length < 12 ? '' : 'disabled',
              )) +
            tap(
              (relogio || bailarina ? 'Girar um quarto' : 'Girar para a direita') + ' ↷',
              's.b.push(1)',
              false,
              b.length < 12 ? '' : 'disabled',
            ) +
            tap('Desfazer', 's.b.pop()', false, b.length ? '' : 'disabled'),
        ) +
        (cardMode
          ? ''
          : b.length
            ? cards(feitos.map((t) => num(t)).join(''))
            : note('Cada giro é de um quarto de volta.'))
      ins =
        {
          153: 'A seta mostra para onde Debinha olha. Dê meia-volta: são 2 giros.',
          154: 'A parte amarela já foi percorrida. Gire até o ponteiro voltar ao 12.',
          156: 'Dê 2 giros para a direita. Veja onde a seta para.',
          157: 'Dê 6 giros. O laço mostra a frente. A cada 4, ela volta ao começo.',
          158: 'Faça os giros na ordem da pergunta, um de cada vez.',
          159: 'Meia-volta são 2 giros. Compare o pé da letra antes e depois.',
          160: 'O ponteiro está no 12. Gire até ele chegar ao 3.',
          167: 'A seta mostra para onde você olha. Dê meia-volta: são 2 giros.',
        }[i] || 'A seta mostra para onde o robô olha. Gire um quarto de volta para a esquerda.'
    }
  } else if (g === 12) {
    const PISOS = {
      333: [8, 5, [[4, 2]]],
      335: [
        7,
        6,
        [
          [0, 0],
          [4, 3],
        ],
      ],
    }[i]
    if (PISOS) {
      const [w, h, buracos] = PISOS,
        fora = (x, y) => n && buracos.some(([u, t]) => x >= u && x < u + 3 && y >= t && y < t + 2)
      H =
        svg(
          w * 38 + 40,
          h * 38 + 34,
          rep(h, (y) =>
            rep(w, (x) =>
              rect(
                26 + x * 38,
                24 + y * 38,
                38,
                38,
                fora(x, y) ? 'white' : (x + y) % 2 ? '#b7d3ff' : '#d3e4ff',
                1,
              ),
            ),
          ) +
            tx(26 + w * 19, 17, w, 17) +
            tx(12, 30 + h * 19, h, 17) +
            (n
              ? ''
              : buracos
                  .map(
                    ([u, t]) =>
                      '<rect x="' +
                      (26 + u * 38) +
                      '" y="' +
                      (24 + t * 38) +
                      '" width="' +
                      3 * 38 +
                      '" height="76" stroke="#d3332f" stroke-width="4" stroke-dasharray="7 5"/>',
                  )
                  .join('')),
        ) +
        cards(
          tap(
            n ? 'Pôr de volta' : buracos.length > 1 ? 'Tirar os dois pedaços' : 'Tirar o pedaço',
            's.n=1-s.n',
          ),
        )
      ins = 'Conte o piso inteiro e o pedaço que saiu. Depois tire um do outro.'
    } else if (i === 336) {
      H = mat(
        cap('Ladrilhos no piso: ' + (56 - L)) +
          grid(
            8,
            rep(56, (j) =>
              btn(
                a.includes(j) ? '' : '▦',
                'toggle(' + j + ')',
                a.includes(j),
                'aria-label="Ladrilho ' + (j + 1) + '"',
              ),
            ),
            44,
          ),
      )
      ins = 'Toque nos ladrilhos para tirar. Pare quando ficarem 50. Quantos você tirou?'
    } else if (i === 104) {
      H = mat(
        grid(
          5,
          rep(15, (j) =>
            btn(
              a.includes(j) ? '✓' : '·',
              'toggle(' + j + ')',
              a.includes(j),
              'style="background:' +
                (j < 6 ? '#a6c3ff' : '#ffe08a') +
                '" aria-label="Quadradinho ' +
                (j < 6 ? 'azul' : 'amarelo') +
                ' ' +
                (j + 1) +
                '"',
            ),
          ),
          48,
        ) + note('Azuis: 6. Amarelos: 9.'),
      )
      ins = 'Marque os quadradinhos, primeiro os azuis e depois os amarelos. Conte todos.'
    } else if (i === 106) {
      H = mat(
        grid(
          8,
          rep(
            4,
            (y) =>
              tap(
                a.includes(y) ? '✓' : y + 1 + 'ª',
                's.a.includes(' + y + ')?s.a=s.a.filter((t)=>t!==' + y + '):s.a.push(' + y + ')',
                a.includes(y),
                'aria-label="Fileira ' + (y + 1) + '"',
              ) +
              rep(
                7,
                () =>
                  '<b style="border-radius:6px;padding:9px 0;background:' +
                  (a.includes(y) ? gold : '#d3e4ff') +
                  '">&nbsp;</b>',
              ),
          ),
          46,
        ) + note(conta(Array(L).fill(7)).replace('números', 'números das fileiras')),
      )
      ins = 'Toque no número de cada fileira. Cada uma tem 7 azulejos.'
    } else if (i === 107) {
      H = mat(
        grid(
          6,
          rep(18, (j) =>
            j < 7
              ? '<b style="border-radius:10px;padding:11px 0;background:#a6c3ff">&nbsp;</b>'
              : btn(
                  a.includes(j) ? '✓' : '·',
                  'toggle(' + j + ')',
                  a.includes(j),
                  (a.includes(j) ? 'style="background:#ffe08a;color:#13213c" ' : '') +
                    'aria-label="Quadradinho ' +
                    (j + 1) +
                    '"',
                ),
          ),
          48,
        ),
      )
      ins = 'Os azuis já estão no lugar. Pinte os outros de amarelo e conte.'
    } else if (i === 109) {
      const coberta = (j) => j < 9
      H = mat(
        grid(
          6,
          rep(36, (j) =>
            coberta(j)
              ? '<b style="border-radius:10px;padding:9px 0;background:#8ea5cb">&nbsp;</b>'
              : btn(
                  a.includes(j) ? '✓' : '·',
                  'toggle(' + j + ')',
                  a.includes(j),
                  'aria-label="Casa ' + (j + 1) + '"',
                ),
          ),
          44,
        ),
      )
      ins = 'As casas cinza já estão cobertas. Conte as que faltam, fileira por fileira.'
    } else {
      const FORMAS = {
          86: [[2, 1]],
          87: [[3, 1]],
          88: [[2, 2]],
          89: [
            [2, 2],
            [4, 1],
          ],
          90: ['L'],
          91: [[3, 1]],
          92: [[5, 2]],
          93: [
            [3, 2],
            [6, 1],
          ],
          103: [
            [4, 1],
            [2, 2],
          ],
          105: [[5, 1]],
          108: [[3, 2]],
          385: [
            [12, 1],
            [6, 2],
            [4, 3],
          ],
          329: [[2, 1]],
          330: [[3, 1]],
          331: [[2, 1]],
          332: ['L'],
        }[i],
        forma = FORMAS[m % FORMAS.length],
        casas =
          forma === 'L'
            ? [
                [0, 0],
                [0, 1],
                [1, 1],
              ]
            : range(forma[0] * forma[1]).map((j) => [j % forma[0], Math.floor(j / forma[0])]),
        lado = { 329: '2 m', 330: '2 m', 331: '? m', 332: '5 m' }[i] || ''
      if (i === 91 && n) casas.push([1, 1])
      H = mat(
        (i === 331 ? cap('A volta inteira mede 24 m.') : '') +
          bordaTocavel(casas, lado) +
          (FORMAS.length > 1 ? cards(tap('Mudar a forma', 's.m++;s.a=[]')) : '') +
          (i === 91
            ? cards(tap(n ? 'Tirar o quadradinho' : 'Encostar mais um', 's.n=1-s.n;s.a=[]'))
            : ''),
      )
      ins =
        {
          89: 'Marque a borda de uma figura e conte. Depois mude a forma e compare.',
          93: 'Marque a borda de uma figura e conte. Depois mude a forma e compare.',
          103: 'Mude a forma e veja os lados tracejados. Eles ficam encostados.',
          385: 'Mude a forma do retângulo. Conte a borda de cada um e ache a menor.',
          91: 'Conte a borda. Encoste mais um quadradinho e conte de novo.',
          90: 'Toque em cada pedacinho da borda, também na parte que entra no L.',
          331: 'Marque a volta. Quantos lados iguais formam os 24 metros?',
        }[i] ||
        (lado
          ? 'Marque cada lado de fora. Cada um mede ' +
            lado.replace('m', 'metros') +
            '. Some todos.'
          : 'Toque em cada pedacinho da borda e conte.')
    }
  } else if (g === 13) {
    const FIGURAS = {
      387: [
        [
          '',
          [
            [70, 210],
            [70, 110],
            [170, 50],
            [270, 110],
            [270, 210],
          ],
          '#d1e6ff',
        ],
      ],
      388: [
        [
          '',
          [
            [70, 30],
            [230, 30],
            [230, 125],
            [165, 190],
            [70, 190],
          ],
          '#d1e6ff',
        ],
      ],
      389: [
        [
          'A',
          [
            [84, 24],
            [154, 58],
            [120, 128],
            [50, 94],
          ],
          '#d1e6ff',
        ],
        [
          'B',
          [
            [270, 24],
            [340, 76],
            [270, 128],
            [200, 76],
          ],
          '#ffe6a3',
        ],
        [
          'C',
          [
            [40, 152],
            [170, 152],
            [170, 222],
            [40, 222],
          ],
          '#c9f0df',
        ],
        [
          'D',
          [
            [230, 152],
            [350, 152],
            [316, 222],
            [196, 222],
          ],
          '#ffd9cc',
        ],
      ],
    }[i]
    if (FIGURAS) {
      const [desenho, testes] = cantos(FIGURAS, a, i === 389 ? 380 : 340, 246),
        ultimo = a.at(-1)
      window.canto = (j) => toggle(j)
      H =
        desenho +
        note(
          ultimo == null
            ? 'Toque num canto para pôr o quadrado amarelo.'
            : [
                'O quadrado cabe certinho: canto reto.',
                'Este canto é mais aberto que o do quadrado.',
                'Este canto é mais fechado que o do quadrado.',
              ].at(testes[ultimo]),
        )
      ins = 'Teste cada canto com o quadrado amarelo. Conte só os que cabem certinho.'
      if (i === 389) ins = 'Teste os cantos de cada figura com o quadrado amarelo.'
    } else if (i === 386) {
      // A folha dobrada uma vez e depois outra, com o canto das dobras embaixo, à direita.
      const w = n ? 130 : 260,
        h = n > 1 ? 80 : 160
      H =
        svg(
          300,
          196,
          rect(280 - w, 176 - h, w, h, '#dbeaff', 1) +
            (n ? '' : '<path d="M150 16V176" stroke-dasharray="6 5"/>') +
            (n === 1 ? '<path d="M150 96H280" stroke-dasharray="6 5"/>' : '') +
            (n > 1 && m
              ? '<rect x="236" y="132" width="44" height="44" fill="' +
                gold +
                '" fill-opacity=".85"/>'
              : '') +
            (n > 1 ? pt(280, 176, 7, '#1b63ee') : ''),
        ) +
        cards(
          tap('Dobrar', 's.n++', false, n < 2 ? '' : 'disabled') +
            tap('Pôr o quadrado no canto', 's.m=1', false, n > 1 && !m ? '' : 'disabled') +
            tap('Abrir tudo', 's.n=0;s.m=0', false, n ? '' : 'disabled'),
        )
      ins = 'Dobre duas vezes. O canto das dobras tem um ponto azul. Ponha o quadrado nele.'
    } else if (i === 100 || i === 96) {
      H =
        svg(
          330,
          158,
          rect(15, 9, n ? 150 : 300, 140, '#dbeaff', 1) +
            '<path d="M165 9V149" stroke-dasharray="5 4"/>' +
            (m
              ? path(
                  i === 100
                    ? n
                      ? 'M165 58C128 12 85 69 165 123Z'
                      : 'M165 58C128 12 85 69 165 123C245 69 202 12 165 58Z'
                    : n
                      ? 'M165 49A30 30 0 0 0 165 109Z'
                      : 'M165 49A30 30 0 1 0 165 109A30 30 0 1 0 165 49Z',
                  'white',
                )
              : ''),
        ) +
        cards(
          tap(n ? 'Abrir' : 'Dobrar', 's.n=1-s.n') +
            tap('Recortar', 's.m=1', m > 0, n && !m ? '' : 'disabled'),
        )
      ins = 'Dobre, recorte na dobra e abra. O que apareceu?'
    } else if (i === 101) {
      H =
        svg(
          210,
          210,
          n
            ? path('M25 25V185H185Z', '#91ccff')
            : rect(25, 25, 160, 160, '#dbeaff', 1) +
                '<path d="M25 25L185 185" stroke="#b21f60" stroke-dasharray="6 4" stroke-width="4"/>',
        ) + cards(tap(n ? 'Abrir' : 'Dobrar na diagonal', 's.n=1-s.n'))
      ins = 'Dobre o quadrado e conte os lados da figura que apareceu.'
    } else if (i === 98) {
      // A linha de cada dobra e a metade que passa para o outro lado.
      const dobras = [
        ['Ao meio, de lado', 'M105 25V185', 'M105 25H25V185H105Z', 'M105 25H185V185H105Z'],
        ['Ao meio, de cima', 'M25 105H185', 'M25 25H185V105H25Z', 'M25 105H185V185H25Z'],
        ['Por uma diagonal', 'M25 25L185 185', 'M25 25H185V185Z', 'M25 25V185H185Z'],
        ['Pela outra diagonal', 'M185 25L25 185', 'M25 25H185L25 185Z', 'M185 25V185H25Z'],
        ['Fora do meio', 'M75 25V185', 'M75 25H25V185H75Z', 'M75 25H125V185H75Z'],
      ]
      H =
        svg(
          210,
          210,
          rect(25, 25, 160, 160, '#dbeaff', 1) +
            (k
              ? path(dobras[k - 1][3], m ? '#91ccff' : 'none') +
                (m ? path(dobras[k - 1][2], 'white') : '') +
                '<path d="' +
                dobras[k - 1][1] +
                '" stroke="#b21f60" stroke-dasharray="6 4" stroke-width="4"/>'
              : ''),
        ) +
        cards(dobras.map(([t], j) => tap(t, 's.k=' + (j + 1) + ';s.m=1', k === j + 1)).join('')) +
        note(
          !k
            ? 'A parte dobrada fica azul.'
            : k === 5
              ? 'Sobrou papel descoberto.'
              : 'Uma metade cobriu a outra certinho.',
        )
      ins = 'Teste cada dobra. Conte só as que cobrem certinho.'
    } else {
      const dobras = { 95: 2, 97: 3, 99: 2 }[i] || 1,
        largura = 304 / 2 ** n,
        marcar = lab || i === 95
      if (lab) {
        q = 'Dobre a folha uma vez. Marque um ponto fora da dobra e abra. Quantas marcas aparecem?'
        correct = 2
        enganos = {
          1: 'A marca passou pelas duas camadas da folha dobrada.',
          4: '4 marcas pedem duas dobras. Você dobrou uma vez.',
          3: 'Abra a folha e conte: há marcas iguais dos dois lados da dobra.',
        }
        why = 'A folha dobrada tem duas camadas. Cada camada fica com uma marca: 2 marcas.'
        need = m && !n ? '' : 'Falta dobrar, marcar e abrir a folha para ver as marcas.'
      }
      H =
        svg(
          338,
          i === 99 ? 182 : 155,
          rect(17, 13, largura, i === 99 ? 60 : 128, '#dbeaff', 2) +
            (m
              ? rep(2 ** (dobras - n), (j) => pt(17 + ((j + 0.5) * 304) / 2 ** dobras, 65, 6, red))
              : '') +
            (i === 97 || i === 99
              ? // As marcas que as dobras já feitas deixam no pedaço de papel que está à vista.
                rep(2 ** (Math.max(l, n) - n), (j) =>
                  j
                    ? '<path d="M' +
                      (17 + (j * 304) / 2 ** Math.max(l, n)) +
                      ' 13v' +
                      (i === 99 ? 60 : 128) +
                      '" stroke="#1b5cf3" stroke-dasharray="6 5"/>'
                    : '',
                )
              : !n
                ? '<path d="M169 13V141" stroke-dasharray="6 5"/>'
                : '') +
            (i === 99
              ? rect(5, 96, 328, 44, '#ffdc85') +
                rep(9, (j) => path('M' + (17 + j * 38) + ' 96v18') + tx(17 + j * 38, 134, j, 15)) +
                tx(169, 166, 'centímetros', 15)
              : ''),
        ) +
        (i === 94 || i === 95
          ? svg(
              338,
              20 + 2 ** n * 9,
              rep(2 ** n, (j) => rect(17, 8 + j * 9, largura, 5, blue, 2)) +
                tx(
                  17 + largura + (n ? 60 : -152),
                  12 + 2 ** n * 4 + (n ? 0 : 14),
                  n ? 'vista de lado' : '',
                  14,
                ),
            )
          : '') +
        cards(
          tap(
            'Dobrar ao meio',
            's.n++;s.l=Math.max(s.l,s.n)',
            false,
            n === dobras ? 'disabled' : '',
          ) +
            (marcar
              ? tap(
                  i === 95 ? 'Furar' : 'Marcar',
                  's.m=1',
                  false,
                  n < dobras || m ? 'disabled' : '',
                )
              : '') +
            tap('Abrir uma dobra', 's.n--', false, n ? '' : 'disabled'),
        )
      ins =
        {
          94: 'Dobre a folha e olhe de lado. Conte as camadas de papel.',
          95: 'Dobre 2 vezes, fure e abra aos poucos. Conte os furos.',
          97: 'Dobre 3 vezes e abra tudo. As linhas azuis são as dobras. Conte as partes.',
          99: 'Dobre 2 vezes e leia na régua onde a tira termina.',
        }[i] || 'Dobre, marque e abra a folha. Conte as marcas.'
    }
  } else if (g === 14) {
    if (i === 395) {
      const shape = [[3, 1, 4], [0, 3, 4, 8, 5, 11], [0, 1], [0]],
        cores = ['#88dfca', '#a6c3ff', '#ffac92', '#d7bcff']
      // A peça 2 já começa no lugar: ela mostra como uma peça ocupa os dois andares.
      if (!s.pieces[1]) s.pieces[1] = [...shape[1]]
      if (s.pick === 1) s.pick = 0
      const casa = (j) => [j % 3, Math.floor(j / 3) % 2, Math.floor(j / 6)],
        // Desenho em pé: cubinhos com a cor de cada peça, do fundo para a frente.
        empilha = (lista, A) => {
          const X = (x, y) => 3 * A + (x - y) * A,
            Y = (x, y, z) => 12 + 2.3 * A + (x + y) * A * 0.5 - (z + 1) * A * 1.1
          return svg(
            6 * A - A + 10,
            5.2 * A + 8,
            lista
              .sort(([p], [r]) => {
                const [x, y, z] = casa(p),
                  [u, t, w] = casa(r)
                return z - w || x + y - u - t
              })
              .map(([j, cor, marca]) => {
                const [x, y, z] = casa(j),
                  u = X(x, y),
                  t = Y(x, y, z),
                  h = A * 1.1
                return (
                  path(
                    'M' +
                      u +
                      ' ' +
                      t +
                      'l' +
                      A +
                      ' ' +
                      A * 0.5 +
                      'l' +
                      -A +
                      ' ' +
                      A * 0.5 +
                      'l' +
                      -A +
                      ' ' +
                      -A * 0.5 +
                      'Z',
                    cor,
                  ) +
                  path(
                    'M' +
                      (u - A) +
                      ' ' +
                      (t + A * 0.5) +
                      'l' +
                      A +
                      ' ' +
                      A * 0.5 +
                      'v' +
                      h +
                      'l' +
                      -A +
                      ' ' +
                      -A * 0.5 +
                      'Z',
                    cor,
                  ) +
                  path(
                    'M' +
                      (u + A) +
                      ' ' +
                      (t + A * 0.5) +
                      'l' +
                      -A +
                      ' ' +
                      A * 0.5 +
                      'v' +
                      h +
                      'l' +
                      A +
                      ' ' +
                      -A * 0.5 +
                      'Z',
                    cor,
                  ) +
                  (marca ? estrelinha(u, t + A * 0.5, 7, 'white') : '')
                )
              })
              .join(''),
          )
        },
        andar = (off) =>
          grid(
            3,
            rep(6, (j) => {
              const id = j + off,
                t = s.pieces.findIndex((u) => u?.includes(id))
              return btn(
                t < 0 ? '·' : t + 1,
                'place(' + id + ')',
                false,
                (t < 0 ? '' : 'style="background:' + cores[t] + '" ') +
                  'aria-label="' +
                  (off ? 'Andar de cima' : 'Andar de baixo') +
                  ', casa ' +
                  (j + 1) +
                  '"',
              )
            }),
            46,
          )
      window.place = (id) => {
        const p = shape[s.pick],
          offset = id - p[0],
          cells = p.map((j) => j + offset),
          fora = cells.some(
            (j, k) =>
              j < 0 ||
              j >= 12 ||
              (j % 3) - (p[k] % 3) !== (id % 3) - (p[0] % 3) ||
              (Math.floor(j / 3) % 2) - (Math.floor(p[k] / 3) % 2) !==
                (Math.floor(id / 3) % 2) - (Math.floor(p[0] / 3) % 2),
          )
        if (fora || cells.some((j) => s.pieces.some((u, l) => l !== s.pick && u?.includes(j)))) {
          pose(1)
          return msg(
            fora
              ? 'A peça ' + (s.pick + 1) + ' sairia da caixa. Ponha a estrela em outra casa.'
              : 'Aí já tem outra peça. Ponha a estrela em outra casa.',
          )
        }
        s.pieces[s.pick] = cells
        s.pick = [0, 2, 3].find((j) => !s.pieces[j]) ?? s.pick
        change()
      }
      const cheias = s.pieces.flat().filter((j) => j != null).length
      H =
        cards(
          [0, 2, 3]
            .map((j) =>
              tap('Peça ' + (j + 1) + (s.pieces[j] ? ' ✓' : ''), 's.pick=' + j, j === s.pick),
            )
            .join('') +
            tap(
              'Tirar a peça ' + (s.pick + 1),
              'delete s.pieces[s.pick]',
              false,
              s.pieces[s.pick] ? '' : 'disabled',
            ),
        ) +
        emPares(
          box(
            'Peça ' + (s.pick + 1),
            comLargura(
              120,
              empilha(
                shape[s.pick].map((j, t) => [j, cores[s.pick], !t]),
                17,
              ),
            ),
          ),
          box('Andar de cima', andar(6)),
          box(
            'Como está ficando',
            comLargura(
              120,
              empilha(
                s.pieces.flatMap((u, t) => (u || []).map((j) => [j, cores[t]])),
                17,
              ),
            ),
          ),
          box('Andar de baixo', andar(0)),
        )
      ins = 'Escolha uma peça e toque na casa onde vai a estrela dela. A peça 2 já está no lugar.'
      need =
        cheias === 12
          ? ''
          : 'Ainda há buraco na caixa. Falta pôr a peça ' +
            ([0, 2, 3].find((j) => !s.pieces[j]) + 1) +
            '.'
      why = 'As quatro peças têm 3 + 6 + 2 + 1 = 12 cubinhos. A caixa ficou cheia.'
    } else if (i >= 369 && i <= 372) {
      const [x, y] = { 369: [22, 16], 371: [24, 14], 372: [25, 15] }[i],
        w = 200,
        h = 120,
        d = 22 * (x - 20) + 14,
        r = 11 * (y - 10) + 14
      H =
        svg(
          w + d + 50,
          h + r + 34,
          [
            [0, 0, w, h, '20 × 10'],
            [w, 0, d, h, x - 20 + ' × 10'],
            [0, h, w, r, '20 × ' + (y - 10)],
            [w, h, d, r, x - 20 + ' × ' + (y - 10)],
          ]
            .map(
              ([X, Y, W, D, t], j) =>
                rect(
                  38 + X,
                  26 + Y,
                  W,
                  D,
                  a.includes(j) ? gold : [mint, '#a6c3ff', '#ffac92', '#d7bcff'][j],
                  0,
                ) +
                tx(38 + X + W / 2, 32 + Y + D / 2, a.includes(j) ? t : 'ABCD'[j], W < 70 ? 14 : 17),
            )
            .join('') +
            tx(38 + w / 2, 18, 20) +
            tx(38 + w + d / 2, 18, x - 20) +
            tx(18, 32 + h / 2, 10) +
            tx(18, 32 + h + r / 2, y - 10),
        ) + selectMark(['A', 'B', 'C', 'D'])
      ins =
        i === 371
          ? 'Toque em B e em C para ver a conta de cada parte. Some só as duas.'
          : 'Toque nas letras para ver a conta de cada parte. Faça as quatro e some.'
    } else if (lab) {
      const u = s.stack,
        frente = range(3).map((j) => Math.max(...range(3).map((t) => u[t * 3 + j]))),
        deLado = range(3).map((j) => Math.max(...range(3).map((t) => u[j * 3 + t]))),
        pilhas = u.filter(Boolean).length,
        soma = (t) => t.reduce((x, y) => x + y, 0),
        total = soma(u),
        naVista = [soma(frente), soma(deLado), pilhas][k],
        alto = Math.max(1, ...u),
        nomes = ['frente', 'lado', 'cima'],
        vistas = [vista(frente, alto), vista(deLado, alto), deCima(u, 3)]
      if (i === 291) {
        q = 'O número diz quantos cubos há em cada pilha. Quantos cubos há ao todo?'
        correct = total
        enganos = {
          [soma(frente)]: soma(frente) + ' são os que aparecem de frente. Há cubos atrás deles.',
          [pilhas]: pilhas + ' é o número de pilhas. Conte também os cubos de cima.',
          [total + 1]: 'Passou 1. Some só os números do chão.',
          [total + 2]: 'Passou 2. Some só os números do chão.',
        }
        why = 'Somando as pilhas: ' + u.filter(Boolean).join(' + ') + ' = ' + total + ' cubos.'
      } else {
        q =
          'Olhe a construção ' +
          ['de frente', 'de lado', 'de cima'][k] +
          '. Quantos quadradinhos aparecem?'
        correct = naVista
        enganos = {
          [total]:
            total +
            ' é o número de cubos da construção inteira. Nesta vista, uns escondem os outros.',
          [naVista + 1]: 'Passou 1. Conte só os quadradinhos do quadro desta vista.',
          [naVista - 1]: 'Falta 1. Conte de novo os quadradinhos do quadro.',
          [naVista + 2]: 'Passou 2. Conte só os quadradinhos do quadro desta vista.',
        }
        why = 'Nesta vista aparecem ' + naVista + ' quadradinhos. Os outros cubos ficam escondidos.'
      }
      H =
        emPares(
          box(
            'O chão visto de cima',
            grid(
              3,
              rep(9, (j) =>
                tap(
                  u[j],
                  's.stack[' + j + ']=(s.stack[' + j + ']+1)%5',
                  u[j] > 0,
                  'aria-label="Pilha ' + (j + 1) + ': ' + u[j] + '"',
                ),
              ),
              48,
            ),
          ),
          box('A construção', comLargura(170, construcao(u))),
        ) +
        (i === 291
          ? ''
          : cards(nomes.map((t, j) => tap('De ' + t, 's.k=' + j, k === j)).join('')) +
            comLargura(110, vistas[k]))
      ins =
        i === 291
          ? 'Some os números do chão. Toque num número para mudar a pilha.'
          : 'Escolha a vista e conte os quadradinhos. Toque nos números para mudar as pilhas.'
    } else if (i === 396) {
      const A = [0, 0, 1, 1],
        B = [1, 1, 1, 1]
      H =
        emPares(
          ...[A, B].map((t, j) =>
            box('Construção ' + (j + 1), comLargura(150, m ? deCima(t, 2) : vista([1, 1], 1))),
          ),
        ) + cards(tap('Ver de frente', 's.m=0', !m) + tap('Ver de cima', 's.m=1', m > 0))
      ins = 'Mude a vista das duas ao mesmo tempo. Em qual delas os desenhos ficam diferentes?'
    } else if (i === 165) {
      H =
        (m
          ? svg(
              152,
              62,
              rep(3, (j) => rect(16 + j * 40, 11, 40, 40, '#bde5ff', 1)),
            )
          : torres([1, 4, 2])) + cards(tap(m ? 'Ver de frente' : 'Ver de cima', 's.m=1-s.m'))
      ins = 'Mude a vista. De cima, uma pilha alta e uma baixa parecem iguais?'
    } else if (i === 338 || i === 340) {
      const base = i === 338 ? [3, 4, 5] : [5, 0, 0],
        alturas = base.map((t, j) => t + (s.v[j] || 0))
      window.subir = (j) => {
        if (i === 338 && alturas[j] >= 5) {
          pose(1)
          return msg('Esta torre já tem 5.')
        }
        if (i === 340 && (!j || alturas[j] >= 9)) {
          pose(1)
          return msg(
            j
              ? 'Compare com a torre do lado: basta 1 a mais.'
              : 'A primeira torre já tem os 5 cubinhos.',
          )
        }
        s.v = base.map((_, t) => (s.v[t] || 0) + (t === j ? 1 : 0))
        change()
      }
      H =
        torres(alturas, s.v, 'subir') +
        cards(
          rep(3, (j) => btn('Pôr 1 na ' + (j + 1) + 'ª', 'subir(' + j + ')')) +
            tap('Desfazer tudo', 's.v=[]', false, s.v.some(Boolean) ? '' : 'disabled'),
        )
      ins =
        i === 338
          ? 'Ponha cubinhos até as três torres terem 5. Conte só os amarelos.'
          : 'Monte a 2ª torre com 1 a mais que a 1ª. Depois monte a 3ª. Conte todos.'
    } else if (i === 339) {
      const alturas = s.v.length ? s.v : [4, 5, 6]
      window.passar = (de, para) => {
        const novas = [...alturas]
        novas[de]--
        novas[para]++
        s.v = novas
        change()
      }
      H =
        torres(alturas) +
        cards(
          [
            [2, 0],
            [2, 1],
            [1, 0],
            [0, 2],
          ]
            .map(([de, para]) =>
              btn(
                'Da ' + (de + 1) + 'ª para a ' + (para + 1) + 'ª',
                'passar(' + de + ',' + para + ')',
                false,
                alturas[de] ? '' : 'disabled',
              ),
            )
            .join('') + tap('Voltar ao começo', 's.v=[]', false, s.v.length ? '' : 'disabled'),
        )
      ins = 'Passe um cubinho por vez até as três torres ficarem da mesma altura.'
    } else {
      const alturas = { 337: [2, 3, 4], 168: [2, 2, 2, 2], 394: [3, 6, 2, 1] }[i],
        nome = i === 394 ? 'Peça ' : i === 168 ? 'Pilha ' : 'Torre '
      H =
        torres(alturas) +
        cards(
          alturas.map((_, j) => btn(nome + (j + 1), 'toggle(' + j + ')', a.includes(j))).join(''),
        ) +
        note(L ? conta(a.map((j) => alturas[j])) : 'Toque em cada uma para juntar na conta.')
      ins = 'Conte os cubinhos de cada ' + nome.trim().toLowerCase() + ' e some tudo.'
    }
  } else if (BLOCOS[i]) {
    // Um bloco por vez, com o número da posição embaixo de cada figura.
    const bloco = BLOCOS[i],
      t = bloco.length,
      vistos = cardMode || t > 4 ? 1 : 2,
      passo = 54
    H =
      svg(
        t * vistos * passo + (vistos - 1) * 24 + 60,
        96,
        rep(vistos, (r) => {
          const X0 = 20 + r * (t * passo + 24)
          return (
            rect(X0, 8, t * passo, 50, '#edf2f9', 9) +
            bloco
              .map(
                (f, j) =>
                  figura(f, X0 + (j + 0.5) * passo, 33) +
                  tx(X0 + (j + 0.5) * passo, 82, (n + r) * t + j + 1, 17),
              )
              .join('')
          )
        }) + tx(t * vistos * passo + (vistos - 1) * 24 + 40, 40, '…', 24),
      ) +
      cards(
        tap('Voltar 1 grupo', 's.n--', false, n ? '' : 'disabled') +
          tap('Avançar 1 grupo', 's.n++') +
          tap('Avançar 5 grupos', 's.n+=5'),
      )
    ins = 'O desenho se repete em grupos de ' + t + '. Avance até aparecer a posição da pergunta.'
    if (i === 176) ins = 'Avance os grupos até a posição 50. O que ajuda a chegar mais rápido?'
    if (i === 172) ins = 'A dança tem 5 passos. Avance até aparecer o movimento 23.'
  } else if (i === 171 || i === 174) {
    const bloco = i === 171 ? ['cinza', 'cinza', 'branco'] : ['branca', 'branca', 'preta'],
      total = i === 171 ? 20 : 30,
      porLinha = i === 171 ? 10 : 15,
      passo = i === 171 ? 46 : 34
    H = svg(
      porLinha * passo + 12,
      (total / porLinha) * (passo + 4) + 10,
      rep(total, (j) => {
        const x = 6 + ((j % porLinha) + 0.5) * passo,
          y = 6 + (Math.floor(j / porLinha) + 0.5) * (passo + 4),
          tipo = bloco[j % 3],
          dentro = figura(tipo, x, y, passo / 2 - (i === 171 ? 1 : 3))
        return j % 3 === 2
          ? alvo(
              'peca' + j,
              (i === 171 ? 'Ladrilho ' : 'Conta ') + (j + 1),
              'toggle(' + j + ')',
              dentro + (a.includes(j) ? pt(x, y, 7, gold) : ''),
              a.includes(j),
            )
          : dentro
      }),
    )
    ins =
      i === 171
        ? 'Toque em cada ladrilho branco para marcar. Depois conte as marcas.'
        : 'Toque em cada conta preta para marcar. Depois conte as marcas.'
  } else if (i === 175) {
    H =
      clockAt(180 * (n + 1)) +
      cards(rep(n + 1, (j) => num(3 * (j + 1) + 'h'))) +
      cards(
        tap('Ir para o próximo toque', 's.n++', false, n < 4 ? '' : 'disabled') +
          tap('Recomeçar às 3h', 's.n=0', false, n ? '' : 'disabled'),
      )
    ins = 'O relógio já tocou às 3h. Vá de toque em toque e procure o meio-dia.'
  } else if (i === 179 || i === 182) {
    const seq = i === 179 ? [8, 12, 16, 20] : [3, 10, 17],
      ultimo = seq.at(-1)
    H = mat(
      cards(seq.map((t) => num(t)).join('') + num(n ? ultimo + n : '?', true)) +
        note(
          n
            ? 'Do ' + ultimo + ' até o ' + (ultimo + n) + ': mais ' + n + '.'
            : 'De um número para o outro o salto é sempre igual.',
        ) +
        cards(
          tap('−1', 's.n--', false, n ? '' : 'disabled') +
            tap('+1', 's.n++', false, n < 14 ? '' : 'disabled'),
        ),
    )
    ins = 'Aumente o último número até o salto ficar igual aos outros.'
  } else if (i === 181 || i === 184) {
    const soma = i === 184
    H =
      svg(
        390,
        142,
        pt(46, 72, 34, mint) +
          tx(46, 81, n || '?', 26) +
          tx(46, 128, 'entra', 16) +
          path('M88 72h30M110 62l10 10l-10 10') +
          rect(128, 32, 120, 80, '#c7dbff', 12) +
          tx(188, 81, soma ? 'soma 9' : 'triplo', 24) +
          path('M256 72h30M278 62l10 10l-10 10') +
          rect(296, 42, 86, 60, soma && n === 11 ? mint : gold, 14) +
          tx(
            339,
            80,
            n ? (soma ? n + 9 : n + '+' + n + '+' + n) : soma ? 20 : '?',
            n && !soma ? 17 : 26,
          ) +
          tx(339, 128, 'sai', 16),
      ) +
      counter('entra', 'n', 30) +
      note(
        soma
          ? n
            ? n === 11
              ? 'Saiu 20!'
              : 'Saiu ' + (n + 9) + '. Precisa sair 20.'
            : 'Precisa sair 20.'
          : 'O 2 vira 6. O 5 vira 15.',
      )
    ins = 'Mude o número que entra e veja o que sai.'
  } else if (i === 287) {
    const lado = 4 + n
    q = 'Na posição 4 há 4 fileiras de 4 peças e mais 2 de fora. Quantas peças há na posição 6?'
    correct = 38
    enganos = {
      36: '36 é só o quadrado de 6 por 6. Faltam as 2 de fora.',
      18: '18 são as peças da posição 4. A pergunta é sobre a 6.',
      27: '27 são as peças da posição 5. Ande mais uma.',
    }
    why = 'Na posição 6 há 6 fileiras de 6, que são 36, e mais 2 de fora: 38 peças.'
    H =
      svg(
        lado * 27 + 92,
        lado * 27 + 12,
        rep(lado * lado, (j) =>
          rect(6 + (j % lado) * 27, 6 + Math.floor(j / lado) * 27, 25, 25, blue, 3),
        ) + rep(2, (j) => rect(lado * 27 + 26, 6 + (lado - 1 - j) * 27, 25, 25, gold, 3)),
      ) + cards(rep(3, (j) => tap('Posição ' + (4 + j), 's.n=' + j, n === j)))
    ins = 'Compare as posições 4, 5 e 6. As peças amarelas não mudam.'
  } else if (lab && g === 15) {
    const [comeco, passo, posicao] = {
        284: [20, -3, 6],
        285: [3, 4, 7],
        286: [5, 3, 8],
        288: [2, 2, 6],
      }[i],
      em = (j) => comeco + passo * (j - 1),
      faz = passo > 0 ? 'some ' : 'tire ',
      andou = Math.min(n, posicao - 2)
    correct = em(posicao)
    q =
      'Comece em ' +
      comeco +
      ' e ' +
      faz +
      Math.abs(passo) +
      ' a cada passo. Que número fica na ' +
      posicao +
      'ª posição?'
    enganos = {
      [em(posicao + 1)]:
        em(posicao + 1) +
        ' é o da ' +
        (posicao + 1) +
        'ª posição. A 1ª posição é o próprio começo.',
      [em(posicao - 1)]: em(posicao - 1) + ' é o da ' + (posicao - 1) + 'ª posição. Falta 1 passo.',
      ...(passo > 0
        ? {
            [passo * posicao]:
              passo * posicao +
              ' é ' +
              posicao +
              ' × ' +
              passo +
              '. O começo não é ' +
              passo +
              ', e são ' +
              (posicao - 1) +
              ' passos.',
          }
        : { [comeco - passo * (posicao - 1)]: 'Você somou em cada passo. A regra é tirar.' }),
    }
    if (i === 288)
      enganos = {
        14: enganos[14],
        10: enganos[10],
        8: '8 é 2 mais 6. São 5 passos, e cada um soma 2.',
      }
    why =
      'Da 1ª até a ' +
      posicao +
      'ª são ' +
      (posicao - 1) +
      ' passos: ' +
      range(posicao)
        .map((j) => em(j + 1))
        .join(', ') +
      '.'
    H = mat(
      grid(
        posicao,
        rep(posicao, (j) => '<b>' + (j + 1) + 'ª</b>') +
          rep(posicao, (j) => num(j <= andou ? em(j + 1) : '?', j === posicao - 1)),
        62,
      ) +
        cards(
          tap('Voltar 1 passo', 's.n=' + Math.max(0, andou - 1), false, andou ? '' : 'disabled') +
            tap(
              'Dar 1 passo: ' + faz + Math.abs(passo),
              's.n=' + (andou + 1),
              false,
              andou < posicao - 2 ? '' : 'disabled',
            ),
        ),
    )
    ins = 'Dê um passo por vez. O último número é você quem acha.'
  } else if (i === 290) {
    const extra = trial ? n : preview?.n || 0,
      valores = [8, 12 + extra, 6, 9, 14, 10]
    q = 'Quantos livros a turma A leu nas duas semanas?'
    correct = 20 + extra
    enganos = {
      [12 + extra]: 'Essa é só a 2ª semana da turma A. Falta a 1ª.',
      8: '8 é só a 1ª semana da turma A. Falta a 2ª.',
      15: '15 são os livros da turma B.',
      24: '24 são os livros da turma C.',
    }
    why =
      'A turma A leu 8 na 1ª semana e ' +
      (12 + extra) +
      ' na 2ª: 8 + ' +
      (12 + extra) +
      ' = ' +
      correct +
      ' livros.'
    H =
      svg(
        372,
        196,
        valores
          .map((t, j) => {
            const x = 20 + j * 52 + Math.floor(j / 2) * 18
            return (
              rect(x, 150 - t * 8.5, 42, t * 8.5, j % 2 ? gold : blue) +
              tx(x + 21, 144 - t * 8.5, t, 15) +
              tx(x + 21, 168, (j % 2) + 1 + 'ª', 14)
            )
          })
          .join('') +
          ['A', 'B', 'C'].map((t, j) => tx(66 + j * 122, 190, 'Turma ' + t, 15)).join('') +
          path('M12 150H362'),
      ) +
      cards(
        tap('Tirar 1 livro da 2ª barra', 's.n--', false, n ? '' : 'disabled') +
          tap('Pôr 1 livro na 2ª barra', 's.n++', false, n < 4 ? '' : 'disabled'),
      )
    ins = 'Cada turma tem duas barras, uma por semana. Leia o número em cima delas.'
  } else if (TABELAS[MESMA[i] || i]) {
    const [colunas, linhas] = TABELAS[MESMA[i] || i],
      ultimo = a.at(-1)
    if (i === 289) {
      q = 'A turma A leu 20 livros ao todo. Foram 8 na 1ª semana. Quantos foram na 2ª?'
      correct = 12
      enganos = {
        28: '28 é 20 mais 8. O total já junta as duas semanas.',
        20: '20 é o total das duas semanas. A pergunta quer uma.',
        9: '9 é da turma B. Olhe a linha da turma A.',
      }
      why = 'O total é 20. Tirando os 8 da 1ª semana: 20 − 8 = 12. Conferindo: 8 + 12 = 20.'
    }
    H =
      tabela(
        titulo ||
          { 200: 'Livros lidos', 218: 'Vendas da barraca', 289: 'Livros lidos pelas turmas' }[i],
        colunas,
        linhas,
        [192, 200, 208].includes(i),
      ) +
      (i === 190 && ultimo != null
        ? note(
            'Você tocou em: turma ' +
              'ABCD'[Math.floor(ultimo / 10)] +
              ', ' +
              colunas[(ultimo % 10) + 1].toLowerCase() +
              '.',
          )
        : i === 218
          ? note('Pergunta de exemplo: quantas pipocas a mais no sábado do que na sexta?')
          : '')
    ins =
      {
        190: 'Toque no lugar que a pergunta pede. Conte a linha e depois a coluna.',
        192: 'Toque nos títulos e nos números. O que cada um diz?',
        200: 'Olhe a linha de Dedé. Que conta com 4 e 6 dá o total?',
        208: 'Ache o número que falta pela linha. Depois ache pela coluna.',
        206: 'Olhe a linha das meninas. Ela já tem o total.',
        134: 'Toque no começo e no fim de cada coisa. Qual delas pega as 15h30?',
        216: 'Marque as duas mais novas. Depois some 3 anos para cada uma.',
        215: 'Some cada compra. Qual não passa de 20 reais?',
        218: 'Toque só nos números que a pergunta de exemplo pede.',
        187: 'Ache quanto tempo passa entre a saída e a chegada de cada ônibus.',
      }[i] || 'Toque nos números que a pergunta pede. Deixe os outros de fora.'
  } else if (i === 390 || i === 392) {
    const [caixas, limite, tipo, nome, acao] = {
        390: [2, 4, 'bolinha', 'caixa', 'Pôr na caixa'],
        392: [4, 3, 'meia', 'cor', 'Tirar da cor'],
      }[i],
      u = range(caixas).map((j) => a.filter((t) => t === j).length),
      cheia = u.some((t) => t >= limite)
    H =
      potinhos({ grupos: u, cabe: limite, tipo, nome, vagas: true, numerado: true }) +
      cards(
        u
          .map((t, j) =>
            tap(acao + ' ' + (j + 1), 's.a.push(' + j + ')', false, cheia ? 'disabled' : ''),
          )
          .join('') + tap('Desfazer', 's.a.pop()', false, L ? '' : 'disabled'),
      ) +
      note(
        cheia
          ? 'Já há ' + limite + (i === 390 ? ' em uma caixa.' : ' da mesma cor.')
          : 'Ainda não há ' + limite + (i === 390 ? ' em nenhuma caixa.' : ' da mesma cor.'),
      )
    ins =
      'Pense no maior azar: ' +
      (i === 390 ? 'guarde' : 'tire') +
      ' o máximo que der sem chegar a ' +
      limite +
      (i === 390 ? ' numa caixa.' : ' da mesma cor.') +
      ' E mais uma?'
  } else if (i === 356) {
    const cartoes = [
        ['triângulo', true],
        ['quadrado', a.includes(1)],
        ['círculo', false],
      ],
      listras = (x, dentro) =>
        '<clipPath id="corte' +
        x +
        '">' +
        dentro +
        '</clipPath><g clip-path="url(#corte' +
        x +
        ')">' +
        rep(
          9,
          (j) =>
            '<path d="M' +
            (x - 50) +
            ' ' +
            (18 + j * 11) +
            'h100" stroke="#5b78a8" stroke-width="4"/>',
        ) +
        '</g>'
    H =
      svg(
        390,
        140,
        cartoes
          .map(([t, listrado], j) => {
            const x = 68 + j * 127,
              forma =
                t === 'triângulo'
                  ? path('M' + x + ' 26L' + (x + 38) + ' 98H' + (x - 38) + 'Z', gold)
                  : t === 'quadrado'
                    ? rect(x - 34, 30, 68, 68, mint, 2)
                    : pt(x, 64, 35, red)
            return (
              rect(x - 56, 8, 112, 108, 'white', 10) +
              forma +
              (listrado ? listras(x, forma) : '') +
              tx(x, 134, listrado ? 'com listras' : 'sem listras', 14)
            )
          })
          .join(''),
      ) +
      cards(
        btn(
          a.includes(1) ? 'Tirar as listras do quadrado' : 'Pôr listras no quadrado',
          'toggle(1)',
          a.includes(1),
        ),
      )
    ins = 'A regra fala só dos triângulos. Mude o quadrado e veja se a regra continua valendo.'
  } else if (i === 357 || i === 360) {
    const [linhas, colunas] =
      i === 357
        ? [
            ['Debinha', 'Dedé', 'Júlio'],
            ['Gato', 'Peixe', 'Cão'],
          ]
        : [
            ['Dedé', 'Debinha', 'Júlio'],
            ['Uva', 'Manga', 'Limão'],
          ]
    H = mat(
      grid(
        4,
        '<b></b>' +
          colunas.map((t) => '<b>' + t + '</b>').join('') +
          linhas
            .map(
              (t, y) =>
                '<b>' +
                t +
                '</b>' +
                colunas
                  .map((c, x) => {
                    const j = y * 3 + x,
                      como = s.v[j] || 0
                    return tap(
                      ['·', '×', '✓'][como],
                      's.v[' + j + ']=' + ((como + 1) % 3),
                      como === 2,
                      'aria-label="' +
                        t +
                        ' com ' +
                        c +
                        ': ' +
                        ['sem marca', 'não', 'sim'][como] +
                        '"',
                    )
                  })
                  .join(''),
            )
            .join(''),
        96,
      ) + note('Um toque põe ×, que é não. Dois toques põem ✓, que é sim.'),
    )
    ins = 'Leia uma pista por vez e marque no quadro. Cada linha e cada coluna têm um só ✓.'
  } else if (i === 358) {
    const nomes = ['Debinha', 'Helena', 'Júlio', 'Dedé']
    H = mat(
      cap('Ordem de chegada') +
        cards(rep(4, (j) => num(j + 1 + 'º ' + (nomes[a[j]] ?? '?'), a[j] != null))) +
        cards(nomes.map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j))).join('')),
    )
    ins = 'Toque nos nomes na ordem de chegada. Depois confira cada pista.'
  } else if (i === 359) {
    const onde = k - 1,
      frases = [
        ['Azul', 'A bola está aqui.', onde === 0, blue],
        ['Verde', 'A bola não está aqui.', onde !== 1, mint],
        ['Rosa', 'A bola não está na azul.', onde !== 0, '#ff9ecb'],
      ]
    H =
      svg(
        420,
        96,
        frases
          .map(
            ([t, , , cor], j) =>
              rect(30 + j * 130, 30, 100, 58, cor, 6) +
              tx(80 + j * 130, 66, t, 17) +
              (onde === j ? pt(80 + j * 130, 18, 14, gold) : ''),
          )
          .join(''),
      ) +
      cards(
        frases
          .map(([t], j) => tap('Pôr na ' + t.toLowerCase(), 's.k=' + (j + 1), onde === j))
          .join(''),
      ) +
      mat(
        frases
          .map(([t, frase, vale]) =>
            note(
              t + ': "' + frase + '" ' + (k ? (vale ? '✓ É verdade.' : '× Não é verdade.') : ''),
            ),
          )
          .join(''),
      )
    ins = 'Ponha a bola numa caixa e leia as três frases. Só uma pode ser verdade.'
  } else if (g === 18) {
    const [x, y, nomeA, nomeB] = {
      345: [9, 12, 'Bola', 'Xadrez'],
      347: [11, 10, 'Manga', 'Uva'],
      348: [12, 11, 'Nadam', 'Correm'],
    }[i]
    H =
      svg(
        360,
        196,
        pt(126, 104, 82, '#8dc1ff') +
          '<g opacity=".65">' +
          pt(234, 104, 82, mint) +
          '</g>' +
          tx(96, 17, nomeA + ': ' + x, 16) +
          tx(264, 17, nomeB + ': ' + y, 16) +
          tx(88, 100, 'só ' + nomeA.toLowerCase(), 13) +
          tx(88, 124, n ? x + ' − ' + n : x, 21) +
          tx(272, 100, 'só ' + nomeB.toLowerCase(), 13) +
          tx(272, 124, n ? y + ' − ' + n : y, 21) +
          tx(180, 88, 'os dois', 13) +
          tx(180, 116, n || (cardMode ? '?' : 0), 25),
      ) +
      cards(
        tap('Tirar 1 do meio', 's.n--', false, n ? '' : 'disabled') +
          tap('Pôr 1 no meio', 's.n++', false, n < y ? '' : 'disabled'),
      ) +
      (i === 348 ? note('No desenho há ' + (x + y - n) + ' crianças. A turma tem 20.') : '')
    ins =
      i === 348
        ? 'Quem faz os dois vai para o meio e conta uma vez só. Pare quando houver 20.'
        : 'Ponha 3 no meio: são as crianças que contam nos dois grupos.'
  } else if (g === 19) {
    const [x, y] = { 365: [4002, 1766], 366: [4003, 1736] }[i],
      [nomeX, nomeY] = {
        365: ['O número inteiro', 'O que foi tirado'],
        366: ['Cabem no álbum', 'Já coladas'],
      }[i]
    H = mat(
      barra(nomeX + ': ' + milhar(x), x, [[x, '', '#a6ceff']]) +
        barra('', x, [
          [y, milhar(y), mint],
          [Math.min(n, x - y), '', gold],
        ]) +
        note(nomeY + ': ' + milhar(y) + '. Em amarelo, o que você juntou.') +
        cap(milhar(y) + ' + ' + milhar(n) + ' = ' + milhar(y + n)) +
        cards(
          [1000, 100, 10, 1]
            .map((t) => tap('+' + milhar(t), 's.n+=' + t, false, n + t > 3999 ? 'disabled' : ''))
            .join(''),
        ) +
        cards(
          [1000, 100, 10, 1]
            .map((t) => tap('−' + milhar(t), 's.n-=' + t, false, n < t ? 'disabled' : ''))
            .join(''),
        ),
    )
    ins =
      'Junte ao ' + milhar(y) + ' até chegar a ' + milhar(x) + '. O que você juntou é a diferença.'
  } else if (i === 276) {
    // Laboratório: a criança muda a saída e a chegada e leva o relógio de uma à outra.
    const de = 465 + m * 5,
      ate = 550 + k * 5,
      andou = b.reduce((x, y) => x + y, 0),
      hora = (t) => Math.floor(t / 60) + 'h' + (t % 60 ? String(t % 60).padStart(2, '0') : ''),
      seco = (t) => Math.floor(t / 60) * 100 + (t % 60)
    q = 'Saída às ' + hora(de) + '. Chegada às ' + hora(ate) + '. Quantos minutos se passaram?'
    correct = ate - de
    enganos = {
      [seco(ate) - seco(de)]:
        seco(ate) - seco(de) + ' vem de fazer conta comum. Uma hora tem 60 minutos, não 100.',
      [ate - 480]: ate - 480 + ' é só depois das 8h. Faltam os minutos antes das 8h.',
      [correct + 60]: 'Passou 1 hora. Pare na hora cheia e conte de novo.',
      [correct - 10]: 'Faltam 10 minutos. Conte os dois pedaços de novo.',
    }
    why =
      'Até as 8h são ' +
      (480 - de) +
      ' minutos. Das 8h até ' +
      hora(ate) +
      ' são ' +
      (ate - 480) +
      '. Ao todo, ' +
      correct +
      ' minutos.'
    H =
      cards(
        tap('Saída: ' + hora(de), 's.m=(s.m+1)%4;s.b=[]') +
          tap('Chegada: ' + hora(ate), 's.k=(s.k+1)%5;s.b=[]'),
      ) +
      clockAt(de + andou) +
      cap(hora(de + andou)) +
      cards(
        [5, 15, 60]
          .map((t) =>
            tap(
              '+' + t + ' min',
              's.b.push(' + t + ')',
              false,
              de + andou + t > ate ? 'disabled' : '',
            ),
          )
          .join('') + tap('Desfazer', 's.b.pop()', false, b.length ? '' : 'disabled'),
      ) +
      note(b.length ? conta(b) : 'Leve o relógio da saída até a chegada.')
    ins = 'Leve o relógio da saída até a chegada. Some os saltos. Toque nos horários para mudá-los.'
  } else if (RELOGIOS[i]) {
    const [comeco, saltos] = RELOGIOS[i],
      andou = b.reduce((x, y) => x + y, 0),
      volta = i === 383,
      hora = (t) => Math.floor(t / 60) + 'h' + (t % 60 ? String(t % 60).padStart(2, '0') : ''),
      escondida = HORA_ESCONDIDA.includes(i)
    H =
      clockAt(comeco + andou) +
      (cardMode
        ? cap((volta ? 'Acabou às ' : 'Começou às ') + hora(comeco))
        : cards(
            num(hora(comeco)) +
              (volta ? '←' : '→') +
              num(escondida ? '?' : hora(comeco + andou), true),
          )) +
      cards(
        saltos
          .map((t) =>
            tap(
              i === 226
                ? 'Dar meia-volta no ponteiro grande'
                : (t > 0 ? '+' : '−') + Math.abs(t) + ' min',
              's.b.push(' + t + ')',
              false,
              Math.abs(andou + t) > (i === 226 ? 30 : 180) ? 'disabled' : '',
            ),
          )
          .join('') + tap('Desfazer', 's.b.pop()', false, b.length ? '' : 'disabled'),
      ) +
      note(
        b.length && i !== 226
          ? conta(b.map(Math.abs))
          : {
              311: 'No meio há 20 minutos de lanche.',
              312: 'O futebol dura 80 minutos.',
              261: 'Debinha: 1 hora e 20 minutos. Dedé: às 10h05.',
            }[i] || 'Cada salto aparece aqui.',
      )
    ins =
      {
        222: 'Avance 1 hora e 45 minutos. Leia a hora no relógio.',
        224: 'Avance meia hora. Leia a hora no relógio.',
        225: 'Avance 50 minutos. Leia a hora no relógio.',
        226: 'Mova o ponteiro grande e veja o que o pequeno faz.',
        228: 'Avance 25 minutos. Leia a hora no relógio.',
        270: 'Avance 85 minutos. São 60 e mais 25.',
        261: 'Avance até a chegada de Debinha. Compare com a de Dedé, às 10h05.',
        311: 'Avance até as 10h10 e some os saltos. Depois tire o lanche.',
        312: 'Avance até as 10h10 e some os saltos. Depois compare com o futebol.',
        381: 'Avance 70 minutos. Pare na hora cheia no caminho.',
        382: 'Avance 1 hora e 15 minutos. Leia a hora no relógio.',
        383: 'O relógio começa no fim do filme. Volte 80 minutos.',
        384: 'Avance os 85 minutos e mais os 10 da parada.',
      }[i] || 'Avance até a hora do fim. Pare na hora cheia e some os saltos.'
  } else if (i === 227) {
    const tempos = [
      ['1º tempo', 45, mint],
      ['Intervalo', 15, gold],
      ['2º tempo', 45, '#a6ceff'],
    ]
    H = mat(
      barra(
        'O jogo inteiro',
        105,
        tempos.map(([, t, cor], j) => [t, a.includes(j) ? t : '', a.includes(j) ? cor : '#edf2f9']),
      ) +
        cards(tempos.map(([t], j) => btn(t, 'toggle(' + j + ')', a.includes(j))).join('')) +
        note(conta([...a].sort().map((j) => tempos[j][1]))),
    )
    ins = 'Toque nas três partes do jogo e some os minutos.'
  } else if (i === 258) {
    H =
      clockAt(360 + 20 * n) +
      cards(
        rep(n + 1, (j) => num(Math.floor((360 + 20 * j) / 60) + 'h' + (j % 3 ? 20 * (j % 3) : ''))),
      ) +
      cards(
        tap('Próximo ônibus', 's.n++', false, n < 6 ? '' : 'disabled') +
          tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
      )
    ins = 'Veja os ônibus até as 8h. Depois conte todos, também o das 6h.'
  } else if (i === 235) {
    H =
      potinhos({
        grupos: range(3).map((j) => (j < n ? 7 : 0)),
        cabe: 7,
        tipo: 'figurinha',
        nome: 'semana',
        vagas: true,
        fora: m,
      }) +
      cards(
        tap('Pôr 1 semana', 's.n++', false, n < 3 ? '' : 'disabled') +
          tap('Pôr 1 dia', 's.m++', false, m < 4 ? '' : 'disabled') +
          tap('Recomeçar', 's.n=0;s.m=0', false, n || m ? '' : 'disabled'),
      )
    ins = 'Cada figurinha é um dia. Ponha 3 semanas e mais 4 dias. Conte tudo.'
  } else if (i === 135) {
    H = mat(
      cap('O desenho, das 15h10 às 16h') +
        grid(
          6,
          rep(6, (j) => '<b>' + '15h' + (j ? j + '0' : '') + '</b>') +
            rep(6, (j) =>
              j
                ? btn(
                    '10',
                    'toggle(' + j + ')',
                    a.includes(j),
                    'aria-label="10 minutos a partir das 15h' + j + '0"',
                  )
                : '<b style="opacity:.4">10</b>',
            ),
          72,
        ) +
        note(L ? conta(Array(L).fill(10)) : 'Cada pedaço vale 10 minutos. O último acaba às 16h.'),
    )
    ins = 'Marque os pedaços de 10 minutos desde as 15h10 até as 16h. Some todos.'
  } else if (i === 136) {
    const unidades = [
      ['Metros', '1 metro é um passo bem grande de adulto.'],
      ['Centímetros', '1 centímetro é a largura de um dedo.'],
      ['Quilômetros', '1 quilômetro é o caminho de uns 15 minutos a pé.'],
    ]
    H =
      svg(
        360,
        150,
        rect(40, 40, 280, 18, '#d9a066', 3) +
          path('M62 58V138M298 58V138') +
          path('M40 22H320M40 14V30M320 14V30') +
          tx(180, 16, '120', 19),
      ) +
      cards(unidades.map(([t], j) => tap(t, 's.k=' + (j + 1), k === j + 1)).join('')) +
      note(k ? unidades[k - 1][1] : 'Toque numa unidade para ver o tamanho dela.')
    ins = 'Imagine 120 de cada unidade. Qual dá o tamanho de uma mesa?'
  } else if (g === 21) {
    const [comeco, vazios = 0, total = 31, marcos = []] = {
      229: [5, 0, 31, [19]],
      230: [3, 0, 31, [17]],
      231: [0, 0, 42],
      232: [15, 4],
      233: [0, 1],
      234: [12, 0, 31, [15]],
      236: [0, 0, 30],
      170: [2],
      173: [6],
      266: [0, 0, 30],
      273: [1 + ((23 + n) % 31), 3, 39],
    }[i]
    if (i === 273) {
      const de = 1 + ((23 + n) % 31)
      correct = ((de + 5) % 31) + 1
      q = 'Hoje é ' + de + ' de outubro. Que dia do mês será daqui a 6 dias?'
      enganos = {
        [correct - 1 || 31]: 'Você contou o dia de hoje como o primeiro. Comece no dia seguinte.',
        [(correct % 31) + 1]: 'Passou um dia. São 6 dias depois de hoje.',
        [de + 6 > 31 ? de + 6 : de - 6 > 0 ? de - 6 : de + 16]:
          de + 6 > 31
            ? 'Outubro acaba no dia 31. Depois dele vem o dia 1 de novembro.'
            : 'Daqui a 6 dias o número aumenta 6. Conte para a frente.',
      }
      why =
        'Contando 6 dias depois do dia ' +
        de +
        ', você chega ao dia ' +
        correct +
        (de > 25 ? ' de novembro.' : ' de outubro.')
    }
    H = mat(
      grid(
        7,
        ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((t) => '<b>' + t + '</b>').join('') +
          '<b></b>'.repeat(vazios) +
          rep(total, (j) => {
            const outro = j >= 31 && total > 31,
              estilo =
                j + 1 === comeco
                  ? 'outline:3px solid #ffb900'
                  : marcos.includes(j + 1)
                    ? 'outline:3px solid #ff8469'
                    : outro
                      ? 'border:2px dashed #087267'
                      : ''
            return btn(
              outro ? j - 30 : j + 1,
              'toggle(' + j + ')',
              a.includes(j),
              'aria-label="Dia ' +
                (outro ? j - 30 + ' do mês seguinte' : j + 1) +
                '"' +
                (estilo ? ' style="' + estilo + '"' : ''),
            )
          }),
        51,
      ) +
        (i === 273
          ? cards(tap('Mudar o dia de hoje', 's.n=(s.n+3)%31;s.a=[]')) +
            note('Os dias tracejados são de novembro.')
          : i === 231
            ? note('Os dias tracejados são do mês seguinte.')
            : ''),
    )
    ins = {
      229: 'Hoje está em amarelo, e a festa, em vermelho. Marque cada dia que falta, também o da festa.',
      230: 'O dia 3 está em amarelo. Desça na mesma coluna até o dia 17.',
      231: 'Cada linha é uma semana. Marque as segundas e as quartas das 6 semanas.',
      232: 'Hoje é a sexta em amarelo. Volte 9 dias, marcando um por um.',
      233: 'Marque as terças-feiras. Qual é a última?',
      234: 'Marque todos os dias em que Debinha ficou doente, do 12 ao 15.',
      236: 'Marque uma semana inteira por vez. Quantos dias ficam de fora?',
      170: 'Hoje é a terça em amarelo. Ande 10 dias para a frente.',
      173: 'Hoje é o sábado em amarelo. Ande 21 dias para a frente.',
      266: 'Marque todas as segundas-feiras do mês e conte.',
      273: 'Hoje está em amarelo. Comece no dia seguinte e marque 6 dias.',
    }[i]
  } else if (i === 275) {
    const esq = 3 + m,
      dir = 11 + n
    q =
      'A fita vai da marca ' + esq + ' à marca ' + dir + ' da régua. Quantos centímetros ela mede?'
    correct = dir - esq
    enganos = {
      [dir]: dir + ' é a marca do fim. A fita não começa no zero.',
      [correct + 1]:
        'Você contou os números de ' + esq + ' a ' + dir + '. Conte os espaços entre eles.',
      [dir + esq]: dir + esq + ' soma as duas marcas. Conte só os espaços entre elas.',
      [correct + 2]: 'São menos espaços. Conte de novo da ponta azul à vermelha.',
    }
    why =
      'Da marca ' +
      esq +
      ' à marca ' +
      dir +
      ' há ' +
      correct +
      ' espaços de 1 centímetro: ' +
      dir +
      ' − ' +
      esq +
      ' = ' +
      correct +
      '.'
    H =
      svg(
        350,
        108,
        rect(12, 35, 326, 60, '#ffdc85') +
          rep(13, (j) => path('M' + (25 + j * 25) + ' 35v23') + tx(25 + j * 25, 81, j, 15)) +
          rect(25 + 25 * esq, 9, 25 * correct, 18, mint) +
          pt(25 + 25 * esq, 18, 7, blue) +
          pt(25 + 25 * dir, 18, 7, red),
      ) +
      cards(
        tap('← Ponta azul', 's.m--', false, esq ? '' : 'disabled') +
          tap('Ponta azul →', 's.m++', false, esq + 1 < dir ? '' : 'disabled') +
          tap('← Ponta vermelha', 's.n--', false, esq + 1 < dir ? '' : 'disabled') +
          tap('Ponta vermelha →', 's.n++', false, dir < 12 ? '' : 'disabled'),
      )
    ins = 'Conte os espaços entre as duas pontas. Mova as pontas e conte de novo.'
  } else if (i === 244 || i === 264) {
    const coisas = [
        ['Uma borracha', 1],
        ['Uma sala', 2],
        ['Uma estrada', 3],
      ],
      nomes = ['', 'centímetros', 'metros', 'quilômetros'],
      frase = (nome, u) =>
        ({
          'Uma borracha': [
            '',
            'uns 4 centímetros',
            '0,04 metro: pouco demais',
            '0,00004 quilômetro: pouco demais',
          ],
          'Uma sala': [
            '',
            '800 centímetros: muito',
            'uns 8 metros',
            '0,008 quilômetro: pouco demais',
          ],
          'Uma estrada': [
            '',
            '5.000.000 centímetros: muito',
            '50.000 metros: muito',
            'uns 50 quilômetros',
          ],
        })[nome][u]
    H = mat(
      coisas
        .map(
          ([t], j) =>
            cards(
              num(t) +
                tap(
                  s.v[j] ? nomes[s.v[j]] : 'escolher a unidade',
                  's.v[' + j + ']=((s.v[' + j + ']||0)%3)+1',
                  s.v[j] > 0,
                ),
            ) + (s.v[j] ? note(frase(t, s.v[j])) : ''),
        )
        .join(''),
    )
    ins = 'Toque para mudar a unidade de cada coisa. Qual dá um número fácil de ler?'
  } else if (i === 238) {
    const coisas = [
      ['Lápis', '15 cm', 15],
      ['Barbante', 'meio metro', 50],
      ['Clipe', '3 cm', 3],
    ]
    H = mat(
      coisas
        .map(
          ([nome, medida, t], j) =>
            btn(nome + ': ' + medida, 'toggle(' + j + ')', a.includes(j)) +
            tape([[a.includes(j) ? t : 0, j ? gold : mint, '']], 50),
        )
        .join('') + note('1 metro são 100 cm. Meio metro é a metade.'),
    )
    ins = 'Toque em cada uma para esticar a barra. Compare onde elas terminam.'
  } else if (i === 325 || i === 327 || i === 328) {
    const [vale, limite] = { 325: [20, 3], 327: [40, 5], 328: [50, 5] }[i]
    H =
      svg(
        390,
        122,
        rect(12, 58, 366, 52, '#ffdc85') +
          rep(6, (j) => path('M' + (25 + j * 68) + ' 58v20') + tx(25 + j * 68, 100, j, 16)) +
          rep(
            n,
            (j) =>
              rect(25 + j * 68, 18, 68, 32, i === 328 && j > 1 ? gold : mint, 3) +
              tx(59 + j * 68, 40, vale + ' m', 16),
          ),
      ) +
      cards(
        tap('Medir mais 1 cm', 's.n++', false, n < limite ? '' : 'disabled') +
          tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
      ) +
      note(n ? conta(Array(n).fill(vale)) : 'Cada 1 cm do mapa vale ' + vale + ' metros.')
    ins =
      i === 327
        ? 'Meça 1 cm por vez e some os metros. Pare quando der 120.'
        : i === 328
          ? 'Meça os 2 cm e depois os 3 cm. Some os metros.'
          : 'Meça a rua no mapa, 1 cm por vez. Some os metros.'
  } else if ([237, 239, 240, 241, 242, 243, 263, 268, 271].includes(i)) {
    // Fitas, tábuas e cordas: a barra inteira e os pedaços que a criança põe ou corta.
    const FITA = {
      237: ['A fita de 2 metros', 200, 10, 'Cortar 10 cm', 6, 'cm', true],
      239: ['As tábuas em fila', 120, 40, 'Pôr 1 tábua', 3, 'cm'],
      240: ['A corda de 6 metros', 600, 150, 'Cortar 1 metro e meio', 4, 'cm', true],
      242: ['O lápis de 12 cm', 12, 4, 'Pôr 1 borracha', 3, 'cm'],
      263: ['A fita de 3 metros', 300, 50, 'Cortar 50 cm', 6, 'cm', true],
      268: ['A fita de 2 metros', 200, 35, 'Cortar 35 cm', 1, 'cm', true],
      243: ['O caminho de 1 quilômetro', 1000, 100, 'Andar 100 metros', 4, 'm', true],
    }[i]
    if (FITA) {
      const [nome, total, parte, acao, maximo, unidade, resto] = FITA
      H = mat(
        barra(nome, total, [
          ...range(n).map((j) => [
            parte,
            total / parte > 12 ? '' : parte,
            resto ? (j % 2 ? '#ffd0c8' : '#ffb9ae') : j % 2 ? gold : mint,
          ]),
          ...(resto && n * parte < total
            ? [[total - n * parte, n === maximo ? '?' : '', mint]]
            : []),
        ]) +
          cards(
            tap(acao, 's.n++', false, n < maximo ? '' : 'disabled') +
              tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
          ) +
          note(
            unidade === 'm'
              ? '1 quilômetro são 1.000 metros.'
              : i === 242
                ? 'Cada borracha mede 4 cm.'
                : i === 239
                  ? 'Cada tábua mede 40 cm.'
                  : '1 metro são 100 cm.' + (i === 237 ? ' Cada corte tira 10 cm.' : ''),
          ),
      )
      ins =
        {
          237: 'Corte até tirar 60 cm. A parte verde é o que sobrou.',
          243: 'Ande os 400 metros de Dedé. A parte verde é o que falta.',
          268: 'Corte o pedaço de 35 cm. Quanto mede a parte verde?',
          240: 'Corte a corda até acabar a parte verde. Depois conte os pedaços.',
          263: 'Corte a fita até acabar a parte verde. Depois conte os pedaços.',
          239: 'Ponha as três tábuas em fila e some as medidas.',
        }[i] || 'Encha a barra inteira, sem deixar espaço. Depois conte os pedaços.'
    } else {
      const [nome, total, partes] =
        i === 241
          ? ['1 metro, que são 100 cm', 100, [25, 35]]
          : ['2 metros, que são 200 cm', 200, [125, 75]]
      H = mat(
        barra(
          nome,
          total,
          partes.map((t, j) => [a.includes(j) ? t : 0, a.includes(j) ? t : '']),
        ) +
          cards(
            partes
              .map((t, j) =>
                btn(
                  (i === 241 ? 'Andar ' : 'Pôr ') + t + ' cm',
                  'toggle(' + j + ')',
                  a.includes(j),
                ),
              )
              .join(''),
          ) +
          note(L ? conta(a.map((j) => partes[j])) : '1 metro são 100 cm.'),
      )
      ins =
        i === 241
          ? 'Ande os dois pedaços. O branco da barra é o que falta.'
          : 'Ponha um caminho depois do outro e some.'
    }
  } else if (MEDIDAS[i]) {
    const [nome, total, jaTem, porcoes, unidade] = MEDIDAS[i],
      posto = b.reduce((x, y) => x + y, 0),
      agora = jaTem + posto,
      passou = agora > total,
      cheio = agora >= total
    if (lab) {
      q = 'Encha 4 copos de 250 mL. Quantos litros há ao todo?'
      correct = 1
      enganos = {
        4: '4 é o número de copos. Some os mililitros.',
        2: '2 litros são 2.000 mililitros. Some os quatro copos.',
        0.25: 'Um copo só tem 250 mL. São quatro copos.',
      }
      why = '250 + 250 + 250 + 250 = 1.000 mililitros. Isso é 1 litro.'
    }
    window.porcao = (t) => {
      if (i === 379 && agora + t > total) {
        pose(1)
        return msg('Este pacote inteiro não cabe mais.')
      }
      s.b.push(t)
      change()
    }
    H = mat(
      barra(nome, Math.max(total, agora), [
        ...(jaTem ? [[jaTem, milhar(jaTem), '#a6ceff']] : []),
        ...b.map((t, j) => [t, t / total > 0.09 ? milhar(t) : '', j % 2 ? gold : '#7ed6fa']),
      ]) +
        cards(
          porcoes
            .map(([t, rotulo]) =>
              btn(
                (unidade === 'L' ? 'Esperar ' : i === 257 ? 'Separar ' : 'Pôr ') + rotulo,
                'porcao(' + t + ')',
                false,
                i === 380 ? (posto ? 'disabled' : '') : cheio ? 'disabled' : '',
              ),
            )
            .join('') + tap('Desfazer', 's.b.pop()', false, b.length ? '' : 'disabled'),
        ) +
        note(
          passou
            ? 'Passou do limite: ' +
                milhar(jaTem) +
                ' + ' +
                milhar(posto) +
                ' é mais que ' +
                milhar(total) +
                '.'
            : unidade === 'L'
              ? 'Entram 30 litros em cada minuto.'
              : i === 249
                ? 'A caixa vazia pesa 300 g. Cada lata pesa 200 g.'
                : (unidade === 'g' ? '1 quilo são 1.000 g.' : '1 litro são 1.000 mL.') +
                  (porcoes[0][1].startsWith('1 ')
                    ? ' ' +
                      porcoes[0][1].replace('1 ', 'Cada ') +
                      ': ' +
                      milhar(porcoes[0][0]) +
                      ' ' +
                      unidade +
                      '.'
                    : ''),
        ),
    )
    ins =
      {
        249: 'Ponha as 4 latas na caixa. Some tudo, também a caixa vazia.',
        257: 'Tire a farinha de uma receita por vez, até usar o pacote todo. Conte.',
        259: 'Espere até chegar a 600 litros. Conte os minutos que passaram.',
        253: 'Despeje canecas até encher o balde. Conte quantas foram.',
        274: 'Ponha 4 copos na vasilha. Some os mililitros e passe para litros.',
        377: 'Ponha pesinhos de 50 g até a caixa chegar ao limite. Some os que você pôs.',
        379: 'Ponha um pacote inteiro por vez. Pare quando não couber mais.',
        380: 'Ponha o livro na caixa. Quanto passou dos 5 quilos?',
      }[i] || 'Ponha um copo por vez até encher a jarra. Depois conte os copos.'
  } else if (i === 251) {
    H =
      potinhos({
        grupos: Array(3).fill(n),
        cabe: 10,
        tipo: 'cubo',
        nome: 'copo',
        fora: 30 - 3 * n,
      }) +
      cards(
        tap('Pôr 1 cubo em cada copo', 's.n++', false, n < 10 ? '' : 'disabled') +
          tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
      ) +
      note('Cada cubo são 50 mL. Ao todo, 1 litro e meio são 1.500 mL.')
    ins = 'Reparta a água por igual, sem sobrar nenhum cubo. Depois some um copo.'
  } else if (i === 254) {
    const vasilhas = [
      ['Copo', '300 mL', 300],
      ['Garrafa', 'meio litro', 500],
      ['Xícara', '200 mL', 200],
    ]
    H = mat(
      vasilhas
        .map(
          ([nome, medida, t], j) =>
            btn(nome + ': ' + medida, 'toggle(' + j + ')', a.includes(j)) +
            tape([[a.includes(j) ? t : 0, '#7ed6fa', '']], 500),
        )
        .join('') + note('1 litro são 1.000 mL. Meio litro é a metade.'),
    )
    ins = 'Toque em cada uma para encher. Qual barra vai mais longe?'
  } else if (i === 272) {
    H = mat(
      barra('A garrafa de 1 litro', 1000, [
        ...range(n).map(() => [150, '150', gold]),
        [1000 - 150 * n, n === 3 ? '?' : '', '#7ed6fa'],
      ]) +
        cards(
          tap('Servir 1 copo', 's.n++', false, n < 3 ? '' : 'disabled') +
            tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
        ) +
        note('Cada copo leva 150 mL. 1 litro são 1.000 mL.'),
    )
    ins = 'Sirva os 3 copos. A parte azul é o que ficou na garrafa.'
  } else if (i === 247 || i === 256) {
    const dois = i === 256
    H =
      balanca(
        [
          dois
            ? 'saco:' + (a.includes(0) ? '1.000 g' : '1 kg')
            : 'saco:' + (a.includes(0) ? '1.000 g' : '1 kg'),
        ],
        dois ? ['peso:' + (a.includes(1) ? '1.000 g' : '1 kg')] : ['saco:500 g'],
        dois ? 0 : -1,
      ) +
      cards(
        dois
          ? btn('Algodão: trocar 1 kg por gramas', 'toggle(0)', a.includes(0)) +
              btn('Pregos: trocar 1 kg por gramas', 'toggle(1)', a.includes(1))
          : btn('Trocar 1 kg de arroz por gramas', 'toggle(0)', a.includes(0)),
      ) +
      note(
        dois
          ? 'À esquerda, o algodão. À direita, os pregos.'
          : 'À esquerda, o arroz. À direita, o feijão.',
      )
    ins = dois
      ? 'Troque os quilos por gramas e compare os dois lados.'
      : 'Passe tudo para gramas. Depois some os dois pacotes.'
  } else if (i === 250) {
    H =
      balanca(['saco:1 kg'], n ? ['peso:1 kg'] : [], n ? 0 : -1) +
      cards(
        tap('Pôr os pregos', 's.n=1', false, n ? 'disabled' : '') +
          tap('Tirar os pregos', 's.n=0', false, n ? '' : 'disabled'),
      ) +
      note(n ? 'À esquerda, o algodão. À direita, os pregos.' : 'O algodão já está na balança.')
    ins = 'Ponha os pregos no outro prato. O que a balança mostra?'
  } else if (i === 252) {
    H =
      balanca(
        ['melancia'],
        ['peso:2 kg', 'peso:2 kg', 'peso:500 g'].filter((_, j) => !a.includes(j)),
        -L,
      ) +
      cards(
        ['2 kg', '2 kg', '500 g']
          .map((t, j) =>
            btn(
              (a.includes(j) ? 'Pôr de volta ' : 'Tirar ') + t,
              'toggle(' + j + ')',
              a.includes(j),
            ),
          )
          .join(''),
      )
    ins = 'A melancia pesa o mesmo que os três pesos juntos. Some os três.'
  } else if (i === 260) {
    H =
      balanca(['cachorro'], Array(n).fill('gato'), n * 4 - 12) +
      cards(
        tap('Pôr 1 gato', 's.n++', false, n < 5 ? '' : 'disabled') +
          tap('Tirar 1 gato', 's.n--', false, n ? '' : 'disabled'),
      ) +
      note('O cachorro pesa 12 quilos. Cada gato pesa 4.')
    ins = 'Ponha gatos iguais até a balança ficar reta. Quantos foram?'
  } else if (i === 262) {
    const pesos = [
      ['pacote de 1 quilo', 'saco:1 kg', 1],
      ['copo de água de 200 g', 'pote:200 g', 1],
      ['3 moedas', 'moeda', -1],
    ]
    H =
      balanca(
        ['maca'],
        k ? (k === 3 ? ['moeda', 'moeda', 'moeda'] : [pesos[k - 1][1]]) : [],
        k ? pesos[k - 1][2] : -1,
      ) +
      cards(pesos.map(([t], j) => tap('Comparar com ' + t, 's.k=' + (j + 1), k === j + 1)).join(''))
    ins = 'Compare a maçã com cada coisa. O lado mais pesado desce.'
  } else if (g === 24) {
    // As duas mudanças do jogo 25. A segunda é feita sobre o que ficou depois da primeira.
    const azul = '#a6ceff',
      usado = '#edf2f9'
    if (i === 322) {
      const desconto = n > 0
      H = mat(
        barra(
          'O preço: 80 reais',
          4,
          range(4).map((j) => [
            1,
            desconto ? (j ? '' : 'desconto') : '',
            desconto && !j ? gold : mint,
          ]),
        ) +
          cards(
            tap('Separar um quarto', 's.n=1', false, n ? 'disabled' : '') +
              tap('Juntar de novo', 's.n=0', false, n ? '' : 'disabled'),
          ) +
          note('A barra tem 4 partes iguais. 25% é uma delas.'),
      )
      ins = 'A parte amarela é o desconto. Você paga as partes verdes.'
    } else if (i === 320) {
      H = mat(
        barra('No fim: 10 peças', 3, [
          [1, '', azul],
          [1, '', azul],
          ...(n ? [[1, 'usada', usado]] : []),
        ]) +
          (n > 0
            ? barra('Antes do um terço', 6, [
                [1, '', azul],
                [1, '', azul],
                [1, '', azul],
                ...(n > 1 ? [[3, 'metade usada', usado]] : []),
              ])
            : '') +
          cards(
            tap(
              n ? 'Pôr de volta a metade' : 'Pôr de volta o um terço',
              's.n++',
              false,
              n < 2 ? '' : 'disabled',
            ) + tap('Desfazer', 's.n--', false, n ? '' : 'disabled'),
          ) +
          note('As partes azuis são iguais. As duas do fim somam 10.'),
      )
      ins = 'Comece pelo fim e ponha as partes de volta. Quanto vale cada parte azul?'
    } else {
      const [total, partes, usa, texto1, partes2, texto2, sobe] = {
          317: [12, 2, 1, 'Usar metade', 3, 'Usar um terço do que sobrou'],
          318: [18, 2, 1, 'Usar metade', 3, 'Usar um terço do que sobrou'],
          323: [200, 5, 0, 'Subir 20%', 4, 'Cair 25% do preço novo', true],
        }[i],
        nome = sobe ? 'O preço: ' + total + ' reais' : 'A coleção: ' + total + ' peças',
        escala = sobe ? partes + 1 : partes,
        depois = sobe ? partes + 1 : partes - usa
      H = mat(
        barra(nome, escala, [
          ...range(partes).map((j) => [
            1,
            n && !sobe && j < usa ? 'usada' : '',
            n && !sobe && j < usa ? usado : j % 2 ? gold : mint,
          ]),
          ...(sobe && n ? [[1, 'subiu', '#ffb9ae']] : []),
        ]) +
          (n
            ? barra(sobe ? 'O preço novo' : 'O que sobrou', escala, [
                ...range(partes2).map((j) => [
                  depois / partes2,
                  m && !j ? (sobe ? 'caiu' : 'usada') : '',
                  m && !j ? usado : azul,
                ]),
              ])
            : '') +
          cards(
            tap(texto1, 's.n=1', false, n ? 'disabled' : '') +
              tap(texto2, 's.m=1', false, n && !m ? '' : 'disabled') +
              tap('Desfazer', 's.m?s.m=0:s.n=0', false, n ? '' : 'disabled'),
          ),
      )
      ins =
        i === 318
          ? 'Faça as duas mudanças. Conte as peças usadas nas duas vezes.'
          : sobe
            ? 'Faça as duas mudanças na ordem. A segunda usa o preço novo.'
            : 'Faça as duas mudanças na ordem. A segunda usa só o que sobrou.'
    }
  }
  pose(0)
  stats()
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : 'Conferir'
  bulb.disabled = false
  board.inert = false
  answer.inert = false
  target = null
  options = []
  if (!trial && !sortMode && i !== 395 && !(game === 19 && MONTA.includes(i) && !cardMode)) {
    if (kind === 'numeric') options = v
    else if (opts.length) {
      options = opts
      target = correct
    } else if (enganos) {
      options = Object.keys(enganos)
        .map(Number)
        .filter((t) => t !== correct && t >= 0)
        .slice(0, 3)
      target = (i * 7 + round + 1) % (options.length + 1)
      options.splice(target, 0, correct)
      quase = (r) => enganos[r]
    }
  }
  normal.innerText = q
  question.innerText = cardMode
    ? 'Cartão de desafio'
    : trial
      ? 'Teste sua ideia'
      : sortMode
        ? 'Organize os passos'
        : ''
  instruction.innerText = cardMode
    ? 'Escolha uma resposta. Você pode testar sua ideia antes de conferir.'
    : ins
  board.className = 'board' + (cardMode ? ' cardFace' : '')
  board.innerHTML = cardMode ? '<div inert class=cardpreview>' + H + '</div>' : H
  if (cardMode) {
    board.querySelectorAll('.cells button').forEach((e) => {
      const el = document.createElement('b')
      el.innerHTML = e.innerHTML
      e.replaceWith(el)
    })
    board.querySelectorAll('button').forEach((e) => {
      e.hidden = true
    })
  }
  const j = cardMode ? choice : picked
  answer.className =
    'row' +
    (cardMode ? ' letters' : '') +
    (options.some((t) => String(t).length > 10) ? ' long' : '')
  answer.innerHTML = options
    .map((t, r) =>
      btn(
        (cardMode ? '<b>' + 'ABCDE'[r] + '</b> ' : '') + (typeof t === 'number' ? milhar(t) : t),
        'selectAnswer(' + r + ')',
        r === j,
        'id="op' + r + '" aria-pressed="' + (r === j) + '"',
      ),
    )
    .join('')
  const ids = games[g][round + 1]
  get('tray').innerHTML =
    (cardMode ? btn('Testar no brinquedo', 'openTest()') : '') +
    (!trial && ids.length > 1
      ? btn('Caso ' + ((version % ids.length) + 1) + ' de ' + ids.length + ' ▾', 'chooseCase()')
      : '')
  board.querySelectorAll('button').forEach((el, j) => {
    if (!el.hasAttribute('aria-label') && ['·', '✓', '', '↶'].includes(el.textContent.trim()))
      el.setAttribute('aria-label', el.textContent.trim() === '↶' ? 'Desfazer' : 'Casa ' + (j + 1))
    if (el.getAttribute('onclick')?.startsWith('toggle('))
      el.setAttribute('aria-pressed', el.classList.contains('on') ? 'true' : 'false')
  })
  get('speech').scrollTop = 0
  fit()
}
// Os números montados que o gabarito já explica. Nos outros, a tela aponta a primeira carta trocada.
const EXPLICADOS = [3057, 7053, 5730, 7350, 7503, 24079, 97420, 40279]
function cartaTrocada() {
  const maior = i === 293,
    ordem = [...CARTAS[i]].sort((a, b) => (maior ? b - a : a - b)),
    numero = Number(s.a.join(''))
  // O menor número não começa com zero: a menor carta depois dele vai na frente.
  if (!maior) ordem.unshift(...ordem.splice(1, 1))
  const j = s.a.findIndex((t, k) => t !== ordem[k])
  if (j < 0 || EXPLICADOS.includes(numero)) return ''
  return `Em ${milhares(numero)}, a ${j + 1}ª carta é ${s.a[j]}. Há uma carta ${maior ? 'maior' : 'menor'} para esse lugar.`
}
function verify() {
  if (trial) return backCard()
  if (won) return next()
  const j = cardMode ? choice : picked
  if (!cardMode && need) {
    pose(1)
    return msg(need)
  }
  if (options.length && j == null) {
    pose(1)
    return msg('Falta escolher uma resposta.')
  }
  if (target != null && options.length && j !== target) return wrong(quase?.(options[j]))
  let answer = options[j]
  if (sortMode) answer = JSON.stringify(s.a)
  if (i === 395) answer = ''
  if (MONTA.includes(i) && !options.length) {
    const engano = cartaTrocada()
    if (engano) return wrong(engano)
    answer = s.a.join('')
  }
  get('play').inert = true
  check.innerText = 'Conferindo…'
  send({
    type: 'submit',
    id: i,
    answer: String(answer),
    helped,
    pieces: s.pieces,
    model: i === 290 ? preview || s : s,
  })
}
// O primeiro erro diz só o engano. Do segundo em diante vem também o próximo passo.
function wrong(engano, passo) {
  const j = cardMode ? choice : picked,
    novo = engano && !ditas.includes(engano),
    fala = novo ? [dizer(engano)] : []
  attempts++
  erros++
  remember()
  get('op' + j)?.classList.add('bad')
  pose(1)
  if (erros > 1 || !novo) fala.push(proxima([passo, ...dicas].filter(Boolean)))
  msg(fala.join(' '))
}
function result({ error, passed, feedback, lab }) {
  get('play').inert = false
  check.innerText = 'Conferir'
  if (error) return msg('Não consegui salvar. Confira a conexão e toque de novo.')
  if (!passed) return wrong(feedback)
  if (lab) activeLabs.add(i)
  finish(why || feedback)
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed, stored } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = !narracao
  for (const id of event.data.labs ?? []) activeLabs.add(id)
  canSave = stored
  if (progress?.cases && progress.last) book = progress
  for (const id of completed) book.cases[id] = { ...book.cases[id], complete: true }
  port.onmessage = (event) => result(event.data)
  menu()
})
