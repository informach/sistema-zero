import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  cartao,
  circ,
  desenho,
  linhas,
  malha,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { type Ponto, quadro } from '../pecas-avancadas'
import { revisao } from './arquiteto-01-05'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 2, b: 'linha' },
  )

/** Uma barra de preço em colunas iguais; `cor(i)` pinta cada coluna, e as que saem ficam tracejadas. */
const colunas = (
  x: number,
  y: number,
  n: number,
  w: number,
  rotulo: string,
  cor: (i: number) => Cor,
  saem = 0,
) =>
  Array.from({ length: n }, (_, i) => {
    const fora = i >= n - saem
    return (
      ret(x + i * w, y, w, 34, {
        c: fora ? 'papel' : cor(i),
        b: fora ? 'coral' : 'noite',
        e: 2,
        tracejado: fora,
      }) + txt(x + (i + 0.5) * w, y + 24, rotulo, { t: 18, c: fora ? 'coral' : 'noite' })
    )
  }).join('')

/** Uma linha da comparação das escalas: o segmento medido no mapa, o número da escala e a distância. */
const escala = (y: number, nome: string, cm: number, n: string, d: string, c: Cor) =>
  txt(12, y + 7, nome, { t: 17, a: 'start' }) +
  traco(
    [
      [122, y],
      [122 + cm * 20, y],
    ],
    { b: c, e: 6 },
  ) +
  Array.from({ length: cm + 1 }, (_, i) =>
    traco(
      [
        [122 + i * 20, y - 8],
        [122 + i * 20, y + 8],
      ],
      { e: 2 },
    ),
  ).join('') +
  txt(258, y + 7, `${cm} cm`, { t: 19, a: 'start' }) +
  txt(388, y + 7, n, { t: 19 }) +
  txt(545, y + 7, d, { t: 19 })

/** Uma reta do gráfico da aula 13, com x de 0 a 8 e y de 0 a 28. */
const gx = (x: number) => 344 + x * 32
const gy = (y: number) => 194 - y * 6.4

/** O triângulo de lados `a` (deitado) e `b` (em pé) na malha, com a reta AB. */
const naMalha = (
  x: number,
  y: number,
  l: number,
  a: string,
  b: string,
  c: string,
  fundo: Cor = 'papel',
) => {
  const A: Ponto = [x, y + 6 * l]
  const Bp: Ponto = [x + 8 * l, y]
  const canto: Ponto = [x + 8 * l, y + 6 * l]
  return (
    malha(x, y, 8, 6, l) +
    ret(x + 2.55 * l - c.length * 4 - 4, y + 1.5 * l - 16, c.length * 8 + 8, 22, {
      c: 'papel',
      r: 5,
    }) +
    poli([A, canto, Bp], { c: fundo, op: 0.6, e: 0 }) +
    traco([A, canto, Bp], { b: 'coral', e: 4 }) +
    traco([A, Bp], { b: 'azul', e: 4 }) +
    circ(...A, 6, { c: 'noite', e: 0 }) +
    circ(...Bp, 6, { c: 'noite', e: 0 }) +
    txt(x - 14, y + 6 * l + 6, 'A', { t: 19 }) +
    txt(x + 8 * l + 14, y + 4, 'B', { t: 19 }) +
    txt(x + 4 * l, y + 6 * l + 22, a, { t: 19, c: 'coral' }) +
    txt(x + 8 * l + 9, y + 3 * l + 8, b, { t: 19, c: 'coral', a: 'start' }) +
    txt(x + 2.55 * l, y + 1.5 * l, c, { t: 17, c: 'azul' })
  )
}

/** O triângulo do logotipo; `k` é o fator. Devolve os três cantos a partir do canto de baixo. */
const logo = (x: number, y: number, k: number): [Ponto, Ponto, Ponto] => [
  [x, y],
  [x + 62 * k, y],
  [x + 22 * k, y - 52 * k],
]
/** O logotipo grande coberto com cópias do pequeno: as de pé em azul, as giradas em amarelo. */
const coberto = (x: number, y: number, k: number) => {
  const em = (i: number, j: number): Ponto => [x + i * 62 + j * 22, y - j * 52]
  let s = ''
  let n = 0
  for (let j = 0; j < k; j++)
    for (let i = 0; i < k - j; i++) {
      s += poli([em(i, j), em(i + 1, j), em(i, j + 1)], { c: 'azulClaro', b: 'noite', e: 2 })
      n++
      if (i + j < k - 1) {
        s += poli([em(i + 1, j), em(i + 1, j + 1), em(i, j + 1)], {
          c: 'amareloClaro',
          b: 'noite',
          e: 2,
        })
        n++
      }
    }
  if (n !== k * k) throw new Error(`Aula 15: são ${n} cópias, e não ${k * k}.`)
  return s
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Bases diferentes e porcentagens de trás para frente',
    assunto: 'Porcentagem',
    ideia:
      'Toda porcentagem é de uma **base**: o valor antes daquela mudança. Depois da mudança, a base é outra. Antes da conta, pergunte: por cento de quê?',
    partes: [
      {
        t: 'Por cento de quê?',
        antes: [
          'O ingresso custava R$ 50. No segundo lote, subiu 20%. Na porta, teve 20% de desconto. Debinha acha que ele volta a R$ 50. **Os dois 20% valem a mesma quantia?**',
        ],
        fig: desenho(
          640,
          196,
          'Três barras na mesma escala. A de 50 tem 10 colunas de 5. A do segundo lote ganha 2 colunas de 5 e vai a 60. Na porta, a barra de 60 tem 10 colunas de 6, e saem 2: ficam 48',
          txt(86, 28, '1º lote', { t: 17, a: 'end' }),
          colunas(96, 4, 10, 38, '5', () => 'azulClaro'),
          txt(566, 28, 'R$ 50', { t: 20, a: 'start' }),
          txt(86, 86, '2º lote', { t: 17, a: 'end' }),
          colunas(96, 62, 12, 38, '5', (i) => (i < 10 ? 'azulClaro' : 'amarelo')),
          txt(566, 86, 'R$ 60', { t: 20, a: 'start' }),
          txt(552, 116, '+ 20% de 50 = + 10', { t: 17, a: 'end' }),
          txt(86, 158, 'na porta', { t: 17, a: 'end' }),
          colunas(96, 134, 10, 45.6, '6', () => 'azulClaro', 2),
          txt(566, 158, 'R$ 48', { t: 20, a: 'start' }),
          txt(552, 188, '− 20% de 60 = − 12', { t: 17, a: 'end', c: 'coral' }),
        ),
        depois: [
          'Não. O desconto é sobre o preço novo: a base é 60, e 20% de 60 são R$ 12. Na porta, o ingresso saiu por **R$ 48**. Por cento quer dizer “em cada cem”: 20% de uma base B são {{20|100}} × B. Se a base muda, a quantia muda.',
        ],
      },
      {
        t: 'Passo a passo ou por fatores',
        antes: [
          'Dedé vendia uma camiseta por R$ 40. Aumentou 50% e, na promoção, deu 20% de desconto. **Dá para juntar as duas mudanças numa só?**',
        ],
        fig: desenho(
          640,
          188,
          'O preço vai de 40 para 60, vezes 1,5, e de 60 para 48, vezes 0,8. Direto, vai de 40 para 48, vezes 1,2. Na volta, de 48 para 40, divide por 1,2',
          seta(86, 58, 554, 58, { curva: 24, b: 'azul' }),
          txt(320, 24, '1,5 × 0,8 = 1,2', { t: 20, c: 'azul' }),
          cartao(46, 66, '40', { c: 'azulClaro', w: 80, h: 52, t: 26 }),
          cartao(280, 66, '60', { c: 'papel', w: 80, h: 52, t: 26 }),
          cartao(514, 66, '48', { c: 'amareloClaro', w: 80, h: 52, t: 26 }),
          seta(134, 98, 272, 98, { b: 'noite', e: 2.6 }),
          txt(203, 88, '× 1,5', { t: 20 }),
          txt(203, 118, '100% + 50%', { t: 16, c: 'cinza' }),
          seta(368, 98, 506, 98, { b: 'noite', e: 2.6 }),
          txt(437, 88, '× 0,8', { t: 20 }),
          txt(437, 118, '100% − 20%', { t: 16, c: 'cinza' }),
          txt(320, 138, '40 + 20', { t: 16, c: 'cinza' }),
          txt(554, 138, '60 − 12', { t: 16, c: 'cinza' }),
          seta(508, 148, 90, 126, { curva: -15, b: 'coral' }),
          txt(300, 184, 'de volta: 48 ÷ 1,2 = 40', { t: 19, c: 'coral' }),
        ),
        depois: [
          'Dá. Debinha foi passo a passo. Dedé usou fatores: mais 50% é × 1,5, e menos 20% é × 0,8. Juntos, dão **× 1,2**, para qualquer preço. O fator também anda para trás: 48 ÷ 1,2 = 40. Voltar é **dividir pelo fator**. Tirar 20% de 48 não daria 40.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a base do segundo mês',
      quem: B,
      diz: 'Em maio foram 10% a menos: 10% de 80 são 8. Colhemos 92 quilos.',
      fig: revisao(
        [
          'A horta colheu 80 kg em março, 25% a mais em abril e, em maio, 10% a',
          'menos que em abril. Quantos quilos a turma colheu em maio?',
        ],
        ['Abril: 80 + 25% de 80 = 100.', 'Maio: 10% de 80 = 8.', '100 − 8 = 92. Resposta: 92 kg.'],
        { errada: 2, nova: 'Maio: 10% de 100 = 10. Resposta: 100 − 10 = 90 kg.' },
      ),
      p: [
        'O enunciado diz a menos **que em abril**: a base é 100, e não os 80 de março. O critério é perguntar “10% de quê?” antes da conta. Os fatores confirmam: 80 × 1,25 × 0,9 = 90.',
      ],
    },
    lembre: 'Cada porcentagem tem a sua base. Para voltar, **divida pelo fator**.',
    vez: [
      {
        p: 'Uma mochila de R$ 150 subiu 20% e depois teve 10% de desconto. Quanto ela custa agora?',
        r: '150 × 1,2 = 180, e 180 × 0,9 = **R$ 162**.',
      },
      {
        p: 'Depois de um aumento de 30%, um jogo passou a custar R$ 91. Quanto custava antes? Por que não basta tirar 30% de 91?',
        linhas: 2,
        r: '91 ÷ 1,3 = **R$ 70**. O aumento foi 30% de 70, que são 21. Tirar 30% de 91 usaria outra base e daria R$ 63,70.',
      },
      {
        p: 'Um preço sobe 25% e depois cai 20%. Dedé diz que ele sempre volta ao começo, seja qual for o preço. Ele está certo? E se caísse 25%?',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Está certo.** 1,25 × 0,8 = 1, e multiplicar por 1 não muda preço nenhum. Com queda de 25%, **não volta**: 1,25 × 0,75 = 0,9375, que é menor que 1.',
      },
    ],
    jogo: ['intermediario', 'Desfazer a variação'],
  },
  {
    titulo: 'Razões, proporcionalidade e situações que não são proporcionais',
    assunto: 'Escala',
    ideia:
      'Escala é uma **razão**: 1 : 4\u00a0000 quer dizer que 1 cm no mapa vale 4\u00a0000 cm de verdade. A unidade é a mesma dos dois lados.',
    partes: [
      {
        t: 'A escala é uma razão',
        antes: [
          'No mapa do parque, na escala 1\u00a0:\u00a04\u00a0000, a trilha mede 5 cm. Debinha fez 5 × 4\u00a0000 = 20\u00a0000 e disse: 20 km. **Um passeio da escola teria 20 km a pé?**',
        ],
        fig: desenho(
          640,
          184,
          'A trilha de 5 centímetros no mapa: cada centímetro vale 4\u00a0000 centímetros, ou 40 metros. Embaixo, 5 centímetros vezes 4\u00a0000 dão 20\u00a0000 centímetros, e dividir por 100 dá 200 metros',
          txt(60, 24, 'mapa', { t: 17, a: 'end' }),
          txt(60, 62, 'real', { t: 17, a: 'end' }),
          ...Array.from(
            { length: 5 },
            (_, i) =>
              ret(72 + i * 110, 4, 110, 30, { c: 'coralClaro', b: 'noite', e: 2 }) +
              txt(127 + i * 110, 26, '1 cm', { t: 18 }) +
              ret(72 + i * 110, 40, 110, 32, { c: 'azulClaro', b: 'noite', e: 2 }) +
              txt(127 + i * 110, 62, '4\u00a0000 cm', { t: 18 }),
          ),
          cartao(40, 94, '5 cm', { c: 'coralClaro', w: 100, h: 42, t: 21 }),
          seta(150, 115, 232, 115, { b: 'noite', e: 2.6 }),
          txt(190, 106, '× 4\u00a0000', { t: 17 }),
          cartao(242, 94, '20\u00a0000 cm', { c: 'azulClaro', w: 140, h: 42, t: 21 }),
          seta(392, 115, 474, 115, { b: 'noite', e: 2.6 }),
          txt(432, 106, '÷ 100', { t: 17 }),
          cartao(484, 94, '200 m', { c: 'amarelo', w: 110, h: 42, t: 21 }),
          txt(90, 168, 'c', { t: 23, c: 'azul' }),
          txt(190, 168, '× n', { t: 23, c: 'azul' }),
          txt(312, 168, '= d', { t: 23, c: 'azul' }),
          txt(396, 167, '100 cm fazem 1 m', { t: 17, a: 'start', c: 'cinza' }),
        ),
        depois: [
          'Não: os 20\u00a0000 são **centímetros**, ou 200 m. Em geral, **d = c × n**: c é a medida no mapa, n é o número da escala, e d, a distância real, em cm. Se c dobra, d dobra: são proporcionais. O tempo da caminhada pode não ser: subir demora mais.',
        ],
      },
      {
        t: 'O atalho e a fórmula',
        antes: [
          'Num mapa 1 : 2 000, a lanchonete fica a 6 cm do portão. Num folheto 1 : 6 000, o mirante fica a 3 cm. Dedé diz: “A escala é o triplo, então a distância é o triplo.” **É mesmo?**',
        ],
        fig: desenho(
          640,
          168,
          'Lanchonete: 6 centímetros vezes 2\u00a0000 dá 120 metros. Mirante: 3 centímetros vezes 6\u00a0000 dá 180 metros. De uma para a outra, c foi dividido por 2, n foi multiplicado por 3 e d, por 1,5',
          txt(190, 18, 'c: no mapa', { t: 17, c: 'cinza' }),
          txt(388, 18, 'n: escala', { t: 17, c: 'cinza' }),
          txt(545, 18, 'd = c × n', { t: 17, c: 'cinza' }),
          ret(4, 30, 632, 40, { c: 'papel', r: 8 }),
          escala(50, 'lanchonete', 6, '2\u00a0000', '12\u00a0000 cm = 120 m', 'coral'),
          ret(4, 116, 632, 40, { c: 'papel', r: 8 }),
          escala(136, 'mirante', 3, '6\u00a0000', '18\u00a0000 cm = 180 m', 'azul'),
          ...(
            [
              [190, '÷ 2'],
              [388, '× 3'],
              [545, '× 1,5'],
            ] as [number, string][]
          ).map(
            ([x, s]) =>
              seta(x - 14, 76, x - 14, 110, { b: 'noite', e: 2.6 }) +
              txt(x, 100, s, { t: 20, a: 'start', c: 'azul' }),
          ),
        ),
        depois: [
          'Não: o triplo seria 360 m, e são **180 m**. O n triplicou, mas o c caiu pela metade: 3 ÷ 2 = 1,5. O atalho só vale quando **a medida no mapa é a mesma**. A fórmula serve em qualquer caso.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a unidade da planta',
      quem: D,
      diz: 'São 6\u00a0000 cm. Divido por 1\u00a0000: o corredor tem 6 metros.',
      fig: revisao(
        [
          'Na planta da escola, na escala 1 : 500, o corredor das oito salas mede',
          '12 cm. Quantos metros ele tem de verdade?',
        ],
        [
          '1 : 500: 1 cm vale 500 cm.',
          '12 × 500 = 6\u00a0000 cm.',
          '1 m tem 1\u00a0000 cm: 6\u00a0000 ÷ 1\u00a0000 = 6 m.',
        ],
        { errada: 3, nova: '1 m tem 100 cm: 6\u00a0000 ÷ 100 = 60 m.' },
      ),
      p: [
        'Dá para desconfiar: num corredor de 6 m não cabem oito salas. O critério é conferir **a unidade e o tamanho** do resultado. Confira na volta: 60 m são 6\u00a0000 cm, e 6\u00a0000 ÷ 500 = 12 cm.',
      ],
    },
    lembre: 'A conta c × n sai em centímetros. Para metros, divida por **100**.',
    vez: [
      {
        p: 'Num mapa na escala 1 : 1 500, a escola fica a 8 cm da biblioteca. Quantos metros são de verdade?',
        r: '8 × 1\u00a0500 = 12\u00a0000 cm, e 12\u00a0000 ÷ 100 = **120 m**.',
      },
      {
        p: 'Uma quadra tem 28 m de comprimento. Numa planta na escala 1 : 400, quantos centímetros ela mede? Confira na volta.',
        linhas: 2,
        r: '28 m são 2\u00a0800 cm, e 2\u00a0800 ÷ 400 = **7 cm**. Na volta: 7 × 400 = 2\u00a0800 cm = 28 m.',
      },
      {
        p: 'Uma corrida custa R$ 6 fixos mais R$ 3 por quilômetro. O preço é proporcional à distância? Justifique com dois exemplos.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** 2 km custam 6 + 6 = R$ 12, e 4 km custam 6 + 12 = R$ 18. A distância dobrou, e o preço não: os R$ 6 fixos não dobram. Outros exemplos servem.',
      },
    ],
    jogo: ['basico', 'Um prédio dentro da maquete'],
  },
  {
    titulo: 'Ligar tabelas, expressões e gráficos',
    assunto: 'Funções',
    ideia:
      'Uma regra leva cada **entrada** a uma única **saída**. Duas regras empatam quando a mesma entrada dá a mesma saída.',
    partes: [
      {
        t: 'Dois planos, um empate',
        antes: [
          'O plano de celular de Dedé cobra R$ 10 mais R$ 2 por giga. O de Debinha, R$ 16 mais R$ 1 por giga. Dedé diz: “O meu começa em 10, então é sempre mais barato.” **É mesmo?**',
        ],
        fig: desenho(
          640,
          218,
          'À esquerda, a tabela com os preços: com 0 giga, 10 e 16; com 6, 22 e 22; com 7, 24 e 23. À direita, as duas retas se cruzam no ponto 6 gigas, 22 reais',
          tabela(
            10,
            6,
            [74, 92, 92],
            [
              ['x', 'f(x)', 'g(x)'],
              ['gigas', 'Dedé', 'Debinha'],
              [0, 10, 16],
              [5, 20, 21],
              [6, 22, 22],
              [7, 24, 23],
            ],
            {
              h: 32,
              t: 18,
              marca: (l, c) =>
                l === 1
                  ? 'azulClaro'
                  : l === 4
                    ? 'amarelo'
                    : l === 5 && c === 1
                      ? 'coralClaro'
                      : null,
            },
          ),
          seta(gx(0), gy(0), gx(8) + 24, gy(0), { b: 'noite', e: 2.4 }),
          seta(gx(0), gy(0), gx(0), 4, { b: 'noite', e: 2.4 }),
          txt(gx(0) + 10, 14, 'reais', { t: 16, a: 'start', c: 'cinza' }),
          txt(gx(8) + 26, gy(0) + 22, 'gigas', { t: 16, a: 'end', c: 'cinza' }),
          traco(
            [
              [gx(0), gy(22)],
              [gx(6), gy(22)],
              [gx(6), gy(0)],
            ],
            { b: 'cinza', e: 2, tracejado: true },
          ),
          traco(
            [
              [gx(0), gy(10)],
              [gx(8), gy(26)],
            ],
            { b: 'azul', e: 4 },
          ),
          traco(
            [
              [gx(0), gy(16)],
              [gx(8), gy(24)],
            ],
            { b: 'coral', e: 4 },
          ),
          circ(gx(6), gy(22), 7, { c: 'amarelo', b: 'noite', e: 2.4 }),
          txt(gx(0) - 8, gy(22) + 6, '22', { t: 17, a: 'end' }),
          txt(gx(0) - 8, gy(16) + 6, '16', { t: 17, a: 'end', c: 'coral' }),
          txt(gx(0) - 8, gy(10) + 6, '10', { t: 17, a: 'end', c: 'azul' }),
          txt(gx(6), gy(0) + 22, '6', { t: 18 }),
          txt(gx(2.4), gy(10.4), 'f: Dedé', { t: 17, a: 'start', c: 'azul' }),
          txt(gx(0.3), gy(22) + 18, 'g: Debinha', { t: 15, a: 'start', c: 'coral' }),
        ),
        depois: [
          'Não: com 7 gigas, o dele custa R$ 24, e o dela, R$ 23. As regras são **f(x) = 2x + 10** e **g(x) = x + 16**. Elas empatam quando 2x + 10 = x + 16, ou seja, **x = 6** gigas. O 6 é a entrada; o 22 é a saída, o preço no empate.',
        ],
      },
      {
        t: 'A tabela ou a distância',
        antes: [
          'O 9º A tem 12 cestas e junta 3 por semana. O 9º B tem 20 e junta 1. Uma colega viu as semanas 0 e 1 e concluiu: o 9º B sempre terá mais. **Como testar?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, a tabela das semanas 0 a 4: a diferença vai de 8 a 6, 4, 2 e 0. À direita, a conta pela diferença: 8 dividido por 2 dá 4 semanas',
          txt(204, 16, 'Debinha: continuar a tabela', { t: 17, c: 'cinza' }),
          tabela(
            10,
            28,
            [108, 56, 56, 56, 56, 56],
            [
              ['semana', 0, 1, 2, 3, 4],
              ['9º A', 12, 15, 18, 21, 24],
              ['9º B', 20, 21, 22, 23, 24],
              ['diferença', 8, 6, 4, 2, 0],
            ],
            {
              h: 35,
              t: 18,
              marca: (l, c) => (c === 0 ? 'azulClaro' : l && c === 5 ? 'amarelo' : null),
            },
          ),
          divisa(414, 6, 172),
          txt(530, 16, 'Dedé: a diferença', { t: 17, c: 'cinza' }),
          quadro(428, 28, 204, ['20 − 12 = 8', '3 − 1 = 2 por semana', '8 ÷ 2 = 4 semanas'], {
            t: 19,
            h: 140,
          }),
        ),
        depois: [
          'Um contraexemplo derruba o “sempre”: na semana 4, as duas têm 24. Dedé olhou a diferença: começa em 8, cai 2 por semana e zera em 8 ÷ 2 = **4**. Se as duas juntassem o mesmo por semana, a diferença não mudaria: nunca haveria empate.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: quilômetros ou reais?',
      quem: B,
      diz: 'Os dois aplicativos dão 17. Então empatam em 17 quilômetros.',
      fig: revisao(
        [
          'Um aplicativo cobra R$ 5 mais R$ 3 por quilômetro. O outro, R$ 9 mais',
          'R$ 2 por quilômetro. Com quantos quilômetros os dois custam o mesmo?',
        ],
        [
          'f(x) = 3x + 5 e g(x) = 2x + 9.',
          'Pela tabela, em x = 4 os dois dão 17.',
          'Resposta: empatam em 17 km.',
        ],
        { errada: 3, nova: 'Resposta: empatam em 4 km, e cada corrida custa R$ 17.' },
      ),
      p: [
        'O critério é dar **a unidade** a cada número: o 4 são quilômetros, a entrada, e o 17 são reais, a saída. O teste mostra o engano: com 17 km, as corridas custariam R$ 56 e R$ 43.',
      ],
    },
    lembre: '“Quando empatam?” pede a entrada. “Quanto custa?” pede a saída.',
    vez: [
      {
        p: 'A regra é f(x) = 4x + 3. Quanto vale f(5)? E que entrada dá a saída 31?',
        r: 'f(5) = 4 × 5 + 3 = **23**. Para a saída 31: 4x + 3 = 31, 4x = 28 e **x = 7**.',
      },
      {
        p: 'Um tanque tem 50 litros e perde 4 por minuto. Outro tem 8 litros e ganha 3 por minuto. Em que minuto empatam? Com quantos litros?',
        linhas: 2,
        r: 'A diferença é 42 e cai 4 + 3 = 7 por minuto: 42 ÷ 7 = **6 minutos**. Nessa hora, 50 − 24 = **26 litros** e 8 + 18 = 26.',
      },
      {
        p: 'Dedé diz: “Duas regras diferentes sempre empatam em alguma entrada.” Escreva duas regras que mostram que ele está errado e explique.',
        linhas: 3,
        onde: 'Contraexemplo:',
        r: 'Por exemplo, **f(x) = 2x + 5 e g(x) = 2x + 1**. As duas sobem 2 a cada passo, e a diferença é sempre 4: nunca zera. Serve qualquer par com a mesma subida e começos diferentes.',
      },
    ],
    jogo: ['intermediario', 'As duas máquinas empatam'],
  },
  {
    titulo: 'Pontos e movimentos no plano',
    assunto: 'Coordenadas',
    ideia:
      'O par (x, y) é um endereço: x diz quanto andar na horizontal, e y, quanto subir. A **distância** entre dois pontos é a reta, e não o caminho pela malha.',
    partes: [
      {
        t: 'O endereço e a distância',
        antes: [
          'No jogo de Dedé, o robô sai de A = (0, 0), e o baú está em B = (8, 6). O robô anda 8 e sobe 6. Debinha anota: a distância é 8 + 6 = 14. **É mesmo?**',
        ],
        fig: desenho(
          640,
          178,
          'À esquerda, a malha com A na origem e B em 8, 6: o caminho anda 8 e sobe 6, e a reta liga A a B. À direita, os quadrados sobre os lados: 64 mais 36 é igual a 100',
          naMalha(30, 18, 21, '8', '6', '?'),
          divisa(252, 4, 174),
          malha(266, 46, 8, 8, 11, () => 'coralClaro'),
          txt(310, 160, '8 × 8 = 64', { t: 17, c: 'coral' }),
          txt(371, 100, '+', { t: 24 }),
          malha(390, 68, 6, 6, 11, () => 'coralClaro'),
          txt(424, 160, '6 × 6 = 36', { t: 17, c: 'coral' }),
          txt(481, 100, '=', { t: 24 }),
          malha(504, 24, 10, 10, 11, () => 'azulClaro'),
          txt(561, 160, '100 = 10 × 10', { t: 17, c: 'azul' }),
        ),
        depois: [
          'Não: 14 é o **caminho** pela malha, e a reta AB é mais curta. O quadrado sobre ela cobre a soma dos outros dois: 64 + 36 = 100 = 10 × 10. Então **AB = 10**. A aula 16 mostra por que essa soma vale. E a ordem importa: (6, 8) é outro ponto.',
        ],
      },
      {
        t: 'Refazer as contas ou usar o fator',
        antes: [
          'Na fase 2, o mapa cresceu: cada quadrado vale 2, e o baú fica em B = (16, 12). Dedé quer refazer as contas com os quadrados. **Existe um jeito mais rápido?**',
        ],
        fig: desenho(
          640,
          190,
          'O triângulo de lados 8, 6 e 10, a seta vezes 2 e o triângulo de lados 16, 12 e 20. Embaixo, as contas dos quadrados: 256 mais 144 é 400, que é 20 vezes 20',
          naMalha(40, 26, 13, '8', '6', '10', 'azulClaro'),
          seta(196, 66, 304, 66, { b: 'noite' }),
          txt(248, 54, '× 2', { t: 23 }),
          naMalha(340, 6, 20, '16', '12', '10 × 2 = 20', 'azulClaro'),
          linhas(68, 160, ['Dedé: 256 + 144 = 400,', 'e 400 = 20 × 20'], {
            t: 18,
            a: 'start',
            c: 'cinza',
          }),
        ),
        depois: [
          'Existe: Debinha viu o triângulo de antes **ampliado**. Os dois lados foram × 2, e a reta também: 10 × 2 = **20**. Já os quadrados foram × 4: de 100 a 400. O fator só vale se os dois lados mudam **pelo mesmo número**.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o fator da rampa',
      quem: D,
      diz: 'Os quadrados ficam 16 vezes maiores. Então a rampa mede 5 × 16 = 80.',
      fig: revisao(
        [
          'Na malha da maquete, uma rampa de skate anda 4, sobe 3 e mede 5.',
          'Na praça, os dois lados serão 4 vezes maiores. Quanto medirá a rampa?',
        ],
        [
          'Maquete: lados 4 e 3, rampa 5.',
          'Na praça: lados 16 e 12.',
          'A rampa fica × 16: 5 × 16 = 80.',
        ],
        { errada: 3, nova: 'A rampa fica × 4, como os lados: 5 × 4 = 20.' },
      ),
      p: [
        'Desconfie: a rampa nunca passa dos dois lados juntos, 16 + 12 = 28. O 16 é o fator das **áreas** dos quadrados. A rampa é um comprimento, como os lados. Confira: 256 + 144 = 400 = 20 × 20.',
      ],
    },
    lembre: 'Lados × k, reta × k. O k × k é só para as áreas dos quadrados.',
    vez: [
      {
        p: 'De A = (0, 0) até B = (15, 8): quanto mede o caminho pela malha, e qual é a distância em linha reta?',
        onde: 'Caminho e distância:',
        r: 'Caminho: 15 + 8 = **23**. Reta: 225 + 64 = 289 = 17 × 17, então a distância é **17**.',
      },
      {
        p: 'Agora o ponto é C = (45, 24). Sem fazer os quadrados, ache a distância de A até C. Que fator você usou?',
        linhas: 2,
        r: '45 = 15 × 3 e 24 = 8 × 3: os dois lados foram × 3. A reta também: 17 × 3 = **51**.',
      },
      {
        p: 'Com lados 3 e 4, a reta mede 5. Dedé dobrou só o 3 e disse: a reta passa a medir 10. Justifique, com os quadrados, se ele está certo.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não está.** Os lados viraram 6 e 4, e 36 + 16 = 52. Para a reta medir 10, a soma teria de ser 10 × 10 = 100. Só um lado mudou, e o fator não vale.',
      },
    ],
    jogo: ['intermediario', 'Em linha reta desde a origem'],
  },
  {
    titulo: 'Mesma forma, medidas que mudam por fatores',
    assunto: 'Semelhança',
    ideia:
      'Ampliar pelo fator k multiplica todo comprimento por k. A **área** cresce em duas direções: vai vezes k e, de novo, vezes k.',
    partes: [
      {
        t: 'O lado triplica, e a tinta?',
        antes: [
          'O logotipo do grêmio é um triângulo. No banner, cada lado será 3 vezes maior. Dedé pensa: lado × 3, tinta × 3. **Três latas bastam no lugar de uma?**',
        ],
        fig: desenho(
          640,
          186,
          'O triângulo pequeno, a seta vezes 3 e o triângulo grande coberto por 9 cópias do pequeno, em fileiras de 1, 3 e 5',
          poli(logo(54, 132, 1), { c: 'azulClaro', b: 'noite', e: 2.5 }),
          txt(85, 160, '1 lata', { t: 19 }),
          seta(146, 104, 226, 104, { b: 'noite' }),
          txt(184, 92, 'k = 3', { t: 20 }),
          coberto(256, 164, 3),
          txt(462, 36, '1 cópia', { t: 18, a: 'start' }),
          txt(462, 89, '3 cópias', { t: 18, a: 'start' }),
          txt(462, 142, '5 cópias', { t: 18, a: 'start' }),
          txt(462, 178, '1 + 3 + 5 = 9', { t: 20, a: 'start', c: 'azul' }),
        ),
        depois: [
          'Não: tinta cobre **área**. Em cada lado cabem 3 cópias, e o banner leva 3 × 3 = **9** latas. Em geral: comprimento × k, área × k × k. A razão tem de ser a mesma em todos os lados. Somar 1 muda a forma: de 2 por 4 para 3 por 5, {{3|2}} não é {{5|4}}.',
        ],
      },
      {
        t: 'Recalcular ou usar o fator',
        antes: [
          'Dedé vai imprimir um adesivo triangular de base 6 cm e altura 5 cm e outro com cada medida 3 vezes maior. **Qual é a área do grande?**',
        ],
        fig: desenho(
          640,
          180,
          'O adesivo pequeno, de base 6 e altura 5, tem área 15. O grande tem base 18 e altura 15. Debinha faz 18 vezes 15 dividido por 2, e Dedé, 15 vezes 9: os dois acham 135',
          poli(
            [
              [40, 118],
              [94, 118],
              [60, 73],
            ],
            { c: 'azulClaro', b: 'noite', e: 2.5 },
          ),
          traco(
            [
              [60, 73],
              [60, 118],
            ],
            { b: 'coral', e: 2, tracejado: true },
          ),
          txt(67, 138, '6', { t: 18 }),
          txt(74, 109, '5', { t: 17, c: 'coral' }),
          txt(84, 168, '6 × 5 ÷ 2 = 15', { t: 18 }),
          seta(128, 92, 186, 92, { b: 'noite' }),
          txt(155, 80, '× 3', { t: 20 }),
          poli(
            [
              [204, 146],
              [366, 146],
              [264, 11],
            ],
            { c: 'amareloClaro', b: 'noite', e: 2.5 },
          ),
          traco(
            [
              [264, 11],
              [264, 146],
            ],
            { b: 'coral', e: 2, tracejado: true },
          ),
          txt(285, 168, '18', { t: 19 }),
          txt(282, 106, '15', { t: 19, c: 'coral' }),
          quadro(396, 4, 234, ['Debinha recalcula:', '18 × 15 ÷ 2 = 135'], { t: 20, h: 78 }),
          quadro(396, 94, 234, ['Dedé usa o fator:', '15 × 3 × 3 = 135'], {
            t: 20,
            h: 78,
            fundo: 'azulClaro',
          }),
        ),
        depois: [
          '**135 cm²**, pelos dois jeitos. Debinha precisou da base e da altura do grande. Dedé só multiplicou a área do pequeno pelo fator. O jeito dele serve até para uma figura de borda curva, sem base nem altura, desde que **todas as medidas** mudem pelo mesmo k.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a moldura e o vidro',
      quem: B,
      diz: 'A moldura dobra. Então o vidro também dobra: 400 × 2 = 800.',
      fig: revisao(
        [
          'A foto do time é um quadrado de 20 cm de lado. A ampliada terá 40 cm.',
          'De quanta moldura e de quanto vidro ela precisa?',
        ],
        [
          'Lado: 20 → 40 cm (× 2).',
          'Moldura: 80 → 160 cm (× 2).',
          'Vidro também × 2: 400 × 2 = 800 cm².',
        ],
        {
          errada: 3,
          nova: 'Vidro × 2 × 2: 400 × 4 = 1\u00a0600 cm².',
          w: 440,
          ao: (y) =>
            malha(490, y + 1, 2, 2, 50, (c, r) => (c + r === 1 ? 'azulClaro' : null)) +
            linhas(540, y + 118, ['4 cópias'], { t: 16, c: 'cinza' }),
        },
      ),
      p: [
        'A moldura é comprimento e dobra mesmo. O vidro é área: no quadrado de 40 cabem **quatro** cópias do de 20, duas em cada direção. O critério é cobrir com cópias. Confira: 40\u00a0×\u00a040\u00a0=\u00a01\u00a0600.',
      ],
    },
    lembre: 'A medida contorna ou cobre? Contorno × k. Cobertura × k × k.',
    vez: [
      {
        p: 'Uma figura tem área de 7 cm². Todas as medidas dela ficam 4 vezes maiores. Qual é a nova área?',
        r: 'A área vai × 4 × 4 = × 16: 7 × 16 = **112 cm²**.',
      },
      {
        p: 'Uma foto de 10 cm por 15 cm será ampliada sem deformar, e o lado de 10 vira 30. Quanto mede o outro lado? A área fica quantas vezes maior?',
        linhas: 2,
        r: 'k = 30 ÷ 10 = 3. O outro lado mede 15 × 3 = **45 cm**. A área fica 3 × 3 = **9 vezes** maior: de 150 para 1\u00a0350 cm².',
      },
      {
        p: 'Dedé soma 3 cm a cada lado de um retângulo de 3 cm por 6 cm. A forma continua a mesma? Para que retângulos somar daria certo?',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não continua.** O novo tem 6 por 9: um lado foi × 2, e o outro, × 1,5. Só daria certo com lados iguais, no **quadrado**: os dois lados mudariam pelo mesmo fator.',
      },
    ],
    jogo: ['basico', 'Um quadrado de lado dobrado'],
  },
]
