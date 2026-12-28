import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  type Cor,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  grafico,
  poli,
  relogio,
  repetir,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const LARANJA = '#f9b57c'
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

/** Número de um gráfico, com o fundo do quadro atrás para a linha da escala não riscar o texto. */
const valor = (
  x: number,
  y: number,
  n: number,
  { t = 17, a = 'middle', c }: { t?: number; a?: 'start' | 'middle'; c?: Cor } = {},
) => {
  const w = String(n).length * t * 0.6 + 6
  return (
    ret(a === 'start' ? x - 3 : x - w / 2, y - t * 0.8, w, t * 0.92, { c: 'fundo' }) +
    txt(x, y, n, { t, a, ...(c ? { c } : {}) })
  )
}

// ── Aula 41 ─────────────────────────────────────────────────────────────────────────────────────

const min = (h: number, m = 0) => h * 60 + m
type Marca = [quando: number, rotulo: string]
type Pulo = [de: number, ate: number, rotulo: string, cor?: Cor]
/** Linha do tempo na proporção certa. O pulo sem rótulo traz uma casa para preencher. */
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
        ([v, r]) =>
          traco(
            [
              [X(v), y - 8],
              [X(v), y + 8],
            ],
            { e: 3 },
          ) + txt(X(v), y + 29, r, { t: 18 }),
      )
      .join('') +
    pulos
      .map(
        ([de, ate, r, c]) =>
          seta(X(de) + 2, y - 11, X(ate) - 2, y - 11, { b: c ?? 'azul', curva: 22 }) +
          (r
            ? txt((X(de) + X(ate)) / 2, y - 42, r, { c: c ?? 'azul', t: 18 })
            : ret((X(de) + X(ate)) / 2 - 25, y - 64, 50, 26, {
                c: 'papel',
                b: c ?? 'azul',
                e: 2,
                r: 6,
              })),
      )
      .join('')
  )
}

// ── Aula 42 ─────────────────────────────────────────────────────────────────────────────────────

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
/** Página do mês: `inicio` é o dia da semana do dia 1 (0 é domingo). `pinta` dá a cor de cada dia. */
const mes = (
  x: number,
  y: number,
  [w, h]: [number, number],
  inicio: number,
  dias: number,
  pinta: (dia: number, coluna: number) => Cor | null = () => null,
  t = 16,
) => {
  const linhas = Math.ceil((inicio + dias) / 7)
  return (
    SEMANA.map(
      (s, c) =>
        ret(x + c * w, y, w, h, { c: '#e3e9f5', b: 'cinza', e: 1.4 }) +
        txt(x + (c + 0.5) * w, y + h / 2 + t * 0.36, s, { t }),
    ).join('') +
    Array.from({ length: linhas * 7 }, (_, i) => {
      const [c, dia] = [i % 7, i - inicio + 1]
      const cy = y + (Math.floor(i / 7) + 1) * h
      const existe = dia >= 1 && dia <= dias
      return (
        ret(x + c * w, cy, w, h, {
          c: (existe && pinta(dia, c)) || 'papel',
          b: 'cinza',
          e: 1.4,
        }) + (existe ? txt(x + (c + 0.5) * w, cy + h / 2 + t * 0.36, dia, { t }) : '')
      )
    }).join('')
  )
}
const OUTUBRO = { comeca: 3, dias: 31 } // 1º de outubro cai numa quarta
const DIAS_DE_MARCO = 31
const FAIXA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
/** A faixa da semana, com a contagem escrita em cada dia. */
const contagem = (x: number, y: number, w: number, c: Cor, casas: (string | number)[]) =>
  FAIXA.map(
    (_, i) =>
      ret(x + i * w, y, w, 32, {
        c: casas[i] === 5 ? c : 'papel',
        b: 'noite',
        e: 2,
      }) + txt(x + (i + 0.5) * w, y + 23, casas[i] ?? '', { t: 18 }),
  ).join('')

// ── Aula 43 ─────────────────────────────────────────────────────────────────────────────────────

const PASSAROS = [
  ['', 'manhã', 'tarde'],
  ['sabiá', 8, 5],
  ['bem-te-vi', 11, 9],
  ['beija-flor', 3, 6],
]
const passo = (x: number, y: number, n: number, s: string, c: Cor = 'azul') =>
  circ(x, y, 14, { c }) +
  txt(x, y + 6, n, { t: 17, c: 'papel' }) +
  txt(x + 24, y + 7, s, { t: 18, a: 'start' })
const arvorezinha = (x: number, y: number) =>
  ret(x - 3, y + 2, 6, 14, { c: 'madeira', b: 'noite', e: 1.4 }) +
  circ(x, y - 4, 10, { c: '#5cb879', b: 'noite', e: 1.8 })
const ARVORES = [
  ['junho', 3],
  ['julho', 7],
  ['agosto', 5],
] as const
const VALE = { arvore: 10, bolinha: 3, copo: 5 }
const copo = (x: number, y: number) =>
  poli(
    [
      [x - 9, y - 10],
      [x + 9, y - 10],
      [x + 6, y + 11],
      [x - 6, y + 11],
    ],
    { c: 'papel', b: 'noite', e: 2 },
  ) +
  poli(
    [
      [x - 7.4, y - 3],
      [x + 7.4, y - 3],
      [x + 5.4, y + 9.6],
      [x - 5.4, y + 9.6],
    ],
    { c: '#ffb648' },
  )
const SUCOS = [
  ['segunda', 4],
  ['terça', 6],
  ['quarta', 3],
] as const

// ── Aula 44 ─────────────────────────────────────────────────────────────────────────────────────

const VERMELHO = '#e2503f'
/** Termômetro em pé, de 0 a 40, com um risco por grau e os números de 10 em 10. */
const termometro = (x: number, y: number, h: number, graus: number) => {
  const Y = (g: number) => y + h - (g / 40) * h
  return (
    ret(x - 9, y - 10, 18, h + 22, { c: 'papel', b: 'noite', e: 2.4, r: 9 }) +
    circ(x, y + h + 20, 15, { c: VERMELHO, b: 'noite', e: 2.4 }) +
    ret(x - 5, Y(graus), 10, h - (Y(graus) - y) + 14, { c: VERMELHO }) +
    Array.from({ length: 41 }, (_, g) =>
      traco(
        [
          [x - 12, Y(g)],
          [x - (g % 10 ? 20 : 28), Y(g)],
        ],
        { e: g % 10 ? 1.4 : 2.6 },
      ),
    ).join('') +
    [0, 10, 20, 30, 40].map((g) => txt(x - 34, Y(g) + 6, g, { t: 17, a: 'end' })).join('')
  )
}
/** Termômetro deitado, para ler da esquerda para a direita. */
const deitado = (x: number, y: number, w: number, graus: number) => {
  const X = (g: number) => x + (g / 40) * w
  return (
    ret(x - 12, y - 9, w + 24, 18, { c: 'papel', b: 'noite', e: 2.4, r: 9 }) +
    circ(x - 20, y, 15, { c: VERMELHO, b: 'noite', e: 2.4 }) +
    ret(x - 14, y - 5, X(graus) - x + 14, 10, { c: VERMELHO }) +
    Array.from({ length: 41 }, (_, g) =>
      traco(
        [
          [X(g), y + 12],
          [X(g), y + (g % 10 ? 20 : 28)],
        ],
        { e: g % 10 ? 1.4 : 2.6 },
      ),
    ).join('') +
    [0, 10, 20, 30, 40].map((g) => txt(X(g), y + 46, g, { t: 17 })).join('')
  )
}
type Dia = [nome: string, minima: number, maxima: number]
/** Colunas da mínima e da máxima de cada dia, com a seta da diferença entre as duas. */
const pares = (
  x: number,
  y: number,
  w: number,
  h: number,
  topo: number,
  dias: Dia[],
  destaque: number,
) => {
  const Y = (g: number) => y + h - (g / topo) * h
  const l = w / dias.length
  return (
    Array.from(
      { length: topo / 10 + 1 },
      (_, i) =>
        traco(
          [
            [x, Y(i * 10)],
            [x + w, Y(i * 10)],
          ],
          { e: i ? 1 : 3, b: i ? 'linha' : 'noite' },
        ) + txt(x - 9, Y(i * 10) + 5, i * 10, { t: 16, a: 'end', c: 'cinza' }),
    ).join('') +
    dias
      .map(([nome, a, b], i) => {
        const cx = x + (i + 0.5) * l
        const c: Cor = i === destaque ? 'coral' : 'cinza'
        return (
          ret(cx - 50, Y(a), 34, Y(0) - Y(a), { c: AZUL, b: 'noite', e: 2 }) +
          valor(cx - 33, Y(a) - 7, a) +
          ret(cx - 12, Y(b), 34, Y(0) - Y(b), { c: LARANJA, b: 'noite', e: 2 }) +
          valor(cx + 5, Y(b) - 7, b) +
          seta(cx + 36, Y(a), cx + 36, Y(b), { b: c, e: 3.6 }) +
          valor(cx + 47, (Y(a) + Y(b)) / 2 + 7, b - a, { t: 20, a: 'start', c }) +
          txt(cx, y + h + 23, nome, { t: 17 })
        )
      })
      .join('')
  )
}
const DIAS: Dia[] = [
  ['terça', 12, 20],
  ['quarta', 15, 26],
  ['quinta', 17, 23],
]
const CLUBE: Dia[] = [
  ['sábado', 25, 35],
  ['domingo', 16, 29],
]
const amostra = (x: number, y: number, c: Cor, s: string) =>
  ret(x, y - 14, 18, 18, { c, b: 'noite', e: 1.8 }) + txt(x + 26, y, s, { t: 17, a: 'start' })

// ── Aula 45 ─────────────────────────────────────────────────────────────────────────────────────

/** Um tracinho por resposta, com um espaço maior a cada 5. */
const tracinhos = (x: number, y: number, n: number, h = 20) =>
  Array.from({ length: n }, (_, i) => {
    const a = x + i * 11 + Math.floor(i / 5) * 9
    return traco(
      [
        [a, y - h / 2],
        [a, y + h / 2],
      ],
      { e: 3.4, b: 'azul' },
    )
  }).join('')
const ESCOLA = [
  ['a pé', 6],
  ['ônibus', 9],
  ['bicicleta', 3],
  ['carro', 4],
] as const
const FRUTAS = [
  ['banana', 7],
  ['uva', 5],
  ['maçã', 8],
] as const
const BICHOS = [
  ['cachorro', 11],
  ['gato', 7],
  ['peixe', 2],
  ['coelho', 4],
] as const
const GIRASSOL = [4, 9, 15, 21]
const total = (l: readonly (readonly [string, number])[]) => l.reduce((s, [, n]) => s + n, 0)
/** Gráfico de linha: a altura do girassol em cada semana. */
const crescimento = (x: number, y: number, w: number, h: number) => {
  const Y = (v: number) => y + h - (v / 25) * h
  const X = (i: number) => x + (i + 0.5) * (w / GIRASSOL.length)
  return (
    [0, 5, 10, 15, 20, 25]
      .map(
        (v) =>
          traco(
            [
              [x, Y(v)],
              [x + w, Y(v)],
            ],
            { e: v ? 1 : 3, b: v ? 'linha' : 'noite' },
          ) + txt(x - 9, Y(v) + 5, v, { t: 16, a: 'end', c: 'cinza' }),
      )
      .join('') +
    GIRASSOL.map((v, i) => valor(X(i) - 6, Y(v) - 13, v)).join('') +
    traco(
      GIRASSOL.map((v, i): [number, number] => [X(i), Y(v)]),
      { b: 'verde', e: 4 },
    ) +
    GIRASSOL.map(
      (v, i) =>
        circ(X(i), Y(v), 6, { c: 'amarelo', b: 'noite', e: 2 }) +
        txt(X(i), y + h + 22, `${i + 1}ª`, { t: 16 }),
    ).join('')
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Horas, minutos e segundos',
    assunto: 'Tempo',
    ideia:
      'Uma hora tem 60 minutos, e um minuto tem 60 segundos. Para achar quanto tempo passou, ande primeiro até a hora cheia.',
    partes: [
      {
        t: 'Primeiro até a hora cheia',
        antes: [
          'O relógio do campinho marca a hora em que começa o treino de Dedé. O treino termina às 4h15. **Que horas são no relógio? Quanto tempo dura o treino?**',
        ],
        fig: desenho(
          640,
          196,
          'Um relógio de ponteiros marca 2h40. Ao lado, uma linha do tempo de 2h40 a 4h15, com três pulos: 20 minutos até 3h, 60 minutos até 4h e 15 minutos até 4h15',
          relogio(88, 82, 74, 2, 40),
          txt(88, 186, 'começo: 2h40', { t: 18 }),
          linha(
            216,
            90,
            394,
            [
              [min(2, 40), '2h40'],
              [min(3), '3h'],
              [min(4), '4h'],
              [min(4, 15), '4h15'],
            ],
            [
              [min(2, 40), min(3), '20', 'coral'],
              [min(3), min(4), '60'],
              [min(4), min(4, 15), '15', 'coral'],
            ],
          ),
          etiqueta(413, 164, '20 + 60 + 15 = 95 minutos', { t: 19, fundo: 'amareloClaro' }),
        ),
        depois: [
          'O ponteiro pequeno já passou do 2. O grande está no 8, e 8 × 5 = 40: são **2h40**. Agora ande: 20 minutos até a hora cheia, mais 60 e mais 15. O treino dura **95 minutos**, que são 1 hora e 35 minutos.',
        ],
      },
      {
        t: 'Segundos, e o que passa do horário',
        antes: [
          'No coral, Debinha canta uma música de 200 segundos. O ensaio começa às 6h30 e dura 80 minutos. **Quantos minutos tem a música? Quanto do ensaio passa das 7h?**',
        ],
        fig: desenho(
          640,
          214,
          'Em cima, uma barra de 200 segundos com três pedaços de 60 e um de 20. Embaixo, o ensaio de 80 minutos: 30 minutos até as 7h e 50 minutos depois',
          txt(20, 18, 'a música: 200 segundos', { t: 17, a: 'start', c: 'cinza' }),
          barra(
            20,
            28,
            36,
            [
              [180, '60 s = 1 min', 'azulClaro'],
              [180, '60 s = 1 min', 'azulClaro'],
              [180, '60 s = 1 min', 'azulClaro'],
              [60, '20 s', 'amarelo'],
            ],
            { t: 18 },
          ),
          txt(20, 104, 'o ensaio: 80 minutos', { t: 17, a: 'start', c: 'cinza' }),
          barra(
            20,
            114,
            36,
            [
              [225, '30 min', 'azulClaro'],
              [375, '50 min', 'coralClaro'],
            ],
            { t: 18 },
          ),
          ...(
            [
              [20, '6h30', 'start'],
              [245, '7h', 'middle'],
              [620, '7h50', 'end'],
            ] as const
          ).map(
            ([x, s, a]) =>
              traco(
                [
                  [x, 150],
                  [x, 162],
                ],
                { e: 3 },
              ) + txt(x, 182, s, { t: 18, a }),
          ),
          txt(432, 182, 'passa das 7h', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Um minuto tem 60 segundos. Cabem 3 minutos na música: 3 × 60 = 180. Sobram 20: **3 min e 20 s**. No ensaio, das 6h30 às 7h são 30 minutos. O resto passa das 7h: 80 − 30 = **50 minutos**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: setenta minutos passam de uma hora',
      quem: D,
      diz: '1 h 40 min mais 30 min: são 1 hora e 70 minutos de ônibus!',
      fig: desenho(
        640,
        112,
        'Em cima, 1 hora, 40 minutos e 30 minutos. Embaixo, o mesmo tempo: 1 hora, mais 60 minutos, que são outra hora, e 10 minutos. O total é 2 horas e 10 minutos',
        barra(
          20,
          6,
          36,
          [
            [228, '1 h', 'azulClaro'],
            [152, '40 min', 'coralClaro'],
            [114, '30 min', 'coralClaro'],
          ],
          { t: 18 },
        ),
        txt(528, 31, '1 h 70 min', { t: 18, a: 'start', c: 'coral' }),
        seta(400, 48, 400, 66, { b: 'cinza', e: 3 }),
        barra(
          20,
          72,
          36,
          [
            [228, '1 h', 'azulClaro'],
            [228, '60 min = 1 h', 'azulClaro'],
            [38, '10', 'amarelo'],
          ],
          { t: 18 },
        ),
        txt(528, 97, '2 h 10 min', { t: 18, a: 'start', c: 'verde' }),
      ),
      p: [
        '40 + 30 = 70, e 70 minutos já passam de uma hora.',
        'Troque 60 deles por 1 hora. Sobram 10 minutos: **2 horas e 10 minutos**.',
      ],
    },
    lembre: 'Deu 60 minutos ou mais? Troque 60 deles por 1 hora.',
    vez: [
      {
        p: 'Complete os pulos. Quantos minutos vão das 7h45 às 9h10?',
        fig: desenho(
          600,
          104,
          'Linha do tempo de 7h45 a 9h10, com marcas em 8h e 9h e uma casa vazia em cada pulo',
          linha(
            56,
            68,
            488,
            [
              [min(7, 45), '7h45'],
              [min(8), '8h'],
              [min(9), '9h'],
              [min(9, 10), '9h10'],
            ],
            [
              [min(7, 45), min(8), '', 'coral'],
              [min(8), min(9), ''],
              [min(9), min(9, 10), '', 'coral'],
            ],
          ),
        ),
        onde: 'Minutos:',
        r: 'Até 8h são 15. Até 9h, mais 60. Até 9h10, mais 10. 15 + 60 + 10 = **85 minutos**.',
      },
      {
        p: 'Uma animação dura 150 segundos. Quantos minutos e segundos são?',
        onde: 'Tempo:',
        r: '2 × 60 = 120, e sobram 30. São **2 minutos e 30 segundos**.',
      },
      {
        p: 'Um passeio foi das 8h40 às 10h25. Dedé disse: “1 h 45 min”. Debinha disse: “105 minutos”. Quem acertou? Por quê?',
        linhas: 2,
        r: '**Os dois.** 20 + 60 + 25 = 105 minutos. Tirando 60, que são 1 hora, sobram 45: 1 h 45 min.',
      },
    ],
    jogo: ['basico', 'Treino antes e depois das dez'],
  },
  {
    titulo: 'Semanas, meses e calendário',
    assunto: 'Calendário',
    ideia:
      'A cada 7 dias, volta o mesmo dia da semana. Antes de virar a página do mês, veja quantos dias ele tem.',
    partes: [
      {
        t: 'A semana volta de sete em sete',
        antes: [
          'Hoje é terça-feira, 7 de outubro. O campeonato de xadrez de Dedé é daqui a 17 dias. **Em que dia da semana ele cai?**',
        ],
        fig: desenho(
          640,
          214,
          'Calendário de outubro, com a coluna da terça pintada. O caminho sai do dia 7, salta para 14 e 21, sempre na terça, e anda mais três dias: quarta 22, quinta 23 e sexta 24',
          txt(163, 18, 'outubro', { t: 19 }),
          mes(16, 28, [42, 30], OUTUBRO.comeca, OUTUBRO.dias, (d, c) =>
            d === 7 ? AZUL : d === 24 ? '#8fd4a8' : c === 2 ? 'azulClaro' : null,
          ),
          ...(
            [
              [380, 50, 'ter', 7, AZUL],
              [480, 50, 'ter', 14, 'azulClaro'],
              [580, 50, 'ter', 21, 'azulClaro'],
              [380, 158, 'qua', 22, 'papel'],
              [480, 158, 'qui', 23, 'papel'],
              [580, 158, 'sex', 24, '#8fd4a8'],
            ] as [number, number, string, number, Cor][]
          ).map(
            ([x, y, s, n, c]) =>
              ret(x - 29, y - 28, 58, 56, { c, b: 'noite', e: 2, r: 8 }) +
              txt(x, y - 7, s, { t: 17 }) +
              txt(x, y + 18, n, { t: 21 }),
          ),
          seta(412, 50, 447, 50, { b: 'coral', e: 3.4 }),
          seta(512, 50, 547, 50, { b: 'coral', e: 3.4 }),
          txt(430, 36, '+ 7', { t: 17, c: 'coral' }),
          txt(530, 36, '+ 7', { t: 17, c: 'coral' }),
          txt(480, 106, 'depois, mais 3 dias', { t: 17, c: 'coral' }),
          seta(412, 158, 447, 158, { b: 'coral', e: 3.4 }),
          seta(512, 158, 547, 158, { b: 'coral', e: 3.4 }),
        ),
        depois: [
          'A cada 7 dias, é **terça** de novo: dia 14 e dia 21. Já foram 14 dias, e faltam 3. Quarta, 22; quinta, 23; **sexta, 24**. É mais rápido que contar os 17 dias, um por um.',
        ],
      },
      {
        t: 'Virar a página do mês',
        antes: [
          'A tia de Debinha viaja no dia 25 de março e volta no dia 10 de abril. **Quantos dias passam de uma data à outra?**',
        ],
        fig: desenho(
          640,
          208,
          'Tira com os dias de 25 a 31 de março e de 1 a 10 de abril. De 26 a 31 são 6 dias, e de 1 a 10 são 10 dias. Embaixo, quantos dias tem cada mês',
          txt(136, 20, 'março', { t: 18, c: 'azul' }),
          txt(442, 20, 'abril', { t: 18, c: 'verde' }),
          ...Array.from({ length: 17 }, (_, i) => {
            const dia = 25 + i
            const abril = dia > DIAS_DE_MARCO
            return (
              ret(14 + i * 36, 30, 36, 36, {
                c: i === 0 ? 'papel' : abril ? 'verdeClaro' : 'azulClaro',
                b: 'noite',
                e: 2,
              }) + txt(32 + i * 36, 55, abril ? dia - DIAS_DE_MARCO : dia, { t: 18 })
            )
          }),
          chave(52, 264, 74, '6 dias', { t: 19 }),
          chave(268, 624, 74, '10 dias', { t: 19, c: 'verde' }),
          ...(
            [
              ['abril, junho, setembro e novembro: 30 dias', 204, 370],
              ['fevereiro: 28 ou 29', 494, 184],
              ['os outros meses: 31 dias', 320, 230],
            ] as const
          ).map(([s, x, w], i) =>
            etiqueta(x, i < 2 ? 148 : 188, s, { t: 17, w, fundo: 'amareloClaro' }),
          ),
        ),
        depois: [
          'Março tem **31 dias**. Do dia 25 ao dia 31 são 6 dias. Depois, mais 10 dias em abril: 6 + 10 = **16 dias**. Dedé foi de semana em semana: 7, 14 e mais 2. Também deu 16.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: hoje ainda não passou',
      quem: B,
      diz: 'Hoje é segunda, e a festa é daqui a 5 dias: é na sexta!',
      fig: desenho(
        640,
        112,
        'A faixa da semana, de segunda a domingo. Na contagem errada, o 1 fica na segunda e o 5 na sexta. Na certa, a segunda é hoje, o 1 fica na terça e o 5 no sábado',
        ...FAIXA.map((s, i) => txt(105 + i * 74, 16, s, { t: 17, c: 'cinza' })),
        errado(42, 42, 13),
        contagem(68, 26, 74, 'coralClaro', [1, 2, 3, 4, 5, '', '']),
        certo(42, 90, 13),
        contagem(68, 74, 74, '#8fd4a8', ['hoje', 1, 2, 3, 4, 5, '']),
      ),
      p: [
        'Debinha contou **hoje** como dia 1. Mas o dia de hoje ainda não passou.',
        'O dia 1 é amanhã, terça. Conte 5 a partir dela: a festa é no **sábado**.',
      ],
    },
    lembre: 'Hoje não conta. O dia 1 é amanhã.',
    vez: [
      {
        p: 'Hoje é dia 4. Que dia da semana vai ser daqui a 16 dias?',
        fig: desenho(
          600,
          118,
          'Um mês de 28 dias que começa no domingo, com o dia 4, quarta-feira, pintado',
          mes(146, 2, [44, 23], 0, 28, (d) => (d === 4 ? 'amarelo' : null)),
        ),
        onde: 'Dia da semana:',
        r: 'Hoje é quarta. Com 14 dias, é quarta de novo, dia 18. Mais 2: **sexta-feira**, dia 20.',
      },
      {
        p: 'Quantos dias passam de 27 de maio a 8 de junho? Maio tem 31 dias.',
        onde: 'Dias:',
        r: 'Do dia 27 ao dia 31 são 4 dias. Mais 8 dias em junho: 4 + 8 = **12 dias**.',
      },
      {
        p: 'Hoje é sábado. Dedé disse: “Daqui a 21 dias também é sábado”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Sim.** 21 dias são 3 semanas inteiras: 7 + 7 + 7. A cada 7 dias, volta o mesmo dia da semana.',
      },
    ],
    jogo: ['basico', 'Um salto de dezoito dias'],
  },
  {
    titulo: 'Ler tabelas e gráficos',
    assunto: 'Dados',
    ideia:
      'Na tabela, o número fica no encontro da linha com a coluna. No gráfico de figuras, leia a legenda primeiro: ela diz quanto vale cada figura.',
    partes: [
      {
        t: 'Título, linha e coluna',
        antes: [
          'Dedé e Debinha passaram o domingo contando passarinhos e montaram uma tabela. **Quantos bem-te-vis eles viram à tarde?**',
        ],
        fig: desenho(
          640,
          210,
          'Tabela Pássaros vistos na praça. A linha do bem-te-vi e a coluna da tarde estão pintadas e se encontram no 9. Ao lado, os três passos: ler o título, achar a linha e descer pela coluna',
          txt(200, 24, 'Pássaros vistos na praça', { t: 20 }),
          tabela(20, 40, [140, 110, 110], PASSAROS, {
            h: 40,
            t: 19,
            marca: (l, c) =>
              l === 2 && c === 2
                ? 'amarelo'
                : l === 2 || c === 2
                  ? 'amareloClaro'
                  : l
                    ? null
                    : '#e3e9f5',
          }),
          passo(424, 60, 1, 'Leia o título.'),
          passo(424, 112, 2, 'Ache a linha.'),
          passo(424, 164, 3, 'Desça pela coluna.'),
        ),
        depois: [
          'O título diz do que a tabela fala. Ande pela linha do bem-te-vi e desça pela coluna da tarde. No encontro está o **9**. Uma tabela com linhas e colunas assim se chama tabela de **dupla entrada**.',
        ],
      },
      {
        t: 'Gráficos de figuras e de colunas',
        antes: [
          'A turma de Debinha plantou árvores no bairro e fez um gráfico de figuras. Em julho aparecem 7 desenhos. **Quantas árvores foram plantadas em julho?**',
        ],
        fig: desenho(
          640,
          206,
          'À esquerda, o gráfico de figuras: junho com 3 arvorezinhas, julho com 7 e agosto com 5. Cada uma vale 10 árvores. À direita, as colunas com 30, 70 e 50',
          ...ARVORES.flatMap(([m, n], i) => [
            txt(84, 36 + i * 46, m, { t: 18, a: 'end' }),
            repetir(n, 7, 29, 0, arvorezinha, 110, 28 + i * 46),
          ]),
          ret(70, 150, 200, 40, { c: 'amareloClaro', b: '#e0a100', e: 2, r: 8 }),
          arvorezinha(94, 168),
          txt(114, 177, `vale ${VALE.arvore} árvores`, { t: 19, a: 'start' }),
          divisa(334, 8, 196),
          grafico(
            392,
            30,
            230,
            140,
            ARVORES.map(([m, n]): [string, number, Cor] => [
              m,
              n * VALE.arvore,
              n === 7 ? '#5cb879' : 'verdeClaro',
            ]),
            80,
            10,
          ),
          ...ARVORES.map(([, n], i) =>
            valor(392 + (i + 0.5) * (230 / 3), 170 - (n * VALE.arvore * 140) / 80 - 7, n * 10),
          ),
        ),
        depois: [
          'Leia a **legenda**: cada desenho vale 10 árvores. Então 7 × 10 = **70 árvores**. As colunas mostram os mesmos números. Julho teve mais, mas o gráfico não conta o **motivo**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a figura que vale mais de um',
      quem: B,
      diz: 'São 6 bolinhas: o time azul fez 6 gols!',
      fig: desenho(
        640,
        128,
        'Gráfico de figuras: time azul com 6 bolinhas e time verde com 5. A legenda diz que cada bolinha vale 3 gols. As contas são 6 vezes 3, 18, e 5 vezes 3, 15',
        ...(
          [
            ['time azul', 6, AZUL],
            ['time verde', 5, '#5cb879'],
          ] as [string, number, Cor][]
        ).flatMap(([s, n, c], i) => [
          txt(122, 30 + i * 40, s, { t: 18, a: 'end' }),
          repetir(n, 6, 32, 0, (x, y) => bola(x, y, 12, c), 150, 24 + i * 40),
          txt(400, 31 + i * 40, `${n} × ${VALE.bolinha} = ${n * VALE.bolinha} gols`, {
            t: 20,
            a: 'start',
            c: i ? 'noite' : 'verde',
          }),
        ]),
        ret(134, 90, 150, 36, { c: 'amareloClaro', b: '#e0a100', e: 2, r: 8 }),
        bola(156, 108, 10, 'papel'),
        txt(176, 115, `vale ${VALE.bolinha} gols`, { t: 18, a: 'start' }),
        txt(122, 115, 'legenda', { t: 17, a: 'end', c: 'cinza' }),
      ),
      p: [
        'Debinha não leu a **legenda**. Cada bolinha vale 3 gols.',
        'O time azul fez 6 × 3 = **18 gols**. O verde fez 5 × 3 = **15 gols**.',
      ],
    },
    lembre: 'Primeiro leia a legenda. Depois conte as figuras.',
    vez: [
      {
        p: 'Quantos sucos foram vendidos na terça?',
        fig: desenho(
          600,
          100,
          'Gráfico de figuras dos sucos vendidos: segunda com 4 copos, terça com 6 e quarta com 3. Cada copo vale 5 sucos',
          ...SUCOS.flatMap(([s, n], i) => [
            txt(136, 23 + i * 34, s, { t: 18, a: 'end' }),
            repetir(n, 6, 30, 0, copo, 162, 16 + i * 34),
          ]),
          ret(386, 28, 158, 44, { c: 'amareloClaro', b: '#e0a100', e: 2, r: 8 }),
          copo(408, 50),
          txt(427, 57, `vale ${VALE.copo} sucos`, { t: 18, a: 'start' }),
        ),
        onde: 'Sucos:',
        r: 'São 6 copos, e cada um vale 5: 6 × 5 = **30 sucos**.',
      },
      {
        p: 'No mesmo gráfico, quantos sucos foram vendidos na segunda e na quarta, juntas?',
        onde: 'Sucos:',
        r: 'Segunda: 4 × 5 = 20. Quarta: 3 × 5 = 15. Juntas: 20 + 15 = **35 sucos**.',
      },
      {
        p: 'Dedé disse: “Na terça vendeu mais por causa do calor”. O gráfico mostra isso? Por quê?',
        linhas: 2,
        r: '**Não.** O gráfico mostra que na terça vendeu mais, mas não diz o motivo.',
      },
    ],
    jogo: ['basico', 'O encontro da linha com a coluna'],
  },
  {
    titulo: 'Temperatura: a mais alta e a mais baixa',
    assunto: 'Temperatura',
    ideia:
      'O termômetro mostra a temperatura em graus Celsius. Quanto mudou é a diferença: a mais alta menos a mais baixa.',
    partes: [
      {
        t: 'Ler o termômetro',
        antes: [
          'Dedé foi à serra, e Debinha, à praia. No termômetro da serra, o vermelho parou dois riscos abaixo do 10. **Que temperatura fazia lá?**',
        ],
        fig: desenho(
          640,
          236,
          'Dois termômetros de 0 a 40, com um risco por grau. O da serra marca 8 graus, e o da praia, 29. Uma seta mostra a diferença de 21 graus',
          ...(() => {
            const [y, h] = [32, 160]
            const Y = (g: number) => y + h - (g / 40) * h
            return [
              txt(120, 16, 'serra', { t: 19 }),
              termometro(120, y, h, 8),
              txt(140, Y(8) + 7, '8 °C', { t: 21, a: 'start', c: 'azul' }),
              traco(
                [
                  [192, Y(8)],
                  [316, Y(8)],
                ],
                { e: 2, b: 'cinza', tracejado: true },
              ),
              traco(
                [
                  [284, Y(29)],
                  [414, Y(29)],
                ],
                { e: 2, b: 'cinza', tracejado: true },
              ),
              seta(300, Y(8) - 2, 300, Y(29) + 3, { b: 'coral', e: 4 }),
              txt(286, (Y(8) + Y(29)) / 2 + 7, '21 graus', { t: 19, a: 'end', c: 'coral' }),
              txt(480, 16, 'praia', { t: 19 }),
              termometro(480, y, h, 29),
              txt(500, Y(29) + 7, '29 °C', { t: 21, a: 'start', c: 'coral' }),
            ]
          })(),
        ),
        depois: [
          'Cada risco é **1 grau**. Desça dois riscos do 10: 9, 8. Fazia **8 °C**, que se lê “oito graus Celsius”. Na praia fazia 29 °C. A diferença é 29 − 8 = **21 graus**.',
        ],
      },
      {
        t: 'A máxima e a mínima de cada dia',
        antes: [
          'A turma de Debinha anota duas temperaturas por dia: a mais baixa, que é a **mínima**, e a mais alta, que é a **máxima**. **Em que dia a temperatura mais mudou?**',
        ],
        fig: desenho(
          640,
          212,
          'Colunas da mínima e da máxima: terça, 12 e 20; quarta, 15 e 26; quinta, 17 e 23. As setas mostram as diferenças 8, 11 e 6',
          pares(50, 22, 450, 156, 30, DIAS, 1),
          amostra(526, 74, AZUL, 'mínima'),
          amostra(526, 106, LARANJA, 'máxima'),
        ),
        depois: [
          'Ache a diferença de cada dia. Terça: 20 − 12 = 8. Quarta: 26 − 15 = 11. Quinta: 23 − 17 = 6. A maior diferença é a da **quarta**: a temperatura mudou **11 graus**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o mais quente não é o que mais mudou',
      quem: D,
      diz: 'Sábado foi o dia mais quente, então foi o que mais mudou!',
      fig: desenho(
        640,
        142,
        'Colunas da mínima e da máxima: sábado, 25 e 35; domingo, 16 e 29. As setas mostram as diferenças 10 e 13',
        pares(60, 14, 340, 102, 40, CLUBE, 1),
        amostra(440, 48, AZUL, 'mínima'),
        amostra(440, 78, LARANJA, 'máxima'),
      ),
      p: [
        'São duas perguntas. O mais **quente** é o sábado, que chegou a 35 °C.',
        'Quem mais **mudou** é o domingo: 29 − 16 = **13 graus**. No sábado foram só 10.',
      ],
    },
    lembre: 'Para saber quanto mudou, faça a máxima menos a mínima.',
    vez: [
      {
        p: 'Que temperatura este termômetro marca?',
        fig: desenho(
          600,
          72,
          'Termômetro deitado, de 0 a 40, com um risco por grau. O vermelho passou três riscos do 20',
          deitado(68, 18, 480, 23),
        ),
        onde: 'Temperatura:',
        r: 'O vermelho passou 3 riscos do 20. São **23 °C**.',
      },
      {
        p: 'De manhã fazia 13 °C. À tarde, 28 °C. Quantos graus a temperatura subiu?',
        onde: 'Graus:',
        r: 'A diferença é 28 − 13 = **15 graus**.',
      },
      {
        p: 'Segunda foi de 19 °C a 30 °C, e terça, de 11 °C a 26 °C. Dedé disse: “Segunda mudou mais”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Segunda mudou 30 − 19 = 11 graus. Terça mudou 26 − 11 = 15 graus, que é mais.',
      },
    ],
    jogo: ['basico', 'O termômetro da cidade'],
  },
  {
    titulo: 'Fazer uma pesquisa e contar o que descobriu',
    assunto: 'Pesquisa',
    ideia:
      'Faça a mesma pergunta para todos e anote cada resposta uma vez só. A conclusão fala de quem respondeu e do que os números mostram.',
    partes: [
      {
        t: 'A pergunta e as respostas',
        antes: [
          'Dedé fez a **mesma pergunta** para todos os colegas da turma: “Como você vem para a escola?”. Ele fez um tracinho para cada resposta. **Quantos colegas responderam?**',
        ],
        fig: desenho(
          640,
          196,
          'Tabela com tracinhos: a pé, 6; ônibus, 9; bicicleta, 3; carro, 4. O total é 22. Ao lado, dois tipos de resposta: nomes e números',
          ...ESCOLA.flatMap(([s, n], i) => [
            ret(16, 6 + i * 36, 112, 36, { c: '#e3e9f5', b: 'cinza', e: 1.4 }),
            txt(72, 30 + i * 36, s, { t: 18 }),
            ret(128, 6 + i * 36, 138, 36, { c: 'papel', b: 'cinza', e: 1.4 }),
            tracinhos(144, 24 + i * 36, n),
            ret(266, 6 + i * 36, 50, 36, { c: 'papel', b: 'cinza', e: 1.4 }),
            txt(291, 31 + i * 36, n, { t: 20 }),
          ]),
          etiqueta(166, 176, `6 + 9 + 3 + 4 = ${total(ESCOLA)}`, { t: 20, w: 260 }),
          divisa(344, 6, 190),
          txt(496, 26, '“Como você vem?”', { t: 18 }),
          txt(496, 52, 'as respostas são nomes', { t: 17, c: 'azul' }),
          ...['a pé', 'ônibus', 'carro'].map((s, i) =>
            etiqueta(404 + i * 92, 78, s, { t: 16, w: 82, fundo: 'azulClaro' }),
          ),
          txt(496, 128, '“Quantos minutos dura?”', { t: 18 }),
          txt(496, 154, 'as respostas são números', { t: 17, c: 'verde' }),
          ...['10', '15', '30'].map((s, i) =>
            etiqueta(404 + i * 92, 180, s, { t: 16, w: 82, fundo: 'verdeClaro' }),
          ),
        ),
        depois: [
          'Some os tracinhos de todas as linhas: responderam **22 colegas**. Nesta pesquisa, as respostas são **nomes**. Se a pergunta for “Quantos minutos dura o caminho?”, as respostas são **números**.',
        ],
      },
      {
        t: 'O gráfico certo e a conclusão',
        antes: [
          'Dedé vai mostrar a pesquisa no mural. Zappy quer usar um gráfico de linha para tudo. **Para comparar as respostas, o que ajuda mais: linha ou colunas?**',
        ],
        fig: desenho(
          640,
          238,
          'À esquerda, colunas com 6, 9, 3 e 4 colegas, para comparar. À direita, uma linha com a altura de um girassol em quatro semanas: 4, 9, 15 e 21 centímetros. Embaixo, a conclusão',
          txt(172, 16, 'colunas: para comparar', { t: 17, c: 'azul' }),
          grafico(
            44,
            38,
            264,
            108,
            ESCOLA.map(([s, n]): [string, number, Cor] => [s, n, n === 9 ? AZUL : 'azulClaro']),
            10,
            2,
          ),
          ...ESCOLA.map(([, n], i) => valor(44 + (i + 0.5) * 66, 139 - n * 10.8, n)),
          divisa(330, 8, 176),
          txt(490, 16, 'linha: o que muda com o tempo', { t: 17, c: 'verde' }),
          crescimento(376, 34, 248, 112),
          txt(500, 188, 'altura do girassol, em cm, por semana', { t: 16, c: 'cinza' }),
          etiqueta(320, 221, 'Dos 22 colegas da turma, 9 vêm de ônibus.', {
            t: 19,
            w: 440,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          '**Colunas**: a mais alta aparece logo. A **linha** serve para o que muda com o tempo, como a altura de um girassol. Na conclusão, diga quem respondeu e o que os números mostram.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: uma turma não é o Brasil inteiro',
      quem: B,
      diz: 'O cachorro ganhou. O Brasil inteiro prefere cachorro!',
      fig: desenho(
        640,
        136,
        'Colunas do bicho preferido: cachorro 11, gato 7, peixe 2 e coelho 4. Ao lado, a frase errada, o Brasil inteiro, e a certa, na minha turma',
        grafico(
          40,
          18,
          280,
          92,
          BICHOS.map(([s, n]): [string, number, Cor] => [s, n, n === 11 ? AZUL : 'azulClaro']),
          12,
          4,
        ),
        ...BICHOS.map(([, n], i) => valor(40 + (i + 0.5) * 70, 103 - (n / 12) * 92, n)),
        errado(362, 40, 13),
        txt(384, 47, '“O Brasil inteiro prefere…”', { t: 18, a: 'start' }),
        certo(362, 90, 13),
        txt(384, 97, '“Na minha turma…”', { t: 18, a: 'start' }),
      ),
      p: [
        `Só ${total(BICHOS)} colegas responderam: 11 + 7 + 2 + 4. O Brasil tem muito mais gente.`,
        'O certo é: “Na minha turma, o bicho preferido é o **cachorro**”.',
      ],
    },
    lembre: 'A conclusão fala só de quem respondeu.',
    vez: [
      {
        p: 'Cada tracinho é uma resposta. Quantas pessoas responderam?',
        fig: desenho(
          600,
          94,
          'Pesquisa da fruta preferida, com tracinhos: banana com 7, uva com 5 e maçã com 8',
          ...FRUTAS.flatMap(([s, n], i) => [
            ret(150, 2 + i * 30, 120, 30, { c: '#e3e9f5', b: 'cinza', e: 1.4 }),
            txt(210, 23 + i * 30, s, { t: 18 }),
            ret(270, 2 + i * 30, 180, 30, { c: 'papel', b: 'cinza', e: 1.4 }),
            tracinhos(290, 17 + i * 30, n, 18),
          ]),
        ),
        onde: 'Pessoas:',
        r: 'São 7 da banana, 5 da uva e 8 da maçã: 7 + 5 + 8 = **20 pessoas**.',
      },
      {
        p: 'Você mede um pé de feijão toda semana. Para mostrar como ele cresce, o que ajuda mais: colunas ou linha?',
        onde: 'Gráfico:',
        r: 'Um gráfico de **linha**. A altura muda com o tempo, e a linha mostra essa mudança.',
      },
      {
        p: 'Numa pesquisa com 18 colegas do 4º ano, o vôlei ganhou. Debinha disse: “A escola inteira prefere vôlei”. Ela pode dizer isso? Por quê?',
        linhas: 2,
        r: '**Não.** Só 18 colegas do 4º ano responderam. A conclusão vale para eles, e não para a escola inteira.',
      },
    ],
    jogo: ['basico', 'Quem votou no laranja?'],
  },
]
