import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  caminho,
  circ,
  desenho,
  linhas,
  poli,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  bloco3d,
  type Ponto,
  piramide,
  quadro,
  redondo,
  solucao,
} from '../pecas-avancadas'

const divisoria = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

type P3 = [number, number, number]
/** Vista oblíqua: x para a direita, z para cima e y para o fundo. */
const vista =
  (ox: number, oy: number, s: number) =>
  ([x, y, z]: P3): Ponto => [ox + s * (x + 0.5 * y), oy - s * (z + 0.35 * y)]
const FUNDO: P3 = [-0.5, 1, -0.35]
/** Um sólido convexo pelas faces: as de trás em linha tracejada, as da frente pintadas. */
function solido(faces: P3[][], em: (p: P3) => Ponto, cores: Cor[]) {
  const todos = faces.flat()
  const c = [0, 1, 2].map((k) => todos.reduce((s, p) => s + p[k]!, 0) / todos.length)
  const daFrente = (f: P3[]) => {
    const [a, b, d] = [f[0]!, f[1]!, f[2]!]
    const u = [0, 1, 2].map((k) => b[k]! - a[k]!)
    const v = [0, 1, 2].map((k) => d[k]! - a[k]!)
    const n = [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ]
    const fora = n.reduce((s, x, k) => s + x * (a[k]! - c[k]!), 0) > 0 ? 1 : -1
    return fora * n.reduce((s, x, k) => s + x * FUNDO[k]!, 0) < -1e-6
  }
  const frente = faces.map(daFrente)
  return (
    faces
      .map((f, i) => (frente[i] ? poli(f.map(em), { c: cores[i], b: 'noite', e: 2.2 }) : ''))
      .join('') +
    faces
      .map((f, i) =>
        frente[i] ? '' : traco([...f, f[0]!].map(em), { e: 1.4, b: 'cinza', tracejado: true }),
      )
      .join('')
  )
}
const pontaDe = (base: P3[], ponta: P3): P3[][] => [
  base,
  ...base.map((p, i) => [p, base[(i + 1) % base.length]!, ponta]),
]
/** O cubo de lado 1 cortado em três pirâmides com a mesma ponta, no canto da frente, em cima, à esquerda. */
const PONTA: P3 = [0, 0, 1]
const TERCOS: [P3[], [Cor, Cor, Cor, Cor]][] = [
  [
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
    ['azulClaro', '#9dbcf7', '#dfe9ff', '#7fa6ee'],
  ],
  [
    [
      [1, 0, 0],
      [1, 0, 1],
      [1, 1, 1],
      [1, 1, 0],
    ],
    ['amarelo', '#e0ab00', 'amareloClaro', '#c99900'],
  ],
  [
    [
      [0, 1, 0],
      [1, 1, 0],
      [1, 1, 1],
      [0, 1, 1],
    ],
    ['verdeClaro', '#86cfa9', '#d9f3e4', '#a3dcbf'],
  ],
]
/** O tom de cada face: a da frente, a do lado, a de cima e as do corte. */
const tomDe = (f: P3[], tons: [Cor, Cor, Cor, Cor]) =>
  f.every((p) => p[1] === 0)
    ? tons[0]
    : f.every((p) => p[0] === 1)
      ? tons[1]
      : f.every((p) => p[2] === 1)
        ? tons[2]
        : tons[3]
const caixote = (a: number, b: number, h: number, z = 0): P3[][] => [
  [
    [0, 0, z],
    [a, 0, z],
    [a, 0, z + h],
    [0, 0, z + h],
  ],
  [
    [a, 0, z],
    [a, b, z],
    [a, b, z + h],
    [a, 0, z + h],
  ],
  [
    [0, 0, z + h],
    [a, 0, z + h],
    [a, b, z + h],
    [0, b, z + h],
  ],
]

/** Fila de bolinhas e barras: `o` é uma peça e `|`, uma separação. */
const fila = (x: number, y: number, s: string, passo = 38, r = 12) =>
  [...s]
    .map((a, i) =>
      a === 'o'
        ? circ(x + i * passo, y, r, { c: 'madeira', b: 'noite', e: 2 })
        : ret(x + i * passo - 4, y - r * 1.5, 8, r * 3, { c: 'coral', r: 3 }),
    )
    .join('')

const LADO30 = Math.sqrt(30)
const area = (n: number) => 330 + ((n - 25) / 11) * 270
const comprimento = (n: number) => 330 + (n - 5) * 270
const canto = (x: number, y: number, l: number, o: Parameters<typeof ret>[4]) =>
  ret(x, y - l, l, l, o)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Equações funcionais: escolhas que revelam a regra',
    assunto: 'Funções',
    ideia:
      'Às vezes a função não vem pronta: vem só uma **regra** que ela cumpre. Escolha entradas que a tabela já tem e ponha na regra. Cada boa escolha mostra uma saída nova.',
    partes: [
      {
        t: 'Escolhas que revelam a regra',
        antes: [
          'A taxa de dois lotes de notas é a soma das taxas de cada um, e um lote sozinho paga R$ 7. Se f(x) é a taxa de x lotes, então f(x + y) = f(x) + f(y). **Quanto é f(6)?**',
        ],
        fig: desenho(
          640,
          196,
          'Seis colunas de blocos de 7. Cada coluna repete a anterior e ganha mais um bloco: 7, 14, 21, 28, 35 e 42',
          ...Array.from({ length: 6 }, (_, i) => {
            const x = 14 + i * 106
            return (
              Array.from({ length: i + 1 }, (_, k) =>
                ret(x + 12, 128 - k * 21, 58, 21, {
                  c: k === i ? 'amarelo' : 'azulClaro',
                  b: 'noite',
                  e: 1.8,
                }),
              ).join('') +
              Array.from({ length: i + 1 }, (_, k) => txt(x + 41, 144 - k * 21, 7, { t: 16 })).join(
                '',
              ) +
              txt(x + 41, 170, `f(${i + 1}) = ${7 * (i + 1)}`, { t: 17 }) +
              (i ? txt(x + 41, 192, `${i} + 1`, { t: 16, c: 'coral' }) : '')
            )
          }),
          txt(26, 30, 'em amarelo, o f(1) que cada escolha soma', { t: 16, a: 'start', p: 700 }),
        ),
        depois: [
          'Com x = 1 e y = 1, f(2) = 7 + 7 = 14. Com x = 2 e y = 1, f(3) = 21. Cada passo soma mais um f(1), e **f(6) = 6 × 7 = 42**. Em geral, f(n) = n × f(1), para n inteiro positivo. Já x = 0 só mostra que f(0) = 0.',
        ],
      },
      {
        t: 'Somar um de cada vez ou dobrar',
        antes: [
          'A regra da soma é a mesma, agora com f(1) = 3. **Quanto é f(8)?** André soma um de cada vez. Débora escolhe x e y iguais e dobra.',
        ],
        fig: desenho(
          640,
          198,
          'De f(1) a f(8), em cima, os sete passos de André, um de cada vez; embaixo, os três passos de Débora, que dobra de 1 para 2, 4 e 8',
          txt(10, 18, 'André: 7 escolhas', { t: 17, a: 'start', c: 'azul' }),
          txt(10, 194, 'Débora: 3 escolhas', { t: 17, a: 'start', c: 'coral' }),
          ...Array.from({ length: 8 }, (_, i) =>
            quadro(2 + i * 80, 68, 74, [`f(${i + 1}) = ${3 * (i + 1)}`], {
              t: 15,
              h: 36,
              p: 800,
              fundo: [0, 1, 3, 7].includes(i) ? 'coralClaro' : 'papel',
            }),
          ),
          ...Array.from({ length: 7 }, (_, i) =>
            seta(44 + i * 80, 64, 114 + i * 80, 64, { curva: 11, e: 2.4 }),
          ),
          ...[
            [0, 1],
            [1, 3],
            [3, 7],
          ].map(([a, b]) =>
            seta(44 + a! * 80, 108, 34 + b! * 80, 108, {
              curva: -9 - (b! - a!) * 4,
              b: 'coral',
              e: 2.8,
            }),
          ),
          txt(79, 146, '1 + 1', { t: 16, c: 'coral' }),
          txt(199, 154, '2 + 2', { t: 16, c: 'coral' }),
          txt(439, 172, '4 + 4', { t: 16, c: 'coral' }),
        ),
        depois: [
          'Os dois chegam a **24**. O passo a passo mostra a tabela inteira. Dobrar chega longe com poucas escolhas. Para um alvo qualquer, escreva-o como soma de entradas que você já tem: f(5) = f(4) + f(1) = 12 + 3 = 15.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o frete de cinco quilômetros',
      quem: 'andre',
      diz: 'O frete de 5 km é o de 2 km mais o de 3 km.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de André em três linhas, com a terceira marcada como errada e corrigida. Ao lado, barras: os 15 fixos aparecem duas vezes na soma errada',
        solucao(
          6,
          2,
          398,
          [
            'Frete: 15 reais fixos, mais 4 por quilômetro.',
            '2 km: 15 + 8 = 23. 3 km: 15 + 12 = 27.',
            '5 km: 23 + 27 = 50 reais.',
          ],
          { t: 16, errada: 3, nova: '5 km: 15 + 5 × 4 = 35 reais.' },
        ),
        txt(424, 16, 'somando os dois: 50', { t: 16, a: 'start', c: 'coral' }),
        barra(
          424,
          24,
          32,
          [
            [60, '15', 'coralClaro'],
            [32, '8', 'azulClaro'],
            [60, '15', 'coralClaro'],
            [48, '12', 'azulClaro'],
          ],
          { t: 17 },
        ),
        txt(424, 86, 'uma viagem só: 35', { t: 16, a: 'start', c: 'verde' }),
        barra(
          424,
          94,
          32,
          [
            [60, '15', 'coralClaro'],
            [80, '20', 'azulClaro'],
          ],
          { t: 17 },
        ),
      ),
      p: [
        'Somar os dois fretes cobra a parte fixa **duas vezes**: 50 − 35 = 15. A regra f(x + y) = f(x) + f(y) só vale para a parte que cresce com os quilômetros: 8 + 12 = 20.',
        'Dá para testar com números pequenos antes de confiar na regra: o frete de 1 km é 19, e o de 2 km é 23, não 38.',
      ],
    },
    lembre: 'Escolha entradas que você já tem. Com parte fixa, a regra da soma **não vale**.',
    vez: [
      {
        p: 'Uma função cumpre f(x + y) = f(x) + f(y), e f(1) = 9. Ache f(2), f(3) e f(4).',
        r: 'f(2) = 9 + 9 = **18**, f(3) = 18 + 9 = **27** e f(4) = 27 + 9 = **36**.',
      },
      {
        p: 'Com a mesma regra e f(1) = 4, chegue a f(10) com no máximo quatro escolhas. Escreva cada uma.',
        linhas: 2,
        r: 'f(2) = 8, f(4) = 16, f(8) = 32 e f(10) = f(8) + f(2) = 32 + 8 = **40**. Outras escolhas também servem.',
      },
      {
        p: 'Um estacionamento cobra R$ 10 de entrada e mais R$ 6 por hora. Júlio soma o preço de 4 horas com o de 3 horas para achar o de 7. Confira e corrija.',
        linhas: 2,
        r: 'Ele acha 34 + 28 = 62, com a entrada cobrada duas vezes. O certo é 10 + 7 × 6 = **R$ 52**. A regra da soma não vale para o preço todo.',
      },
    ],
    jogo: ['intermediario', 'Se f de um vale cinco'],
  },
  {
    titulo: 'Retas, planos e distâncias em três dimensões',
    assunto: 'Retas e planos',
    ideia:
      'Um ponto do espaço tem três coordenadas: x, y e z. Numa reta, as três dependem de um número só, **t**. Por isso, trocar x, y e z na equação do plano deixa uma letra só para achar.',
    partes: [
      {
        t: 'Da reta para uma equação só',
        antes: [
          'Um drone sai do ponto (0, 0, 0). A cada segundo, anda 2 m a leste, 1 m ao norte e 2 m para cima. A cobertura de um galpão está no plano x + y + z = 35. **Em quantos segundos ele chega lá?**',
        ],
        fig: desenho(
          640,
          194,
          'Uma caixa de 2 por 1 por 2 com a diagonal de 3 metros que o drone percorre em um segundo. Ao lado, a troca das coordenadas na equação do plano',
          bloco3d(44, 164, 108, 108, 50, {
            escondidas: true,
            rotulos: ['x: 2 m', 'z: 2 m', 'y: 1 m'],
          }),
          seta(44, 164, 184, 35, { b: 'coral', e: 4 }),
          circ(44, 164, 6, { c: 'coral' }),
          txt(103, 78, '3 m', { t: 19, c: 'coral' }),
          txt(118, 16, 'em 1 segundo', { t: 16, p: 700 }),
          divisoria(256, 6, 188),
          txt(448, 26, 'no segundo t: x = 2t, y = t, z = 2t', { t: 18 }),
          seta(448, 34, 448, 54, { b: 'cinza' }),
          quadro(318, 58, 260, ['2t + t + 2t = 35'], { t: 22, h: 42, p: 800, fundo: 'azulClaro' }),
          seta(448, 102, 448, 120, { b: 'cinza' }),
          quadro(318, 124, 260, ['5t = 35, e t = 7'], {
            t: 22,
            h: 42,
            p: 800,
            fundo: 'verdeClaro',
          }),
          txt(448, 190, 'ponto (14, 7, 14)', { t: 18, c: 'verde' }),
        ),
        depois: [
          'O drone toca a cobertura aos **7 segundos**, no ponto (14, 7, 14). Em 1 segundo ele anda 3 m, porque √{2^{2} + 1^{2} + 2^{2}} = √{9} = 3. A distância é a raiz da soma dos quadrados das três diferenças de coordenadas.',
        ],
      },
      {
        t: 'Andar na reta ou substituir',
        antes: [
          'No simulado, a reta t × (1, 1, 2) fura o plano x + y + z = 28. Isso quer dizer x = t, y = t e z = 2t. Débora anda na reta; André substitui. **Qual é o t?**',
        ],
        fig: desenho(
          640,
          190,
          'Tabela com t de 1 a 7, os pontos e as somas 4, 8, 12 até 28. Ao lado, a reta com os sete pontos furando o plano',
          tabela(
            6,
            8,
            [44, 104, 76],
            [
              ['t', 'ponto', 'soma'],
              ...[1, 2, 3].map((t) => [t, `(${t}, ${t}, ${2 * t})`, 4 * t]),
              ['…', '…', '…'],
              [7, '(7, 7, 14)', 28],
            ],
            { h: 29, t: 16, marca: (l) => (l === 5 ? 'verdeClaro' : null) },
          ),
          traco(
            [
              [274, 172],
              [274 + 7 * 25, 172 - 7 * 15],
            ],
            { e: 3 },
          ),
          poli(
            [
              [398, 24],
              [512, 40],
              [500, 112],
              [386, 96],
            ],
            { c: 'amareloClaro', b: 'noite', e: 2.4, op: 0.9 },
          ),
          traco(
            [
              [274 + 7 * 25, 172 - 7 * 15],
              [274 + 9.6 * 25, 172 - 9.6 * 15],
            ],
            { e: 3 },
          ),
          ...[1, 2, 3, 4].map((t) => circ(274 + t * 25, 172 - t * 15, 5, { c: 'azul' })),
          circ(274 + 7 * 25, 172 - 7 * 15, 7, { c: 'verde', b: 'papel', e: 1.5 }),
          circ(274, 172, 5, { c: 'noite' }),
          txt(452, 92, 't = 7', { t: 17, c: 'verde', a: 'start' }),
          txt(292, 184, 't = 0', { t: 16, a: 'start', p: 700 }),
          txt(452, 134, 'x + y + z = 28', { t: 17, c: '#8a6500' }),
          rosto('andre', 552, 38, 22),
          linhas(580, 92, ['t + t + 2t = 28', '4t = 28'], { t: 16 }),
          txt(580, 142, 't = 7', { t: 20, c: 'verde' }),
        ),
        depois: [
          'Os dois acham **t = 7**. Andar na reta só serve com t inteiro e pequeno. Substituir vale para qualquer t. Se a conta desse 0 × t = 28, não haveria encontro; se desse 0 × t = 0, a reta inteira estaria no plano.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: quantos metros o drone anda',
      quem: 'andre',
      diz: 'Dois, mais um, mais dois: o drone anda cinco metros por segundo.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 6,
        'A solução de André em três linhas, com a segunda marcada como errada e corrigida. Ao lado, a caixa com o caminho pelas arestas, 2, 1 e 2, e a diagonal, 3',
        solucao(
          6,
          2,
          428,
          [
            'Em 1 segundo: 2 m a leste, 1 ao norte, 2 para cima.',
            'A distância é 2 + 1 + 2 = 5 m.',
            'Em 7 segundos, 7 × 5 = 35 m.',
          ],
          { t: 16, errada: 2, nova: 'A distância é √{4 + 1 + 4} = √{9} = 3 m.' },
        ),
        bloco3d(476, 112, 76, 76, 40, { escondidas: true }),
        traco(
          [
            [476, 112],
            [552, 112],
            [580.8, 92],
            [580.8, 16],
          ],
          { e: 5, b: 'coral' },
        ),
        seta(476, 112, 578, 18, { b: 'verde', e: 4 }),
        txt(514, 131, '2', { t: 18, c: 'coral' }),
        txt(576, 118, '1', { t: 18, c: 'coral' }),
        txt(594, 62, '2', { t: 18, c: 'coral' }),
        txt(520, 54, '3', { t: 20, c: 'verde' }),
      ),
      p: [
        '5 m é o caminho pelas arestas: leste, norte e subida, um de cada vez. O drone vai direto, pela diagonal, que é mais curta: 3 m por segundo. Em 7 segundos, **21 m**.',
        'Na equação do plano, as coordenadas se somam mesmo: 14 + 7 + 14 = 35. Só que esse 35 diz que o ponto está no plano; não é distância.',
      ],
    },
    lembre:
      'No plano, substitua. Na distância, some os **quadrados** das diferenças e tire a raiz.',
    vez: [
      {
        p: 'A reta é t × (3, 1, 2), e o plano é x + y + z = 48. Ache t e o ponto em que a reta fura o plano.',
        onde: 't e ponto:',
        r: '3t + t + 2t = 6t = 48, então **t = 8**. O ponto é **(24, 8, 16)**, e 24 + 8 + 16 = 48.',
      },
      {
        p: 'Um drone voa em linha reta do ponto (1, 2, 0) ao ponto (7, 5, 2), com medidas em metros. Que distância ele percorre?',
        linhas: 2,
        r: 'As diferenças são 6, 3 e 2. A distância é √{36 + 9 + 4} = √{49} = **7 m**.',
      },
      {
        p: 'A reta é t × (1, 2, −3), e o plano é x + y + z = 10. Júlio diz que toda reta fura o plano em algum ponto. Substitua e decida se ele tem razão.',
        linhas: 2,
        r: 't + 2t − 3t = 0 × t, que é sempre 0, e nunca 10. A reta **não encontra** o plano; Júlio não tem razão.',
      },
    ],
    jogo: ['intermediario', 'Distância até o drone'],
  },
  {
    titulo: 'Área e volume nos sólidos usuais',
    assunto: 'Volume',
    ideia:
      'A pirâmide ocupa **um terço** do prisma de mesma base e mesma altura, e o cone, um terço do cilindro. Volume = área da base × altura ÷ 3, com a altura perpendicular à base.',
    partes: [
      {
        t: 'Por que um terço',
        antes: [
          'Débora tem um vaso em forma de pirâmide, com base quadrada de 40 cm de lado e 60 cm de altura. Uma caixa de mesma base e altura leva 96 litros. **O vaso leva a metade?**',
        ],
        fig: desenho(
          640,
          190,
          'Um cubo cortado em três pirâmides iguais, separadas ao lado dele. Embaixo, a conta: 96 litros divididos por 3 dá 32 litros',
          ...[10, 176, 342, 508].map((x, i) => {
            const em = vista(x, 122, 84)
            const partes = i ? [TERCOS[i - 1]!] : TERCOS
            return (
              partes
                .map(([base, tons]) => {
                  const faces = pontaDe(base, PONTA)
                  // No cubo inteiro só aparecem os pedaços das três faces de fora.
                  const deFora = faces.filter((f) => tomDe(f, tons) !== tons[3])
                  return i
                    ? solido(
                        faces,
                        em,
                        faces.map((f) => tomDe(f, tons)),
                      )
                    : deFora
                        .map((f) => poli(f.map(em), { c: tomDe(f, tons), b: 'noite', e: 2.2 }))
                        .join('')
                })
                .join('') + circ(...em(PONTA), 4.5, { c: 'coral' })
            )
          }),
          txt(156, 90, '=', { t: 28 }),
          txt(322, 90, '+', { t: 28 }),
          txt(488, 90, '+', { t: 28 }),
          txt(160, 170, 'caixa: 40 × 40 × 60 = 96 000 cm^{3}', { t: 17 }),
          txt(488, 170, 'vaso: 96 ÷ 3 = 32 litros', { t: 19, c: 'verde' }),
        ),
        depois: [
          'Não. O cubo se corta em três pirâmides iguais, cada uma com uma face dele como base. Na caixa também: a pirâmide é um terço dela. Como 1 000 cm^{3} são 1 litro, a caixa leva 96 litros, e o vaso, **32 litros**.',
        ],
      },
      {
        t: 'Encher e medir ou usar a fórmula',
        antes: [
          'Um funil em forma de pirâmide tem base de 3 m por 2 m e altura de 2 m. André enche uma maquete de arroz e despeja numa caixa de mesma base e altura. **Quanta areia cabe no funil?**',
        ],
        fig: desenho(
          640,
          186,
          'O funil de ponta para baixo e a caixa de mesma base e altura, cheia em três vezes. A conta: 12 metros cúbicos divididos por 3 dá 4',
          (() => {
            const em = vista(22, 150, 44)
            const boca: P3[] = [
              [0, 0, 2],
              [3, 0, 2],
              [3, 2, 2],
              [0, 2, 2],
            ]
            const p: P3 = [1.5, 1, 0]
            return (
              solido(pontaDe(boca, p), em, ['papel', 'amarelo', '#e0ab00', 'amarelo', 'amarelo']) +
              traco([em(p), em([1.5, 1, 2])], { e: 2.2, b: 'azul', tracejado: true }) +
              txt(140, 134, 'altura 2 m', { t: 16, c: 'azul', a: 'start' }) +
              txt(em([1.5, 2, 2])[0], em([1.5, 2, 2])[1] - 8, '3 m', { t: 16 }) +
              txt(200, 54, '2 m', { t: 16, a: 'start' })
            )
          })(),
          seta(226, 96, 280, 96, { b: 'coral' }),
          txt(253, 84, '3 vezes', { t: 16, c: 'coral' }),
          (() => {
            const em = vista(292, 150, 44)
            return (
              [0, 1, 2]
                .map((k) =>
                  caixote(3, 2, 2 / 3, (k * 2) / 3)
                    .map((f, i) =>
                      poli(f.map(em), {
                        c: (['amarelo', 'amareloClaro', 'amarelo'] as const)[k],
                        b: 'noite',
                        e: i < 2 ? 1.8 : 2.2,
                      }),
                    )
                    .join(''),
                )
                .join('') +
              [0, 1, 2]
                .map((k) => {
                  const [x, y] = em([1.5, 0, ((k + 0.5) * 2) / 3])
                  return txt(x, y + 6, `${k + 1}ª vez`, { t: 16 })
                })
                .join('')
            )
          })(),
          linhas(566, 76, ['caixa:', '3 × 2 × 2 = 12 m^{3}'], { t: 17 }),
          linhas(566, 130, ['funil:', '12 ÷ 3 = 4 m^{3}'], { t: 17, c: 'verde' }),
        ),
        depois: [
          'A caixa enche com três maquetes: o funil é um terço de 12 m^{3}, ou seja, **4 m^{3}**. O arroz deixa folga e só aproxima. A fórmula é exata e serve para toda pirâmide e todo cone.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o vaso em cone',
      quem: 'debora',
      diz: 'O cone afina até a ponta. Deve caber a metade do balde.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 6,
        'A solução de Débora em três linhas, com a terceira marcada como errada e corrigida. Ao lado, o cone de ponta para baixo dentro do balde',
        solucao(
          6,
          2,
          440,
          [
            'Cone e balde têm a mesma boca e a mesma altura.',
            'O balde cilíndrico leva 12 litros.',
            'O cone leva a metade: 12 ÷ 2 = 6 litros.',
          ],
          { t: 16, errada: 3, nova: 'O cone leva um terço: 12 ÷ 3 = 4 litros.' },
        ),
        redondo('cilindro', 546, 114, 58, 92, { c: 'papel' }),
        caminho('M488 22 L546 126 L604 22 A58 18.6 0 0 1 488 22 Z', {
          c: 'madeiraClara',
          b: 'noite',
          e: 2.2,
        }),
        caminho('M488 22 A58 18.6 0 0 1 604 22 A58 18.6 0 0 1 488 22 Z', {
          c: 'madeira',
          b: 'noite',
          e: 2.2,
        }),
      ),
      p: [
        'De frente, o cone parece a metade: o triângulo é mesmo metade do retângulo. Mas o cone também afina para o fundo, na direção que o desenho não mostra. Sobra menos que a metade.',
        'Com 4 litros em cada cone, três cones enchem o balde: 3 × 4 = 12. Débora precisa de **4 litros** de terra.',
      ],
    },
    lembre:
      'Primeiro o prisma ou o cilindro inteiro. Depois, **um terço** para a pirâmide ou o cone.',
    vez: [
      {
        p: 'Uma pirâmide tem base quadrada de 6 m de lado e altura de 5 m. Qual é o volume?',
        r: 'Prisma: 6 × 6 × 5 = 180 m^{3}. Pirâmide: 180 ÷ 3 = **60 m^{3}**.',
      },
      {
        p: 'Um copo cilíndrico leva 270 mL. Uma taça em cone tem a mesma boca e a mesma altura por dentro. Quantos mL cabem na taça?',
        r: '270 ÷ 3 = **90 mL**. Três taças enchem o copo.',
      },
      {
        p: 'Uma tenda em pirâmide tem base quadrada. Júlio calculou o volume assim: 12 × 12 × 11 ÷ 3 = 528 m^{3}. Confira pelo desenho e corrija.',
        fig: desenho(
          600,
          126,
          'Pirâmide de base quadrada com 12 metros de lado, 7 metros de altura tracejada e 11 metros na aresta inclinada',
          piramide(214, 100, 114, 66.5, { c: 'verdeClaro' }),
          traco(
            [
              [294.9, 16.4],
              [294.9, 82.9],
            ],
            { e: 2.4, b: 'azul', tracejado: true },
          ),
          seta(226, 40, 290, 50, { b: 'azul', e: 1.8 }),
          txt(220, 45, '7 m', { t: 17, c: 'azul', a: 'end' }),
          txt(271, 122, '12 m', { t: 16 }),
          txt(352, 44, '11 m', { t: 16, a: 'start' }),
        ),
        r: 'Ele usou a aresta inclinada, 11 m. A altura é a perpendicular, 7 m: 12 × 12 × 7 ÷ 3 = **336 m^{3}**.',
      },
    ],
    jogo: ['intermediario', 'Do cone para o copo'],
  },
  {
    titulo: 'Quando objetos iguais mudam a contagem',
    assunto: 'Combinações',
    ideia:
      'Para repartir peças **iguais**, desenhe uma fila de bolinhas e barras: as barras separam os grupos. Cada fila é uma divisão. Contar as divisões é escolher o lugar das barras.',
    partes: [
      {
        t: 'Uma fila para cada divisão',
        antes: [
          'André tem 5 paletes iguais de tijolo para três obras: centro, bairro e praia. Uma obra pode ficar sem nenhum. **De quantos jeitos dá para dividir os paletes?**',
        ],
        fig: desenho(
          640,
          196,
          'Três filas de sete lugares, com cinco bolinhas e duas barras. Ao lado, quantos paletes cada obra recebe em cada fila',
          tabela(
            330,
            4,
            [96, 96, 96],
            [
              ['centro', 'bairro', 'praia'],
              ...['o|ooo|o', 'oo||ooo', '|oooo|o'].map((s) => s.split('|').map((g) => g.length)),
            ],
            { h: 37, t: 18 },
          ),
          ...['o|ooo|o', 'oo||ooo', '|oooo|o'].map(
            (s, i) =>
              fila(34, 60 + i * 37, s, 38, 10.5) +
              seta(282, 60 + i * 37, 320, 60 + i * 37, { b: 'cinza', e: 2.4 }),
          ),
          ...Array.from({ length: 7 }, (_, i) =>
            txt(34 + i * 38, 26, i + 1, { t: 16, c: 'cinza' }),
          ),
          txt(320, 188, '7 lugares, 2 para as barras: 7 × 6 ÷ 2 = 21', { t: 20, c: 'verde' }),
        ),
        depois: [
          'Basta escolher os 2 lugares das barras. A primeira tem 7 lugares, e a segunda, 6; trocar uma pela outra dá a mesma fila, e por isso se divide por 2: **21 jeitos**, ou C(7, 2). Com n peças iguais e três obras, C(n + 2, 2).',
        ],
      },
      {
        t: 'Listar com ordem ou escolher lugares',
        antes: [
          'Débora vai dividir 9 horas extras entre três semanas, e uma semana pode ficar sem. Ela lista pela primeira semana. André faz a fila. **Quantos jeitos existem?**',
        ],
        fig: desenho(
          640,
          194,
          'À esquerda, dez colunas de pontos, com 10, 9, 8 até 1 jeitos. À direita, uma fila de nove bolinhas e duas barras, com 11 lugares',
          rosto('debora', 264, 32, 24),
          ...Array.from(
            { length: 10 },
            (_, i) =>
              Array.from({ length: 10 - i }, (_, k) =>
                circ(20 + i * 28, 126 - k * 12.6, 5, { c: 'azul' }),
              ).join('') + txt(20 + i * 28, 150, i, { t: 16 }),
          ),
          txt(146, 168, 'horas na 1ª semana', { t: 15, p: 700 }),
          txt(146, 192, '10 + 9 + … + 1 = 55', { t: 18, c: 'verde' }),
          divisoria(314, 6, 188),
          rosto('andre', 356, 32, 24),
          txt(390, 38, '4, 3 e 2 horas', { t: 17, a: 'start', p: 700 }),
          fila(344, 96, 'oooo|ooo|oo', 27, 9.5),
          txt(480, 144, '9 horas + 2 barras = 11 lugares', { t: 17 }),
          txt(480, 192, '11 × 10 ÷ 2 = 55', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Com 0 horas na primeira semana, há 10 jeitos para as outras duas; com 1 hora, 9; e assim por diante. Os dois acham **55**. A lista mostra tudo, mas cresce muito. A fila conta sem listar, para qualquer número de peças iguais.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as garrafas da festa',
      quem: 'andre',
      diz: 'Cada garrafa tem três sabores para escolher: três elevado a dez.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de André em três linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Vou comprar 10 garrafas de suco, de três sabores.',
            'Escolho o sabor de uma por uma: 3^{10} compras.',
            'São 59 049 compras diferentes.',
          ],
          { t: 16, errada: 2, nova: 'Só importa quantas de cada: 10 garrafas e 2 barras.' },
        ),
      ),
      p: [
        '3^{10} separa “uva, uva, manga” de “uva, manga, uva”. No carrinho, as duas são a mesma compra. Com 12 lugares e 2 barras, são 12 × 11 ÷ 2 = **66 compras**.',
        'A potência serve quando as peças são diferentes. Se os 5 paletes fossem diferentes entre si, cada um teria 3 obras possíveis: 3^{5} = 243 jeitos.',
      ],
    },
    lembre: 'Peças iguais: bolinhas e barras. Peças diferentes: **multiplique** as opções.',
    vez: [
      {
        p: 'A fila mostra uma divisão de 6 cadeiras iguais entre as salas A, B e C. Quantas vão para cada sala? Quantas divisões existem ao todo?',
        fig: desenho(
          600,
          44,
          'Fila com duas bolinhas, barra, uma bolinha, barra e três bolinhas',
          fila(160, 22, 'oo|o|ooo', 40, 12),
        ),
        onde: 'Salas e total:',
        r: '**2, 1 e 3** cadeiras. São 8 lugares para 2 barras: 8 × 7 ÷ 2 = **28 divisões**.',
      },
      {
        p: 'Um kit leva 8 frutas, entre maçã, banana e laranja. Só importa quantas há de cada, e uma delas pode faltar. Quantos kits diferentes existem?',
        r: '8 frutas e 2 barras: 10 lugares, e 10 × 9 ÷ 2 = **45 kits**.',
      },
      {
        p: 'Quatro documentos diferentes vão para três gavetas. Débora conta 6 × 5 ÷ 2 = 15 jeitos; Júlio, 3 × 3 × 3 × 3 = 81. Quem acertou? Explique.',
        linhas: 2,
        r: '**Júlio.** Os documentos são diferentes, e cada um escolhe entre 3 gavetas: 81. A conta de Débora serviria para quatro folhas iguais.',
      },
    ],
    jogo: ['intermediario', 'Pode sobrar caixa vazia'],
  },
  {
    titulo: 'Raízes, estimativas e operações que preservam o valor',
    assunto: 'Estimar raízes',
    ideia:
      'Para saber entre quais inteiros fica uma raiz, procure os **quadrados vizinhos**: o maior que cabe e o primeiro que passa. A raiz fica entre os lados deles.',
    partes: [
      {
        t: 'Entre dois quadrados',
        antes: [
          'Débora ganhou 30 m^{2} de grama para um canteiro quadrado. O lado mede √{30} metros, porque a raiz é o lado do quadrado com aquela área. **Entre quais inteiros ela fica?**',
        ],
        fig: desenho(
          640,
          197,
          'O quadrado de 25 cabe no de 30, e o de 36 passa dele. Ao lado, 25, 30 e 36 numa reta, e os lados 5, raiz de 30 e 6 em outra',
          canto(30, 188, 6 * 30, { c: 'papel', b: 'coral', e: 2.4, tracejado: true }),
          canto(30, 188, LADO30 * 30, { c: 'verdeClaro', b: 'verde', e: 2.4 }),
          canto(30, 188, 5 * 30, { c: 'azulClaro', b: 'noite', e: 2.4 }),
          txt(105, 112, '5 × 5 = 25', { t: 19 }),
          txt(105, 136, 'cabe', { t: 17, p: 700 }),
          txt(222, 28, '6 × 6 = 36', { t: 17, a: 'start', c: 'coral' }),
          txt(222, 50, 'passa', { t: 16, a: 'start', p: 700, c: 'coral' }),
          ...[78, 158].map((y) =>
            traco(
              [
                [318, y],
                [612, y],
              ],
              { e: 3 },
            ),
          ),
          ...(
            [
              [25, 5, '25', '5', 'azul'],
              [30, LADO30, '30', '√{30}', 'verde'],
              [36, 6, '36', '6', 'coral'],
            ] as [number, number, string, string, Cor][]
          ).map(
            ([a, l, ta, tl, c]) =>
              circ(area(a), 78, 6, { c }) +
              txt(area(a), 64, ta, { t: 19, c }) +
              seta(area(a), 88, comprimento(l), 147, { b: c, e: 2.4 }) +
              circ(comprimento(l), 158, 6, { c }) +
              txt(comprimento(l), 191, tl, { t: 19, c }),
          ),
          txt(516, 40, 'área', { t: 16, p: 700 }),
          txt(516, 191, 'lado', { t: 16, p: 700 }),
        ),
        depois: [
          'Entre números maiores ou iguais a zero, quem tem o quadrado maior é maior. Como 25 < 30 < 36, vale **5 < √{30} < 6**. Em letras: se a^{2} ≤ n < (a + 1)^{2}, então a ≤ √{n} < a + 1.',
        ],
      },
      {
        t: 'Calculadora ou quadrados vizinhos',
        antes: [
          'Numa questão de concurso, um terreno quadrado tem 300 m^{2}. André usa a calculadora. Débora procura os quadrados vizinhos. **O lado fica entre quais metros inteiros?**',
        ],
        fig: desenho(
          640,
          158,
          'À esquerda, a calculadora com 17,32. À direita, a tabela: 16 dá 256 e cabe, 17 dá 289 e cabe, 18 dá 324 e passa de 300',
          rosto('andre', 34, 36, 25),
          ret(84, 6, 150, 144, { c: 'azulClaro', b: 'noite', e: 2.4, r: 12 }),
          ret(98, 20, 122, 38, { c: 'papel', b: 'noite', e: 2, r: 5 }),
          txt(210, 47, '17,3205', { t: 22, a: 'end' }),
          ...Array.from({ length: 12 }, (_, i) =>
            ret(100 + (i % 4) * 31, 70 + Math.floor(i / 4) * 25, 24, 18, {
              c: i === 3 ? 'coral' : 'papel',
              b: 'noite',
              e: 1.6,
              r: 4,
            }),
          ),
          divisoria(268, 6, 152),
          rosto('debora', 306, 36, 25),
          tabela(
            350,
            8,
            [70, 100, 104],
            [
              ['lado', 'área', '300 m^{2}'],
              [16, '256', 'cabe'],
              [17, '289', 'cabe'],
              [18, '324', 'passa'],
            ],
            {
              h: 35,
              t: 18,
              marca: (l) => (l > 1 ? (l === 2 ? 'verdeClaro' : 'coralClaro') : null),
            },
          ),
        ),
        depois: [
          'Os dois acham o lado **entre 17 m e 18 m**. A calculadora é rápida e mostra as casas decimais. Os quadrados vizinhos provam o intervalo, servem para qualquer número positivo e funcionam numa prova sem calculadora.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a lona da varanda',
      quem: 'debora',
      diz: 'A raiz de 28 é quase 5,3. Arredondo e compro a lona de 5 metros.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 6,
        'A solução de Débora em três linhas, com a terceira marcada como errada e corrigida. Ao lado, barras de área: 25, 28 e 36',
        solucao(
          6,
          2,
          414,
          [
            'A lona é quadrada e tem de cobrir 28 m^{2}.',
            'O lado precisa medir pelo menos √{28}, quase 5,3.',
            'O inteiro mais perto é 5: lona de 5 m.',
          ],
          { t: 16, errada: 3, nova: '5^{2} = 25 não cobre; 6^{2} = 36 cobre: lona de 6 m.' },
        ),
        ...(
          [
            ['5 m: 25 m^{2}', 25, 'coralClaro'],
            ['varanda: 28 m^{2}', 28, 'papel'],
            ['6 m: 36 m^{2}', 36, 'verdeClaro'],
          ] as [string, number, Cor][]
        ).map(
          ([s, n, c], i) =>
            ret(438, 6 + i * 44, n * 5.4, 34, { c, b: 'noite', e: 2 }) +
            txt(446, 28 + i * 44, s, { t: 16, a: 'start' }),
        ),
      ),
      p: [
        'Arredondar acha o inteiro mais perto, não o que **cobre**. Com 5 m de lado, a lona tem 25 m^{2} e deixa 3 m^{2} descobertos.',
        'Quem escolhe o vizinho é a pergunta. Para cobrir, serve o de cima: **6 m**. Para caber dentro de um espaço, serviria o de baixo.',
      ],
    },
    lembre: 'Os vizinhos dão o intervalo. Para **cobrir**, o de cima; para **caber**, o de baixo.',
    vez: [
      {
        p: 'Entre quais números inteiros seguidos fica √{70}? Mostre os dois quadrados vizinhos.',
        r: '8^{2} = 64 cabe, e 9^{2} = 81 passa: √{70} fica **entre 8 e 9**.',
      },
      {
        p: 'Uma praça quadrada tem 500 m^{2}. O lado passa de 22 m? Passa de 23 m? Mostre por quê, sem calculadora.',
        linhas: 2,
        r: '22^{2} = 484, menor que 500: **passa de 22 m**. 23^{2} = 529, maior que 500: **não passa de 23 m**.',
      },
      {
        p: 'Um tapete quadrado, de lado inteiro em metros, tem de caber numa sala quadrada de 45 m^{2}. A raiz de 45 é quase 6,71, e Júlio escolhe 7 m. Corrija.',
        linhas: 2,
        r: 'Não cabe: 7 é maior que 6,71, e 7^{2} = 49 passa de 45. O maior que cabe tem **6 m** de lado, porque 6^{2} = 36.',
      },
    ],
    jogo: ['basico', 'Raiz espremida entre inteiros'],
  },
]
