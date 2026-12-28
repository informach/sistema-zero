import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  flor,
  linhas,
  malha,
  poli,
  regua,
  ret,
  rosto,
  seta,
  sorvete,
  traco,
  txt,
} from '../pecas'
import { type Ponto, plano } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const ROSA = '#f29ac0'
const LISO = { b: 'noite', e: 2 } as const

const bandeirinha = (x: number, y: number) =>
  traco(
    [
      [x, y],
      [x, y - 40],
    ],
    { e: 3 },
  ) +
  poli(
    [
      [x, y - 40],
      [x + 26, y - 31],
      [x, y - 22],
    ],
    { c: 'coral', ...LISO },
  )

// ── Mapa em casas ───────────────────────────────────────────────────────────────────────────────

const LETRAS = 'ABCDEFGH'
type Lugar = [casa: string, peca: (x: number, y: number) => string]
/** O centro de uma casa como C4: a letra diz a coluna, e o número, a linha, contada do alto. */
const naCasa = (casa: string, x: number, y: number, l: number): [number, number] => [
  x + (LETRAS.indexOf(casa[0]!) + 0.5) * l,
  y + (Number(casa.slice(1)) - 0.5) * l,
]
const mapa = (
  x: number,
  y: number,
  l: number,
  cols: number,
  lins: number,
  lugares: Lugar[],
  pinta: (c: number, li: number) => Cor = () => 'papel',
) =>
  malha(x, y, cols, lins, l, pinta) +
  Array.from({ length: cols }, (_, c) => txt(x + (c + 0.5) * l, y - 8, LETRAS[c]!, { t: 18 })).join(
    '',
  ) +
  Array.from({ length: lins }, (_, li) =>
    txt(x - 14, y + (li + 0.5) * l + 6, li + 1, { t: 18 }),
  ).join('') +
  lugares.map(([casa, peca]) => peca(...naCasa(casa, x, y, l))).join('')
const toboga = (x: number, y: number) =>
  traco(
    [
      [x - 13, y + 15],
      [x - 13, y - 14],
      [x - 5, y - 14],
      [x - 5, y + 15],
    ],
    { e: 2.6 },
  ) +
  [-5, 4, 12]
    .map((d) =>
      traco(
        [
          [x - 13, y + d],
          [x - 5, y + d],
        ],
        { e: 2 },
      ),
    )
    .join('') +
  caminho(
    `M${x - 5} ${y - 13} Q${x + 4} ${y - 10} ${x + 5} ${y + 2} Q${x + 7} ${y + 14} ${x + 17} ${y + 14}`,
    {
      b: 'azul',
      e: 6,
    },
  )
const lanche = (x: number, y: number) =>
  caminho(
    `M${x - 14} ${y - 2} Q${x - 14} ${y - 14} ${x} ${y - 14} Q${x + 14} ${y - 14} ${x + 14} ${y - 2} Z`,
    {
      c: 'madeira',
      ...LISO,
    },
  ) +
  ret(x - 15, y - 1, 30, 5, { c: '#8fd4a8' }) +
  ret(x - 14, y + 3, 28, 5, { c: '#7a3b12' }) +
  ret(x - 14, y + 7, 28, 7, { c: 'madeira', r: 3, ...LISO })

const RUA: Cor = 'linha'
/** Rua deitada ou em pé, de ponta redonda. */
const rua = ([a, b]: Ponto, [c, d]: Ponto) =>
  ret(Math.min(a, c) - 12, Math.min(b, d) - 12, Math.abs(c - a) + 24, Math.abs(d - b) + 24, {
    c: RUA,
    r: 12,
  })
/**
 * O cruzamento da sorveteria. `gira` mostra o mesmo mapa de cabeça para baixo: tudo dá meia-volta em
 * torno da esquina, e só os desenhos e as letras continuam em pé.
 */
const cruzamento = (cx: number, cy: number, gira: boolean, titulo: string) => {
  const s = gira ? -1 : 1
  const em = (dx: number, dy: number): Ponto => [cx + s * dx, cy + s * dy]
  const [x1, y1] = em(0, -58)
  const [a, b] = [em(0, -37), em(0, -13)]
  const [c, d] = [em(-16, 0), em(-78, 0)]
  const [px, py] = em(92, -36)
  const [lx, ly] = em(-60, gira ? 22 : 32)
  return (
    rua(em(0, -72), em(0, 32)) +
    rua(em(-104, 0), em(118, 0)) +
    rosto(B, x1, y1, 17, 'coralClaro') +
    seta(...a, ...b, { b: 'azul', e: 4 }) +
    seta(...c, ...d, { b: 'coral', e: 4 }) +
    txt(lx, ly, 'direita dela', { t: 16, c: 'coral' }) +
    `<g transform="translate(${px} ${py - (gira ? 11 : 24)}) scale(0.75)">${sorvete(0, 0, ROSA, 'granulado')}</g>` +
    txt(cx, 160, titulo, { t: 17 })
  )
}

// ── Pontos na malha ─────────────────────────────────────────────────────────────────────────────

/** O lugar escrito com dois números: o primeiro em coral, para a direita, e o segundo em azul, para cima. */
const par = (x: number, y: number, [a, b]: Ponto, t = 28) =>
  txt(x - t * 1.28, y, '(', { t }) +
  txt(x - t * 0.72, y, a, { t, c: 'coral' }) +
  txt(x - t * 0.22, y, ',', { t }) +
  txt(x + t * 0.36, y, b, { t, c: 'azul' }) +
  txt(x + t * 0.92, y, ')', { t })
const zero = (x: number, y: number, p: number, alto: number) =>
  txt(x - 9, y + alto * p + 19, '0', { t: 15, c: 'cinza' })
const drone = (x: number, y: number) =>
  traco(
    [
      [x - 15, y - 5],
      [x + 15, y - 5],
    ],
    { e: 3 },
  ) +
  [-15, 15]
    .map((d) =>
      traco(
        [
          [x + d - 8, y - 11],
          [x + d + 8, y - 11],
        ],
        { e: 3, b: 'azul' },
      ),
    )
    .join('') +
  ret(x - 9, y - 9, 18, 13, { c: 'amarelo', r: 5, ...LISO })
const bau = (x: number, y: number) =>
  ret(x - 14, y - 4, 28, 15, { c: 'madeira', r: 2, ...LISO }) +
  caminho(
    `M${x - 14} ${y - 4} Q${x - 14} ${y - 15} ${x} ${y - 15} Q${x + 14} ${y - 15} ${x + 14} ${y - 4} Z`,
    {
      c: 'madeiraClara',
      ...LISO,
    },
  ) +
  ret(x - 3, y - 6, 6, 7, { c: 'amarelo', b: 'noite', e: 1.4 })

// ── Caminhos ────────────────────────────────────────────────────────────────────────────────────

/** Malha de ruas com um número em cada esquina. `valor(c, l)` conta as esquinas a partir de baixo, à esquerda. */
const ruas = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  valor: (c: number, li: number) => string | number,
  cor: (c: number, li: number) => string = () => 'papel',
) =>
  malha(x, y, cols, lins, l, () => 'papel') +
  Array.from({ length: (cols + 1) * (lins + 1) }, (_, i) => {
    const [c, li] = [i % (cols + 1), Math.floor(i / (cols + 1))]
    const [px, py] = [x + c * l, y + (lins - li) * l]
    return circ(px, py, 15, { c: cor(c, li), ...LISO }) + txt(px, py + 7, valor(c, li), { t: 19 })
  }).join('')
/** Quantos caminhos chegam à esquina (c, li), só para a direita ou para cima. */
const jeitos = (c: number, li: number): number =>
  c === 0 || li === 0 ? 1 : jeitos(c - 1, li) + jeitos(c, li - 1)

// ── Fotos que crescem ───────────────────────────────────────────────────────────────────────────

/** A foto em `cols` por `lins` quadradinhos. O desenho vem na medida [largura, altura] dele e estica junto. */
const foto = (
  x: number,
  base: number,
  l: number,
  cols: number,
  lins: number,
  [w, h]: Ponto,
  dentro: string,
  pinta: (c: number, li: number) => Cor = () => 'papel',
) =>
  malha(x, base - lins * l, cols, lins, l, pinta) +
  `<g transform="translate(${x} ${base - lins * l}) scale(${(cols * l) / w} ${(lins * l) / h})">${dentro}</g>` +
  ret(x, base - lins * l, cols * l, lins * l, { b: 'noite', e: 2.6 }) +
  txt(x + (cols * l) / 2, base + 22, cols, { t: 19, c: 'coral' }) +
  txt(x - 9, base - (lins * l) / 2 + 7, lins, { t: 19, c: 'azul', a: 'end' })
/** Cachorro de orelhas em pé, numa foto de 60 por 100. */
const CACHORRO =
  caminho('M13 97 Q8 58 30 56 Q52 58 47 97 Z', { c: 'madeira', b: 'noite', e: 1.6 }) +
  poli(
    [
      [13, 34],
      [9, 7],
      [28, 20],
    ],
    { c: 'madeira', b: 'noite', e: 1.6 },
  ) +
  poli(
    [
      [47, 34],
      [51, 7],
      [32, 20],
    ],
    { c: 'madeira', b: 'noite', e: 1.6 },
  ) +
  circ(30, 39, 20, { c: 'madeiraClara', b: 'noite', e: 1.6 }) +
  circ(23, 36, 2.6, { c: 'noite' }) +
  circ(37, 36, 2.6, { c: 'noite' }) +
  circ(30, 45, 3.8, { c: 'noite' })
/** Foguete, numa foto de 40 por 100. */
const FOGUETE =
  poli(
    [
      [11, 62],
      [2, 84],
      [12, 80],
    ],
    { c: 'coral', b: 'noite', e: 1.4 },
  ) +
  poli(
    [
      [29, 62],
      [38, 84],
      [28, 80],
    ],
    { c: 'coral', b: 'noite', e: 1.4 },
  ) +
  poli(
    [
      [14, 82],
      [26, 82],
      [20, 97],
    ],
    { c: 'amarelo', b: 'noite', e: 1.2 },
  ) +
  caminho('M20 4 Q32 24 30 82 H10 Q8 24 20 4 Z', { c: 'azulClaro', b: 'noite', e: 1.4 }) +
  circ(20, 38, 5.5, { c: 'papel', b: 'noite', e: 1.4 })
/** Skate, numa foto de 100 por 40. */
const SKATE =
  caminho('M8 10 Q13 21 24 21 H76 Q87 21 92 10', { b: 'coral', e: 6 }) +
  [28, 72].map((x) => circ(x, 29, 6, { c: 'amarelo', b: 'noite', e: 1.8 })).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'A escala do mapa',
    assunto: 'Escala',
    ideia:
      'A escala diz quanto vale, de verdade, cada centímetro do mapa. Meça no mapa, faça a conta e passe para metros.',
    partes: [
      {
        t: 'Cada centímetro do mapa vale muito mais',
        antes: [
          'Dedé olha o mapa das trilhas do parque. Embaixo está escrito: escala 1 para 300, ou 1\u00a0:\u00a0300. Cada centímetro do mapa vale 300 centímetros de verdade. **Quanto mede a trilha até o lago?**',
        ],
        fig: desenho(
          640,
          222,
          'Mapa com uma trilha da entrada até o lago. A régua, com o zero no começo da trilha, marca 5 centímetros. Embaixo de cada centímetro, o valor de verdade: 300, 600, 900, 1.200 e 1.500',
          ret(20, 4, 600, 108, { c: 'verdeClaro', r: 10, ...LISO }),
          txt(560, 28, '1 : 300', { t: 18 }),
          caminho('M560 60 q26 -14 40 6 q16 24 -10 34 q-30 10 -44 -8 q-14 -20 14 -32 Z', {
            c: '#a9d8f5',
            b: 'azul',
            e: 2.4,
          }),
          txt(575, 85, 'lago', { t: 16, c: 'azul' }),
          traco(
            [
              [80, 90],
              [530, 90],
            ],
            { e: 7, b: 'coral' },
          ),
          bandeirinha(80, 88),
          txt(116, 72, 'entrada', { t: 16, a: 'start' }),
          regua(80, 122, 0, 5, 90, { h: 44, t: 17 }),
          ...['300', '600', '900', '1.200', '1.500'].map((s, i) =>
            txt(80 + (i + 1) * 90, 194, s, { t: 17, c: i === 4 ? 'verde' : 'azul' }),
          ),
          txt(305, 217, 'centímetros de verdade', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Primeiro, meça no mapa, com o zero da régua no começo da trilha: 5 cm. Cada centímetro vale 300: 5 × 300 = 1.500. A trilha tem **1.500 centímetros** de verdade.',
        ],
      },
      {
        t: 'De centímetros para metros',
        antes: [
          'Na planta da escola, a escala é 1\u00a0:\u00a0200, e o corredor mede 8 cm. **Quantos metros o corredor tem de verdade?** Lembre: 100 centímetros fazem 1 metro.',
        ],
        fig: desenho(
          640,
          196,
          'O corredor da planta em 8 partes de 1 centímetro, cada uma valendo 2 metros. Dedé fez 8 vezes 200, 1.600 centímetros, 16 metros. Debinha fez 200 centímetros, 2 metros, 8 vezes 2, 16 metros',
          barra(
            40,
            6,
            40,
            Array.from({ length: 8 }, () => [70, '2 m', 'madeiraClara']),
            { t: 17 },
          ),
          ...Array.from({ length: 9 }, (_, i) => txt(40 + i * 70, 66, i, { t: 15, c: 'cinza' })),
          txt(624, 66, 'cm', { t: 15, c: 'cinza' }),
          rosto(D, 40, 106, 26, 'azulClaro'),
          etiqueta(185, 106, '8 × 200 cm', { t: 18, w: 190 }),
          seta(288, 106, 318, 106, { b: 'cinza' }),
          etiqueta(415, 106, '1.600 cm', { t: 18, w: 170 }),
          seta(508, 106, 538, 106, { b: 'cinza' }),
          etiqueta(588, 106, '16 m', { t: 19, w: 84, fundo: 'amarelo' }),
          rosto(B, 40, 166, 26, 'coralClaro'),
          etiqueta(185, 166, '200 cm = 2 m', { t: 18, w: 190, fundo: 'coralClaro' }),
          seta(288, 166, 318, 166, { b: 'cinza' }),
          etiqueta(415, 166, '8 × 2 m', { t: 18, w: 170, fundo: 'coralClaro' }),
          seta(508, 166, 538, 166, { b: 'cinza' }),
          etiqueta(588, 166, '16 m', { t: 19, w: 84, fundo: 'amarelo' }),
        ),
        depois: [
          'Dedé passou para metros no fim. Debinha passou no começo: cada centímetro da planta vale 2 metros. Os dois juntaram os centímetros de cem em cem e acharam **16 metros**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: um metro não tem dez centímetros',
      quem: D,
      diz: 'São 7.000 centímetros. Divido por 10: 700 metros!',
      fig: desenho(
        640,
        106,
        'O caminho da girafa ao leão em 7 partes de 1.000 centímetros. Cada parte são 10 metros, e o caminho todo são 70 metros',
        barra(
          40,
          6,
          38,
          Array.from({ length: 7 }, () => [80, '10 m', 'madeiraClara']),
          { t: 17 },
        ),
        chave(40, 120, 48, '1.000 cm', { t: 16, c: 'cinza' }),
        etiqueta(260, 78, '100 cm = 1 m', { t: 18, w: 160 }),
        etiqueta(490, 78, '7 × 10 m = 70 m', { t: 18, w: 200, fundo: 'amarelo' }),
      ),
      p: [
        'No zoológico, a escala é 1\u00a0:\u00a01.000, e o caminho mede 7 cm no mapa. São mesmo 7.000 cm. Mas um metro tem **100** centímetros, e não 10: são **70 metros**.',
        'Desconfie: 700 metros seriam uns sete campos de futebol.',
      ],
    },
    lembre: 'Para passar de centímetros a metros, junte de 100 em 100.',
    vez: [
      {
        p: 'A escala do mapa é 1\u00a0:\u00a0500. Quantos centímetros a rua tem de verdade?',
        fig: desenho(
          600,
          86,
          'Uma rua no mapa e a régua embaixo. A rua começa no zero e termina no 4',
          traco(
            [
              [90, 14],
              [370, 14],
            ],
            { e: 13, b: 'cinza' },
          ),
          txt(400, 21, 'rua', { t: 17, a: 'start' }),
          regua(90, 34, 0, 6, 70, { h: 46, t: 17 }),
        ),
        onde: 'Centímetros:',
        r: 'A rua mede 4 cm no mapa. Cada centímetro vale 500: 4 × 500 = **2.000 cm**.',
      },
      {
        p: 'Na escala 1\u00a0:\u00a0100, uma sala mede 6 cm na planta. Quantos metros ela tem de verdade?',
        onde: 'Metros:',
        r: 'São 6 × 100 = 600 cm. De 100 em 100, dá **6 metros**.',
      },
      {
        p: 'A escala é 1\u00a0:\u00a0400, e um muro mede 3 cm na planta. Debinha disse: “Ele tem 120 metros”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** São 3 × 400 = 1.200 cm. Um metro tem 100 cm, então o muro tem **12 metros**. Ela dividiu por 10.',
      },
    ],
    jogo: ['basico', 'A formiga no mapa'],
  },
  {
    titulo: 'Onde fica no mapa',
    assunto: 'Mapas',
    ideia:
      'Num mapa em casas, a letra diz a coluna, e o número diz a linha. Na rua, a direita é sempre a de quem anda.',
    partes: [
      {
        t: 'A letra e o número',
        antes: [
          'No parque aquático, a placa avisa: tobogã gigante na casa **C4**. No mapa, cada coluna tem uma letra, e cada linha tem um número. **Onde fica o tobogã?**',
        ],
        fig: desenho(
          640,
          214,
          'Mapa com as colunas de A a E e as linhas de 1 a 4. A coluna C e a linha 4 estão pintadas e se encontram no tobogã. A lanchonete está na coluna B, linha 1',
          mapa(
            60,
            28,
            46,
            5,
            4,
            [
              ['C4', toboga],
              ['B1', lanche],
            ],
            (c, li) =>
              c === 2 && li === 3
                ? 'amarelo'
                : c === 2
                  ? 'azulClaro'
                  : li === 3
                    ? 'amareloClaro'
                    : 'papel',
          ),
          seta(60 + 2.5 * 46, 38, 60 + 2.5 * 46, 156, { b: 'azul', e: 4 }),
          etiqueta(470, 60, '1. a letra: coluna C', { t: 18, w: 230 }),
          etiqueta(470, 104, '2. o número: linha 4', { t: 18, w: 230, fundo: 'amareloClaro' }),
          txt(470, 158, 'tobogã: C4', { t: 20 }),
          txt(470, 188, 'lanchonete: B1', { t: 20 }),
        ),
        depois: [
          'Desça pela coluna C e pare na linha 4. A lanchonete fica na segunda coluna, na primeira linha: casa **B1**. A planilha do computador também é assim. Lá, cada casa se chama **célula**.',
        ],
      },
      {
        t: 'As ruas e as viradas',
        antes: [
          'As ruas do Sol e da Lua nunca se encontram: são **paralelas**. A rua das Flores faz um canto reto com a do Sol: são **perpendiculares**. A rua do Rio corta a do Sol e a da Lua: é uma **transversal**. **Debinha desce a rua das Flores e vira à direita. Para que lado do mapa ela vai?**',
        ],
        fig: desenho(
          640,
          216,
          'Mapa com as ruas do Sol e da Lua deitadas, uma acima da outra, a rua das Flores em pé e a rua do Rio inclinada. Debinha desce a rua das Flores até a rua do Sol. A direita dela aponta para a esquerda do mapa',
          traco(
            [
              [28, 204],
              [124, 58],
            ],
            { b: RUA, e: 24 },
          ),
          rua([20, 108], [420, 108]),
          rua([20, 178], [420, 178]),
          rua([256, 12], [256, 204]),
          txt(350, 88, 'rua do Sol', { t: 16 }),
          txt(350, 158, 'rua da Lua', { t: 16 }),
          txt(284, 34, 'rua das Flores', { t: 16, a: 'start' }),
          txt(118, 38, 'rua do Rio', { t: 16 }),
          traco(
            [
              [268, 84],
              [280, 84],
              [280, 96],
            ],
            { b: 'coral', e: 2.6 },
          ),
          rosto(B, 256, 28, 17, 'coralClaro'),
          seta(256, 50, 256, 92, { b: 'azul', e: 4 }),
          seta(240, 108, 172, 108, { b: 'coral', e: 4 }),
          txt(190, 90, 'direita dela', { t: 16, c: 'coral' }),
          ...(
            [
              ['paralelas:', 'Sol e Lua'],
              ['perpendiculares:', 'Sol e Flores'],
              ['transversal:', 'Rio'],
            ] as const
          ).flatMap(([a, b], i) => [
            txt(450, 36 + i * 66, a, { t: 18, a: 'start', c: 'azul' }),
            txt(450, 60 + i * 66, b, { t: 18, a: 'start' }),
          ]),
        ),
        depois: ['Para a **esquerda do mapa**. A direita é a de quem anda, mesmo quando desce.'],
      },
    ],
    engano: {
      t: 'Olho no engano: a direita do mapa e a de quem anda',
      quem: D,
      diz: 'No meu mapa, a sorveteria está à direita. Então vire à direita!',
      fig: desenho(
        640,
        166,
        'À esquerda, o mapa de Dedé: Debinha desce a rua, a sorveteria está à direita do desenho, e a direita dela aponta para o outro lado. À direita, o mesmo mapa girado: Debinha sobe a rua, e a sorveteria está à esquerda dela',
        cruzamento(150, 90, false, 'o mapa de Dedé'),
        cruzamento(490, 54, true, 'o mapa girado'),
        seta(296, 80, 348, 80, { b: 'cinza' }),
        txt(322, 66, 'gire', { t: 16, c: 'cinza' }),
      ),
      p: [
        'Dedé usou a direita dele. Debinha está descendo, e a direita dela é do outro lado.',
        'Gire o mapa até ela andar para cima: a sorveteria fica à **esquerda** dela.',
      ],
    },
    lembre: 'Primeiro a letra, depois o número. Na rua, vale a direita de quem anda.',
    vez: [
      {
        p: 'O que está na casa D2? E em que casa está a estrela?',
        fig: desenho(
          600,
          128,
          'Mapa com as colunas de A a F e as linhas de 1 a 3. A estrela está na coluna E, linha 3. A flor está na coluna B, linha 1. A bola está na coluna D, linha 2',
          mapa(180, 26, 34, 6, 3, [
            ['E3', (x, y) => estrela(x, y + 1, 13)],
            ['B1', (x, y) => flor(x, y - 5, 'coral', 0.6)],
            ['D2', (x, y) => circ(x, y, 11, { c: 'azul', ...LISO })],
          ]),
        ),
        r: 'Na casa D2 está a **bola**. A estrela está na coluna E, linha 3: casa **E3**.',
      },
      {
        p: 'Dedé anda para cima no mapa. Ele vira à esquerda, anda um pouco e vira à esquerda de novo. Para que lado do mapa ele anda agora?',
        onde: 'Para:',
        r: 'Na primeira virada, ele vai para a esquerda do mapa. Quem anda para a esquerda tem a mão esquerda para baixo. Agora ele anda **para baixo**.',
      },
      {
        p: 'Debinha desce a rua. A escola fica do lado esquerdo do mapa. Ela vira à direita ou à esquerda? Por quê?',
        linhas: 2,
        r: '**À direita.** Quem desce tem a mão direita do lado esquerdo do mapa. Gire o mapa para conferir.',
      },
    ],
    jogo: ['basico', 'Onde o robô para?'],
  },
  {
    titulo: 'Dois números para um lugar',
    assunto: 'Coordenadas',
    ideia:
      'Dois números dizem um lugar. O primeiro conta os passos para a direita, e o segundo, os passos para cima. A contagem começa no zero.',
    partes: [
      {
        t: 'Primeiro para a direita, depois para cima',
        antes: [
          'No aplicativo, a estrela azul está no ponto **(5, 2)**. Esses dois números se chamam **coordenadas**. Eles contam passos, a partir do zero, no canto de baixo. **Onde está a estrela azul?**',
        ],
        fig: (() => {
          const [x, y, p] = [50, 26, 36]
          const m = plano(x, y, p, [0, 0], [6, 5])
          return desenho(
            640,
            236,
            'Malha de pontos com o zero no canto de baixo. A estrela azul está 5 passos para a direita e 2 para cima. A estrela dourada está 3 passos para a direita e 4 para cima',
            m.svg,
            zero(x, y, p, 5),
            m.linha(
              [
                [3, 0],
                [3, 4],
              ],
              { b: 'cinza', e: 2.4, tracejado: true },
            ),
            seta(...m.em(0, 0), ...m.em(5, 0), { b: 'coral', e: 4.5 }),
            seta(...m.em(5, 0), ...m.em(5, 1.6), { b: 'azul', e: 4.5 }),
            estrela(...m.em(5, 2), 14, 'azul'),
            estrela(...m.em(3, 4), 14),
            par(437, 64, [5, 2]),
            txt(482, 63, 'estrela azul', { t: 18, a: 'start' }),
            linhas(400, 100, ['5 para a direita, 2 para cima'], { t: 17, a: 'start', c: 'cinza' }),
            par(437, 152, [3, 4]),
            txt(482, 151, 'estrela dourada', { t: 18, a: 'start' }),
            linhas(400, 188, ['3 para a direita, 4 para cima'], { t: 17, a: 'start', c: 'cinza' }),
          )
        })(),
        depois: [
          'Ande 5 passos para a direita e depois 2 para cima. A estrela dourada está no ponto **(3, 4)**: 3 para a direita e 4 para cima. O primeiro número é sempre o da direita.',
        ],
      },
      {
        t: 'Mudar de um ponto para outro',
        antes: [
          'O drone de Dedé está no ponto **(2, 1)** e precisa pousar no ponto **(4, 5)**. **Quantos passos ele dá para a direita? E para cima?**',
        ],
        fig: (() => {
          const [x, y, p] = [50, 26, 32]
          const m = plano(x, y, p, [0, 0], [6, 6])
          const [ax, ay] = m.em(2, 1)
          const [bx, by] = m.em(4, 5)
          return desenho(
            640,
            246,
            'Malha de pontos. O drone sai do ponto 2, 1, anda 2 passos para a direita e 4 para cima e chega ao ponto 4, 5',
            m.svg,
            zero(x, y, p, 6),
            seta(ax + 24, ay, bx, ay, { b: 'coral', e: 4.5 }),
            seta(bx, ay, bx, by + 12, { b: 'azul', e: 4.5 }),
            circ(bx, by, 11, { c: 'amareloClaro', ...LISO }),
            circ(bx, by, 4, { c: 'coral' }),
            drone(ax, ay),
            txt(ax, ay + 21, '(2, 1)', { t: 16 }),
            txt(bx + 13, by - 11, '(4, 5)', { t: 16, a: 'start' }),
            txt(330, 78, 'Para a direita, do 2 até o 4:', { t: 18, a: 'start' }),
            etiqueta(400, 108, '2 passos', { t: 20, fundo: 'coralClaro', w: 140 }),
            txt(330, 164, 'Para cima, do 1 até o 5:', { t: 18, a: 'start' }),
            etiqueta(400, 194, '4 passos', { t: 20, w: 140 }),
          )
        })(),
        depois: [
          'São **2 passos para a direita e 4 para cima**. Seriam 5 para cima se o drone saísse do zero. Mas ele já está no 1: um, dois, três, quatro passos até o 5.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: trocar a ordem dos números',
      quem: B,
      diz: 'A pista é (1, 3). Ando 3 para a direita e 1 para cima: é aqui!',
      fig: (() => {
        const [x, y, p] = [50, 24, 31]
        const m = plano(x, y, p, [0, 0], [4, 4])
        return desenho(
          640,
          176,
          'Malha de pontos. Debinha andou 3 para a direita e 1 para cima e parou no ponto 3, 1. O baú está no ponto 1, 3: 1 para a direita e 3 para cima',
          m.svg,
          zero(x, y, p, 4),
          m.linha(
            [
              [1, 0],
              [1, 2.6],
            ],
            { b: 'verde', e: 4 },
          ),
          m.linha(
            [
              [3, 0],
              [3, 0.6],
            ],
            { b: 'coral', e: 4 },
          ),
          bau(...m.em(1, 3)),
          errado(...m.em(3, 1), 11),
          errado(246, 70, 12),
          txt(268, 76, '(3, 1): 3 para a direita, 1 para cima', { t: 18, a: 'start' }),
          certo(246, 116, 12),
          txt(268, 122, '(1, 3): 1 para a direita, 3 para cima', { t: 18, a: 'start' }),
        )
      })(),
      p: [
        'Debinha parou no ponto (3, 1). Os números são os mesmos, mas ela trocou a ordem.',
        'Na pista **(1, 3)**, o 1 é o da direita, e o 3 é o de cima. Ande 1 passo para a direita e 3 para cima. Olha o baú!',
      ],
    },
    lembre: 'Primeiro para a direita, depois para cima. A ordem muda o lugar.',
    vez: [
      {
        p: 'Escreva os dois números do ponto A e os do ponto B.',
        fig: (() => {
          const [x, y, p] = [190, 16, 30]
          const m = plano(x, y, p, [0, 0], [7, 3])
          return desenho(
            600,
            130,
            'Malha de pontos. O ponto A está 2 passos para a direita e 3 para cima. O ponto B está 7 para a direita e 1 para cima',
            m.svg,
            zero(x, y, p, 3),
            m.ponto(2, 3, 'A'),
            m.ponto(7, 1, 'B', 'azul'),
          )
        })(),
        onde: 'A e B:',
        r: 'A está 2 passos para a direita e 3 para cima: **(2, 3)**. B está 7 para a direita e 1 para cima: **(7, 1)**.',
      },
      {
        p: 'Um robô está no ponto (1, 2). Ele anda 5 passos para a direita e 3 para cima. Em que ponto ele para?',
        onde: 'Ponto:',
        r: 'Para a direita, 1 + 5 = 6. Para cima, 2 + 3 = 5. Ele para no ponto **(6, 5)**.',
      },
      {
        p: 'Os pontos (2, 6) e (6, 2) ficam no mesmo lugar? Por quê?',
        linhas: 2,
        r: '**Não.** No (2, 6), são 2 passos para a direita e 6 para cima. No (6, 2), são 6 para a direita e 2 para cima.',
      },
    ],
    jogo: ['intermediario', 'Passos na malha'],
  },
  {
    titulo: 'Contar caminhos',
    assunto: 'Caminhos',
    ideia:
      'Em cada esquina, some os caminhos que chegam por baixo e os que chegam pela esquerda. Assim nenhum fica de fora.',
    partes: [
      {
        t: 'Some as entradas',
        antes: [
          'Dedé vai a pé até a casa da avó. Ele só anda **para a direita** ou **para cima** no mapa. Olhe a esquina amarela: 2 quarteirões para a direita e 1 para cima. **Quantos caminhos levam até ela?**',
        ],
        fig: desenho(
          640,
          216,
          'Mapa de ruas com 2 quarteirões para a direita e 1 para cima. Os números nas esquinas são 1, 1 e 1 embaixo e 1, 2 e 3 em cima. A esquina do 3 é amarela',
          ruas(70, 50, 2, 1, 110, jeitos, (c, li) =>
            c === 2 && li === 1 ? 'amarelo' : c === 0 && li === 0 ? 'azulClaro' : 'papel',
          ),
          txt(70, 200, 'casa de Dedé', { t: 16, c: 'azul' }),
          seta(330, 160, 330, 74, { b: 'coral', e: 4 }),
          txt(344, 124, '1 chega por baixo', { t: 17, a: 'start', c: 'coral' }),
          seta(200, 30, 268, 30, { b: 'azul', e: 4 }),
          txt(234, 16, '2 pela esquerda', { t: 17, a: 'middle', c: 'azul' }),
          etiqueta(530, 50, '1 + 2 = 3 caminhos', { t: 18, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Para chegar a ela, Dedé vem da esquina de baixo ou da esquina da esquerda. Por baixo chega **1** caminho, sempre reto. Pela esquerda chegam **2**. Some as entradas: são **3 caminhos**.',
        ],
      },
      {
        t: 'As bordas têm um',
        antes: [
          'No jogo de Debinha, o castelo está 1 casa para a direita e 3 para cima. Dedé desenhou 4 caminhos e perguntou: **“Será que eu esqueci algum?”**',
        ],
        fig: desenho(
          640,
          236,
          'À esquerda, os quatro caminhos de Dedé, um de cada cor. À direita, os números de Debinha: 1 nas bordas e depois 2, 3 e 4',
          ...[0, 1, 2, 3].map((s) => {
            const x = 34 + s * 82
            return (
              malha(x, 26, 1, 3, 48, () => 'papel') +
              traco(
                [
                  [x, 170],
                  [x, 170 - s * 48],
                  [x + 48, 170 - s * 48],
                  [x + 48, 26],
                ],
                { e: 6, b: ['azul', 'coral', 'verde', 'roxo'][s] },
              )
            )
          }),
          txt(180, 212, 'os 4 caminhos de Dedé', { t: 17 }),
          ruas(470, 26, 1, 3, 48, jeitos, (c, li) =>
            c === 1 && li === 3 ? 'amarelo' : c && li ? 'papel' : 'azulClaro',
          ),
          txt(494, 212, 'os números de Debinha', { t: 17 }),
        ),
        depois: [
          'Pela borda só existe um caminho, sempre reto. Por isso, as bordas têm **1**. Depois é só somar: 1 + 1 = 2, 2 + 1 = 3, 3 + 1 = **4**. A soma conta todos: Dedé não esqueceu nenhum.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: aqui não dá para multiplicar',
      quem: D,
      diz: 'A padaria fica 2 à direita e 2 para cima: 2 × 2 = 4 caminhos!',
      fig: desenho(
        640,
        166,
        'Mapa de 2 por 2 quarteirões com os números das esquinas: 1 nas bordas, 2 no meio, 3 e 3 ao lado da padaria e 6 na padaria',
        ruas(60, 20, 2, 2, 62, jeitos, (c, li) =>
          c === 2 && li === 2 ? 'amarelo' : c && li ? 'papel' : 'azulClaro',
        ),
        txt(204, 26, 'padaria', { t: 16, a: 'start' }),
        ...['1 + 1 = 2', '2 + 1 = 3', '3 + 3 = 6'].map((s, i) =>
          etiqueta(440, 32 + i * 50, s, { t: 20, fundo: i === 2 ? 'amareloClaro' : 'azulClaro' }),
        ),
      ),
      p: [
        'Cada caminho é uma **ordem de passos**, e a conta de vezes não conta essas ordens.',
        'Some as entradas: 2 no meio, 3 de cada lado e **6** na padaria.',
      ],
    },
    lembre: 'Borda vale 1. Nas outras esquinas, some o de baixo com o da esquerda.',
    vez: [
      {
        p: 'Complete as esquinas. Quantos caminhos chegam à estrela?',
        fig: desenho(
          600,
          130,
          'Mapa de 4 por 2 quarteirões, com 1 nas bordas e oito esquinas para completar. A estrela está na última esquina, no alto à direita',
          ruas(
            190,
            18,
            4,
            2,
            46,
            (c, li) => (c === 0 || li === 0 ? 1 : ' '),
            (c, li) => (c && li ? 'amareloClaro' : 'papel'),
          ),
          estrela(409, 18, 13),
        ),
        onde: 'Caminhos:',
        r: 'De baixo para cima, as esquinas ficam 2, 3, 4, 5 e depois 3, 6, 10, 15. São **15 caminhos**.',
      },
      {
        p: 'Volte ao mapa da padaria. A esquina do meio fechou. Quantos caminhos ainda chegam à padaria?',
        onde: 'Caminhos:',
        r: 'A esquina do meio passa a valer 0. As duas vizinhas da padaria ficam 1 + 0 = 1. Na padaria, 1 + 1 = **2 caminhos**.',
      },
      {
        p: 'Numa esquina chegam 6 caminhos por baixo e 4 pela esquerda. Dedé disse: “São 24”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Quem chega vem por baixo ou pela esquerda. Some as entradas, sem multiplicar: 6 + 4 = **10 caminhos**.',
      },
    ],
    jogo: ['avancado', 'Todos os caminhos do quarteirão'],
  },
  {
    titulo: 'Ampliar e reduzir sem deformar',
    assunto: 'Ampliar e reduzir',
    ideia:
      'Para ampliar ou reduzir sem entortar, multiplique ou divida todos os lados pelo mesmo número. Os cantos não mudam.',
    partes: [
      {
        t: 'O dobro em todos os lados',
        antes: [
          'A foto do cachorro de Debinha tem 3 quadradinhos de largura e 5 de altura. Ela quer **ampliar**, que é deixar maior sem entortar. **Quais são as medidas do dobro?**',
        ],
        fig: desenho(
          640,
          232,
          'A foto pequena tem 3 quadradinhos de largura e 5 de altura. A foto ampliada tem 6 de largura e 10 de altura, com o mesmo cachorro, maior',
          foto(60, 204, 19, 3, 5, [60, 100], CACHORRO),
          seta(140, 156, 196, 156, { b: 'cinza', e: 4 }),
          txt(168, 142, '× 2', { t: 19, c: 'cinza' }),
          foto(246, 204, 19, 6, 10, [60, 100], CACHORRO),
          etiqueta(510, 84, 'largura: 3 × 2 = 6', { t: 19, w: 220, fundo: 'coralClaro' }),
          etiqueta(510, 134, 'altura: 5 × 2 = 10', { t: 19, w: 220 }),
        ),
        depois: [
          'A largura vai de 3 para **6**, e a altura, de 5 para **10**. A ponta da orelha cresceu, mas a abertura dela é a mesma. Os cantos da foto continuam retos. Por isso, o cachorro continua sendo ele mesmo.',
        ],
      },
      {
        t: 'Reduzir com a mesma regra',
        antes: [
          'A foto do foguete de Dedé tem 10 de altura e 4 de largura. **Reduzir** é deixar menor sem entortar. Dedé quer a metade, para caber num chaveiro. **E se só a altura mudar?**',
        ],
        fig: desenho(
          640,
          222,
          'O foguete em três fotos. A primeira tem 10 de altura e 4 de largura. A segunda, a metade, tem 5 de altura e 2 de largura. Na terceira, só a altura mudou: 5 de altura e 4 de largura, e o foguete ficou gordo',
          foto(50, 192, 18, 4, 10, [40, 100], FOGUETE),
          foto(262, 192, 18, 2, 5, [40, 100], FOGUETE),
          certo(280, 82, 13),
          linhas(280, 34, ['metade nos', 'dois lados'], { t: 17, c: 'verde' }),
          seta(140, 146, 222, 146, { b: 'cinza', e: 4 }),
          txt(181, 132, '÷ 2', { t: 19, c: 'cinza' }),
          foto(474, 192, 18, 4, 5, [40, 100], FOGUETE),
          errado(510, 82, 13),
          linhas(510, 34, ['só a altura', 'mudou'], { t: 17, c: 'coral' }),
        ),
        depois: [
          'A altura vai de 10 para **5**, e a largura, de 4 para **2**: a mesma regra nas duas medidas. Se só a altura diminui, o foguete vira um barril! A foto fica deformada.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somar em vez de multiplicar',
      quem: D,
      diz: 'Para o dobro, somei 2 em cada lado: 2 virou 4, e 5 virou 7!',
      fig: desenho(
        640,
        128,
        'A foto do skate tem 2 de altura e 5 de largura. A foto errada tem 4 de altura e 7 de largura, com o skate espremido. A foto certa tem 4 de altura e 10 de largura, pintada em quatro partes do tamanho da foto pequena',
        foto(36, 100, 20, 5, 2, [100, 40], SKATE),
        foto(206, 100, 20, 7, 4, [100, 40], SKATE),
        errado(364, 24, 13),
        foto(420, 100, 20, 10, 4, [100, 40], SKATE, (c, li) =>
          c < 5 === li < 2 ? 'amareloClaro' : 'papel',
        ),
        certo(638, 24, 13),
      ),
      p: [
        'A altura dobrou, de 2 para 4. Mas a largura foi só de 5 para 7, e o skate ficou espremido.',
        'O dobro de 2 é 4, e o dobro de 5 é 10. A foto certa tem **4 de altura e 10 de largura**. Em cada lado cabem 2 fotos pequenas.',
      ],
    },
    lembre: 'Multiplique ou divida todos os lados pelo mesmo número.',
    vez: [
      {
        p: 'Multiplique por 3 cada lado deste retângulo. Quais são a nova largura e a nova altura?',
        fig: desenho(
          600,
          90,
          'Retângulo de 4 quadradinhos de largura e 2 de altura',
          malha(246, 6, 4, 2, 27, () => 'azulClaro'),
          ret(246, 6, 108, 54, { b: 'noite', e: 2.6 }),
          txt(300, 82, '4', { t: 19, c: 'coral' }),
          txt(236, 40, '2', { t: 19, c: 'azul', a: 'end' }),
        ),
        onde: 'Medidas:',
        r: 'Largura: 4 × 3 = **12**. Altura: 2 × 3 = **6**.',
      },
      {
        p: 'Uma foto tem 12 de largura e 8 de altura. Reduzida sem deformar, a largura ficou com 3. Quanto ficou a altura?',
        onde: 'Altura:',
        r: 'De 12 para 3, a largura foi dividida por 4. A altura também precisa ser: 8 ÷ 4 = **2**.',
      },
      {
        p: 'Um desenho de 6 por 9 virou um de 8 por 11. Ele ficou deformado? Por quê?',
        linhas: 2,
        r: '**Sim.** Cada lado ganhou 2. Isso é somar, e não multiplicar. O dobro, por exemplo, seria 12 por 18.',
      },
    ],
    jogo: ['basico', 'A casinha que cresceu'],
  },
]
