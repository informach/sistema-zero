import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  barra,
  bola,
  type Cor,
  caminho,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  poli,
  pote,
  repetir,
  ret,
  rosto,
  seta,
  traco,
  txt,
  unidade,
} from '../pecas'
import { conjuntos } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const VERMELHO = '#f08a7d'
const VERDE = '#8fd4a8'
const ROSA = '#f7a8c4'
const LARANJA = '#f6a04d'
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

// ── Filas que se repetem ────────────────────────────────────────────────────────────────────────

const CORES_DA_PULSEIRA: Cor[] = [AZUL, VERDE, 'amarelo', ROSA]
const micanga = (x: number, y: number, n: number, r: number) =>
  circ(x, y, r, { c: CORES_DA_PULSEIRA[(n - 1) % 4], b: 'noite', e: 2 }) +
  txt(x, y + r * 0.34, n, { t: r * 0.95 })
const LUZES: [string, Cor][] = [
  ['azul', AZUL],
  ['vermelha', VERMELHO],
  ['amarela', 'amarelo'],
  ['verde', VERDE],
  ['rosa', ROSA],
]
/** Pote de tinta de pé em `y`; o branco e o preto trocam a cor do número. */
const tinta = (x: number, y: number, w: number, h: number, i: number, forte: boolean) => {
  const c = [VERMELHO, AZUL, 'papel', '#3a4157'][i % 4]!
  return (
    ret(x + 4, y - h - 7, w - 8, 9, { c: 'cinza', b: 'noite', e: 1.8, r: 3 }) +
    ret(x, y - h, w, h, { c, b: forte ? 'verde' : 'noite', e: forte ? 4 : 2, r: 5 }) +
    txt(x + w / 2, y - h / 2 + 6, i + 1, { t: 17, c: i % 4 === 3 ? 'papel' : 'noite' })
  )
}
const FILA: ((x: number, y: number) => string)[] = [
  (x, y) =>
    poli(
      [
        [x, y - 15],
        [x + 16, y + 13],
        [x - 16, y + 13],
      ],
      { c: 'coralClaro', b: 'noite', e: 2 },
    ),
  (x, y) => circ(x, y, 15, { c: 'azulClaro', b: 'noite', e: 2 }),
  (x, y) => estrela(x, y + 1, 18),
  (x, y) => ret(x - 14, y - 14, 28, 28, { c: 'verdeClaro', b: 'noite', e: 2 }),
  (x, y) =>
    poli(
      [
        [x, y - 18],
        [x + 14, y],
        [x, y + 18],
        [x - 14, y],
      ],
      { c: 'roxoClaro', b: 'noite', e: 2 },
    ),
]

// ── Filas que crescem ───────────────────────────────────────────────────────────────────────────

/** Pacote fechado com 6 caixinhas de suco. */
const pacote = (x: number, y: number) =>
  ret(x, y, 82, 60, { c: 'papel', b: 'noite', e: 2.2, r: 8 }) +
  repetir(
    6,
    3,
    24,
    27,
    (a, b) =>
      traco(
        [
          [a + 10, b],
          [a + 13, b - 5],
        ],
        { e: 2, b: 'coral' },
      ) + ret(a, b, 15, 18, { c: 'amareloClaro', b: 'noite', e: 1.6, r: 2 }),
    x + 9.5,
    y + 10,
  )
/** Fila de `n` triângulos feitos com palitos de lado `l`; os do último triângulo ficam em destaque. */
const palitos = (x: number, y: number, n: number, l: number) => {
  const p = (j: number): [number, number] => [x + (j * l) / 2, j % 2 ? y - l * 0.866 : y]
  const novos = (i: number): [number, number][] =>
    i
      ? [
          [i, i + 2],
          [i + 1, i + 2],
        ]
      : [
          [0, 1],
          [1, 2],
          [0, 2],
        ]
  return Array.from({ length: n }, (_, i) =>
    novos(i)
      .map(([a, b]) => traco([p(a), p(b)], { e: 5, b: i && i === n - 1 ? 'coral' : '#b9863f' }))
      .join(''),
  ).join('')
}
/** Cruz com `n` quadradinhos em cada ponta e um no meio. */
const cruz = (x: number, y: number, n: number, l: number) =>
  [
    [0, 0],
    ...Array.from({ length: n }, (_, i) => i + 1).flatMap((k) => [
      [k, 0],
      [-k, 0],
      [0, k],
      [0, -k],
    ]),
  ]
    .map(([a, b]) =>
      ret(x + a! * l - l / 2, y + b! * l - l / 2, l, l, {
        c: n > 1 && Math.abs(a! + b!) === n ? 'coralClaro' : 'azulClaro',
        b: 'noite',
        e: 1.6,
      }),
    )
    .join('')

// ── Balanças ────────────────────────────────────────────────────────────────────────────────────

const lata = (x: number, y: number, w: number, h: number, c: Cor = 'azulClaro') =>
  ret(x, y - h, w, h, { c, b: 'noite', e: 2, r: 4 }) +
  traco(
    [
      [x, y - h * 0.8],
      [x + w, y - h * 0.8],
    ],
    { e: 1.6 },
  ) +
  txt(x + w / 2, y - h * 0.24, '?', { t: Math.min(h * 0.44, w * 0.7) })
/** Pesinhos empilhados a partir do prato, com o centro em `x`. */
const pesos = (x: number, n: number, porLinha: number, l = 11) =>
  Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / porLinha)
    const nesta = Math.min(porLinha, n - f * porLinha)
    return unidade(x + ((i % porLinha) - nesta / 2) * l, -(f + 1) * l, l)
  }).join('')
/** Frutas redondas empilhadas a partir do prato, com o centro em `x`. */
const frutas = (
  x: number,
  n: number,
  porLinha: number,
  r: number,
  fruta: (a: number, b: number) => string,
) =>
  Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / porLinha)
    const nesta = Math.min(porLinha, n - f * porLinha)
    return fruta(x + ((i % porLinha) - (nesta - 1) / 2) * r * 2.08, -r - f * r * 1.95)
  }).join('')
const melao = (x: number, y: number) =>
  circ(x, y, 16, { c: '#dbe58c', b: 'noite', e: 2 }) +
  caminho(
    `M${x} ${y - 15} Q${x - 13} ${y} ${x} ${y + 15} M${x} ${y - 15} V${y + 15} M${x} ${y - 15} Q${x + 13} ${y} ${x} ${y + 15}`,
    { b: '#8fa03a', e: 1.6 },
  )
const laranja = (x: number, y: number) => circ(x, y, 7, { c: LARANJA, b: 'noite', e: 1.6 })
const mel = (x: number) => pote(x, -36, 40, 36, 'amarelo') + txt(x + 20, -11, '?', { t: 20 })

// ── Enigmas ─────────────────────────────────────────────────────────────────────────────────────

const coracao = (x: number, y: number, e = 1) =>
  caminho(
    `M${x} ${y + 15 * e} C${x - 32 * e} ${y - 6 * e} ${x - 14 * e} ${y - 24 * e} ${x} ${y - 8 * e} C${x + 14 * e} ${y - 24 * e} ${x + 32 * e} ${y - 6 * e} ${x} ${y + 15 * e} Z`,
    { c: 'coral', b: 'noite', e: 2 },
  )
const sol = (x: number, y: number, e = 1) =>
  Array.from({ length: 8 }, (_, i) => {
    const g = (i * Math.PI) / 4
    return traco(
      [
        [x + 13 * e * Math.cos(g), y + 13 * e * Math.sin(g)],
        [x + 18 * e * Math.cos(g), y + 18 * e * Math.sin(g)],
      ],
      { e: 3, b: '#d79b00' },
    )
  }).join('') + circ(x, y, 10 * e, { c: 'amarelo', b: 'noite', e: 2 })
const lua = (x: number, y: number) =>
  caminho(`M${x + 5} ${y - 16} A16 16 0 1 0 ${x + 14} ${y + 9} A14 14 0 0 1 ${x + 5} ${y - 16} Z`, {
    c: 'azulClaro',
    b: 'noite',
    e: 2,
  })
type Icone = (x: number, y: number, e?: number) => string
/** Uma pista: ícones somados, o sinal de igual e o total. */
const pista = (x: number, y: number, icones: Icone[], total: number) =>
  icones
    .map((f, i) => f(x + i * 58, y, 1) + (i ? txt(x + i * 58 - 29, y + 7, '+', { t: 20 }) : ''))
    .join('') + txt(x + (icones.length - 1) * 58 + 28, y + 7, `= ${total}`, { t: 20, a: 'start' })
/** Vai de um número ao outro por cima, com a conta da história, e volta por baixo, desfazendo. */
const idaEVolta = (x1: number, x2: number, y: number, ida: string, volta: string) =>
  seta(x1 + 8, y - 28, x2 - 8, y - 28, { curva: 24, b: 'coral', e: 3.4 }) +
  txt((x1 + x2) / 2, y - 62, ida, { t: 20, c: 'coral' }) +
  seta(x2 - 8, y + 28, x1 + 8, y + 28, { curva: -24, b: 'verde', e: 3.4 }) +
  txt((x1 + x2) / 2, y + 76, volta, { t: 20, c: 'verde' })

// ── Dois grupos ─────────────────────────────────────────────────────────────────────────────────

/** Dois aros que se cruzam dentro da turma toda, com os nomes para fora e o recado de quem ficou de fora. */
const aros = (
  x: number,
  y: number,
  r: number,
  nomes: [string, string],
  n: [number, number, number],
  fora: string,
) => {
  const d = r * 0.62
  return (
    ret(x - r - d - 44, y - r - 32, 2 * (r + d) + 88, 2 * r + 64, {
      c: 'papel',
      b: 'cinza',
      e: 2,
      r: 10,
    }) +
    circ(x - d, y, r, { c: 'azulClaro', b: 'azul', e: 3, op: 0.8 }) +
    circ(x + d, y, r, { c: 'amareloClaro', b: '#b98900', e: 3, op: 0.75 }) +
    txt(x - 8, y - r - 11, nomes[0], { t: 17, a: 'end', c: 'azul' }) +
    txt(x + 8, y - r - 11, nomes[1], { t: 17, a: 'start', c: '#8a6500' }) +
    [-d - r * 0.35, 0, d + r * 0.35].map((k, i) => txt(x + k, y + 7, n[i]!, { t: 20 })).join('') +
    txt(x + r + d + 32, y + r + 23, fora, { t: 17, a: 'end', c: 'coral' })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Padrões que se repetem',
    assunto: 'Padrões',
    ideia:
      'Numa fila que se repete, ache o bloco que volta sempre e pule de bloco em bloco. O que sobra mostra quem está no lugar que você procura.',
    partes: [
      {
        t: 'Pular de bloco em bloco',
        antes: [
          'Debinha faz uma pulseira sempre na mesma ordem: azul, verde, amarela e rosa. Esse pedaço que se repete é o **bloco**. **De que cor vai ser a miçanga 18?**',
        ],
        fig: desenho(
          640,
          228,
          'Dezoito miçangas numeradas, em blocos de quatro. Os blocos terminam em 4, 8, 12 e 16. Sobram as miçangas 17, azul, e 18, verde. Embaixo, o bloco: azul, verde, amarela e rosa',
          traco(
            [
              [8, 50],
              [632, 50],
            ],
            { b: 'cinza', e: 3 },
          ),
          ...Array.from({ length: 18 }, (_, i) =>
            micanga(26 + i * 34.6, 50, i + 1, i === 17 ? 19 : 16),
          ),
          seta(26 + 17 * 34.6, 6, 26 + 17 * 34.6, 27, { b: 'coral' }),
          ...[0, 1, 2, 3].map((b) =>
            chave(12 + b * 138.4, 144 + b * 138.4 - 10, 76, `até o ${(b + 1) * 4}`, { t: 17 }),
          ),
          chave(566, 632, 76, `sobram ${18 - 16}`, { t: 17, c: 'coral' }),
          txt(150, 178, 'o bloco:', { t: 18, a: 'end' }),
          ...['azul', 'verde', 'amarela', 'rosa'].map(
            (s, i) =>
              circ(206 + i * 104, 172, 25, {
                c: CORES_DA_PULSEIRA[i],
                b: i === 1 ? 'coral' : 'noite',
                e: i === 1 ? 4 : 2,
              }) +
              txt(206 + i * 104, 179, `${i + 1}ª`, { t: 20 }) +
              txt(206 + i * 104, 220, s, { t: 17, c: i === 1 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'Pule de 4 em 4: 4, 8, 12, 16. Do 16 até o 18, **sobram 2** miçangas. A segunda do bloco é a verde, então a miçanga 18 é **verde**. Divida por 4 as outras verdes, 2, 6, 10 e 14: a sobra também é 2.',
        ],
      },
      {
        t: 'Quando não sobra nada',
        antes: [
          'Dedé pendurou um cordão de luzes na festa: azul, vermelha, amarela, verde e rosa, sempre nessa ordem. A luz 25 ficou atrás da cortina. **Que cor ela tem?**',
        ],
        fig: desenho(
          640,
          206,
          'Cinco blocos de cinco luzes, com um pulo para cada bloco: 5, 10, 15, 20 e 25. A luz 25 está atrás da cortina. Embaixo, o bloco: azul, vermelha, amarela, verde e rosa, com a quinta em destaque',
          traco(
            [
              [4, 78],
              [636, 78],
            ],
            { b: 'cinza', e: 3 },
          ),
          ...[0, 1, 2, 3, 4].map((b) => {
            const x = 18 + b * 126
            const fim = x + 4 * 24.5
            return (
              seta(b ? fim - 126 + 5 : 6, 62, fim - 5, 62, {
                curva: 22,
                b: b === 4 ? 'coral' : 'azul',
              }) +
              txt((b ? fim - 126 : 6) / 2 + fim / 2, 24, (b + 1) * 5, {
                t: 21,
                c: b === 4 ? 'coral' : 'azul',
              }) +
              LUZES.map(([, c], k) =>
                b === 4 && k === 4 ? '' : circ(x + k * 24.5, 78, 10, { c, b: 'noite', e: 1.8 }),
              ).join('')
            )
          }),
          ret(609, 67, 28, 38, { c: 'coralClaro', b: 'coral', e: 2.4, r: 3 }) +
            txt(623, 93, '?', { t: 20, c: 'coral' }),
          txt(118, 156, 'o bloco:', { t: 18, a: 'end' }),
          ...LUZES.map(
            ([s, c], i) =>
              circ(168 + i * 100, 150, 22, {
                c,
                b: i === 4 ? 'coral' : 'noite',
                e: i === 4 ? 4 : 2,
              }) +
              txt(168 + i * 100, 157, `${i + 1}ª`, { t: 19 }) +
              txt(168 + i * 100, 196, s, { t: 17, c: i === 4 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'Pule de 5 em 5: 5, 10, 15, 20, 25. Chegou certinho, e não sobrou nenhuma. O 25 é o **último** do bloco, e a última cor é a **rosa**. A semana é assim: termina no sétimo dia, e o oitavo já começa outra.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: sobra zero não é o começo',
      quem: B,
      diz: 'Pote 12? Pulei 4, 8, 12. Não sobrou, volta ao começo: vermelho!',
      fig: desenho(
        640,
        130,
        'Prateleira com potes de tinta numerados de 1 a 16, na ordem vermelho, azul, branco e preto. O pote 12 é preto e fecha o terceiro bloco. O 13 é vermelho',
        ...Array.from({ length: 16 }, (_, i) =>
          tinta(14 + i * 36 + Math.floor(i / 4) * 14, 82, 31, 60, i, i === 11),
        ),
        ret(4, 84, 632, 8, { c: 'madeira', b: 'noite', e: 2, r: 3 }),
        ...[1, 2, 3, 4].map((b) =>
          txt(14 + 69.5 + (b - 1) * 158, 120, `bloco ${b}`, {
            t: 17,
            c: b === 3 ? 'verde' : 'cinza',
          }),
        ),
      ),
      p: [
        'Os potes vão na ordem vermelho, azul, branco e preto. O 12 **fecha** o terceiro bloco, então ele é o último do bloco: **preto**.',
        'O vermelho é o pote 13, que começa o bloco seguinte.',
      ],
    },
    lembre: 'Não sobrou nada? O lugar é o último do bloco.',
    vez: [
      {
        p: 'Esta fila repete sempre as mesmas 5 figuras. Qual figura fica no lugar 17?',
        fig: desenho(
          600,
          70,
          'Fila com triângulo, círculo, estrela, quadrado e losango, que se repetem, numeradas de 1 a 10',
          ...Array.from(
            { length: 10 },
            (_, i) =>
              FILA[i % 5]!(40 + i * 52, 24) + txt(40 + i * 52, 64, i + 1, { t: 16, c: 'cinza' }),
          ),
          txt(568, 30, '…', { t: 26 }),
        ),
        onde: 'Figura:',
        r: 'O bloco tem 5 figuras. Pule: 5, 10, 15. Sobram 2, e a segunda figura do bloco é o **círculo**.',
      },
      {
        p: 'Na mesma fila, qual figura fica no lugar 35?',
        onde: 'Figura:',
        r: 'Pulando de 5 em 5, o 35 fecha um bloco. Não sobra nada, então é a última figura do bloco: o **losango**.',
      },
      {
        p: 'Um colar repete vermelha, branca e preta. Dedé disse: “A miçanga 21 é vermelha”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Pulando de 3 em 3, o 21 fecha um bloco. A miçanga 21 é a última do bloco, a **preta**. A vermelha é a 22.',
      },
    ],
    jogo: ['intermediario', 'Quem ocupa o lugar 31?'],
  },
  {
    titulo: 'Múltiplos e filas que crescem',
    assunto: 'Múltiplos',
    ideia:
      'Um número está na fila do 6 quando dá para dividir por 6 sem sobra. Numa fila que cresce sempre igual, conte os saltos, e não as figuras.',
    partes: [
      {
        t: 'A fila do seis',
        antes: [
          'O suco vem em pacotes fechados, com 6 caixinhas. Dedé conta: 6, 12, 18, 24, 30. Para a festa, ele precisa de 84. **Dá para levar só pacotes fechados?**',
        ],
        fig: desenho(
          640,
          196,
          'Cinco pacotes de 6 caixinhas, contados 6, 12, 18, 24 e 30. O 22 fica fora da fila. Embaixo, uma barra com 14 pedaços de 6: 10 pacotes são 60 e 4 pacotes são 24',
          ...[0, 1, 2, 3, 4].map(
            (i) => pacote(20 + i * 92, 4) + txt(61 + i * 92, 90, (i + 1) * 6, { t: 21, c: 'azul' }),
          ),
          divisa(494, 4, 96),
          cartao(534, 6, 22, { c: 'coralClaro', w: 52, h: 48, t: 24 }) + errado(604, 30),
          txt(566, 86, 'fora da fila', { t: 17, c: 'coral' }),
          barra(
            20,
            112,
            34,
            Array.from({ length: 14 }, (_, i): [number, string, Cor] => [
              600 / 14,
              '6',
              i < 10 ? 'azulClaro' : 'verdeClaro',
            ]),
            { t: 18 },
          ),
          chave(20, 20 + 6000 / 14 - 4, 154, `10 pacotes: ${10 * 6}`, { t: 18 }),
          chave(20 + 6000 / 14 + 4, 620, 154, `4 pacotes: ${4 * 6}`, { t: 18, c: 'verde' }),
        ),
        depois: [
          'Os números da fila do 6 são os **múltiplos de 6**. O 22 está fora, porque dividir por 6 deixa sobra. No 84, 10 pacotes levam 60, e faltam 24, que são mais 4 pacotes. **Dá: 14 pacotes**, sem sobra.',
        ],
      },
      {
        t: 'Figuras que crescem',
        antes: [
          'Debinha faz triângulos com palitos. A primeira figura usa 3. Cada triângulo novo aproveita um lado, e entram só 2 palitos. **Quantos palitos tem a décima figura?**',
        ],
        fig: desenho(
          640,
          178,
          'Quatro figuras feitas com palitos: 3, 5, 7 e 9 palitos. De uma para a outra há um salto de mais 2. Até a décima são 9 saltos de 2, que dão 18, e 3 mais 18 são 21',
          ...(
            [
              [1, 14],
              [2, 142],
              [3, 292],
              [4, 464],
            ] as const
          ).map(
            ([n, x]) =>
              palitos(x, 52, n, 46) +
              txt(x + ((n + 1) * 46) / 4, 82, `${n}ª: ${3 + (n - 1) * 2}`, { t: 19 }),
          ),
          ...(
            [
              [72, 130],
              [222, 280],
              [394, 452],
            ] as const
          ).map(
            ([a, b]) =>
              seta(a, 38, b, 38, { b: 'azul', e: 3.4 }) +
              txt((a + b) / 2, 25, '+ 2', { t: 19, c: 'azul' }),
          ),
          txt(20, 144, 'da 1ª à 10ª:', { t: 18, a: 'start', c: 'cinza' }),
          etiqueta(238, 138, `9 saltos: 9 × 2 = ${9 * 2}`, { t: 19, w: 206 }),
          seta(352, 138, 390, 138, { b: 'cinza', e: 3.4 }),
          etiqueta(514, 138, `3 + 18 = ${3 + 18} palitos`, { t: 19, w: 216, fundo: 'amarelo' }),
        ),
        depois: [
          'Da primeira à quarta figura são só 3 **saltos**: 3 + 2 + 2 + 2 = 9. Da primeira à décima são 9 saltos de 2, que dão 18. Com os 3 palitos do começo, são **21 palitos**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar um salto a mais',
      quem: D,
      diz: 'A décima cruz tem 10 saltos de 4: 40 + 5 = 45 quadradinhos!',
      fig: desenho(
        640,
        122,
        'Três cruzes, com 5, 9 e 13 quadradinhos. Ao lado, dez bolinhas numeradas de 1 a 10, com nove saltos entre elas',
        cruz(28, 44, 1, 12) + cruz(104, 44, 2, 12) + cruz(204, 44, 3, 12),
        txt(28, 112, '5', { t: 19 }) +
          txt(104, 112, '9', { t: 19 }) +
          txt(204, 112, '13', { t: 19 }),
        divisa(270, 6, 116),
        ...Array.from(
          { length: 10 },
          (_, i) =>
            circ(300 + i * 35.5, 66, 13, { c: 'azulClaro', b: 'noite', e: 1.8 }) +
            txt(300 + i * 35.5, 72, i + 1, { t: 16 }) +
            (i
              ? seta(300 + (i - 1) * 35.5 + 3, 50, 300 + i * 35.5 - 3, 50, {
                  curva: 13,
                  b: 'coral',
                  e: 2.4,
                }) + txt(300 + (i - 0.5) * 35.5, 30, i, { t: 16, c: 'coral' })
              : ''),
        ),
        txt(460, 112, 'até a décima: 9 saltos', { t: 18, c: 'coral' }),
      ),
      p: [
        'Cada cruz nova ganha 4. Só que a primeira já está pronta: até a décima são **9 saltos**. Na mão é igual: 5 dedos, mas só 4 espaços entre eles.',
        'Nove saltos de 4 são 36. Com os 5 do começo, são **41 quadradinhos**.',
      ],
    },
    lembre: 'Da primeira à décima são nove saltos, e não dez.',
    vez: [
      {
        p: 'Quais destes números estão na fila do 7? Circule.',
        fig: desenho(
          600,
          56,
          'Seis cartões com os números 14, 17, 28, 35, 47 e 56',
          ...[14, 17, 28, 35, 47, 56].map((n, i) =>
            cartao(72 + i * 80, 4, n, { w: 56, h: 48, t: 24 }),
          ),
        ),
        onde: 'Na fila do 7:',
        r: 'Dá para dividir por 7 sem sobra: **14, 28, 35 e 56**. O 17 deixa sobra 3, e o 47 deixa sobra 5.',
      },
      {
        p: 'O iogurte vem em bandejas de 8. Dá para levar 104 iogurtes só com bandejas fechadas? Quantas?',
        onde: 'Bandejas:',
        r: '10 bandejas levam 80, e faltam 24, que são mais 3. Dá: são **13 bandejas**, sem sobra.',
      },
      {
        p: 'Uma escadinha começa com 4 blocos e ganha 5 a cada figura. Debinha disse que a oitava tem 44. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Da primeira à oitava são 7 saltos: 7 × 5 = 35. Com os 4 do começo, são **39 blocos**. Ela contou um salto a mais.',
      },
    ],
    jogo: ['basico', 'Longe, lá no décimo número'],
  },
  {
    titulo: 'O mesmo dos dois lados',
    assunto: 'Balanças',
    ideia:
      'Balança reta quer dizer que os dois lados pesam o mesmo. Se você faz o mesmo nos dois lados, ela continua reta.',
    partes: [
      {
        t: 'Tirar o mesmo dos dois lados',
        antes: [
          'Na feira de ciências, Debinha pôs 3 latas iguais e 2 pesinhos num prato. No outro, pôs 20 pesinhos. A balança ficou reta. **Quanto pesa cada lata?**',
        ],
        fig: desenho(
          640,
          212,
          'À esquerda, uma balança reta com 3 latas e 2 pesinhos de um lado e 20 pesinhos do outro. À direita, a mesma balança depois de tirar 2 pesinhos de cada lado: 3 latas e 18 pesinhos',
          balanca(
            152,
            76,
            [0, 1, 2].map((i) => lata(-57 + i * 32, 0, 30, 58)).join('') + pesos(49, 2, 1, 14),
            pesos(0, 20, 7, 15),
            0,
            86,
            92,
          ),
          balanca(
            488,
            76,
            [0, 1, 2].map((i) => lata(-47 + i * 32, 0, 30, 58)).join(''),
            pesos(0, 18, 7, 15),
            0,
            86,
            92,
          ),
          seta(302, 76, 336, 76, { b: 'coral', e: 4 }),
          txt(62, 106, '3 latas + 2', { t: 17 }),
          txt(238, 106, '20', { t: 20 }),
          txt(402, 106, '3 latas', { t: 17 }),
          txt(574, 106, 20 - 2, { t: 20 }),
          txt(152, 200, 'antes', { t: 18, c: 'cinza' }),
          txt(488, 200, 'menos 2 em cada prato', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Tirar 2 de um prato só entorta a balança. Tirando 2 **de cada prato**, ela continua reta: 3 latas e 18 pesinhos. Reparta: 18 ÷ 3 = **6 pesinhos** em cada lata. Confira no começo: 6 + 6 + 6 + 2 = 20.',
        ],
      },
      {
        t: 'Multiplicar os dois lados',
        antes: [
          'Na feira, Dedé viu que 1 melão pesa o mesmo que 4 laranjas. Agora ele quer pesar 5 melões iguais. **Quantas laranjas vão no outro prato?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, uma balança reta com 1 melão de um lado e 4 laranjas do outro. À direita, uma balança reta com 5 melões de um lado e 20 laranjas do outro',
          balanca(152, 72, melao(0, -16), frutas(0, 4, 4, 7, laranja), 0, 86, 60),
          balanca(488, 72, frutas(0, 5, 3, 16, melao), frutas(0, 20, 7, 7, laranja), 0, 86, 60),
          txt(66, 102, '1 melão', { t: 17 }),
          txt(238, 102, '4 laranjas', { t: 17 }),
          seta(300, 72, 338, 72, { b: 'coral', e: 4 }),
          txt(319, 58, '× 5', { t: 20, c: 'coral' }),
          txt(402, 102, '5 melões', { t: 17 }),
          txt(574, 102, `${5 * 4} laranjas`, { t: 17 }),
          txt(320, 164, '5 vezes de um lado, 5 vezes do outro', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Um prato ficou com 5 vezes o que tinha. O outro também precisa de 5 vezes: 5 × 4 = **20 laranjas**. Pôr o mesmo também funciona. Com mais 3 laranjas em cada prato, a balança continua reta.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: tirar de um lado só',
      quem: B,
      diz: 'Tirei os 3 pesinhos dos potes. Pronto: 2 potes pesam 19 pesinhos!',
      fig: desenho(
        640,
        150,
        'À esquerda, a balança torta: 2 potes de mel contra 19 pesinhos. À direita, a balança reta: 2 potes de mel e 16 pesinhos',
        balanca(152, 72, mel(-46) + mel(6), pesos(0, 19, 8, 13), 1, 86, 42),
        balanca(488, 72, mel(-46) + mel(6), pesos(0, 16, 8, 13), 0, 86, 42),
        txt(238, 113, '19', { t: 19 }),
        txt(574, 97, 19 - 3, { t: 19 }),
        errado(42, 134),
        txt(62, 140, 'tirou 3 de um lado só', { t: 17, a: 'start', c: 'coral' }),
        certo(372, 134),
        txt(392, 140, 'tirou 3 dos dois lados', { t: 17, a: 'start', c: 'verde' }),
      ),
      p: [
        'No começo, 2 potes de mel e 3 pesinhos pesavam o mesmo que 19 pesinhos. Debinha tirou 3 de **um prato só**, e a balança entortou.',
        'Tire 3 do outro também: ficam 16, **8 em cada pote**. Confira: 8 + 8 + 3 = 19.',
      ],
    },
    lembre: 'O que sai de um prato tem de sair do outro também.',
    vez: [
      {
        p: 'A balança está reta. As 4 latas são iguais. Quantos pesinhos pesa cada lata?',
        fig: desenho(
          600,
          90,
          'Balança reta com 4 latas e 1 pesinho de um lado e 13 pesinhos do outro',
          balanca(
            300,
            50,
            [0, 1, 2, 3].map((i) => lata(-57 + i * 25, 0, 23, 42, 'coralClaro')).join('') +
              pesos(50, 1, 1, 14),
            pesos(0, 13, 7, 15),
            0,
            150,
            36,
          ),
          txt(150, 77, '4 latas + 1 pesinho', { t: 17 }),
          txt(450, 77, '13 pesinhos', { t: 17 }),
        ),
        onde: 'Cada lata:',
        r: 'Tire 1 pesinho de cada prato: 4 latas pesam 12 pesinhos. 12 ÷ 4 = **3 pesinhos** em cada lata.',
      },
      {
        p: 'Um abacaxi pesa o mesmo que 6 ameixas. Quantas ameixas pesam o mesmo que 4 abacaxis iguais?',
        onde: 'Ameixas:',
        r: 'São 4 vezes de um lado e 4 vezes do outro: 4 × 6 = **24 ameixas**.',
      },
      {
        p: 'A balança está reta: 1 caixa e 6 pesinhos num prato, 2 caixas iguais a essa no outro. Quanto pesa cada caixa? Por quê?',
        linhas: 2,
        r: 'Tire **uma caixa de cada prato**, e a balança continua reta. Sobram 6 pesinhos de um lado e 1 caixa do outro. Cada caixa pesa **6 pesinhos**.',
      },
    ],
    jogo: ['basico', 'Caixas dos dois lados'],
  },
  {
    titulo: 'O número que falta',
    assunto: 'Enigmas',
    ideia:
      'Para achar o número escondido, desfaça a conta, do fim para o começo. Num código, comece pela pista mais simples.',
    partes: [
      {
        t: 'Desfazer a conta',
        antes: [
          'Dedé gastou R$ 37 na papelaria e ficou com R$ 48. Debinha pensou num número, dividiu por 4, somou 3, e deu 24. **Como achar os números do começo?**',
        ],
        fig: desenho(
          640,
          204,
          'De 85, menos 37, chega a 48. Voltando, 48 mais 37 dá 85. De 84, dividido por 4, chega a 21, e mais 3 chega a 24. Voltando, 24 menos 3 dá 21, e 21 vezes 4 dá 84',
          idaEVolta(46, 196, 90, '− 37', '+ 37'),
          cartao(14, 66, 48 + 37, { c: 'amarelo', w: 64, h: 48, t: 25 }),
          cartao(164, 66, 48, { w: 64, h: 48, t: 25 }),
          divisa(260, 14, 168),
          idaEVolta(324, 460, 90, '÷ 4', '× 4'),
          idaEVolta(460, 596, 90, '+ 3', '− 3'),
          cartao(292, 66, (24 - 3) * 4, { c: 'amarelo', w: 64, h: 48, t: 25 }),
          cartao(428, 66, 24 - 3, { w: 64, h: 48, t: 25 }),
          cartao(564, 66, 24, { w: 64, h: 48, t: 25 }),
          txt(214, 196, 'a história', { t: 18, c: 'coral' }),
          txt(426, 196, 'voltando, desfaz', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Volte do fim para o começo. Quem tirou se desfaz somando: 48 + 37 = **85 reais**. Com Debinha, primeiro o último passo: 24 − 3 = 21. Depois, o dividido se desfaz com vezes: 21 × 4 = **84**.',
        ],
      },
      {
        t: 'Comece pela pista mais simples',
        antes: [
          'No clube dos detetives, cada desenho esconde um número, e desenhos iguais valem o mesmo. Debinha trouxe três pistas. **Por qual começar?**',
        ],
        fig: desenho(
          640,
          196,
          'Pista 1: coração mais coração é igual a 12, então o coração vale 6. Pista 2: coração mais sol é igual a 10, então o sol vale 4. Pista 3, para conferir: sol mais sol mais coração é igual a 14',
          ...[0, 1, 2].map((i) =>
            ret(4, 4 + i * 64, 632, 56, { c: 'papel', b: 'linha', e: 2, r: 10 }),
          ),
          ...[1, 2, 3].map((n, i) =>
            txt(20, 39 + i * 64, `pista ${n}`, { t: 17, a: 'start', c: 'cinza' }),
          ),
          ...[0, 1, 2].map((i) => seta(336, 32 + i * 64, 372, 32 + i * 64, { b: 'cinza' })),
          pista(136, 33, [coracao, coracao], 6 + 6),
          txt(388, 39, `12 ÷ 2 = ${12 / 2}`, { t: 19, a: 'start' }),
          coracao(536, 33, 0.9),
          txt(562, 40, 'vale 6', { t: 19, a: 'start', c: 'azul' }),
          pista(136, 97, [coracao, sol], 6 + 4),
          txt(388, 103, `10 − 6 = ${10 - 6}`, { t: 19, a: 'start' }),
          sol(536, 97, 0.95),
          txt(562, 104, 'vale 4', { t: 19, a: 'start', c: 'azul' }),
          pista(136, 161, [sol, sol, coracao], 4 + 4 + 6),
          txt(388, 167, '4 + 4 + 6 = 14', { t: 19, a: 'start' }),
          certo(568, 160, 14),
        ),
        depois: [
          'Pela pista 1, que só tem corações. Dois iguais dão 12, então o coração vale **6**. Na pista 2, 6 mais o sol dá 10: o sol vale **4**. Não chute os dois de uma vez. No fim, confira na pista 3.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: repetir a conta',
      quem: D,
      diz: 'Plantei 26 sementes, e ficaram 45. 45 − 26: vieram 19 no pacote!',
      fig: desenho(
        640,
        106,
        'Barra das sementes do começo, com duas partes: 45 no pacote e 26 plantadas. Juntas são 71',
        barra(
          16,
          8,
          42,
          [
            [45 * 5.3, '45 no pacote', 'azulClaro'],
            [26 * 5.3, '26 plantadas', 'verdeClaro'],
          ],
          { t: 18 },
        ),
        chave(16, 16 + 71 * 5.3, 58, 'as sementes do começo', { t: 18 }),
        txt(430, 36, `45 − 26 = ${45 - 26}`, { t: 20, a: 'start', c: 'cinza' }),
        errado(598, 29, 13),
        txt(430, 82, `45 + 26 = ${45 + 26}`, { t: 20, a: 'start', c: 'verde' }),
        certo(598, 75, 13),
      ),
      p: [
        'Se ainda há 45 no pacote, ele não veio com 19. Dedé **repetiu** a conta da história, e era preciso desfazer.',
        'As 26 sementes saíram. Para voltar, junte: 45 + 26 = **71 sementes**. Confira: 71 − 26 = 45.',
      ],
    },
    lembre: 'Volte do fim para o começo, desfazendo cada conta.',
    vez: [
      {
        p: 'Quanto vale a estrela? E a lua?',
        fig: desenho(
          600,
          48,
          'Pistas: estrela mais estrela é igual a 16. Estrela mais lua é igual a 11',
          pista(110, 24, [(x, y) => estrela(x, y, 18), (x, y) => estrela(x, y, 18)], 16),
          divisa(300, 6, 42),
          pista(360, 24, [(x, y) => estrela(x, y, 18), lua], 11),
        ),
        onde: 'Estrela e lua:',
        r: 'A pista só com estrelas é a mais simples: 16 ÷ 2 = 8. A **estrela vale 8**. A **lua vale** 11 − 8 = **3**.',
      },
      {
        p: 'Dedé pensou num número, multiplicou por 5, somou 6, e deu 41. Em que número ele pensou?',
        onde: 'Número:',
        r: 'Volte pelo último passo: 41 − 6 = 35. Depois, 35 ÷ 5 = **7**. Confira: 7 × 5 + 6 = 41.',
      },
      {
        p: 'Debinha gastou 35 moedas do jogo e ficou com 28. Ela disse que tinha 7 antes. Está certo? Por quê?',
        linhas: 2,
        r: '**Não.** Ela gastou, então antes tinha mais de 28. Para desfazer, some: 28 + 35 = **63 moedas**.',
      },
    ],
    jogo: ['intermediario', 'Pensei, dobrei e tirei cinco'],
  },
  {
    titulo: 'Quem está nos dois grupos',
    assunto: 'Dois grupos',
    ideia:
      'Quem faz as duas coisas fica no meio dos dois aros e é contado uma vez só. Quem não faz nenhuma fica do lado de fora.',
    partes: [
      {
        t: 'Quem faz as duas coisas fica no meio',
        antes: [
          'Na turma de Debinha, 9 colegas fazem natação, 7 fazem judô, e 4 fazem as duas coisas. **Quantos colegas fazem pelo menos uma das duas?**',
        ],
        fig: desenho(
          640,
          216,
          'Dois aros que se cruzam. Só na natação há 5 bolinhas, no meio há 4 e só no judô há 3. Ao lado, as contas: 9 menos 4 são 5, e 7 menos 4 são 3',
          conjuntos(160, 122, 76, ['natação: 9', 'judô: 7'], ['', '', '']),
          repetir(5, 2, 25, 25, (a, b) => bola(a, b, 9, AZUL), 65, 97),
          repetir(4, 2, 23, 25, (a, b) => bola(a, b, 9, VERDE), 149, 110),
          repetir(3, 2, 25, 25, (a, b) => bola(a, b, 9, 'amarelo'), 226, 110),
          ...(
            [
              [AZUL, `só natação: 9 − 4 = ${9 - 4}`],
              [VERDE, 'as duas coisas: 4'],
              ['amarelo', `só judô: 7 − 4 = ${7 - 4}`],
            ] as [Cor, string][]
          ).map(
            ([c, s], i) =>
              bola(362, 38 + i * 40, 11, c) + txt(384, 45 + i * 40, s, { t: 19, a: 'start' }),
          ),
          etiqueta(482, 176, `5 + 4 + 3 = ${5 + 4 + 3}`, { t: 22, w: 250, fundo: 'amarelo' }),
        ),
        depois: [
          'Os 4 que fazem as duas coisas ficam no **meio**, dentro dos dois aros. A natação tem 9: tirando os 4, são 5. O judô tem 7: tirando os 4, são 3. São **12 colegas**, e cada um aparece uma vez só.',
        ],
      },
      {
        t: 'O meio não conta duas vezes',
        antes: [
          'Dedé fez uma pesquisa: 11 colegas fazem teatro, 8 fazem xadrez, e 5 fazem os dois. Ele somou 11 + 8 = 19. **São mesmo 19 colegas?**',
        ],
        fig: desenho(
          640,
          216,
          'À esquerda, a fila de 11 do teatro e a fila de 8 do xadrez, com os mesmos 5 colegas marcados nas duas filas: 19 menos 5 são 14. À direita, os aros com 6, 5 e 3, que somam 14',
          rosto(D, 28, 30, 26, 'azulClaro'),
          txt(64, 37, `11 + 8 = ${11 + 8}`, { t: 19, a: 'start' }),
          repetir(
            11,
            11,
            22.5,
            0,
            (a, b, i) => bola(a + (i > 5 ? 10 : 0), b, 10, i < 6 ? AZUL : VERDE),
            14,
            90,
          ),
          txt(276, 96, 'teatro: 11', { t: 17, a: 'start' }),
          repetir(
            8,
            8,
            22.5,
            0,
            (a, b, i) => bola(a + (i > 4 ? 10 : 0), b, 10, i < 5 ? VERDE : 'amarelo'),
            159,
            130,
          ),
          txt(136, 136, 'xadrez: 8', { t: 17, a: 'end' }),
          ret(143, 73, 122, 74, { b: 'coral', e: 3, r: 12, tracejado: true }),
          txt(204, 171, 'os mesmos 5!', { t: 17, c: 'coral' }),
          txt(204, 204, `19 − 5 = ${19 - 5}`, { t: 20, c: 'verde' }),
          divisa(374, 8, 208),
          txt(510, 37, `6 + 5 + 3 = ${6 + 5 + 3}`, { t: 20, c: 'verde' }),
          conjuntos(510, 150, 46, ['teatro', 'xadrez'], [11 - 5, 5, 8 - 5], undefined, 20),
        ),
        depois: [
          'Não. Os 5 do meio entraram no 11 e também no 8. Tire uma vez: 19 − 5 = **14 colegas**. Pelo desenho dá o mesmo. E quem não faz nenhum dos dois fica do lado de fora, mas também é da turma.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: quem ficou de fora',
      quem: B,
      diz: '9 comeram bolo, 8 brigadeiro e 3 os dois. Vieram 14 convidados!',
      fig: desenho(
        640,
        146,
        'Dois aros dentro de um quadro: 6 só bolo, 3 os dois e 5 só brigadeiro. Do lado de fora, 6 sem doce. Ao lado: 6 mais 3 mais 5 são 14, e 14 mais 6 são 20',
        aros(150, 73, 40, ['bolo', 'brigadeiro'], [9 - 3, 3, 8 - 3], 'sem doce: 6'),
        txt(456, 28, 'comeram doce', { t: 17, c: 'cinza' }),
        etiqueta(456, 54, `6 + 3 + 5 = ${6 + 3 + 5}`, { t: 19, w: 200 }),
        txt(456, 98, 'vieram à festa', { t: 17, c: 'cinza' }),
        etiqueta(456, 124, `14 + 6 = ${14 + 6}`, { t: 19, w: 200, fundo: 'amarelo' }),
      ),
      p: [
        'O 14 está certo, mas é só quem comeu doce. Outros 6 convidados não quiseram nenhum e também **vieram à festa**.',
        'São 14 + 6 = **20 convidados**. E ao contrário: 20 − 14 = 6 não comeram doce.',
      ],
    },
    lembre: 'Comece pelo meio. E não esqueça quem ficou do lado de fora.',
    vez: [
      {
        p: 'Quantas crianças jogam vôlei? E quantas jogam pelo menos um dos dois?',
        fig: desenho(
          600,
          88,
          'Dois aros que se cruzam: 6 só no futebol, 2 nos dois e 5 só no vôlei',
          circ(274, 44, 42, { c: 'azulClaro', b: 'azul', e: 3, op: 0.8 }),
          circ(326, 44, 42, { c: 'amareloClaro', b: '#b98900', e: 3, op: 0.75 }),
          ...[6, 2, 5].map((n, i) => txt(258 + i * 42, 51, n, { t: 21 })),
          txt(220, 50, 'futebol', { t: 18, a: 'end', c: 'azul' }),
          txt(380, 50, 'vôlei', { t: 18, a: 'start', c: '#8a6500' }),
        ),
        onde: 'Vôlei e total:',
        r: 'No aro do vôlei há 2 + 5 = **7 crianças**. Ao todo, são 6 + 2 + 5 = **13 crianças**.',
      },
      {
        p: 'Na turma, 10 gostam de uva, 7 gostam de caju, 4 gostam das duas, e 5 não gostam de nenhuma. Quantos colegas são?',
        onde: 'Colegas:',
        r: 'Só uva: 10 − 4 = 6. Só caju: 7 − 4 = 3. Com o meio, 6 + 4 + 3 = 13. Mais os 5 de fora: **18 colegas**.',
      },
      {
        p: 'Na sala, 12 têm gato, 9 têm cachorro, e 5 têm os dois. Debinha disse: “São 21 com bicho”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Ela contou duas vezes os 5 que têm os dois. São 21 − 5 = **16 colegas**.',
      },
    ],
    jogo: ['basico', 'Quem não joga e não nada?'],
  },
]
