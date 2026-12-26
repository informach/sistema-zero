import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  caminho,
  chave,
  circ,
  cubo,
  desenho,
  linhas,
  poli,
  ret,
  seta,
  torres,
  traco,
  txt,
} from '../pecas'
import { angulo, type Ponto, piramide, quadro, regular } from '../pecas-avancadas'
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

/** O quadrado de lado 6 + 8 com quatro triângulos: nos cantos (livre: c × c) ou em dois retângulos. */
function arranjo(x: number, y: number, l: number, nosCantos: boolean) {
  const em = (pts: Ponto[]) => pts.map(([a, b]): Ponto => [x + a * l, y + b * l])
  const tri = (pts: Ponto[]) => poli(em(pts), { c: 'azulClaro', b: 'noite', e: 2 })
  const livre = (pts: Ponto[]) => poli(em(pts), { c: 'amarelo', b: 'noite', e: 2.4 })
  const no = (a: number, b: number, s: string) => txt(x + a * l, y + b * l + 7, s, { t: 20 })
  return nosCantos
    ? [
        [
          [0, 0],
          [6, 0],
          [0, 8],
        ],
        [
          [6, 0],
          [14, 0],
          [14, 6],
        ],
        [
          [14, 6],
          [14, 14],
          [8, 14],
        ],
        [
          [8, 14],
          [0, 14],
          [0, 8],
        ],
      ]
        .map((p) => tri(p as Ponto[]))
        .join('') +
        livre([
          [6, 0],
          [14, 6],
          [8, 14],
          [0, 8],
        ]) +
        no(7, 7, 'c × c')
    : [
        [
          [6, 0],
          [14, 0],
          [14, 6],
        ],
        [
          [6, 0],
          [6, 6],
          [14, 6],
        ],
        [
          [0, 6],
          [6, 6],
          [0, 14],
        ],
        [
          [6, 6],
          [6, 14],
          [0, 14],
        ],
      ]
        .map((p) => tri(p as Ponto[]))
        .join('') +
        livre([
          [0, 0],
          [6, 0],
          [6, 6],
          [0, 6],
        ]) +
        livre([
          [6, 6],
          [14, 6],
          [14, 14],
          [6, 14],
        ]) +
        no(3, 3, '36') +
        no(10, 10, '64')
}

const tons: Cor[] = ['azulClaro', 'amareloClaro']
/** O polígono cortado em triângulos: a partir de um canto (o de cima, em amarelo) ou do centro. */
function cortado(pts: Ponto[], centro?: Ponto, t = 18) {
  const n = pts.length
  const tris: Ponto[][] = centro
    ? pts.map((p, i) => [centro, p, pts[(i + 1) % n] as Ponto])
    : Array.from({ length: n - 2 }, (_, i) => [
        pts[0] as Ponto,
        pts[i + 1] as Ponto,
        pts[i + 2] as Ponto,
      ])
  return (
    tris
      .map((q, i) => {
        const meio = [0, 1].map((k) => q.reduce((s, p) => s + (p[k] as number), 0) / 3)
        // Do centro, o número vai mais para fora, para não ficar em cima da volta.
        const f = centro ? 1.18 : 1
        const [mx, my] = centro
          ? [
              centro[0] + ((meio[0] as number) - centro[0]) * f,
              centro[1] + ((meio[1] as number) - centro[1]) * f,
            ]
          : (meio as Ponto)
        return (
          poli(q, { c: tons[i % 2], b: 'noite', e: 2.2 }) + txt(mx, my + t * 0.36, i + 1, { t })
        )
      })
      .join('') +
    (centro
      ? circ(...centro, 17, { b: 'coral', e: 3.4 }) + circ(...centro, 4, { c: 'noite', e: 0 })
      : circ(...(pts[0] as Ponto), 8, { c: 'amarelo', b: 'noite', e: 2.2 }))
  )
}

/** Pirâmide de degraus: camadas de 3 × 3, 2 × 2 e 1 cubinho, centradas. */
const degraus = (x: number, y: number, l: number) =>
  [0, 1, 2]
    .map((k) => {
      const n = 3 - k
      return Array.from({ length: n * n }, (_, i) => {
        const [f, c] = [k / 2 + Math.floor(i / n), k / 2 + (i % n)]
        return cubo(x + (c - f) * l * 0.866, y + (c + f) * l * 0.5 - k * l, l)
      }).join('')
    })
    .join('')
/** A mesma pirâmide de lado: os `n` degraus em coral e a pirâmide lisa por cima, em azul. */
const perfil = (x: number, y: number, w: number, n: number) =>
  Array.from({ length: n }, (_, i) =>
    ret(x + (i * w) / n / 2, y - ((i + 1) * w) / n, (w * (n - i)) / n, w / n, {
      c: 'coral',
      b: 'noite',
      e: 1.8,
    }),
  ).join('') +
  poli(
    [
      [x, y],
      [x + w, y],
      [x + w / 2, y - w],
    ],
    { c: 'azulClaro', b: 'noite', e: 2 },
  )

/** Uma barraca em pirâmide dentro da caixa de mesma base e mesma altura. */
const naCaixa = (x: number, y: number, w: number, h: number, altura: string) => {
  const [u, v] = [w * 0.42, -w * 0.3]
  const f = { b: 'cinza', e: 2.2 } as const
  return (
    piramide(x, y, w, h, { c: 'amarelo' }) +
    poli(
      [
        [x, y],
        [x + w, y],
        [x + w, y - h],
        [x, y - h],
      ],
      f,
    ) +
    traco(
      [
        [x, y - h],
        [x + u, y - h + v],
        [x + w + u, y - h + v],
        [x + w + u, y + v],
        [x + w, y],
      ],
      f,
    ) +
    traco(
      [
        [x + w, y - h],
        [x + w + u, y - h + v],
      ],
      f,
    ) +
    txt(x + w / 2, y + 22, '2 m', { t: 17 }) +
    txt(x + w + u / 2 + 10, y + v / 2 + 14, '2 m', { t: 17, a: 'start' }) +
    txt(x - 8, y - h / 2 + 6, altura, { t: 17, a: 'end' })
  )
}

/** Uma fila de objetos iguais (`o`) e separadores (`|`); `nomes` escreve em cima de cada separador. */
const fila = (x: number, y: number, l: number, s: string, nomes: string[] = []) => {
  let k = 0
  return [...s]
    .map((ch, i) => {
      const cx = x + (i + 0.5) * l
      const caixa = ret(x + i * l, y, l, l, { c: 'papel', b: 'cinza', e: 1.6 })
      if (ch === 'o')
        return caixa + circ(cx, y + l / 2, l * 0.3, { c: 'amarelo', b: 'noite', e: 2 })
      const nome = nomes[k++]
      return (
        caixa +
        traco(
          [
            [cx, y + 5],
            [cx, y + l - 5],
          ],
          { b: 'coral', e: 6 },
        ) +
        (nome ? txt(cx, y - 7, nome, { t: 17, c: 'coral' }) : '')
      )
    })
    .join('')
}

/** Chave em pé, que junta as linhas de `y1` a `y2`. */
const chaveEmPe = (x: number, y1: number, y2: number) => {
  const m = (y1 + y2) / 2
  return caminho(`M${x} ${y1} q8 0 8 8 V${m - 8} q0 8 8 8 q-8 0 -8 8 V${y2 - 8} q0 8 -8 8`, {
    b: 'coral',
    e: 2.6,
  })
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Distâncias com triângulos retângulos',
    assunto: 'Pitágoras',
    ideia:
      'No triângulo retângulo, os **quadrados** dos dois lados menores somam o quadrado do lado maior. Os comprimentos não se somam assim.',
    partes: [
      {
        t: 'O varal de luzes',
        antes: [
          'Um fio de luzes vai do alto de um poste de 6 m até uma estaca, a 8 m do pé do poste. Debinha quer comprar 6 + 8 = 14 m. **O fio precisa de tudo isso?**',
        ],
        fig: desenho(
          640,
          214,
          'O triângulo do poste, de 6 metros, do chão, de 8 metros, e do fio, c. Ao lado, dois quadrados iguais com os mesmos quatro triângulos: num, sobra o quadrado c vezes c; no outro, sobram 36 e 64',
          poli(
            [
              [52, 73.2],
              [52, 150],
              [154.4, 150],
            ],
            { c: 'azulClaro', b: 'noite', e: 2.6 },
          ),
          angulo([52, 150], [52, 73.2], [154.4, 150], '', { reto: true }),
          txt(44, 118, '6 m', { t: 18, a: 'end' }),
          txt(103, 172, '8 m', { t: 18 }),
          txt(80, 78, 'c: hipotenusa', { t: 17, a: 'start', c: 'azul' }),
          arranjo(224, 6, 12.8, true),
          arranjo(446, 6, 12.8, false),
          txt(314, 206, 'sobra: c × c', { t: 18 }),
          txt(536, 206, 'sobra: 36 + 64 = 100', { t: 18 }),
        ),
        depois: [
          'Não. Os dois quadrados são iguais, com 4 triângulos. A sobra é igual: c\u00a0×\u00a0c\u00a0=\u00a0100, e **c = 10 m**. Em geral, **a^{2} + b^{2} = c^{2}**: a e b são os **catetos**, os lados do ângulo reto, e c é a **hipotenusa**, de frente para ele. Só vale com ângulo reto.',
        ],
      },
      {
        t: 'Desenhar e medir ou tirar os quadrados',
        antes: [
          'A TV do grêmio tem 50 polegadas de diagonal e 40 de largura. Dedé desenhou em escala e mediu com a régua: uns 30 de altura. **Como achar a altura exata?**',
        ],
        fig: desenho(
          640,
          176,
          'A TV desenhada com largura 40, diagonal 50 e a régua marcando perto de 30 na altura. Ao lado, a conta: 2\u00a0500 menos 1\u00a0600 é 900, que é 30 vezes 30',
          ret(40, 14, 30, 132, { c: 'amareloClaro', b: 'noite', e: 2 }),
          ...Array.from({ length: 13 }, (_, i) =>
            traco(
              [
                [70, 20 + i * 10],
                [i % 2 ? 62 : 56, 20 + i * 10],
              ],
              { e: 2 },
            ),
          ),
          txt(34, 86, '≈ 30', { t: 18, a: 'end' }),
          ret(82, 20, 160, 120, { c: 'papel', b: 'noite', e: 3, r: 2 }),
          poli(
            [
              [82, 140],
              [242, 140],
              [242, 20],
            ],
            { c: 'azulClaro', b: 'noite', e: 2.4 },
          ),
          traco(
            [
              [82, 140],
              [242, 20],
            ],
            { b: 'azul', e: 4 },
          ),
          angulo([242, 140], [82, 140], [242, 20], '', { reto: true }),
          txt(142, 74, '50', { t: 20, c: 'azul' }),
          txt(162, 164, '40', { t: 20 }),
          txt(254, 86, '?', { t: 22, a: 'start', c: 'coral' }),
          divisa(290, 8, 168),
          txt(465, 26, 'Debinha: tirar os quadrados', { t: 18, c: 'cinza' }),
          quadro(
            312,
            40,
            306,
            ['altura² + 40² = 50²', 'altura² = 2\u00a0500 − 1\u00a0600', 'altura² = 900 = 30 × 30'],
            { t: 21, h: 106 },
          ),
        ),
        depois: [
          'A diagonal é a hipotenusa. Para achar um cateto, **tire os quadrados**, e não os lados: 2\u00a0500 − 1\u00a0600 = 900, e a altura é **30** polegadas. O desenho ajuda a conferir, mas a régua dá um valor aproximado. A conta é exata.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o maior lado da tirolesa',
      quem: D,
      diz: 'Somei os quadrados: 194. Na horizontal, são quase 14 metros.',
      fig: revisao(
        [
          'O cabo da tirolesa mede 13 m, e a chegada fica 5 m abaixo da saída.',
          'Qual é a distância na horizontal entre as plataformas?',
        ],
        [
          'Cabo: 13 m. Desnível: 5 m.',
          '13 × 13 = 169 e 5 × 5 = 25.',
          '169 + 25 = 194: quase 14 m.',
        ],
        {
          errada: 3,
          nova: '169 − 25 = 144 = 12 × 12: são 12 m.',
          w: 412,
          ao: (y) =>
            poli(
              [
                [474, y + 37],
                [474, y + 92],
                [606, y + 92],
              ],
              { c: 'azulClaro', b: 'noite', e: 2.4 },
            ) +
            angulo([474, y + 92], [474, y + 37], [606, y + 92], '', { reto: true }) +
            txt(466, y + 71, '5', { t: 18, a: 'end' }) +
            txt(552, y + 55, '13', { t: 18, c: 'azul' }) +
            txt(541, y + 114, '?', { t: 19, c: 'coral' }),
        },
      ),
      p: [
        'Um cateto é sempre menor que a hipotenusa, e 14 passa do cabo de 13. O cabo fica **de frente para o ângulo reto**: ele é a hipotenusa. A distância na horizontal é um cateto: tire os quadrados.',
      ],
    },
    lembre: 'Falta a hipotenusa? Some os quadrados. Falta um cateto? **Tire**.',
    vez: [
      {
        p: 'Um retângulo mede 15 cm por 20 cm. Quanto mede a diagonal?',
        r: '225 + 400 = 625 = 25 × 25. A diagonal mede **25 cm**.',
      },
      {
        p: 'Um cabo esticado de 29 m liga o alto de uma torre a uma estaca no chão, a 21 m do pé dela. Qual é a altura da torre?',
        linhas: 2,
        r: 'O cabo é a hipotenusa: 841 − 441 = 400 = 20 × 20. A torre tem **20 m**, menos que o cabo.',
      },
      {
        p: 'Um triângulo tem lados 5, 6 e 8. Dedé diz que ele é retângulo. Ele está certo? Justifique com os quadrados.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não está.** Se fosse retângulo, a hipotenusa seria o lado maior, 8, e a soma 25 + 36 teria de dar 64. Mas dá 61.',
      },
    ],
    jogo: ['basico', 'Até onde a escada alcança?'],
  },
  {
    titulo: 'Relações geométricas que explicam a figura',
    assunto: 'Ângulos',
    ideia:
      'As diagonais de um canto cortam uma figura de n lados em **n − 2 triângulos**. Como cada um soma 180°, os ângulos internos somam (n − 2) × 180°.',
    partes: [
      {
        t: 'Um triângulo por lado?',
        antes: [
          'Dedé precisa da soma dos ângulos internos de uma arena de 7 lados. A hipótese dele: 7 triângulos, 7 × 180°. **Como testar?**',
        ],
        fig: desenho(
          640,
          200,
          'À esquerda, o teste no retângulo: 4 vezes 90 graus dá 360, e a diagonal faz 2 triângulos. À direita, a arena de 7 lados: de um canto saem 4 diagonais, que fazem 5 triângulos',
          txt(105, 18, 'teste: o retângulo', { t: 17, c: 'cinza' }),
          cortado([
            [30, 40],
            [180, 40],
            [180, 128],
            [30, 128],
          ]),
          ...(
            [
              [180, 40, 30, 40, 180, 128],
              [180, 128, 180, 40, 30, 128],
              [30, 128, 180, 128, 30, 40],
            ] as [number, number, number, number, number, number][]
          ).map(([a, b, c, d, e, f]) => angulo([a, b], [c, d], [e, f], '', { reto: true, r: 22 })),
          txt(105, 160, '4 × 90° = 360°', { t: 18 }),
          txt(105, 186, '2 × 180° = 360°', { t: 18, c: 'azul' }),
          divisa(222, 6, 194),
          cortado(regular(330, 106, 90, 7)),
          linhas(446, 44, ['4 diagonais: 7 − 3', '5 triângulos: 7 − 2'], {
            t: 19,
            a: 'start',
            p: 700,
          }),
          quadro(446, 96, 184, ['5 × 180° = 900°'], { t: 21, fundo: 'azulClaro' }),
          linhas(446, 164, ['com n lados:', '(n − 2) × 180°'], { t: 19, a: 'start', c: 'azul' }),
        ),
        depois: [
          'Use um caso conhecido. No retângulo, 4 triângulos dariam 720°, mas a soma é 360°: são só 2. Na arena, um canto não faz diagonal com ele mesmo nem com os 2 vizinhos: 4 diagonais e **5 triângulos**, 900°. Com um canto para dentro, a diagonal pode sair da figura.',
        ],
      },
      {
        t: 'Do centro ou de um canto',
        antes: [
          'Uma peça de mosaico tem 6 lados. Dedé corta a peça a partir do centro, e Debinha, a partir de um canto. **Os dois cortes dão a mesma soma?**',
        ],
        fig: desenho(
          640,
          184,
          'Do centro saem 6 triângulos, com uma volta de 360 graus no meio: 1\u00a0080 menos 360 é 720. De um canto saem 4 triângulos: 4 vezes 180 é 720',
          cortado(regular(84, 84, 80, 6), [84, 84]),
          linhas(
            180,
            50,
            ['Dedé: do centro', '6 × 180° = 1\u00a0080°', 'volta: − 360°', 'soma: 720°'],
            {
              t: 18,
              a: 'start',
              p: 700,
            },
          ),
          divisa(334, 6, 168),
          cortado(regular(424, 84, 80, 6)),
          linhas(514, 62, ['Debinha:', 'de um canto', '4 × 180°', 'soma: 720°'], {
            t: 18,
            a: 'start',
            p: 700,
          }),
        ),
        depois: [
          'Dão: **720°**. Os ângulos em volta do centro não são cantos da peça. Por isso Dedé tira essa volta, 360°. De um canto, não sobra nada para tirar. As duas contas são uma só: n × 180° − 360° = (n − 2) × 180°, porque 360° são dois triângulos.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a volta do centro',
      quem: D,
      diz: 'Do centro saem 5 triângulos. A soma é 5 × 180° = 900°.',
      fig: revisao(
        ['O canteiro tem cinco lados. Quanto somam os ângulos internos dele?'],
        ['O canteiro tem 5 lados.', 'Do centro, saem 5 triângulos.', 'Soma: 5 × 180° = 900°.'],
        {
          errada: 3,
          nova: 'Tiro a volta: 900° − 360° = 540°.',
          w: 420,
          ao: (y) =>
            cortado(regular(536, y + 62, 58, 5), [536, y + 62], 15) +
            txt(536, y + 130, 'a volta: 360°', { t: 16, c: 'coral' }),
        },
      ),
      p: [
        'Partir do centro vale: a linha 2 está certa. O critério é perguntar se cada ângulo somado é um ângulo **do canteiro**. Os cinco do centro não são. De um canto, a conta confirma: (5 − 2) × 180° = 540°.',
      ],
    },
    lembre: 'De um canto: (n − 2) × 180°. Do centro: tire a volta de 360°.',
    vez: [
      {
        p: 'Quanto somam os ângulos internos de uma figura de 12 lados?',
        r: 'De um canto saem 12 − 2 = 10 triângulos: 10 × 180° = **1\u00a0800°**.',
      },
      {
        p: 'Uma figura não tem canto para dentro, e de cada canto saem 8 diagonais. Quantos lados ela tem? Quanto somam os ângulos internos?',
        linhas: 2,
        r: 'Diagonais: n − 3 = 8, então são **11 lados**. Triângulos: 11 − 2 = 9, e 9 × 180° = **1\u00a0620°**.',
      },
      {
        p: 'Dedé diz: “Se o número de lados dobra, a soma dos ângulos internos dobra.” Justifique ou ache um contraexemplo.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**É falso.** Contraexemplo: com 4 lados, 2 × 180° = 360°. Com 8 lados, 6 × 180° = 1\u00a0080°, o triplo. O que dobra é n, e não n − 2.',
      },
    ],
    jogo: ['basico', 'Um canto do pentágono regular'],
  },
  {
    titulo: 'Construções, vistas, planificações e volume',
    assunto: 'Volume',
    ideia:
      'Volume é quantos cubinhos cabem. Numa caixa, é a área da base vezes a altura. A pirâmide é sempre a **mesma fração** da caixa de mesma base e mesma altura.',
    partes: [
      {
        t: 'A pirâmide de degraus',
        antes: [
          'O troféu é uma pirâmide maciça. Debinha supõe que ela gasta metade da caixa de mesma base e altura. Dedé montou degraus: 14 de 27 cubinhos. **Isso confirma a hipótese?**',
        ],
        fig: desenho(
          640,
          194,
          'A caixa de 27 cubinhos e a pirâmide de degraus com 14. De lado, os degraus passam para fora da pirâmide lisa: com 3 degraus, 14 de 27; com 6 degraus finos, 91 de 216',
          torres(
            66,
            88,
            [
              [3, 3, 3],
              [3, 3, 3],
              [3, 3, 3],
            ],
            20,
          ),
          txt(66, 170, '9 × 3 = 27', { t: 18 }),
          degraus(200, 88, 20),
          txt(200, 170, '9 + 4 + 1 = 14', { t: 18 }),
          divisa(276, 6, 188),
          perfil(306, 140, 126, 3),
          txt(369, 164, '14 de 27', { t: 18 }),
          txt(369, 187, 'passa da metade', { t: 16, c: 'coral' }),
          seta(440, 84, 480, 84, { b: 'noite' }),
          perfil(496, 140, 126, 6),
          txt(559, 164, '91 de 216', { t: 18 }),
          txt(559, 187, 'menos da metade', { t: 16, c: 'azul' }),
        ),
        depois: [
          'Não. O 14 passa da metade porque os degraus sobram para fora da pirâmide lisa. Com degraus mais finos, a sobra diminui, e a fração cai para menos da metade. A pirâmide ocupa **menos que meia caixa**. Mas quanto?',
        ],
      },
      {
        t: 'Barracas de mesma base',
        antes: [
          'Duas barracas em pirâmide têm a mesma base, de 2 m por 2 m. Uma tem 1 m de altura, e a outra, 2 m. Debinha aposta: base igual, mesmo ar. **É mesmo?**',
        ],
        fig: desenho(
          640,
          190,
          'Cada barraca dentro da sua caixa: a baixa, numa caixa de 4 metros cúbicos, e a alta, numa de 8. Ao lado: 3 pirâmides enchem a caixa, e o volume é base vezes altura dividido por 3',
          naCaixa(48, 136, 100, 50, '1 m'),
          txt(118, 184, '2 × 2 × 1 = 4 m³', { t: 18 }),
          naCaixa(262, 136, 100, 100, '2 m'),
          txt(332, 184, '2 × 2 × 2 = 8 m³', { t: 18 }),
          txt(539, 184, 'B: área da base', { t: 16, c: 'cinza' }),
          quadro(446, 20, 186, ['3 pirâmides enchem', 'a caixa de mesma', 'base e altura'], {
            t: 18,
            p: 700,
            h: 84,
          }),
          quadro(446, 116, 186, ['V = B × h ÷ 3'], { t: 23, fundo: 'azulClaro', h: 48 }),
        ),
        depois: [
          'Não: a caixa alta tem o dobro da baixa. Cada barraca é a mesma fração da sua caixa, então a alta tem o **dobro de ar**. Que fração é essa? A pirâmide cheia de água, despejada 3 vezes, enche a caixa: é {{1|3}} da caixa **de mesma base e altura**.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: área ou volume?',
      quem: B,
      diz: 'A base é 24, e a pirâmide é um terço. Então cabem 8 litros.',
      fig: revisao(
        [
          'A composteira é uma pirâmide de base 6 dm por 4 dm e altura 5 dm.',
          'Cada dm³ é 1 litro. Quantos litros cabem nela?',
        ],
        ['Base: 6 × 4 = 24 dm².', 'A pirâmide é um terço da caixa.', '24 ÷ 3 = 8. Cabem 8 litros.'],
        { errada: 3, nova: 'Caixa: 24 × 5 = 120 dm³. Pirâmide: 120 ÷ 3 = 40 litros.' },
      ),
      p: [
        'A conta dividiu só a base, sem a altura. O critério é a **unidade**: dm² é área, os quadradinhos de uma camada. Volume conta cubinhos, em dm³: são 5 camadas de 24. Só depois vem o terço.',
      ],
    },
    lembre: 'Caixa: base × altura. Pirâmide: base × altura **÷ 3**.',
    vez: [
      {
        p: 'Uma caixa tem base de 18 cm² e altura de 7 cm. Qual é o volume dela? E o da pirâmide de mesma base e mesma altura?',
        r: 'Caixa: 18 × 7 = **126 cm³**. Pirâmide: 126 ÷ 3 = **42 cm³**.',
      },
      {
        p: 'Uma pirâmide tem volume de 50 cm³ e base de 25 cm². Qual é a altura dela?',
        linhas: 2,
        r: 'A caixa de mesma base e altura tem 3 × 50 = 150 cm³. A altura é 150 ÷ 25 = **6 cm**.',
      },
      {
        p: 'Uma pirâmide tem a mesma base de uma caixa e o triplo da altura dela. Debinha diz que os volumes são iguais. Ela está certa? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Está certa.** A caixa tem B × h. A pirâmide tem B × 3h ÷ 3, que também é B × h. O triplo da altura compensa o terço, para qualquer base e altura.',
      },
    ],
    jogo: ['intermediario', 'Pirâmide com a base do prisma'],
  },
  {
    titulo: 'Ordem, repetição e restrições',
    assunto: 'Combinações',
    ideia:
      'Trocar dois objetos **iguais** não cria um jeito novo. Ponha os objetos em fila, com separadores entre as caixas: cada fila é uma distribuição.',
    partes: [
      {
        t: 'Bolas iguais, turmas com nome',
        antes: [
          'O grêmio empresta 2 bolas iguais a 2 turmas, e uma turma pode ficar sem. Dedé pensa: cada bola escolhe uma turma, 2 × 2 = 4 jeitos. **São 4 mesmo?**',
        ],
        fig: desenho(
          640,
          190,
          'À esquerda, as 4 escolhas de Dedé: A e A, A e B, B e A, B e B; as duas do meio são o mesmo jeito. À direita, as 3 filas de bolas e separador, com 2 e 0, 1 e 1, 0 e 2',
          txt(130, 16, 'a conta de Dedé: 4', { t: 17, c: 'cinza' }),
          ...['A e A', 'A e B', 'B e A', 'B e B'].map(
            (s, i) =>
              ret(14, 28 + i * 40, 118, 34, {
                c: i === 1 || i === 2 ? 'coralClaro' : 'papel',
                b: 'noite',
                e: 2,
                r: 7,
              }) + txt(73, 52 + i * 40, s, { t: 19 }),
          ),
          chaveEmPe(142, 70, 140),
          linhas(144, 42, ['1ª bola: 8º A', '2ª bola: 8º A'], { t: 15, a: 'start', c: 'cinza' }),
          linhas(166, 100, ['o mesmo', 'jeito'], { t: 17, a: 'start', c: 'coral' }),
          divisa(262, 6, 186),
          txt(452, 16, 'as filas de Debinha: 3', { t: 17, c: 'cinza' }),
          ...(
            [
              ['oo|', '2 no 8º A, 0 no 8º B'],
              ['o|o', '1 no 8º A, 1 no 8º B'],
              ['|oo', '0 no 8º A, 2 no 8º B'],
            ] as [string, string][]
          ).map(
            ([f, s], i) =>
              fila(286, 30 + i * 53, 44, f) + txt(432, 58 + i * 53, s, { t: 18, a: 'start' }),
          ),
        ),
        depois: [
          'São **3**: Dedé contou “uma para cada” duas vezes. Na fila, o que vem antes do separador é do 8º A, e o resto, do 8º B. Com k objetos e c caixas, são **c − 1** separadores e **k + c − 1** posições. Com bolas diferentes, a conta seria outra.',
        ],
      },
      {
        t: 'Listar ou escolher posições',
        antes: [
          'Debinha vai pôr 5 camisetas iguais em 3 malas, e uma mala pode ir vazia. Ela conta as filas sem listar: 7 posições, 2 separadores, 7 × 6 ÷ 2. **Por que dividir por 2?**',
        ],
        fig: desenho(
          640,
          184,
          'A mesma fila de 7 posições, com os separadores na segunda e na quinta, desenhada duas vezes, com os nomes dos separadores trocados. Ao lado: 7 vezes 6 é 42, e 42 dividido por 2 é 21',
          fila(14, 24, 46, 'o|oo|oo', ['1º', '2º']),
          fila(14, 98, 46, 'o|oo|oo', ['2º', '1º']),
          chave(16, 58, 150, 'mala 1', { t: 15 }),
          chave(108, 196, 150, 'mala 2', { t: 15 }),
          chave(246, 334, 150, 'mala 3', { t: 15 }),
          linhas(356, 82, ['a mesma', 'fila'], { t: 17, a: 'start', c: 'coral' }),
          quadro(446, 30, 184, ['1º: 7 lugares', '2º: 6 lugares', '7 × 6 = 42', '42 ÷ 2 = 21'], {
            t: 20,
            h: 118,
          }),
        ),
        depois: [
          'Trocar os separadores dá a mesma fila. O 42 conta cada fila duas vezes: são **21** jeitos. Listar mostra cada caso, mas a lista cresce rápido. A conta serve se os objetos são **iguais** e se vale caixa vazia.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o que o problema proíbe',
      quem: D,
      diz: 'Separador na ponta deixa equipe sem medalha. Corto, e sobram 10 filas.',
      fig: revisao(
        [
          'São 6 medalhas iguais para 3 equipes, e uma equipe pode ficar sem',
          'medalha. De quantos jeitos dá para distribuir?',
        ],
        [
          '6 medalhas e 2 separadores: 8 posições.',
          'Equipe sem medalha não vale: corto essas filas.',
          'Sobram 10 filas.',
        ],
        { errada: 2, nova: 'Equipe sem medalha vale: 8 × 7 ÷ 2 = 28 filas.' },
      ),
      p: [
        'O corte só seria certo se toda equipe **tivesse** de ganhar. O critério é reler o problema antes de cortar. Aqui, até a fila com um separador em cada ponta vale: a equipe do meio leva as seis.',
      ],
    },
    lembre: 'Objetos iguais: conte filas. Só corte o que o problema **proíbe**.',
    vez: [
      {
        p: 'De quantos jeitos dá para repartir 4 balas iguais entre Dedé e Debinha, se um deles pode ficar sem nenhuma?',
        r: 'São 4 balas e 1 separador: 5 posições. O separador fica numa delas: **5 jeitos**.',
      },
      {
        p: 'São 4 adesivos iguais para 3 cadernos, e um caderno pode ficar sem adesivo. De quantos jeitos dá para distribuir?',
        linhas: 2,
        r: '4 adesivos e 2 separadores: 6 posições. 6 × 5 ÷ 2 = **15 jeitos**.',
      },
      {
        p: 'Agora cada um dos 3 cadernos tem de ganhar pelo menos um dos 4 adesivos. Quantos jeitos sobram? Explique como você contou.',
        linhas: 3,
        onde: 'Explicação:',
        r: 'Dê 1 adesivo a cada caderno. Sobra 1, que vai para qualquer um dos três: **3 jeitos**, (2,\u00a01,\u00a01), (1,\u00a02,\u00a01) e (1,\u00a01,\u00a02). Os outros 12 deixavam algum caderno vazio.',
      },
    ],
    jogo: ['intermediario', 'Mais uma bola, mesmas caixas'],
  },
]
