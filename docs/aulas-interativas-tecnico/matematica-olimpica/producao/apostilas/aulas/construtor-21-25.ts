import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  type Cor,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  malha,
  poli,
  relogio,
  repetir,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { angulo, fatia, type Ponto, regular } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const VERDE = '#8fd4a8'
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

const bala = (x: number, y: number, c: Cor = 'coralClaro') =>
  [-1, 1]
    .map((s) =>
      poli(
        [
          [x + 7 * s, y],
          [x + 16 * s, y - 6],
          [x + 16 * s, y + 6],
        ],
        { c, b: 'noite', e: 1.5 },
      ),
    )
    .join('') + circ(x, y, 8.5, { c, b: 'noite', e: 1.5 })
const pacotinho = (x: number, y: number) =>
  caminho(`M${x - 8} ${y - 9} L${x - 11} ${y + 13} H${x + 11} L${x + 8} ${y - 9} Z`, {
    c: 'azulClaro',
    b: 'noite',
    e: 1.8,
  }) +
  poli(
    [
      [x - 10, y - 15],
      [x + 10, y - 15],
      [x + 5, y - 9],
      [x - 5, y - 9],
    ],
    { c: 'amarelo', b: 'noite', e: 1.5 },
  )
const botao = (x: number, y: number) =>
  circ(x, y, 12, { c: AZUL, b: 'noite', e: 1.8 }) +
  circ(x - 3.5, y, 1.8, { c: 'noite' }) +
  circ(x + 3.5, y, 1.8, { c: 'noite' })

const mochila = (x: number, y: number) =>
  caminho(`M${x - 11} ${y + 6} q0 -16 11 -16 q11 0 11 16`, { b: 'noite', e: 4 }) +
  caminho(
    `M${x - 27} ${y + 66} V${y + 26} Q${x - 27} ${y + 4} ${x} ${y + 4} Q${x + 27} ${y + 4} ${x + 27} ${y + 26} V${y + 66} Z`,
    { c: 'coralClaro', b: 'noite', e: 2.2 },
  ) +
  ret(x - 18, y + 36, 36, 22, { c: 'papel', b: 'noite', e: 1.8, r: 4 })

const min = (h: number, m = 0) => h * 60 + m
type Marca = [quando: number, rotulo: string, dx?: number]
type Pulo = [de: number, ate: number, rotulo: string, cor?: Cor]
/**
 * Linha na proporção certa, para horas ou gramas. `dx` afasta um rótulo que ficaria em cima do
 * vizinho, e o pulo sem rótulo traz uma casa para preencher.
 */
const linha = (x: number, y: number, w: number, marcas: Marca[], pulos: Pulo[]) => {
  const [ini, fim] = [marcas[0]![0], marcas.at(-1)![0]]
  const X = (v: number) => x + ((v - ini) / (fim - ini)) * w
  return (
    traco(
      [
        [x - 14, y],
        [x + w + 14, y],
      ],
      { e: 3 },
    ) +
    marcas
      .map(
        ([v, r, dx]) =>
          traco(
            [
              [X(v), y - 8],
              [X(v), y + 8],
            ],
            { e: 3 },
          ) + txt(X(v) + (dx ?? 0), y + 29, r, { t: 18 }),
      )
      .join('') +
    pulos
      .map(
        ([de, ate, r, c]) =>
          seta(X(de) + 2, y - 11, X(ate) - 2, y - 11, { b: c ?? 'azul', curva: 22 }) +
          (r
            ? txt((X(de) + X(ate)) / 2, y - 42, r, { c: c ?? 'azul', t: 18 })
            : ret((X(de) + X(ate)) / 2 - 26, y - 64, 52, 26, {
                c: 'papel',
                b: c ?? 'azul',
                e: 2,
                r: 6,
              })),
      )
      .join('')
  )
}

/** Retângulo de quadradinhos com o contorno marcado. */
const comFita = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  c: Cor = 'azulClaro',
) => malha(x, y, cols, lins, l, () => c) + ret(x, y, cols * l, lins * l, { b: 'coral', e: 4 })
const contorno = (a: number, b: number) => 2 * (a + b)

const graus = (o: Ponto, p: Ponto) => (Math.atan2(p[1] - o[1], p[0] - o[0]) * 180) / Math.PI
/** O tamanho do canto em `v`, em graus. */
const abre = (v: Ponto, a: Ponto, b: Ponto) => {
  const d = Math.abs(graus(v, a) - graus(v, b))
  return d > 180 ? 360 - d : d
}
const CORES: Cor[] = [
  'azulClaro',
  'verdeClaro',
  'amareloClaro',
  'coralClaro',
  'roxoClaro',
  '#ffdfb5',
  '#cdeef2',
]
/**
 * Polígono cortado em triângulos por um canto só, marcado de amarelo. O primeiro e o último são
 * finos quando há muitos lados: `fora` leva o número deles para fora, junto do canto que é só deles.
 */
const leque = (p: Ponto[], t = 18, fora = 0) =>
  p
    .slice(1, -1)
    .map((a, i) => {
      const [o, b] = [p[0]!, p[i + 2]!]
      const ponta = i === 0 ? a : i === p.length - 3 ? b : null
      const dentro = (k: 0 | 1) => o[k] * 0.2 + (a[k] + b[k]) * 0.4
      const meio = (k: 0 | 1) => p.reduce((s, q) => s + q[k], 0) / p.length
      const lugar = (k: 0 | 1) => {
        if (!fora || !ponta) return dentro(k)
        const d = Math.hypot(ponta[0] - meio(0), ponta[1] - meio(1))
        return ponta[k] + ((ponta[k] - meio(k)) / d) * fora
      }
      return (
        poli([o, a, b], { c: CORES[i], b: 'noite', e: 1.8 }) +
        txt(lugar(0), lugar(1) + t * 0.36, i + 1, { t })
      )
    })
    .join('') +
  poli(p, { b: 'noite', e: 3 }) +
  circ(p[0]![0], p[0]![1], 7, { c: 'amarelo', b: 'noite', e: 2 })

const TRI: [Ponto, Ponto, Ponto] = [
  [24, 172],
  [262, 172],
  [96, 24],
]
const CANTOS = [
  abre(TRI[0], TRI[1], TRI[2]),
  abre(TRI[2], TRI[0], TRI[1]),
  abre(TRI[1], TRI[0], TRI[2]),
] as const
const COR_CANTO: Cor[] = [AZUL, 'amarelo', VERDE]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Dividir em etapas e interpretar o resto',
    assunto: 'Divisão',
    ideia:
      'Comece pelos grupos grandes. Quando não couber mais, passe para grupos menores. O que sobra no fim é o resto.',
    partes: [
      {
        t: 'Primeiro os grupos grandes',
        antes: [
          'A escola ganhou 638 lápis. Dedé vai montar estojos com 5 lápis em cada um. Tirar de 5 em 5 ia levar a tarde inteira. **Quantos estojos dá para montar?**',
        ],
        fig: desenho(
          640,
          216,
          'Barra de 638 lápis cortada em 500, 100, 35 e 3. Embaixo, a tabela das etapas: 100 estojos usam 500 e sobram 138; 20 estojos usam 100 e sobram 38; 7 estojos usam 35 e sobram 3',
          barra(
            20,
            6,
            40,
            [
              [430, '500', 'azulClaro'],
              [96, '100', 'verdeClaro'],
              [44, '35', 'amareloClaro'],
              [28, '3', 'coral'],
            ],
            { t: 18 },
          ),
          tabela(
            20,
            68,
            [110, 130, 110],
            [
              ['estojos', 'lápis usados', 'sobram'],
              [100, 500, 638 - 500],
              [20, 100, 138 - 100],
              [7, 35, 38 - 35],
            ],
            {
              h: 35,
              t: 18,
              marca: (l, c) =>
                l === 3 && c === 2
                  ? 'coralClaro'
                  : l && c < 2
                    ? (['azulClaro', 'verdeClaro', 'amareloClaro'] as Cor[])[l - 1]!
                    : null,
            },
          ),
          etiqueta(504, 112, '100 + 20 + 7 = 127', { t: 19, w: 216, fundo: 'amarelo' }),
          txt(504, 152, '127 estojos', { t: 19 }),
          txt(504, 180, 'e sobram 3 lápis', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Cem estojos usam 500 lápis, e sobram 138. Outros cem já não cabem. Vinte usam 100, e sobram 38. Sete usam 35, e sobram 3. São **127 estojos**. Dá para parar, porque 3 lápis não enchem um estojo.',
        ],
      },
      {
        t: 'O que sobra é o resto',
        antes: [
          'Debinha tem 87 balas e faz saquinhos com 4 balas. Dedé começou pelos grupos grandes: 20 saquinhos usam 80. **O que fazer com as 7 que ainda estão na mesa?**',
        ],
        fig: desenho(
          640,
          186,
          'Vinte saquinhos usam 80 balas. Das 7 que ficaram, 4 enchem mais um saquinho e 3 sobram: são o resto',
          repetir(20, 10, 29, 38, (a, b) => pacotinho(a, b), 26, 30),
          chave(12, 302, 94, '20 saquinhos: 80 balas', { t: 17 }),
          ret(338, 12, 150, 78, { c: 'papel', b: 'verde', e: 2.6, r: 12 }),
          repetir(4, 2, 62, 36, (a, b) => bala(a, b), 382, 33),
          txt(413, 116, 'mais 1 saquinho', { t: 17, c: 'verde' }),
          ret(508, 12, 126, 78, { c: 'papel', b: 'coral', e: 2.6, r: 12, tracejado: true }),
          bala(544, 33) + bala(598, 33) + bala(571, 69),
          txt(571, 116, 'resto: 3', { t: 18, c: 'coral' }),
          txt(96, 172, 'conferindo:', { t: 18, c: 'cinza' }),
          etiqueta(254, 166, '21 × 4 = 84', { t: 19, w: 180, fundo: 'amarelo' }),
          seta(356, 166, 394, 166, { b: 'cinza', e: 3.4 }),
          etiqueta(496, 166, '84 + 3 = 87', { t: 19, w: 180, fundo: 'amarelo' }),
        ),
        depois: [
          'Com 4 balas, ele enche mais um saquinho: são 21. As 3 que sobram são o **resto**. O resto é sempre menor que o grupo, senão caberia mais um. Confira: 21 × 4 = 84, mais 3 dá **87**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o resto ainda era grande',
      quem: D,
      diz: '1\u00a0125 em grupos de 7: 150 grupos usam 1\u00a0050. O resto é 75!',
      fig: desenho(
        640,
        106,
        'As 75 peças que ficaram, em uma barra: 70 formam mais 10 grupos de 7, e 5 são o resto',
        barra(
          30,
          8,
          40,
          [
            ...Array.from({ length: 10 }, (): [number, string, Cor] => [50, '7', 'verdeClaro']),
            [40, '5', 'coral'],
          ],
          { t: 18 },
        ),
        chave(30, 530, 54, 'mais 10 grupos de 7: 70 peças', { t: 17, c: 'verde' }),
        txt(554, 89, 'resto', { t: 17, c: 'coral' }),
      ),
      p: [
        'O resto tem de ser **menor que o grupo**. Com 75, ainda dá para formar 10 grupos.',
        'Então são 150 + 10 = 160 grupos, e 75 − 70 = 5. O **resto é 5**.',
      ],
    },
    lembre: 'O resto é sempre menor que o grupo. Se não for, cabe mais um.',
    vez: [
      {
        p: 'Cada camisa leva 6 botões. Quantas camisas ficam completas? Qual é o resto?',
        fig: desenho(
          600,
          60,
          'Vinte e três botões soltos, em duas filas: 12 na de cima e 11 na de baixo',
          repetir(23, 12, 32, 30, (a, b) => botao(a, b), 124, 15),
        ),
        onde: 'Camisas e resto:',
        r: 'São 23 botões. Três camisas usam 18, e sobram 5. São **3 camisas**, e o **resto é 5**.',
      },
      {
        p: 'Dedé põe 372 figurinhas em pacotes de 5. Quantos pacotes? Qual é o resto?',
        onde: 'Pacotes e resto:',
        r: '70 pacotes usam 350, e sobram 22. Mais 4 usam 20, e sobram 2. São **74 pacotes**, e o **resto é 2**.',
      },
      {
        p: 'Debinha separou fitas em grupos de 8 e disse: “O resto é 11”. Isso pode estar certo? Por quê?',
        linhas: 2,
        r: '**Não.** O resto é menor que o grupo. Com 11 fitas dá mais um grupo de 8, e o resto vira 3.',
      },
    ],
    jogo: ['basico', 'Figurinhas fora do pacote'],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Massa',
    ideia:
      'Só dá para comparar medidas que estão na mesma unidade. Lembre: 1 quilo são 1\u00a0000 gramas.',
    partes: [
      {
        t: 'Tudo na mesma unidade',
        antes: [
          'A mochila de Dedé pode pesar até 5 kg. A balança mostrou 4\u00a0200 g. Zappy se assustou: 4\u00a0200 é muito mais que 5! **A mochila passou do limite?**',
        ],
        fig: desenho(
          640,
          194,
          'Em cima, o limite de 5 quilos em 5 pedaços de 1\u00a0000 gramas. Embaixo, a mochila com 4\u00a0200 gramas, e mais 800 gramas para chegar aos 5\u00a0000',
          chave(84, 624, 32, 'limite: 5 kg = 5\u00a0000 g', { t: 18, acima: true }),
          barra(
            84,
            42,
            42,
            Array.from({ length: 5 }, () => [108, '1\u00a0000 g', 'azulClaro']),
            { t: 17 },
          ),
          mochila(38, 100),
          barra(84, 106, 42, [[453.6, '4\u00a0200 g', 'coralClaro']], { t: 19 }),
          ret(537.6, 106, 86.4, 42, { c: 'papel', b: 'verde', e: 2.4, tracejado: true }),
          txt(581, 133, '800 g', { t: 17, c: 'verde' }),
          txt(310, 176, 'a mochila', { t: 17, c: 'cinza' }),
          txt(581, 176, 'ainda faltam', { t: 17, c: 'verde' }),
        ),
        depois: [
          'Um número está em quilos, e o outro, em gramas. Ponha os dois em gramas: 5 kg são 5\u00a0000 g. Como 4\u00a0200 é menos que 5\u00a0000, a mochila **não passou**. Ainda faltam **800 g**.',
        ],
      },
      {
        t: 'Completar até o limite',
        antes: [
          'No hortifrúti, a cesta de Debinha aguenta 2 kg. Ela já pôs 1\u00a0450 g de frutas e quer pôr mais. **Quantos gramas ainda cabem?**',
        ],
        fig: desenho(
          640,
          206,
          'Linha de 1\u00a0450 a 2\u00a0000 gramas com dois pulos: mais 50 até 1\u00a0500 e mais 500 até 2\u00a0000. Embaixo, a conta de Dedé, 2\u00a0000 menos 1\u00a0450, e a de Debinha, 50 mais 500: as duas dão 550',
          linha(
            62,
            74,
            510,
            [
              [1450, '1\u00a0450 g', -18],
              [1500, '1\u00a0500 g', 26],
              [2000, '2\u00a0000 g'],
            ],
            [
              [1450, 1500, '+ 50', 'coral'],
              [1500, 2000, '+ 500'],
            ],
          ),
          rosto(B, 40, 168, 28, 'coralClaro'),
          etiqueta(180, 168, '50 + 500 = 550', { t: 19, w: 200, fundo: 'coralClaro' }),
          rosto(D, 344, 168, 28, 'azulClaro'),
          etiqueta(502, 168, '2\u00a0000 − 1\u00a0450 = 550', { t: 19, w: 240 }),
        ),
        depois: [
          'Primeiro, 2 kg são 2\u00a0000 g. Debinha completou até o limite: mais 50 chega a 1\u00a0500, e mais 500 chega a 2\u00a0000. Dedé fez a conta de menos. Os dois acharam **550 g**. Completar costuma ser mais fácil de cabeça.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: completou demais',
      quem: D,
      diz: 'A caixa leva 6 kg e já tem 5\u00a0650 g. Faltam 450 g!',
      fig: desenho(
        640,
        106,
        'Linha de 5\u00a0650 a 6\u00a0000 gramas com dois pulos: mais 50 até 5\u00a0700 e mais 300 até 6\u00a0000',
        linha(
          90,
          70,
          430,
          [
            [5650, '5\u00a0650 g', -14],
            [5700, '5\u00a0700 g', 24],
            [6000, '6\u00a0000 g'],
          ],
          [
            [5650, 5700, '+ 50', 'coral'],
            [5700, 6000, '+ 300'],
          ],
        ),
      ),
      p: [
        'Confira somando: 5\u00a0650 + 450 = 6\u00a0100. Passou de 6 kg, que são 6\u00a0000 g!',
        'Vá por etapas: mais 50 chega a 5\u00a0700, e mais 300 chega a 6\u00a0000. Faltam **350 g**.',
      ],
    },
    lembre: 'Antes de comparar ou somar, ponha tudo na mesma unidade.',
    vez: [
      {
        p: 'Quantos gramas pesam estes três pacotes juntos?',
        fig: desenho(
          600,
          66,
          'Três pacotes: dois de 1 quilo e um de 350 gramas',
          ...['1 kg', '1 kg', '350 g'].map(
            (s, i) =>
              ret(150 + i * 110, i < 2 ? 4 : 22, 82, i < 2 ? 58 : 40, {
                c: i < 2 ? 'madeiraClara' : 'amareloClaro',
                b: 'noite',
                e: 2.2,
                r: 6,
              }) + txt(191 + i * 110, i < 2 ? 40 : 49, s, { t: 19 }),
          ),
        ),
        onde: 'Gramas:',
        r: '1\u00a0000 + 1\u00a0000 + 350 = **2\u00a0350 g**.',
      },
      {
        p: 'Uma sacola aguenta 4 kg e já tem 3\u00a0380 g. Quantos gramas ainda cabem?',
        onde: 'Gramas:',
        r: '4 kg são 4\u00a0000 g. Mais 20 chega a 3\u00a0400, e mais 600 chega a 4\u00a0000. Cabem **620 g**.',
      },
      {
        p: 'Um saco tem 3 kg, e outro tem 2\u00a0900 g. Dedé disse: “O segundo pesa mais”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Na mesma unidade, 3 kg são 3\u00a0000 g. Como 3\u00a0000 é mais que 2\u00a0900, o primeiro pesa mais.',
      },
    ],
    jogo: ['basico', 'Gramas e quilogramas'],
  },
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Linha do tempo',
    ideia:
      'Um marco corta o tempo em dois pedaços: o que vem antes e o que vem depois. Juntos, eles dão o total.',
    partes: [
      {
        t: 'Até o marco e depois dele',
        antes: [
          'A natação de Dedé começa às 3h40 e dura 50 minutos. Às 4h, começam as brincadeiras na água. **Quantos minutos da aula ficam depois das 4h?**',
        ],
        fig: desenho(
          640,
          206,
          'Linha do tempo de 3h40 a 4h30, com o marco nas 4h: 20 minutos antes e 30 minutos depois. Embaixo, uma fita de 50 minutos cortada no marco',
          linha(
            70,
            70,
            500,
            [
              [min(3, 40), '3h40'],
              [min(4), '4h'],
              [min(4, 30), '4h30'],
            ],
            [
              [min(3, 40), min(4), '20 minutos', 'coral'],
              [min(4), min(4, 30), '30 minutos', 'verde'],
            ],
          ),
          barra(
            70,
            116,
            40,
            [
              [200, 'antes das 4h', 'coralClaro'],
              [300, 'depois das 4h', 'verdeClaro'],
            ],
            { t: 18 },
          ),
          chave(70, 570, 162, 'a aula toda: 50 minutos', { t: 18 }),
        ),
        depois: [
          'As 4h são o **marco**: a marca que corta a aula em dois pedaços. Das 3h40 até as 4h são 20 minutos. O resto da aula vem depois: 50 − 20 = **30 minutos**. Confira: 20 + 30 = 50.',
        ],
      },
      {
        t: 'O total menos o pedaço até o marco',
        antes: [
          'O coral de Debinha começa às 6h35 e dura 80 minutos. Às 7h, o portão abre. Dedé viu o 35 no relógio e fez 80 − 35. **Quantos minutos do coral passam das 7h?**',
        ],
        fig: desenho(
          640,
          186,
          'Relógio marcando 6h35. Ao lado, a linha do tempo de 6h35 a 7h55, com o marco nas 7h: 25 minutos antes e 55 minutos depois. Embaixo, 80 menos 25 é igual a 55',
          relogio(82, 86, 74, 6, 35),
          txt(82, 182, '6h35', { t: 18 }),
          linha(
            226,
            78,
            370,
            [
              [min(6, 35), '6h35'],
              [min(7), '7h'],
              [min(7, 55), '7h55'],
            ],
            [
              [min(6, 35), min(7), '25 min', 'coral'],
              [min(7), min(7, 55), '55 min', 'verde'],
            ],
          ),
          etiqueta(410, 154, '80 − 25 = 55', { t: 21, w: 210, fundo: 'amarelo' }),
        ),
        depois: [
          'O 35 diz onde o ponteiro **está**, e não quanto falta. Até as 7h faltam 25 minutos, porque 35 + 25 = 60. Então 80 − 25 = **55 minutos**. Debinha contou pela linha e achou o mesmo.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o número do ponteiro não é o que falta',
      quem: B,
      diz: 'Começa às 9h45 e dura 90 min. Depois das 10h: 90 − 45 = 45!',
      fig: desenho(
        640,
        106,
        'Linha do tempo de 9h45 a 11h15, com o marco nas 10h: 15 minutos antes e 75 minutos depois',
        linha(
          90,
          70,
          460,
          [
            [min(9, 45), '9h45', -4],
            [min(10), '10h', 4],
            [min(11, 15), '11h15'],
          ],
          [
            [min(9, 45), min(10), '15 min', 'coral'],
            [min(10), min(11, 15), '75 min', 'verde'],
          ],
        ),
      ),
      p: [
        'O 45 é onde o ponteiro está. Até as 10h faltam só **15 minutos**: 45 + 15 = 60.',
        'Então 90 − 15 = 75. O evento passa **75 minutos** das 10h.',
      ],
    },
    lembre: 'O que passa do marco é o total menos o pedaço até o marco.',
    vez: [
      {
        p: 'Um filme começa às 2h30 e dura 100 minutos. Complete os dois pulos.',
        fig: desenho(
          600,
          104,
          'Linha do tempo de 2h30 a 4h10, com o marco nas 3h e duas casas vazias, uma em cada pulo',
          linha(
            90,
            70,
            420,
            [
              [min(2, 30), '2h30'],
              [min(3), '3h'],
              [min(4, 10), '4h10'],
            ],
            [
              [min(2, 30), min(3), '', 'coral'],
              [min(3), min(4, 10), '', 'verde'],
            ],
          ),
        ),
        onde: 'Antes e depois:',
        r: 'Até as 3h são **30 minutos**. Depois das 3h, 100 − 30 = **70 minutos**.',
      },
      {
        p: 'Uma oficina começa às 4h20 e dura 75 minutos. Quanto tempo passa das 5h?',
        onde: 'Minutos:',
        r: 'Das 4h20 até as 5h são 40 minutos. Passam 75 − 40 = **35 minutos** das 5h.',
      },
      {
        p: 'A dança começa às 8h50 e dura 60 minutos. Dedé disse: “Passa 10 minutos das 9h”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** 10 minutos é o pedaço até as 9h. Depois das 9h ficam 60 − 10 = **50 minutos**.',
      },
    ],
    jogo: ['intermediario', 'Quanto tempo passou?'],
  },
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Contorno',
    ideia:
      'Para ter certeza de que uma escolha é a melhor, faça a lista de todas, em ordem, e compare uma por uma.',
    partes: [
      {
        t: 'Olhar todas as escolhas',
        antes: [
          'Dedé vai pôr 18 fotos quadradas no mural, formando um retângulo. Depois, vai passar uma fita em volta, no **contorno**. **Que formato gasta menos fita?**',
        ],
        fig: desenho(
          640,
          206,
          'Três retângulos com 18 fotos: 1 linha de 18, com contorno 38; 2 linhas de 9, com contorno 22; e 3 linhas de 6, com contorno 18',
          ...(
            [
              [1, 18, 8],
              [2, 9, 60],
              [3, 6, 132],
            ] as [number, number, number][]
          ).flatMap(([a, b, y]) => [
            comFita(10, y, b, a, 21, a === 3 ? 'verdeClaro' : 'azulClaro'),
            txt(406, y + a * 10.5 + 7, `${b} + ${a} + ${b} + ${a} = ${contorno(a, b)}`, {
              t: 19,
              a: 'start',
              c: a === 3 ? 'verde' : 'noite',
            }),
          ]),
          txt(154, 171, 'o menor contorno', { t: 18, a: 'start', c: 'verde' }),
        ),
        depois: [
          'Faça a lista pelo número de linhas: 1, 2, 3. Com 4 ou 5 linhas, as fotos não fecham um retângulo. O contorno soma os quatro lados. O menor é **18**, com 3 linhas de 6. Só dá para afirmar isso depois de olhar todas.',
        ],
      },
      {
        t: 'Quando a lista termina',
        antes: [
          'Debinha quer arrumar 15 vasinhos em fileiras iguais. Dedé testou sem ordem, achou dois jeitos e parou. **Como saber que não falta nenhum?**',
        ],
        fig: desenho(
          640,
          190,
          'Os 15 vasinhos em 1 fileira de 15, 3 fileiras de 5 e 5 fileiras de 3. Com 2 fileiras sobra 1, e com 4 fileiras sobram 3. O de 5 fileiras é o de 3 fileiras virado',
          ...(
            [
              [1, 15, 14, 'fileira'],
              [2, 7, 246, 'fileiras'],
              [3, 5, 372, 'fileiras'],
              [4, 3, 476, 'fileiras'],
              [5, 3, 574, 'fileiras'],
            ] as [number, number, number, string][]
          ).flatMap(([f, n, x, s]) => {
            const sobra = 15 - f * n
            const cx = x + ((n - 1) * 14) / 2
            return [
              txt(cx, 18, `${f} ${s}`, { t: 16 }),
              repetir(
                f * n,
                n,
                14,
                15,
                (a, b) => bola(a, b, 6, sobra ? 'linha' : f === 5 ? 'verdeClaro' : VERDE),
                x,
                42,
              ),
              ...(sobra
                ? [
                    repetir(sobra, 5, 14, 0, (a, b) => bola(a, b, 6, 'coral'), x, 42 + f * 15 + 6),
                    errado(cx, 144, 12),
                    txt(cx, 180, sobra > 1 ? `sobram ${sobra}` : `sobra ${sobra}`, {
                      t: 16,
                      c: 'coral',
                    }),
                  ]
                : [
                    certo(cx, 144, 12),
                    txt(cx, 180, f === 5 ? 'virado' : `${f} × ${n}`, {
                      t: 16,
                      c: f === 5 ? 'cinza' : 'verde',
                    }),
                  ]),
            ]
          }),
        ),
        depois: [
          'Ela testou em ordem: 1, 2, 3, 4 e 5 fileiras. O de 5 fileiras é o de 3 × 5 **virado**. Quando os retângulos se repetem virados, a lista terminou. São só dois: **1 × 15 e 3 × 5**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a lista não tinha terminado',
      quem: D,
      diz: 'Com 12 quadradinhos, achei 1 × 12 e 2 × 6. O menor contorno é 16!',
      fig: desenho(
        640,
        96,
        'Três retângulos de 12 quadradinhos: 1 por 12, com contorno 26; 2 por 6, com contorno 16; e o que faltava, 3 por 4, com contorno 14',
        ...(
          [
            [1, 12, 40],
            [2, 6, 326],
            [3, 4, 508],
          ] as [number, number, number][]
        ).flatMap(([a, b, x]) => [
          comFita(x, 60 - a * 18, b, a, 18, a === 3 ? 'verdeClaro' : 'azulClaro'),
          txt(x + b * 9, 86, `${a} × ${b}: ${contorno(a, b)}`, {
            t: 18,
            c: a === 3 ? 'verde' : 'noite',
          }),
        ]),
      ),
      p: [
        'Dedé parou cedo. Testando 3 linhas, aparece mais um: 3 × 4, com contorno 14.',
        'Com 4 linhas, é o 3 × 4 virado, e a lista termina. O menor contorno é **14**.',
      ],
    },
    lembre: 'Faça a lista em ordem e só pare quando ela começar a se repetir.',
    vez: [
      {
        p: 'Quanto mede o contorno deste retângulo, em lados de quadradinho?',
        fig: desenho(
          600,
          70,
          'Um retângulo de 3 linhas com 7 quadradinhos em cada uma',
          malha(223, 2, 7, 3, 22, () => 'azulClaro'),
        ),
        onde: 'Contorno:',
        r: '7 + 3 + 7 + 3 = **20**.',
      },
      {
        p: 'Liste os retângulos com 20 quadradinhos. Qual deles tem o menor contorno?',
        onde: 'Lista e menor:',
        r: 'A lista é 1 × 20, 2 × 10 e 4 × 5. Os contornos são 42, 24 e 18. O menor é o de **4 × 5**.',
      },
      {
        p: 'Com 16 quadradinhos, Debinha listou só 1 × 16 e 2 × 8. A lista está completa? Por quê?',
        linhas: 2,
        r: '**Não.** Com 3 linhas não fecha, mas com 4 linhas fecha: falta o **4 × 4**.',
      },
    ],
    jogo: ['intermediario', 'O retângulo de menor contorno'],
  },
  {
    titulo: 'Lados, cantos e decomposições de polígonos',
    assunto: 'Ângulos',
    ideia:
      'Os três ângulos de um triângulo somam meia volta, 180°. Corte o polígono em triângulos e conte quantos são.',
    partes: [
      {
        t: 'Três cantos, meia volta',
        antes: [
          'A abertura de um canto se chama **ângulo** e se mede em graus. Uma volta inteira tem 360°, e meia volta tem 180°. **Quanto somam os três cantos de um triângulo?**',
        ],
        fig: desenho(
          640,
          200,
          'Um triângulo com os três cantos pintados de azul, amarelo e verde. Ao lado, os três cantos juntos, com as pontas no mesmo lugar, formam uma linha reta: meia volta',
          poli(TRI, { c: 'papel', b: 'noite', e: 3 }),
          angulo(TRI[0], TRI[1], TRI[2], '', { r: 42, c: 'noite', fundo: COR_CANTO[0] }),
          angulo(TRI[2], TRI[0], TRI[1], '', { r: 42, c: 'noite', fundo: COR_CANTO[1] }),
          angulo(TRI[1], TRI[0], TRI[2], '', { r: 42, c: 'noite', fundo: COR_CANTO[2] }),
          poli(TRI, { b: 'noite', e: 3 }),
          seta(290, 100, 340, 100, { b: 'cinza', e: 4 }),
          ...CANTOS.map((g, i) => {
            const ini = -90 + CANTOS.slice(0, i).reduce((s, n) => s + n, 0)
            return fatia(494, 142, 88, ini, ini + g, { c: COR_CANTO[i], b: 'noite', e: 2 })
          }),
          traco(
            [
              [370, 142],
              [618, 142],
            ],
            { e: 4 },
          ),
          circ(494, 142, 5, { c: 'noite' }),
          txt(494, 176, 'uma linha reta: 180°', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Debinha juntou os três cantos, com as pontinhas no mesmo lugar. Eles formaram uma linha reta, que é meia volta: **180°**. Vale para qualquer triângulo, comprido ou pontudo.',
        ],
      },
      {
        t: 'De um canto só',
        antes: [
          'Um cartão quadrado vira 2 triângulos: 180° + 180° = 360°. Agora Dedé e Debinha têm um ladrilho de 6 lados. **Quanto somam os ângulos dele?**',
        ],
        fig: desenho(
          640,
          206,
          'Um quadrado cortado em 2 triângulos, 360 graus. O ladrilho de Dedé com linhas de todos os cantos, impossível de contar. O ladrilho de Debinha com linhas de um canto só: 4 triângulos, 720 graus',
          leque(
            [
              [36, 36],
              [146, 36],
              [146, 146],
              [36, 146],
            ],
            20,
          ),
          txt(91, 174, '2 triângulos', { t: 17 }),
          txt(91, 197, '2 × 180° = 360°', { t: 17, c: 'azul' }),
          divisa(192, 14, 200),
          ...(() => {
            const h = regular(310, 92, 68, 6, 30)
            return [
              poli(h, { c: 'papel', b: 'noite', e: 3 }),
              ...h.flatMap((a, i) =>
                h.slice(i + 2, i ? 6 : 5).map((b) => traco([a, b], { e: 2, b: 'coral' })),
              ),
            ]
          })(),
          rosto(D, 226, 34, 24, 'azulClaro'),
          errado(384, 34, 13),
          txt(310, 185, 'pedacinhos demais', { t: 17, c: 'coral' }),
          divisa(426, 14, 200),
          leque(regular(540, 92, 74, 6, -30), 20),
          rosto(B, 456, 34, 24, 'coralClaro'),
          txt(540, 185, '4 × 180° = 720°', { t: 18, c: 'azul' }),
        ),
        depois: [
          'Dedé ligou todos os cantos e se perdeu. Debinha traçou linhas **de um canto só** até os cantos que não são vizinhos: as **diagonais**. Apareceram 4 triângulos: 4 × 180 = 720. Os ângulos somam **720°**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar os lados em vez dos triângulos',
      quem: D,
      diz: 'São 9 lados: 9 × 180 = 1\u00a0620. Os ângulos somam 1\u00a0620 graus!',
      fig: desenho(
        640,
        146,
        'Um polígono de 9 lados cortado, a partir do canto amarelo, em 7 triângulos numerados',
        leque(regular(200, 73, 70, 9), 17, 14),
        txt(330, 52, '9 lados', { t: 19, a: 'start', c: 'cinza' }),
        txt(330, 82, '7 triângulos', { t: 19, a: 'start' }),
        txt(330, 112, '7 × 180 = 1\u00a0260', { t: 19, a: 'start', c: 'verde' }),
      ),
      p: [
        'Do canto amarelo saem **7 triângulos**: sempre 2 a menos que os lados.',
        'Os ângulos somam 7 × 180 = **1\u00a0260 graus**.',
      ],
    },
    lembre: 'Trace as diagonais de um canto só. Cada triângulo vale 180°.',
    vez: [
      {
        p: 'Trace as diagonais do canto amarelo. Quantos graus somam os ângulos?',
        fig: desenho(
          600,
          96,
          'Um polígono de 5 lados com um canto marcado de amarelo',
          poli(regular(300, 52, 48, 5), { c: 'papel', b: 'noite', e: 3 }),
          circ(300, 4 + 4, 6, { c: 'amarelo', b: 'noite', e: 2 }),
        ),
        onde: 'Graus:',
        r: 'São 5 lados e 3 triângulos: 3 × 180 = **540 graus**.',
      },
      {
        p: 'Num triângulo, um ângulo mede 90° e outro mede 35°. Quanto mede o terceiro?',
        onde: 'Graus:',
        r: 'Os dois juntos têm 90 + 35 = 125. Para chegar a 180, faltam 180 − 125 = **55 graus**.',
      },
      {
        p: 'Dedé disse: “Num polígono de 8 lados, os ângulos somam 8 × 180 graus”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** De um canto só saem 6 triângulos, e não 8. O certo é 6 × 180 = **1\u00a0080 graus**.',
      },
    ],
    jogo: ['basico', 'Seis cantos, quantos triângulos?'],
  },
]
