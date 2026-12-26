import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  barra,
  bola,
  caixa,
  caminho,
  carrinho,
  certo,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  grupo,
  linhas,
  malha,
  meia,
  poli,
  ret,
  seta,
  traco,
  txt,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const LARANJA = '#ff9b42'
/** Bolinhas apoiadas no prato: a de baixo encosta no y = 0. */
const bolinhas = (n: number, porLinha: number, r = 10, c = LARANJA) =>
  Array.from({ length: n }, (_, i) => {
    const l = Math.floor(i / porLinha)
    const k = Math.min(porLinha, n - l * porLinha)
    return bola(((i % porLinha) - (k - 1) / 2) * (r * 2 + 3), -r - 2 - l * (r * 1.9), r, c)
  }).join('')
const melao = (px: number, r = 24) =>
  circ(px, -r - 2, r, { c: 'verdeClaro', b: 'noite', e: 2 }) +
  [-0.5, 0, 0.5]
    .map((k) =>
      caminho(
        `M${px + k * r * 0.4} ${-2 * r - 1} Q${px + k * r * 2.6} ${-r - 2} ${px + k * r * 0.4} -3`,
        { b: 'verde', e: 2.4 },
      ),
    )
    .join('')
const caixinha = (px: number, l = 34) =>
  ret(px - l / 2, -l - 2, l, l, { c: 'roxoClaro', b: 'noite', e: 2, r: 4 }) +
  txt(px, -l * 0.28, '?', { t: l * 0.6 })
const abacaxi = (px: number) =>
  poli(
    [
      [px, -52],
      [px - 20, -78],
      [px - 7, -70],
      [px, -90],
      [px + 7, -70],
      [px + 20, -78],
    ],
    { c: 'verde', b: 'noite', e: 2 },
  ) +
  caminho(
    `M${px} -54 Q${px + 26} -52 ${px + 24} -26 Q${px + 20} -2 ${px} -2 Q${px - 20} -2 ${px - 24} -26 Q${px - 26} -52 ${px} -54 Z`,
    { c: 'amarelo', b: 'noite', e: 2 },
  ) +
  traco(
    [
      [px - 16, -40],
      [px + 14, -10],
    ],
    { e: 1.4, b: '#b98900' },
  ) +
  traco(
    [
      [px + 16, -40],
      [px - 14, -10],
    ],
    { e: 1.4, b: '#b98900' },
  )
/** Mapa de ruas: pontos em cada esquina e o caminho por cima. */
const ruas = (px: number, py: number, cols: number, lins: number, w: number, h: number) =>
  Array.from({ length: lins + 1 }, (_, l) =>
    traco(
      [
        [px, py + l * h],
        [px + cols * w, py + l * h],
      ],
      { e: 9, b: 'linha' },
    ),
  ).join('') +
  Array.from({ length: cols + 1 }, (_, c) =>
    traco(
      [
        [px + c * w, py],
        [px + c * w, py + lins * h],
      ],
      { e: 9, b: 'linha' },
    ),
  ).join('')
const casa = (px: number, py: number, c = 'coral') =>
  ret(px - 15, py - 4, 30, 24, { c: 'papel', b: 'noite', e: 2 }) +
  poli(
    [
      [px - 21, py - 2],
      [px, py - 22],
      [px + 21, py - 2],
    ],
    { c, b: 'noite', e: 2 },
  ) +
  ret(px - 5, py + 6, 10, 14, { c: 'madeira' })
const trecho = (pts: [number, number][], c: string, dx = 0, dy = -20) =>
  pts
    .slice(1)
    .map((q, i) => {
      const p = pts[i]!
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      const v = p[0] === q[0]
      return (
        traco([p, q], { e: 6, b: c }) +
        circ(m[0]! + (v ? dx || 18 : 0), m[1]! + (v ? 0 : dy), 12, { c }) +
        txt(m[0]! + (v ? dx || 18 : 0), m[1]! + (v ? 0 : dy) + 6, i + 1, { t: 16, c: 'papel' })
      )
    })
    .join('')
const coracao = (px: number, py: number, e = 1) =>
  grupo(
    px,
    py,
    caminho('M0 16 C-30 -4 -16 -24 0 -10 C16 -24 30 -4 0 16 Z', { c: 'coral', b: 'noite', e: 2 }),
    e,
  )
const sol = (px: number, py: number) =>
  Array.from({ length: 8 }, (_, i) =>
    traco(
      [
        [px + 17 * Math.cos((i * Math.PI) / 4), py + 17 * Math.sin((i * Math.PI) / 4)],
        [px + 24 * Math.cos((i * Math.PI) / 4), py + 24 * Math.sin((i * Math.PI) / 4)],
      ],
      { e: 3, b: '#e09a00' },
    ),
  ).join('') + circ(px, py, 13, { c: 'amarelo', b: 'noite', e: 2 })
const nuvem = (px: number, py: number) =>
  caminho(
    `M${px - 22} ${py + 12} Q${px - 34} ${py - 4} ${px - 14} ${py - 6} Q${px - 6} ${py - 24} ${px + 9} ${py - 8} Q${px + 30} ${py - 12} ${px + 24} ${py + 12} Z`,
    { c: 'azulClaro', b: 'noite', e: 2 },
  )
const lua = (px: number, py: number) =>
  caminho(
    `M${px + 4} ${py - 20} A20 20 0 1 0 ${px + 18} ${py + 10} A17 17 0 0 1 ${px + 4} ${py - 20} Z`,
    { c: 'amarelo', b: 'noite', e: 2 },
  )
const gota = (px: number, py: number) =>
  caminho(
    `M${px} ${py - 20} Q${px + 26} ${py + 16} ${px} ${py + 17} Q${px - 26} ${py + 16} ${px} ${py - 20} Z`,
    { c: 'azul', b: 'noite', e: 2 },
  )
/** Uma conta com desenhos: cada pedaço ocupa a mesma largura. */
const conta = (
  px: number,
  py: number,
  itens: (string | ((a: number, b: number) => string))[],
  passo = 52,
) =>
  itens
    .map((i, k) =>
      typeof i === 'string'
        ? txt(px + k * passo, py + 10, i, { t: 28, c: i === '+' || i === '=' ? 'cinza' : 'noite' })
        : i(px + k * passo, py),
    )
    .join('')
const garagem = (px: number, py: number, n: number, cor = 'coral') =>
  poli(
    [
      [px - 6, py],
      [px + 73, py - 26],
      [px + 152, py],
    ],
    { c: 'azulClaro', b: 'noite', e: 2 },
  ) +
  ret(px, py, 146, 92, { c: 'papel', b: 'noite', e: 2 }) +
  Array.from({ length: 4 }, (_, i) =>
    i < n
      ? carrinho(px + 40 + (i % 2) * 66, py + 28 + Math.floor(i / 2) * 42, cor, 0.95)
      : ret(px + 16 + (i % 2) * 66, py + 14 + Math.floor(i / 2) * 42, 48, 28, {
          b: 'cinza',
          e: 1.6,
          tracejado: true,
          r: 5,
        }),
  ).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Igualdades que se mantêm',
    assunto: 'Balança',
    ideia: 'Se eu tiro o mesmo dos dois lados, a balança continua reta.',
    partes: [
      {
        t: 'Cada um com a sua parte',
        antes: [
          'A balança de Dedé está reta: 2 melões iguais de um lado e 8 laranjas do outro. **Um melão pesa o mesmo que quantas laranjas?**',
        ],
        fig: desenho(
          640,
          170,
          'Balança reta com dois melões e oito laranjas; ao lado, cada melão com quatro laranjas',
          balanca(170, 80, melao(-26) + melao(26), bolinhas(8, 4), 0, 100),
          seta(342, 80, 390, 80, { e: 4 }),
          ...[46, 124].map(
            (y) =>
              grupo(430, y + 24, melao(0, 22)) +
              txt(480, y + 9, '=', { t: 26, c: 'cinza' }) +
              [0, 1, 2, 3].map((i) => bola(514 + i * 28, y, 11, LARANJA)).join(''),
          ),
        ),
        depois: [
          'Balança reta quer dizer: os dois lados pesam o mesmo. Reparta as 8 laranjas entre os 2 melões: 4 para cada um. **Um melão pesa o mesmo que 4 laranjas.**',
        ],
      },
      {
        t: 'Tirar o mesmo dos dois lados',
        antes: [
          'Debinha pôs 2 caixinhas iguais e 1 bolinha de um lado. Do outro, 7 bolinhas. **Cada caixinha pesa o mesmo que quantas bolinhas?**',
        ],
        fig: desenho(
          640,
          150,
          'Balança com duas caixinhas e uma bolinha de um lado e sete bolinhas do outro; depois, sem uma bolinha de cada lado, duas caixinhas e seis bolinhas',
          balanca(
            148,
            66,
            caixinha(-30) + caixinha(8) + grupo(42, 0, bolinhas(1, 1, 10, 'amarelo')),
            bolinhas(7, 4, 10, 'amarelo'),
            0,
            86,
          ),
          seta(306, 60, 340, 60, { e: 4 }),
          balanca(494, 66, caixinha(-20) + caixinha(20), bolinhas(6, 3, 10, 'amarelo'), 0, 86),
        ),
        depois: [
          'Tire uma bolinha de cada lado: a balança continua reta. Sobram 6 bolinhas para 2 caixinhas iguais: 3 e 3. **Cada caixinha pesa o mesmo que 3 bolinhas.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: balança torta não é igual',
      quem: D,
      diz: 'De um lado, o abacaxi. Do outro, 3 laranjas. Pronto, o abacaxi vale 3 laranjas!',
      fig: desenho(
        640,
        180,
        'Balança torta: o prato do abacaxi está embaixo e o das três laranjas, em cima',
        balanca(320, 110, abacaxi(0), bolinhas(3, 3, 13), -1, 130),
        txt(62, 130, 'mais pesado', { t: 18, c: 'coral' }),
        txt(560, 86, 'mais leve', { t: 18, c: 'azul' }),
      ),
      p: [
        'A balança está torta. O prato que desce é o mais pesado, então o abacaxi pesa **mais** do que 3 laranjas. Só a balança reta mostra pesos iguais.',
      ],
    },
    lembre: 'O que você faz num prato, faça também no outro.',
    vez: [
      {
        p: 'A balança está reta. Cada caixinha pesa o mesmo que quantas bolinhas?',
        fig: desenho(
          640,
          130,
          'Balança reta com duas caixinhas e duas bolinhas de um lado e doze bolinhas do outro',
          balanca(
            320,
            62,
            caixinha(-36, 30) + caixinha(-3, 30) + grupo(36, 0, bolinhas(2, 1, 9, 'amarelo')),
            bolinhas(12, 4, 9, 'amarelo'),
            0,
            110,
            52,
          ),
        ),
        onde: 'Cada caixinha pesa',
        r: '5 bolinhas. Tire 2 de cada lado: sobram 10. Reparta 10 em duas caixinhas: 5 e 5.',
      },
      {
        p: 'Que número falta para os dois lados ficarem iguais? 6 + 2 = 5 + ___',
        r: '3, porque 6 + 2 = 8 e 5 + 3 = 8.',
      },
      {
        p: 'Balança reta: 2 mamões iguais de um lado e 10 laranjas do outro. Um mamão pesa o mesmo que quantas laranjas?',
        r: '5 laranjas: 10 repartido em 2 partes iguais.',
      },
    ],
  },
  {
    titulo: 'Caminhos possíveis, curtos e permitidos',
    assunto: 'Caminhos',
    ideia: 'O que conta é quantos quarteirões você anda. Curva não aumenta o caminho.',
    partes: [
      {
        t: 'A curva não deixa mais longe',
        antes: [
          'Dedé vai de casa até a padaria. Ele pode ir pelo azul ou pelo laranja. **Qual dos dois caminhos é mais curto?**',
        ],
        fig: desenho(
          640,
          200,
          'Mapa de ruas com dois caminhos da casa até a padaria: o azul e o laranja, com três quarteirões cada um',
          ruas(150, 50, 2, 1, 160, 100),
          trecho(
            [
              [150, 156],
              [310, 156],
              [476, 156],
              [476, 50],
            ],
            'azul',
            24,
            22,
          ),
          trecho(
            [
              [144, 150],
              [144, 44],
              [310, 44],
              [470, 44],
            ],
            '#d96a00',
            -24,
            -20,
          ),
          casa(108, 172, 'azul'),
          txt(108, 214, 'casa', { t: 17 }),
          casa(528, 34, 'coral'),
          txt(536, 78, 'padaria', { t: 17 }),
        ),
        depois: [
          'Conte os quarteirões. No azul: 1, 2, 3. No laranja: 1, 2, 3. **Os dois têm 3 quarteirões**, com curva em lugares diferentes.',
        ],
      },
      {
        t: 'Todos os caminhos, sem esquecer nenhum',
        antes: [
          'Debinha também vai de casa até a padaria: 2 quarteirões para a direita e 1 para cima, em qualquer ordem. **Quantos caminhos diferentes ela pode fazer?**',
        ],
        fig: desenho(
          640,
          150,
          'Três mapas iguais, um com cada caminho: subir no começo, no meio e no fim',
          ...(
            [
              [
                [0, 1],
                [0, 0],
                [1, 0],
                [2, 0],
              ],
              [
                [0, 1],
                [1, 1],
                [1, 0],
                [2, 0],
              ],
              [
                [0, 1],
                [1, 1],
                [2, 1],
                [2, 0],
              ],
            ] as [number, number][][]
          ).map((c, i) => {
            const X = 34 + i * 214
            const p = c.map(([a, b]) => [X + a * 72, 30 + b * 66] as [number, number])
            return (
              ruas(X, 30, 2, 1, 72, 66) +
              traco(p, { e: 6, b: 'azul' }) +
              circ(p[0]![0], p[0]![1], 8, { c: 'azul' }) +
              estrela(X + 144, 30, 15) +
              txt(X + 72, 134, ['sobe no começo', 'sobe no meio', 'sobe no fim'][i]!, { t: 17 })
            )
          }),
        ),
        depois: [
          'Para não esquecer nenhum, pense em **quando** ela sobe: no começo, no meio ou no fim. Guarde cada caminho que você já testou. **São 3 caminhos.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: bolinhas ou riscos?',
      quem: D,
      diz: 'Contei o meu caminho: um, dois, três, quatro, cinco. São 5 passos!',
      fig: desenho(
        640,
        130,
        'Malha de pontos com um caminho de cinco bolinhas ligadas por quatro riscos numerados',
        ...Array.from({ length: 18 }, (_, i) =>
          circ(110 + (i % 6) * 84, 20 + Math.floor(i / 6) * 48, 4, { c: 'cinza' }),
        ),
        trecho(
          [
            [110, 116],
            [194, 116],
            [278, 116],
            [278, 68],
            [362, 68],
          ],
          'azul',
          20,
          -20,
        ),
        ...(
          [
            [110, 116],
            [194, 116],
            [278, 116],
            [278, 68],
            [362, 68],
          ] as const
        ).map(([a, b]) => circ(a, b, 8, { c: 'papel', b: 'azul', e: 3 })),
      ),
      p: [
        'Dedé contou as bolinhas, até a de onde ele saiu. Um passo é o **risco** entre duas bolinhas. Conte os riscos: 1, 2, 3, 4. **São 4 passos.**',
      ],
    },
    lembre: 'Num caminho de pontos, conte os riscos, e não as bolinhas.',
    vez: [
      {
        p: 'Até a praça são 3 quarteirões para a direita e 1 para cima, em qualquer ordem. Desenhe um caminho em cada mapa. Pode sobrar mapa. Quantos caminhos existem?',
        fig: desenho(
          640,
          72,
          'Cinco mapas vazios, cada um com três quarteirões para a direita e um para cima',
          ...[0, 1, 2, 3, 4].map((i) => {
            const X = 20 + i * 126
            return (
              ruas(X, 16, 3, 1, 32, 36) + circ(X, 52, 6, { c: 'azul' }) + estrela(X + 96, 16, 11)
            )
          }),
        ),
        onde: 'Existem',
        r: '4 caminhos: subir antes do primeiro quarteirão, depois do primeiro, depois do segundo ou no fim.',
      },
      {
        p: 'Um caminho passa por 7 bolinhas, contando a de onde ele sai. Quantos passos ele tem?',
        r: '6 passos: um risco entre uma bolinha e a outra, e a primeira não é passo.',
      },
      {
        p: 'Um caminho anda 4 quarteirões e depois sobe 2. Outro sobe 2 e depois anda 4. Qual é o mais curto?',
        r: 'Nenhum: os dois têm 6 quarteirões.',
      },
    ],
  },
  {
    titulo: 'Compor sem perder a geometria',
    assunto: 'Encaixes',
    ideia: 'Girar a peça pode fazer ela caber. Contar por linhas é mais rápido.',
    partes: [
      {
        t: 'Girar a peça para caber',
        antes: [
          'O chão da casa de bonecas tem 2 linhas de 4 quadradinhos. Debinha já pôs uma peça quadrada bem no meio. Faltam duas peças compridas. **Deitada, a peça comprida cabe?**',
        ],
        fig: desenho(
          640,
          150,
          'À esquerda, a peça comprida deitada passa da borda do chão; à direita, girada, ela encaixa nos dois lados da peça quadrada',
          malha(40, 20, 4, 2, 50, (c) => (c === 1 || c === 2 ? 'azulClaro' : null)),
          ret(90, 20, 100, 100, { b: 'azul', e: 4 }),
          ret(-6, 24, 92, 42, { c: 'coralClaro', b: 'coral', e: 3.4, r: 5, op: 0.92 }),
          errado(20, 96, 15),
          seta(262, 70, 314, 70, { e: 4 }),
          malha(360, 20, 4, 2, 50, (c) => (c === 1 || c === 2 ? 'azulClaro' : 'verdeClaro')),
          ret(410, 20, 100, 100, { b: 'azul', e: 4 }),
          ret(360, 20, 50, 100, { b: 'verde', e: 4 }),
          ret(510, 20, 50, 100, { b: 'verde', e: 4 }),
          certo(588, 70, 15),
        ),
        depois: [
          'Deitada, ela passa da borda. **Girada, ela entra certinha.** Confira três coisas: sem buraco, sem passar da borda e sem uma peça em cima da outra.',
          'O chão tem 4 + 4 = 8 quadradinhos. Esse tanto é a **área** do chão.',
        ],
      },
      {
        t: 'Linha por linha',
        antes: [
          'O chocolate de Dedé tem 2 linhas de 5 quadradinhos. Ele comeu 3. **Quantos sobraram?**',
        ],
        fig: desenho(
          640,
          130,
          'Barra de chocolate com duas linhas de cinco quadradinhos; três do canto estão vazios',
          ...Array.from({ length: 10 }, (_, i) => {
            const c = i % 5,
              l = Math.floor(i / 5)
            const foi = (l === 0 && c >= 3) || (l === 1 && c === 4)
            return ret(
              180 + c * 56,
              10 + l * 56,
              54,
              54,
              foi
                ? { b: 'cinza', e: 2, tracejado: true, r: 6 }
                : { c: '#a0643a', b: 'noite', e: 2, r: 6 },
            )
          }),
          txt(500, 46, '5', { t: 24, c: 'azul' }),
          txt(500, 102, '10', { t: 24, c: 'azul' }),
        ),
        depois: [
          'Conte por linhas: 5, 10. A barra inteira tem 10. Tire os 3 que ele comeu: 10 − 3 = 7. **Sobraram 7 quadradinhos.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: mesmo tanto, outra forma',
      quem: B,
      diz: 'O buraco tem 4 quadradinhos. A minha peça também tem 4. Tem o mesmo tanto, então cabe!',
      fig: desenho(
        640,
        120,
        'Um buraco comprido de quatro quadradinhos, a peça quadrada de quatro, que não encaixa, e a peça comprida de quatro, que encaixa',
        ret(20, 40, 184, 46, { c: 'papel', b: 'noite', e: 2.5, tracejado: true }),
        ...[1, 2, 3].map((i) =>
          traco(
            [
              [20 + i * 46, 40],
              [20 + i * 46, 86],
            ],
            { e: 1.4, b: 'cinza' },
          ),
        ),
        txt(112, 114, 'o buraco', { t: 17 }),
        malha(270, 2, 2, 2, 42, () => 'coralClaro'),
        txt(312, 114, 'a peça quadrada', { t: 17 }),
        errado(380, 44, 14),
        malha(430, 40, 4, 1, 42, () => 'verdeClaro'),
        txt(514, 114, 'a peça comprida', { t: 17 }),
        certo(622, 61, 14),
      ),
      p: [
        'As duas peças têm 4 quadradinhos, mas a forma é diferente. **Ter o mesmo tanto não quer dizer que encaixa.** Confira a forma também.',
      ],
    },
    lembre: 'Sem buraco, sem passar da borda e sem uma peça em cima da outra.',
    vez: [
      {
        p: 'Este tapete tinha 3 linhas de 5 quadradinhos. Cortaram 4. Quantos sobraram?',
        fig: desenho(
          640,
          100,
          'Tapete de três linhas de cinco quadradinhos com quatro do canto cortados',
          malha(240, 4, 5, 3, 32, (c, r) => (r === 0 && c > 0 ? 'fundo' : 'roxoClaro')),
          ret(272, 4, 128, 32, { c: 'papel', b: 'coral', e: 2.5, tracejado: true }),
        ),
        onde: 'Sobraram',
        r: '11 quadradinhos. Por linhas: 5, 10, 15. Tire os 4: 15 − 4 = 11.',
      },
      {
        p: 'Um retângulo tem 4 linhas de 3 quadradinhos. Qual é a área dele?',
        onde: 'A área é de',
        r: '12 quadradinhos: 3, 6, 9, 12.',
      },
      {
        p: 'O buraco é uma fila de 6 quadradinhos. Qual peça cabe nele: A ou B?',
        fig: desenho(
          640,
          62,
          'Peça A, com duas linhas de três quadradinhos; peça B, uma fila de seis quadradinhos',
          txt(150, 38, 'A', { t: 20 }),
          malha(170, 4, 3, 2, 27, () => 'azulClaro'),
          txt(340, 38, 'B', { t: 20 }),
          malha(360, 18, 6, 1, 27, () => 'azulClaro'),
        ),
        r: 'A peça B. A peça A também tem 6, mas a forma é outra.',
      },
    ],
  },
  {
    titulo: 'Padrões em números, tabelas e desenhos',
    assunto: 'Padrões',
    ideia: 'Olhe o que chega de uma figura para a outra.',
    partes: [
      {
        t: 'O que chega a cada figura',
        antes: [
          'O trem de Debinha cresce. Figura 1: 2 bloquinhos. Figura 2: 4. Figura 3: 6. **Quantos bloquinhos vai ter a figura 4?**',
        ],
        fig: desenho(
          640,
          190,
          'Trens das figuras 1, 2 e 3, com dois, quatro e seis bloquinhos; os dois novos de cada figura estão em laranja; a figura 4 está vazia',
          ...[1, 2, 3, 4].map((f) => {
            const y = 4 + (f - 1) * 48
            return (
              txt(20, y + 27, `Figura ${f}`, { a: 'start', t: 19 }) +
              Array.from({ length: f * 2 }, (_, i) =>
                ret(
                  130 + i * 46,
                  y,
                  42,
                  38,
                  f === 4
                    ? { b: 'cinza', e: 2, tracejado: true, r: 6 }
                    : {
                        c: f > 1 && i >= f * 2 - 2 ? LARANJA : 'azulClaro',
                        b: 'noite',
                        e: 2,
                        r: 6,
                      },
                ),
              ).join('') +
              txt(130 + f * 92 + 24, y + 28, f === 4 ? '?' : f * 2, { t: 24, c: 'azul' })
            )
          }),
        ),
        depois: [
          'Os laranja são os que chegaram. Chegam sempre 2. A parte antiga fica igual. Então 6 + 2 = 8. **A figura 4 tem 8 bloquinhos.**',
        ],
      },
      {
        t: 'Contar os saltos, sem desenhar tudo',
        antes: [
          'No dia 1, Dedé pôs 2 moedas no cofrinho. Todo dia ele põe mais 2. **Quantas moedas há no dia 6?**',
        ],
        fig: desenho(
          640,
          150,
          'Seis dias em fila, com 2, 4, 6, 8, 10 e 12 moedas e cinco saltos de mais 2 entre eles',
          ...[1, 2, 3, 4, 5, 6].map(
            (d) =>
              ret(14 + (d - 1) * 104, 62, 86, 52, {
                c: d === 6 ? 'amarelo' : 'amareloClaro',
                b: 'noite',
                e: 2,
                r: 8,
              }) +
              txt(57 + (d - 1) * 104, 97, d * 2, { t: 26 }) +
              txt(57 + (d - 1) * 104, 142, `dia ${d}`, { t: 17, c: 'cinza' }),
          ),
          ...[1, 2, 3, 4, 5].map(
            (d) =>
              seta(62 + (d - 1) * 104, 56, 154 + (d - 1) * 104, 56, { curva: 18 }) +
              txt(109 + (d - 1) * 104, 28, '+2', { t: 18, c: 'azul' }),
          ),
        ),
        depois: [
          'Do dia 1 até o dia 6 são 5 saltos: um a menos que os dias. Comece no 2 e dê 5 saltos: 4, 6, 8, 10, 12. **São 12 moedas.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o lugar não é a quantidade',
      quem: D,
      diz: 'Este trem tem 5 bloquinhos, porque é a figura 5!',
      fig: desenho(
        640,
        90,
        'Trem da figura 5, com dez bloquinhos contados de dois em dois',
        txt(10, 38, 'Figura 5', { a: 'start', t: 19 }),
        ...Array.from({ length: 10 }, (_, i) =>
          ret(110 + i * 50, 12, 46, 40, {
            c: Math.floor(i / 2) % 2 ? 'azulClaro' : LARANJA,
            b: 'noite',
            e: 2,
            r: 6,
          }),
        ),
        ...[2, 4, 6, 8, 10].map((n) => txt(110 + (n - 1) * 50, 82, n, { t: 21, c: 'azul' })),
      ),
      p: [
        'O número da figura diz o **lugar** dela na fila. A quantidade de bloquinhos é outra coisa. Conte de 2 em 2: 2, 4, 6, 8, 10. Lugar 5, **10 bloquinhos**.',
      ],
    },
    lembre: 'Primeiro ache o que chega. Depois conte os saltos.',
    vez: [
      {
        p: 'Um trem cresce assim: 3, 6 e 9 bloquinhos. Quantos bloquinhos vai ter a figura 5? Conte como você descobriu.',
        fig: desenho(
          640,
          56,
          'Trens com três, seis e nove bloquinhos',
          ...[1, 2, 3].map((f) => {
            const X = [10, 120, 316][f - 1]!
            return (
              txt(X + f * 45, 52, `Figura ${f}`, { t: 16 }) +
              Array.from({ length: f * 3 }, (_, i) =>
                ret(X + i * 30, 4, 27, 25, {
                  c: i >= f * 3 - 3 && f > 1 ? LARANJA : 'azulClaro',
                  b: 'noite',
                  e: 1.8,
                  r: 4,
                }),
              ).join('')
            )
          }),
        ),
        linhas: 2,
        r: '15 bloquinhos. Chegam sempre 3: depois do 9 vem o 12, e depois o 15.',
      },
      {
        p: 'Esta fila diminui sempre o mesmo tanto. Quais são os dois próximos números? 20, 18, 16, ___, ___',
        r: '14 e 12. Cada passo tira 2.',
      },
      {
        p: 'No dia 1, um cofrinho tem 5 moedas. Todo dia chegam mais 5. Quantas moedas há no dia 4?',
        onde: 'No dia 4 há',
        r: '20 moedas: 5, 10, 15, 20. São 3 saltos de 5.',
      },
    ],
  },
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Certeza',
    ideia: 'Para ter certeza, pense no caso mais azarado.',
    partes: [
      {
        t: 'Mais bolas do que caixas',
        antes: [
          'Dedé vai guardar 4 bolas em 3 caixas. **Dá para guardar sem pôr 2 bolas na mesma caixa?**',
        ],
        fig: desenho(
          640,
          170,
          'Três caixas com uma bola em cada uma e uma quarta bola sem caixa vazia',
          ...[0, 1, 2].map(
            (i) =>
              bola(100 + i * 150, 82, 26, 'azulClaro') +
              caixa(50 + i * 150, 86, 100, 76, 'madeiraClara', String(i + 1)),
          ),
          bola(560, 40, 26, 'amarelo'),
          txt(560, 48, '?', { t: 22 }),
          seta(530, 52, 440, 78, { b: 'coral', e: 4 }),
          linhas(560, 96, ['a quarta bola:', 'não há mais', 'caixa vazia'], { t: 17, c: 'coral' }),
        ),
        depois: [
          'Espalhe o máximo: uma bola em cada caixa. Sobra a quarta bola, e não há mais caixa vazia. **Alguma caixa vai ficar com 2.** Não tem como fugir.',
        ],
      },
      {
        t: 'O caso mais azarado',
        antes: [
          'Na gaveta há meias azuis e meias brancas, misturadas. Está escuro. **Quantas meias Debinha precisa tirar para ter certeza de pegar 2 da mesma cor?**',
        ],
        fig: desenho(
          640,
          160,
          'Primeira meia azul, segunda meia branca, ainda sem par; a terceira, azul ou branca, forma um par',
          ...[0, 1].map(
            (i) =>
              ret(20 + i * 130, 6, 114, 112, { c: 'papel', b: 'linha', e: 2, r: 10 }) +
              meia(84 + i * 130, 62, i ? 'papel' : 'azul', 1.35) +
              txt(77 + i * 130, 146, i ? 'segunda' : 'primeira', { t: 18 }),
          ),
          txt(140, 176, 'ainda sem par', { t: 18, c: 'coral' }),
          txt(296, 72, '+', { t: 30, c: 'cinza' }),
          ret(326, 6, 210, 112, { c: 'papel', b: 'verde', e: 3, r: 10 }),
          meia(388, 62, 'azul', 1.35),
          txt(431, 70, 'ou', { t: 18 }),
          meia(496, 62, 'papel', 1.35),
          txt(431, 146, 'terceira', { t: 18 }),
          txt(431, 176, 'com certeza forma um par', { t: 18, c: 'verde' }),
          certo(570, 62, 18),
        ),
        depois: [
          'No caso mais azarado, a primeira sai azul e a segunda sai branca. A terceira repete uma das cores. **Com 3 meias, o par está garantido.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: deu certo não é certeza',
      quem: D,
      diz: 'Tirei 2 meias, e as duas saíram azuis. Duas meias já garantem um par!',
      fig: desenho(
        640,
        110,
        'Duas possibilidades com duas meias: azul e azul, que forma par, e azul e branca, que não forma',
        meia(100, 46, 'azul', 1.2),
        meia(170, 46, 'azul', 1.2),
        certo(236, 46, 15),
        txt(150, 106, 'às vezes dá', { t: 18, c: 'verde' }),
        meia(420, 46, 'azul', 1.2),
        meia(490, 46, 'papel', 1.2),
        errado(556, 46, 15),
        txt(470, 106, 'às vezes não dá', { t: 18, c: 'coral' }),
      ),
      p: [
        'Dessa vez deu certo. Mas a segunda meia podia sair branca. **Pode dar certo** é às vezes sim, às vezes não. **Ter certeza** é dar certo até no caso mais azarado.',
      ],
    },
    lembre: 'Primeiro espalhe o máximo, sem repetir. Depois tire mais uma.',
    vez: [
      {
        p: 'Numa gaveta há meias de 3 cores, todas misturadas. Quantas meias é preciso tirar, sem olhar, para ter certeza de pegar 2 da mesma cor?',
        fig: desenho(
          640,
          66,
          'Uma meia azul, uma amarela e uma rosa',
          meia(260, 34, 'azul', 1),
          meia(330, 34, 'amarelo', 1),
          meia(400, 34, '#f58aa0', 1),
        ),
        onde: 'É preciso tirar',
        r: '4 meias. No caso mais azarado, as 3 primeiras saem de cores diferentes. A quarta repete uma delas.',
      },
      {
        p: 'São 6 brinquedos para guardar em 5 caixas. Dá para não pôr 2 na mesma caixa? Por quê?',
        linhas: 2,
        r: 'Não dá. Com um em cada caixa, as 5 caixas ficam ocupadas, e o sexto brinquedo repete uma delas.',
      },
      {
        p: 'Num saco há 4 bolas lisas e 1 bola com estrela. Quantas bolas é preciso tirar para ter certeza de pegar a da estrela?',
        onde: 'É preciso tirar',
        r: '5 bolas. No caso mais azarado, as 4 lisas saem primeiro.',
      },
    ],
  },
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Códigos',
    ideia: 'Num código, o mesmo desenho vale sempre o mesmo número.',
    partes: [
      {
        t: 'Um desenho, um número',
        antes: [
          'Dedé achou um bilhete secreto. Cada desenho esconde um número. **Quanto vale um coração?**',
        ],
        fig: desenho(
          640,
          190,
          'Coração mais coração mais 2 é igual a 10; sem o 2, coração mais coração é igual a 8; cada coração vale 4',
          conta(150, 28, [coracao, '+', coracao, '+', '2', '=', '10'], 56),
          txt(30, 104, 'Tire o 2:', { a: 'start', t: 18, c: 'cinza' }),
          conta(262, 94, [coracao, '+', coracao, '=', '8'], 56),
          txt(30, 170, 'Reparta o 8:', { a: 'start', t: 18, c: 'cinza' }),
          conta(262, 160, [coracao, '='], 56),
          txt(374, 171, '4', { t: 32, c: 'azul' }),
        ),
        depois: [
          'Tire o 2 dos dois lados: sobra 8. Dois corações iguais que dão 8: 4 e 4. **O coração vale 4** em qualquer lugar do bilhete.',
        ],
      },
      {
        t: 'Comece pela pista mais simples',
        antes: ['O código de Debinha tem duas pistas. **Por qual delas dá para começar?**'],
        fig: desenho(
          640,
          170,
          'Pista 1: sol mais sol é igual a 8. Pista 2: sol mais nuvem é igual a 7. O sol vale 4 e a nuvem vale 3',
          etiqueta(76, 34, 'Pista 1', { w: 100 }),
          conta(190, 34, [sol, '+', sol, '=', '8'], 54),
          etiqueta(76, 104, 'Pista 2', { w: 100 }),
          conta(190, 104, [sol, '+', nuvem, '=', '7'], 54),
          traco(
            [
              [450, 8],
              [450, 130],
            ],
            { e: 2, b: 'linha' },
          ),
          conta(500, 34, [sol, '='], 50),
          txt(600, 45, '4', { t: 30, c: 'azul' }),
          conta(500, 104, [nuvem, '='], 50),
          txt(600, 115, '3', { t: 30, c: 'azul' }),
        ),
        depois: [
          'Pela pista 1: ela só tem um tipo de desenho. Dois sóis dão 8, então o sol vale 4.',
          'Leve o 4 para a pista 2. Quatro mais quanto dá 7? Conte: 5, 6, 7. **A nuvem vale 3.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: dois valores para a estrela',
      quem: D,
      diz: 'Estrela mais estrela dá 8. Uma estrela vale 5 e a outra vale 3!',
      fig: desenho(
        640,
        110,
        'Estrela mais estrela é igual a 8; a tentativa com 5 e 3 está errada, e a com 4 e 4, certa',
        conta(70, 34, [estrela, '+', estrela, '=', '8'], 50),
        txt(400, 44, '5 e 3', { t: 26 }),
        errado(460, 35, 14),
        txt(400, 92, '4 e 4', { t: 26, c: 'azul' }),
        certo(460, 83, 14),
      ),
      p: [
        '5 + 3 = 8, é verdade. Mas a estrela é a mesma nas duas vezes, então vale o mesmo nas duas vezes. Só dá certo com 4 e 4. **A estrela vale 4.**',
      ],
    },
    lembre: 'Descobriu o valor de um desenho? Leve esse valor para as outras pistas.',
    vez: [
      {
        p: 'Quanto vale a estrela neste código?',
        fig: desenho(
          640,
          50,
          'Estrela mais estrela mais 6 é igual a 16',
          conta(150, 24, [estrela, '+', estrela, '+', '6', '=', '16'], 56),
        ),
        onde: 'A estrela vale',
        r: '5. Tire o 6: sobram 10. Duas estrelas iguais que dão 10: 5 e 5.',
      },
      {
        p: 'Quanto vale a lua? E o sol?',
        fig: desenho(
          640,
          56,
          'Lua mais lua é igual a 12; lua mais sol é igual a 10',
          conta(50, 28, [lua, '+', lua, '=', '12'], 50),
          traco(
            [
              [320, 6],
              [320, 50],
            ],
            { e: 2, b: 'linha' },
          ),
          conta(390, 28, [lua, '+', sol, '=', '10'], 50),
        ),
        onde: 'A lua vale ____ e o sol vale',
        r: 'A lua vale 6, porque 6 + 6 = 12. O sol vale 4, porque 6 + 4 = 10.',
      },
      {
        p: 'Três gotas iguais dão 9. Quanto vale uma gota?',
        fig: desenho(
          640,
          48,
          'Gota mais gota mais gota é igual a 9',
          conta(150, 24, [gota, '+', gota, '+', gota, '=', '9'], 56),
        ),
        onde: 'A gota vale',
        r: '3, porque 3 + 3 + 3 = 9.',
      },
    ],
  },
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Grupos e sobras',
    ideia: 'Quem decide o que fazer com a sobra é a pergunta.',
    partes: [
      {
        t: 'A sobra também precisa de lugar',
        antes: [
          'Dedé tem 10 carrinhos. Em cada garagem cabem 4. **Quantas garagens ele precisa para guardar todos?**',
        ],
        fig: desenho(
          640,
          160,
          'Três garagens: duas com quatro carrinhos e uma com dois carrinhos e duas vagas',
          ...[4, 4, 2].map(
            (n, i) =>
              garagem(30 + i * 214, 34, n) +
              txt(103 + i * 214, 154, ['4', '8', '10'][i]!, { t: 22, c: 'azul' }),
          ),
        ),
        depois: [
          'Uma garagem guarda 4. Duas guardam 8. Sobram 2 carrinhos, e eles também precisam de lugar. **São 3 garagens.**',
        ],
      },
      {
        t: 'A pergunta decide',
        antes: [
          'Debinha tem 10 adesivos. Ela quer dar envelopes com 4 adesivos para as amigas. **Quantas amigas ganham um envelope com 4?**',
        ],
        fig: desenho(
          640,
          130,
          'Dois envelopes com quatro adesivos cada um e dois adesivos fora',
          ...[0, 1].map(
            (i) =>
              ret(30 + i * 200, 24, 176, 84, { c: 'amareloClaro', b: 'noite', e: 2, r: 6 }) +
              traco(
                [
                  [30 + i * 200, 26],
                  [118 + i * 200, 56],
                  [206 + i * 200, 26],
                ],
                { e: 2 },
              ) +
              [0, 1, 2, 3].map((k) => estrela(58 + i * 200 + k * 40, 82, 16, 'coral')).join(''),
          ),
          estrela(490, 72, 16, 'coral'),
          estrela(534, 72, 16, 'coral'),
          txt(512, 116, 'sobram 2', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Um envelope com 4, outro com 4: foram 8. Os 2 que sobram não completam um envelope de 4. **São 2 amigas**, e os 2 adesivos ficam com Debinha.',
          'A conta é igual: 10 em grupos de 4. A pergunta é que mudou.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a sobra não é um grupo cheio',
      quem: D,
      diz: 'Separei 13 lápis em potes de 5. Deu 3 potes cheios!',
      fig: desenho(
        640,
        120,
        'Três potes: dois com cinco lápis e um com três',
        ...[5, 5, 3].map((n, i) => {
          const X = 60 + i * 200
          return (
            Array.from(
              { length: n },
              (_, k) =>
                ret(X + 12 + k * 24, 10, 15, 56, {
                  c: ['coral', 'amarelo', 'verde', 'azul', 'roxo'][k]!,
                  b: 'noite',
                  e: 1.8,
                }) +
                poli(
                  [
                    [X + 12 + k * 24, 10],
                    [X + 27 + k * 24, 10],
                    [X + 19.5 + k * 24, -8],
                  ],
                  { c: 'madeiraClara', b: 'noite', e: 1.8 },
                ),
            ).join('') +
            ret(X, 40, 138, 56, { c: 'azulClaro', b: 'noite', e: 2, r: 8 }) +
            txt(X + 69, 76, n, { t: 24 }) +
            (n === 5 ? certo(X + 156, 66, 14) : errado(X + 156, 66, 14))
          )
        }),
      ),
      p: [
        'Conte: 5, 10. Sobram 3 lápis, e 3 não enchem um pote de 5. São **2 potes cheios** e sobram 3 lápis.',
      ],
    },
    lembre: 'Achou a sobra? Volte à pergunta antes de responder.',
    vez: [
      {
        p: 'Você tem 31 peças. Em cada caixa cabem 5. Quantas caixas você precisa para guardar todas?',
        onde: 'São',
        r: '7 caixas. Seis caixas guardam 30 peças, e a peça que sobra precisa de mais uma.',
      },
      {
        p: 'Dedé tem 17 ovos. Em cada caixa cabem 6. Quantas caixas ficam cheias? Quantos ovos sobram?',
        onde: 'Ficam cheias ____ caixas e sobram',
        r: '2 caixas cheias, com 12 ovos. Sobram 5 ovos.',
      },
      {
        p: 'São 4 bandejas com 6 pães em cada uma. Quantos pães são ao todo?',
        onde: 'São',
        r: '24 pães: 6, 12, 18, 24.',
      },
    ],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Medidas',
    ideia: 'Antes de comparar, ponha tudo na mesma unidade.',
    partes: [
      {
        t: 'Um quilo são mil gramas',
        antes: [
          'Na feira, o pacote de feijão tem 1 quilo. O de arroz tem 800 gramas. **Qual pacote pesa mais?**',
        ],
        fig: desenho(
          640,
          180,
          'Balança com o pacote de feijão de 1 quilo no prato mais baixo e o de arroz de 800 gramas no mais alto; ao lado, 1 quilo é igual a 1000 gramas',
          balanca(
            190,
            100,
            ret(-34, -66, 68, 64, { c: '#c98a5a', b: 'noite', e: 2, r: 6 }) +
              txt(0, -40, 'feijão', { t: 16 }) +
              txt(0, -16, '1 kg', { t: 19 }),
            ret(-30, -56, 60, 54, { c: 'papel', b: 'noite', e: 2, r: 6 }) +
              txt(0, -34, 'arroz', { t: 16 }) +
              txt(0, -12, '800 g', { t: 18 }),
            -1,
            112,
          ),
          ret(410, 40, 216, 58, { c: 'amareloClaro', r: 12 }),
          txt(518, 77, '1 kg = 1000 g', { t: 24 }),
          txt(518, 136, '1000 g > 800 g', { t: 22, c: 'azul' }),
        ),
        depois: [
          'O número 800 é maior que 1, mas as unidades são diferentes. **1 quilo são 1000 gramas.** Agora dá para comparar: 1000 gramas é mais que 800 gramas. O feijão pesa mais.',
        ],
      },
      {
        t: 'Quanto ainda cabe',
        antes: [
          'A cestinha da bicicleta de Debinha aguenta 1 quilo. Ela já pôs 600 gramas de frutas. **Quantos gramas ainda cabem?**',
        ],
        fig: desenho(
          640,
          130,
          'Barra de 1000 gramas com 600 cheios e quatro pedaços de 100',
          txt(320, 18, '1 kg = 1000 g', { t: 19 }),
          barra(
            20,
            32,
            54,
            [
              [360, '600 g', 'verdeClaro'],
              ...Array.from(
                { length: 4 },
                () => [60, '100', 'amareloClaro'] as [number, string, 'amareloClaro'],
              ),
            ],
            { t: 19 },
          ),
          ...[700, 800, 900, 1000].map((n, i) => txt(440 + i * 60, 114, n, { t: 18, c: 'azul' })),
          txt(380, 114, '600', { t: 18 }),
        ),
        depois: [
          'Troque para a mesma unidade: 1 quilo são 1000 gramas. Do 600 até o 1000, de 100 em 100: 700, 800, 900, 1000. São 4 de 100. **Cabem mais 400 gramas.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: 3 ou 900?',
      quem: D,
      diz: 'O cachorro pesa 3 quilos. O coelho pesa 900 gramas. Como 900 é maior que 3, o coelho pesa mais!',
      fig: desenho(
        640,
        100,
        'O cachorro pesa 3 quilos, que são 3000 gramas; o coelho pesa 900 gramas',
        txt(110, 34, 'cachorro', { a: 'end', t: 18 }),
        barra(
          124,
          8,
          38,
          [
            [160, '1000 g', 'azulClaro'],
            [160, '1000 g', 'azulClaro'],
            [160, '1000 g', 'azulClaro'],
          ],
          { t: 17 },
        ),
        txt(110, 84, 'coelho', { a: 'end', t: 18 }),
        barra(124, 58, 38, [[144, '900 g', 'coralClaro']], { t: 17 }),
      ),
      p: [
        'Troque quilos por gramas: 1000, 2000, 3000. O cachorro pesa 3000 gramas. O coelho pesa 900. **O cachorro pesa mais.**',
      ],
    },
    lembre: '1 quilo são 1000 gramas. 1 metro são 100 centímetros.',
    vez: [
      {
        p: 'Uma caixa aguenta 6 quilos. Ela já tem 5650 gramas. Quantos gramas ainda cabem?',
        fig: desenho(
          640,
          60,
          'Barra de 6000 gramas com 5650 cheios e um pedaço vazio',
          barra(30, 6, 46, [[546, '5650 g', 'verdeClaro']], { t: 18 }),
          ret(576, 6, 44, 46, { b: 'coral', e: 2.5, tracejado: true }),
          txt(598, 36, '?', { t: 22, c: 'coral' }),
        ),
        onde: 'Ainda cabem',
        r: '350 gramas. 6 quilos são 6000 gramas. De 5650 até 6000 faltam 350.',
      },
      {
        p: 'Um pacote de café tem 500 gramas. Quantos pacotes iguais fazem 1 quilo?',
        r: '2 pacotes: 500 + 500 = 1000 gramas.',
      },
      {
        p: 'Uma melancia pesa 4 quilos. Uma abóbora pesa 3800 gramas. Qual pesa mais? Quantos gramas a mais?',
        r: 'A melancia, com 200 gramas a mais: 4 quilos são 4000 gramas.',
      },
    ],
  },
]
