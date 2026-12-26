import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  circ,
  desenho,
  errado,
  etiqueta,
  linhas,
  malha,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, angulo, lado, type Ponto, quadro, solucao } from '../pecas-avancadas'

const OURO = '#8a6500'
/** A solução em linhas. Com `w` menor, sobra lugar à direita para a figura de `ao`. */
const passos = (
  alt: string,
  ls: string[],
  errada: number,
  nova: string,
  o: { w?: number; ao?: string[] } = {},
) =>
  desenho(
    640,
    alturaDaSolucao(ls.length + 1, 16) + 4,
    alt,
    solucao(o.w ? 4 : 10, 2, o.w ?? 620, ls, { t: 16, errada, nova }),
    ...(o.ao ?? []),
  )

/** Gráfico com escala própria em cada eixo. `em` dá o ponto do desenho para uma entrada e uma saída. */
function eixos(
  x: number,
  y: number,
  w: number,
  h: number,
  max: Ponto,
  passo: Ponto,
  nomes: [string, string],
) {
  const em = (a: number, b: number): Ponto => [x + (a / max[0]) * w, y + h - (b / max[1]) * h]
  const marcas = (i: 0 | 1) =>
    Array.from({ length: Math.floor(max[i] / passo[i]) + 1 }, (_, k) => k * passo[i])
  return {
    em,
    svg:
      marcas(0)
        .map((a) => traco([em(a, 0), em(a, max[1])], { e: 1, b: 'linha' }))
        .join('') +
      marcas(1)
        .map((b) => traco([em(0, b), em(max[0], b)], { e: 1, b: 'linha' }))
        .join('') +
      seta(x, y + h, x + w + 16, y + h, { b: 'noite', e: 2.2 }) +
      seta(x, y + h, x, y - 14, { b: 'noite', e: 2.2 }) +
      marcas(0)
        .map((a) => txt(em(a, 0)[0], y + h + 19, a, { t: 15, c: 'cinza' }))
        .join('') +
      marcas(1)
        .slice(1)
        .map((b) => txt(x - 7, em(0, b)[1] + 5, b, { t: 15, c: 'cinza', a: 'end' }))
        .join('') +
      txt(x + w + 14, y + h - 10, nomes[0], { t: 15, a: 'end' }) +
      txt(x + 12, y - 6, nomes[1], { t: 15, a: 'start' }),
  }
}

const planoA = (x: number) => 2 * x + 5
const planoB = (x: number) => x + 12
const custos = eixos(376, 20, 226, 150, [10, 25], [1, 5], ['horas', 'reais'])

/** Quanto cada aplicativo paga com n entregas, na mesma régua de reais. */
const entregas = (n: number) => {
  const y = 38 + n * 23
  const X = (v: number) => 130 + v * 13.4
  const [a, b] = [5 + 4 * n, 17 + 2 * n]
  return (
    txt(100, y + 5, n === 1 ? '1 entrega' : `${n} entregas`, { t: 16, a: 'end', p: 700 }) +
    traco(
      [
        [X(a), y],
        [X(b), y],
      ],
      { e: 8, b: a === b ? 'verde' : 'coralClaro' },
    ) +
    (a === b
      ? circ(X(a), y, 7, { c: 'verde' }) +
        txt(X(a) - 14, y + 5, `${a} nos dois`, { t: 16, a: 'end', c: 'verde' })
      : circ(X(a), y, 6.5, { c: 'azul' }) +
        circ(X(b), y, 6.5, { c: 'amarelo', b: OURO, e: 1.5 }) +
        txt(X(a) - 12, y + 5, a, { t: 16, a: 'end', c: 'azul' }) +
        txt(X(b) + 12, y + 5, b, { t: 16, a: 'start', c: OURO })) +
    txt(598, y + 6, b - a, { t: 18, c: b - a ? 'coral' : 'verde' })
  )
}

/** Triângulo com o ângulo reto embaixo, à esquerda, e os três lados escritos. */
const retangulo = (
  x: number,
  y: number,
  w: number,
  h: number,
  nomes: [string, string, string],
  c: Cor = 'azulClaro',
) => {
  const [o, a, b]: Ponto[] = [
    [x, y],
    [x, y - h],
    [x + w, y],
  ]
  return (
    poli([o!, a!, b!], { c, b: 'noite', e: 2.4 }) +
    angulo(o!, a!, b!, '', { reto: true, r: Math.min(20, h * 0.5) }) +
    txt(x - 8, y - h / 2 + 6, nomes[0], { t: 17, a: 'end' }) +
    txt(x + w / 2, y + 20, nomes[1], { t: 17 }) +
    txt(x + w / 2 + 8, y - h / 2 - 6, nomes[2], { t: 17, a: 'start' })
  )
}

/** Triângulo de lados 5, 7 e 8, com `p` pontos por unidade e o lado de 8 embaixo. */
const escaleno = (x: number, y: number, p: number, nomes: [string, string, string], c: Cor) => {
  const cx = (25 + 64 - 49) / 16
  const [a, b, d]: Ponto[] = [
    [x, y],
    [x + 8 * p, y],
    [x + cx * p, y - Math.sqrt(25 - cx * cx) * p],
  ]
  return (
    poli([a!, b!, d!], { c, b: 'noite', e: 2.4 }) +
    lado(a!, d!, nomes[0], -18, { t: 16, a: 'end' }) +
    lado(d!, b!, nomes[1], -16, { t: 16, a: 'start' }) +
    txt(x + 4 * p, y + 19, nomes[2], { t: 16 })
  )
}

/** Os quadrados sobre os três lados do triângulo 3, 4 e 5, com os quadradinhos contados. */
const quadradosDosLados = (x: number, y: number, u: number) => {
  const mais = (p: Ponto, i: number, j: number): Ponto => [
    p[0] + ((4 * i + 3 * j) / 5) * u,
    p[1] + ((3 * i - 4 * j) / 5) * u,
  ]
  const a: Ponto = [x, y - 3 * u]
  return (
    malha(x - 3 * u, y - 3 * u, 3, 3, u, () => 'amareloClaro') +
    malha(x, y, 4, 4, u, () => 'verdeClaro') +
    Array.from({ length: 25 }, (_, n) => {
      const [i, j] = [n % 5, Math.floor(n / 5)]
      return poli([mais(a, i, j), mais(a, i + 1, j), mais(a, i + 1, j + 1), mais(a, i, j + 1)], {
        c: 'azulClaro',
        b: 'cinza',
        e: 1.5,
      })
    }).join('') +
    poli([[x, y], a, [x + 4 * u, y]], { c: 'papel', b: 'noite', e: 3 }) +
    angulo([x, y], a, [x + 4 * u, y], '', { reto: true, r: 17 }) +
    etiqueta(x - 1.5 * u, y - 1.5 * u, '900', { t: 16, w: 40, fundo: 'papel' }) +
    etiqueta(x + 2 * u, y + 2 * u, '1 600', { t: 16, w: 52, fundo: 'papel' }) +
    etiqueta(...mais(a, 2.5, 2.5), '2 500', { t: 16, w: 54, fundo: 'papel' })
  )
}

/** Fila de bolinhas e barras: `s` usa "o" para objeto e "|" para separador. */
const fila = (x: number, y: number, s: string, p = 24, r = 8) =>
  [...s]
    .map((c, i) =>
      c === '|'
        ? traco(
            [
              [x + i * p, y - r - 3],
              [x + i * p, y + r + 3],
            ],
            { e: 4.5, b: 'coral' },
          )
        : circ(x + i * p, y, r, { c: 'azul', b: 'noite', e: 1.5 }),
    )
    .join('')
/** Todas as filas com `n` bolinhas e duas barras. */
const filas = (n: number) =>
  Array.from({ length: n + 1 }, (_, a) =>
    Array.from({ length: n + 1 - a }, (_, b) => [n - a - b, a, b] as const),
  )
    .flat()
    .sort((p, q) => q[0] - p[0] || q[1] - p[1])
const comoFila = (q: readonly number[]) => q.map((k) => 'o'.repeat(k)).join('|')
const saco = (x: number, y: number, c: Cor = 'azulClaro') =>
  ret(x, y, 34, 24, { c, b: 'noite', e: 2, r: 7 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Ligar tabelas, expressões e gráficos',
    assunto: 'Funções',
    ideia:
      'Uma **função** é uma regra que liga cada entrada a uma única saída. Em f(x), a entrada é x, e a saída é f(x). A tabela, a conta e o gráfico mostram a mesma regra.',
    partes: [
      {
        t: 'Entrada, saída e empate',
        antes: [
          'Débora vai alugar uma bicicleta. O plano A cobra R$ 5 e mais R$ 2 por hora: f(x) = 2x + 5. O B cobra R$ 12 e mais R$ 1 por hora: g(x) = x + 12. **Com quantas horas os dois custam igual?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela das horas, dos preços dos dois planos e da distância entre eles, que cai de 7 até 0 em 7 horas. Ao lado, o gráfico com as duas retas, que se cruzam em 7 horas e 19 reais',
          tabela(
            10,
            2,
            [66, 68, 68, 92],
            [
              ['x', 'f(x)', 'g(x)', 'distância'],
              ...[0, 1, 2, null, 6, 7].map((x) =>
                x === null
                  ? ['…', '…', '…', '…']
                  : [x, planoA(x), planoB(x), planoB(x) - planoA(x)],
              ),
            ],
            { h: 28, t: 17, marca: (l) => (l === 6 ? 'amarelo' : null) },
          ),
          custos.svg,
          traco([custos.em(0, planoA(0)), custos.em(10, planoA(10))], { b: 'azul', e: 3.4 }),
          traco([custos.em(0, planoB(0)), custos.em(10, planoB(10))], { b: OURO, e: 3.4 }),
          traco([custos.em(7, 0), custos.em(7, 19), custos.em(0, 19)], {
            b: 'coral',
            e: 2,
            tracejado: true,
          }),
          circ(...custos.em(7, 19), 6, { c: 'coral', b: 'papel', e: 1.5 }),
          etiqueta(custos.em(4.5, 5)[0], custos.em(0, 6)[1], 'A: 2x + 5', {
            t: 15,
            w: 78,
            c: 'azul',
            fundo: 'fundo',
          }),
          etiqueta(custos.em(2, 5)[0], custos.em(0, 21.6)[1], 'B: x + 12', {
            t: 15,
            w: 78,
            c: OURO,
            fundo: 'fundo',
          }),
        ),
        depois: [
          'No empate, 2x + 5 = x + 12, e x = 7. A resposta é a **entrada**, 7 horas; R$ 19 é a saída. O empate existe porque o preço por hora é diferente. Se fosse igual, a distância ficaria em R$ 7 para sempre.',
        ],
      },
      {
        t: 'A distância que encolhe',
        antes: [
          'André compara dois aplicativos de entrega. O A paga R$ 5 por dia e R$ 4 por entrega; o B, R$ 17 por dia e R$ 2 por entrega. **Com quantas entregas eles pagam igual?**',
        ],
        fig: desenho(
          640,
          186,
          'Para cada número de entregas, de 0 a 6, quanto os aplicativos A e B pagam. A distância cai de 12 para 0, de 2 em 2, e os dois pagam 29 reais com 6 entregas',
          txt(197, 16, 'A', { t: 17, c: 'azul' }),
          txt(358, 16, 'B', { t: 17, c: OURO }),
          txt(598, 16, 'distância', { t: 16, c: 'cinza' }),
          ...[0, 1, 2, 3, 4, 5, 6].map(entregas),
        ),
        depois: [
          'A cada entrega, A sobe 4 e B sobe 2: a distância cai 2. Para ir de 12 a 0, são 12 ÷ 2 = **6 entregas**. Se B pagasse R$ 18 por dia, seriam 13 ÷ 2 = 6,5, e não existe meia entrega: com 6, B paga mais; com 7, A já passou.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: quem começa mais barato',
      quem: 'andre',
      diz: 'O cursinho A começa mais barato. Vou nele para os dez meses.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'A: R$ 100 de matrícula e R$ 120 por mês. B: R$ 250 e R$ 90 por mês.',
          'No primeiro mês, o A sai mais barato: 220 contra 340.',
          'Quem começa mais barato continua mais barato.',
          'Para os dez meses, vou no A.',
        ],
        3,
        'O B sobe menos por mês e alcança o A no quinto mês.',
      ),
      p: [
        'A distância começa em R$ 150 e cai R$ 30 por mês: chega a zero no mês 5, com R$ 700 nos dois. Em dez meses, A soma 100 + 1 200 = 1 300, e B, 250 + 900 = **1 150**.',
        'Quem começa abaixo só fica abaixo para sempre se também **subir menos, ou igual**, a cada mês. Aqui, o A seria a melhor escolha para até 4 meses de curso.',
      ],
    },
    lembre:
      'No empate, as saídas são iguais, e a resposta é a **entrada**. Depois dele, quem sobe menos custa menos.',
    vez: [
      {
        p: 'Um eletricista cobra R$ 60 pela visita e R$ 45 por hora: f(x) = 45x + 60. Quanto vale f(3)? O que esse número quer dizer?',
        r: 'f(3) = 45 × 3 + 60 = **195**. Três horas de serviço, com a visita, custam R$ 195.',
      },
      {
        p: 'Um estacionamento cobra R$ 8 de entrada e R$ 3 por hora; o vizinho, R$ 20 de entrada e R$ 1 por hora. Com quantas horas eles empatam? Em que preço?',
        onde: 'Horas e preço:',
        r: '3x + 8 = x + 20 dá 2x = 12: **6 horas**. Os dois cobram 3 × 6 + 8 = **R$ 26**.',
      },
      {
        p: 'A gráfica A cobra R$ 30 fixos e R$ 2 por cópia; a B, R$ 90 fixos e R$ 1 por cópia. Júlio quer fazer 100 cópias na A, “que começa mais barata”. Confira e decida.',
        linhas: 3,
        r: 'A: 30 + 200 = R$ 230. B: 90 + 100 = R$ 190. Para 100 cópias, a **B** é mais barata. A distância começa em 60 e cai 1 por cópia: elas empatam em 60 cópias, e depois disso a B custa menos.',
      },
    ],
    jogo: ['intermediario', 'Plano A ou plano B'],
  },
  {
    titulo: 'Mesma forma, medidas que mudam por fatores',
    assunto: 'Semelhança',
    ideia:
      'Figuras **semelhantes** têm a mesma forma: ângulos iguais e lados correspondentes na mesma razão. Essa razão é o **fator k**. Cada lado fica k vezes maior; a área, k × k vezes.',
    partes: [
      {
        t: 'O fator dos lados',
        antes: [
          'No caderno, André desenhou o suporte de uma prateleira: um triângulo de lados 3, 4 e 5 cm. Na peça, o lado de 3 cm vira 21 cm. **Quanto medem os outros dois?**',
        ],
        fig: desenho(
          640,
          186,
          'Triângulo de 3, 4 e 5 cm e o ampliado por 7, de 21, 28 e 35 cm, na mesma escala. Ao lado, moldura de 15 por 20 dentro de outra de 25 por 30: a diagonal não chega ao canto',
          retangulo(56, 160, 28, 21, ['3 cm', '4 cm', '5 cm'], 'amareloClaro'),
          seta(56, 84, 118, 84, { b: 'coral' }),
          txt(86, 72, '× 7', { t: 20, c: 'coral' }),
          retangulo(180, 160, 196, 147, ['21 cm', '28 cm', '35 cm']),
          ret(432, 32, 150, 125, { c: 'coralClaro', b: 'noite', e: 2.4 }),
          ret(432, 82, 100, 75, { c: 'amareloClaro', b: 'noite', e: 2.4 }),
          traco(
            [
              [432, 157],
              [582, 157 - 112.5],
            ],
            { b: 'coral', e: 2.4, tracejado: true },
          ),
          txt(462, 101, '20 cm', { t: 16 }),
          txt(528, 143, '15 cm', { t: 16, a: 'end' }),
          txt(507, 24, '30 cm', { t: 16 }),
          txt(588, 105, '25 cm', { t: 16, a: 'start' }),
          txt(520, 178, 'somar 10 cm muda a forma', { t: 16, c: 'coral' }),
        ),
        depois: [
          'O fator é 21 ÷ 3 = **7**: os lados são 4 × 7 = 28 cm e 5 × 7 = 35 cm. Já somar 10 cm aos lados de uma moldura de 15 por 20 não amplia: 25 ÷ 15 dá cerca de 1,7, e 30 ÷ 20 dá 1,5. Ampliar é **multiplicar** todos os lados pelo mesmo fator.',
        ],
      },
      {
        t: 'A área pelo fator ao quadrado',
        antes: [
          'Débora quer dois tapetes da mesma forma: um de 1 m por 2 m e outro com as medidas triplicadas. **Quantas vezes a área do pequeno cabe no grande?**',
        ],
        fig: desenho(
          640,
          190,
          'Tapete de 1 por 2 metros e tapete de 3 por 6 metros, coberto por nove cópias do pequeno. Ao lado, um tapete redondo e outro com o triplo do raio',
          ret(14, 58, 92, 46, { c: 'amarelo', b: 'noite', e: 2.4 }),
          txt(60, 49, '2 m', { t: 17 }),
          txt(60, 87, '2 m^{2}', { t: 17 }),
          txt(112, 87, '1 m', { t: 17, a: 'start' }),
          ...Array.from({ length: 9 }, (_, i) => {
            const [x, y] = [170 + (i % 3) * 92, 24 + Math.floor(i / 3) * 46]
            return (
              ret(x, y, 92, 46, { c: i % 2 ? 'papel' : 'amareloClaro', b: 'noite', e: 2.4 }) +
              txt(x + 46, y + 29, i + 1, { t: 18 })
            )
          }),
          txt(308, 16, '6 m', { t: 17 }),
          txt(454, 99, '3 m', { t: 17, a: 'start' }),
          txt(308, 184, '3 × 3 = 9 cópias: 18 m^{2}', { t: 17 }),
          circ(562, 93, 66, { c: 'azulClaro', b: 'noite', e: 2.4 }),
          circ(562, 93, 22, { c: 'azul', b: 'noite', e: 2.4 }),
          txt(562, 184, 'raio × 3, área × 9', { t: 17 }),
        ),
        depois: [
          'Débora refaz a conta: 3 × 6 = 18 m^{2}, contra 2 m^{2}. André cobre o grande com **9 cópias** do pequeno. As duas medidas crescem k vezes, e a área, k × k = k^{2} vezes. Vale até no tapete redondo, se todos os comprimentos crescem pelo mesmo fator.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a pizza uma vez e meia maior',
      quem: 'debora',
      diz: 'Uma vez e meia maior pelo dobro do preço: vou pedir a média.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo. Ao lado, as pizzas de 20 e de 30 cm na mesma escala',
        [
          'Diâmetros: média, 20 cm; grande, 30 cm.',
          '30 ÷ 20 = 1,5.',
          'A grande tem 1,5 vez a pizza da média.',
          'Pelo dobro do preço, não compensa.',
        ],
        3,
        'A área cresce 1,5 × 1,5 = 2,25 vezes.',
        {
          w: 400,
          ao: [
            [464, 38, '20 cm'],
            [568, 57, '30 cm'],
          ].map(([x, r, s]) => {
            const [cx, raio] = [x as number, r as number]
            return (
              circ(cx, 128 - raio, raio, { c: 'madeira', b: 'noite', e: 2 }) +
              circ(cx, 128 - raio, raio * 0.86, { c: 'amarelo' }) +
              seta(cx, 128 - raio, cx - raio + 2, 128 - raio, { b: 'noite', e: 2 }) +
              seta(cx, 128 - raio, cx + raio - 2, 128 - raio, { b: 'noite', e: 2 }) +
              txt(cx, 150, s!, { t: 17 })
            )
          }),
        },
      ),
      p: [
        'Quantidade de pizza é **área**. O fator dos diâmetros é 1,5, e o da área é 1,5^{2} = 2,25. A grande tem mais que o dobro da média e custa o dobro: ela **compensa**.',
        'As duas empatariam se a grande custasse 2,25 vezes o preço da média. A conta compara quantidade; se a fome pede a grande é outra pergunta.',
      ],
    },
    lembre:
      'Compare lados correspondentes. Os lados crescem **k** vezes, e a área cresce **k^{2}** vezes.',
    vez: [
      {
        p: 'O triângulo menor foi ampliado sem mudar a forma. Quanto medem os lados que faltam?',
        fig: desenho(
          600,
          106,
          'Triângulo de lados 5, 7 e 8 cm e sua ampliação, em que o lado correspondente ao de 5 cm mede 20 cm',
          escaleno(110, 84, 4.6, ['5 cm', '7 cm', '8 cm'], 'amareloClaro'),
          escaleno(300, 84, 4 * 4.6, ['20 cm', '?', '?'], 'azulClaro'),
        ),
        r: 'O fator é 20 ÷ 5 = 4. Os lados são 7 × 4 = **28 cm** e 8 × 4 = **32 cm**.',
      },
      {
        p: 'Um adesivo tem 50 cm^{2} de área. A loja vai imprimir outro com a mesma forma e todos os comprimentos 4 vezes maiores. Qual é a área do novo?',
        r: 'A área cresce 4 × 4 = 16 vezes: 50 × 16 = **800 cm^{2}**.',
      },
      {
        p: 'Júlio quer passar um cartaz de 40 cm por 60 cm para 80 cm por 100 cm, “com a mesma forma”. Confira e corrija o lado maior. Quantas vezes a área cresce?',
        linhas: 2,
        r: '80 ÷ 40 = 2, mas 100 ÷ 60 dá cerca de 1,7: a forma **muda**. Com o fator 2 nos dois lados, o maior mede 60 × 2 = **120 cm**, e a área fica 2 × 2 = **4 vezes** maior.',
      },
    ],
    jogo: ['basico', 'Ampliar a foto sem deformar'],
  },
  {
    titulo: 'Distâncias com triângulos retângulos',
    assunto: 'Teorema de Pitágoras',
    ideia:
      'Num triângulo com ângulo reto, os lados que formam esse ângulo são os **catetos**, a e b. O lado de frente para ele, o maior, é a **hipotenusa**, c. E vale a^{2} + b^{2} = c^{2}.',
    partes: [
      {
        t: 'O esquadro da trena',
        antes: [
          'André confere se o canto de um cômodo tem ângulo reto: marca 30 cm numa parede, 40 cm na outra e mede a reta entre as marcas. **Quanto a trena tem de dar?**',
        ],
        fig: desenho(
          640,
          212,
          'Triângulo de 30, 40 e 50 cm com os quadrados sobre os lados: 900 mais 1 600 é igual a 2 500. Ao lado, a rampa que avança 12 metros, sobe 5 e mede 13',
          quadradosDosLados(62, 132, 18),
          linhas(268, 30, ['cada quadradinho', 'tem 10 cm de lado'], { t: 16, c: 'cinza', p: 700 }),
          txt(268, 178, '9 + 16 = 25', { t: 19 }),
          txt(268, 201, 'quadradinhos', { t: 16, p: 700 }),
          retangulo(388, 128, 216, 90, ['5 m', '12 m', '13 m'], 'amareloClaro'),
          txt(496, 178, '144 + 25 = 169', { t: 19 }),
          txt(496, 201, '169 = 13 × 13', { t: 17, p: 700 }),
        ),
        depois: [
          'O **quadrado** de um número é ele vezes ele mesmo: 900 + 1 600 = 2 500 = 50^{2}. Se a trena der **50 cm**, o canto é reto. A rampa que avança 12 m e sobe 5 m mede 13 m, a **raiz** de 169. Somar 12 + 5 mede o caminho que dobra no canto.',
        ],
      },
      {
        t: 'Tirar quadrados, não lados',
        antes: [
          'No suporte de uma prateleira, a peça inclinada mede 20 cm, e o braço preso na parede, 12 cm. O canto é reto. **Quanto a prateleira avança?**',
        ],
        fig: desenho(
          640,
          176,
          'Suporte desenhado em papel quadriculado, com 12 cm na parede, 20 cm na peça inclinada e 16 cm na prateleira. Ao lado, 400 menos 144 é 256, o quadrado de 16',
          malha(66, 32, 10, 7, 19),
          ret(56, 20, 10, 150, { c: 'cinza' }),
          traco(
            [
              [66, 32 + 6 * 19],
              [66 + 8 * 19, 32],
            ],
            { e: 6, b: 'azul' },
          ),
          traco(
            [
              [66, 32],
              [66, 32 + 6 * 19],
            ],
            { e: 6, b: 'verde' },
          ),
          traco(
            [
              [66, 32],
              [66 + 8 * 19, 32],
            ],
            { e: 6, b: 'coral' },
          ),
          txt(48, 95, '12 cm', { t: 17, a: 'end', c: 'verde' }),
          txt(142, 20, '?', { t: 20, c: 'coral' }),
          etiqueta(168, 108, '20 cm', { t: 17, w: 62, c: 'azul', fundo: 'papel' }),
          txt(161, 184, 'cada quadradinho: 2 cm', { t: 15, c: 'cinza' }),
          quadro(318, 18, 304, ['20^{2} − 12^{2} = 400 − 144', '256 = 16 × 16', 'avança 16 cm'], {
            t: 19,
            fundo: 'verdeClaro',
          }),
          quadro(318, 124, 304, ['20 − 12 = 8'], { t: 19, fundo: 'coralClaro' }),
          errado(596, 145, 11),
        ),
        depois: [
          'A peça inclinada é a hipotenusa. Para achar um cateto, **tire os quadrados**. Tirar os lados daria 8, e 64 + 144 não fecha 400. No desenho, André conta 8 quadradinhos: 16 cm. A conta de Débora vale para qualquer medida, se o maior lado dado é a hipotenusa.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a cerca do lote',
      quem: 'andre',
      diz: 'É só fazer Pitágoras e comprar a tela certinha, sem ir medir.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo. Ao lado, a planta do lote, com o canto mais aberto que o ângulo reto',
        [
          'Os lados do canto medem 5 m e 12 m.',
          'A cerca do fundo liga as duas pontas.',
          '5^{2} + 12^{2} = 25 + 144 = 169 = 13^{2}.',
          'Compro 13 m de tela.',
        ],
        3,
        'Só se o canto for reto são 13 m.',
        {
          w: 390,
          ao: (() => {
            const o: Ponto = [478, 138]
            const g = (118 * Math.PI) / 180
            const a: Ponto = [o[0] + 60 * Math.cos(g), o[1] - 60 * Math.sin(g)]
            const b: Ponto = [o[0] + 144, o[1]]
            return [
              poli([o, a, b], { c: 'verdeClaro', b: 'noite', e: 2.4 }),
              traco([a, b], { b: 'coral', e: 5 }),
              traco([o, [o[0], o[1] - 62]], { b: 'cinza', e: 2, tracejado: true }),
              angulo(o, a, b, '', { r: 20 }),
              txt(454, 124, '5 m', { t: 17, a: 'end' }),
              txt(550, 159, '12 m', { t: 17 }),
              txt(556, 94, 'cerca: ?', { t: 17, a: 'start', c: 'coral' }),
              txt(500, 66, 'ângulo reto', { t: 15, c: 'cinza' }),
            ]
          })(),
        },
      ),
      p: [
        'A conta dos quadrados só vale com **ângulo reto**. Este canto é mais aberto: as pontas se afastam, e a cerca passa de 13 m. Num canto mais fechado que o reto, ela teria menos de 13 m.',
        'Sem o ângulo reto, a conta não serve: é preciso medir a cerca no lote antes de comprar.',
      ],
    },
    lembre: 'Com ângulo reto, **some** os quadrados para a hipotenusa e **tire** para um cateto.',
    vez: [
      {
        p: 'Um terreno retangular tem 9 m por 12 m. Quanto mede a calçada reta de um canto ao oposto?',
        r: 'A calçada é a hipotenusa: 81 + 144 = 225, e 15 × 15 = 225. Ela mede **15 m**.',
      },
      {
        p: 'O poste faz ângulo reto com o chão. Qual é a altura dele?',
        fig: desenho(
          600,
          106,
          'Poste com um cabo de 17 metros que vai do alto até o chão, a 8 metros do pé do poste',
          traco(
            [
              [170, 88],
              [430, 88],
            ],
            { e: 4, b: 'cinza' },
          ),
          ret(255, 4, 10, 84, { c: 'madeira', b: 'noite', e: 2 }),
          traco(
            [
              [265, 5],
              [309, 88],
            ],
            { e: 3.4, b: 'azul' },
          ),
          txt(296, 42, 'cabo: 17 m', { t: 17, a: 'start', c: 'azul' }),
          txt(288, 107, '8 m', { t: 17 }),
          txt(244, 52, '?', { t: 20, a: 'end' }),
        ),
        r: 'O cabo é a hipotenusa: 17^{2} − 8^{2} = 289 − 64 = 225 = 15^{2}. O poste tem **15 m**.',
      },
      {
        p: 'Para conferir uma porta, Júlio marcou 60 cm no batente e 80 cm no piso. A reta entre as marcas deu 97 cm. O canto é reto, aberto demais ou fechado demais?',
        linhas: 2,
        r: 'Com ângulo reto, a reta mediria 100 cm: 3 600 + 6 400 = 10 000 = 100^{2}. Deu 97, menos que 100: as pontas estão mais perto, e o canto está **fechado demais**.',
      },
    ],
    jogo: ['basico', 'Escada encostada na parede'],
  },
  {
    titulo: 'Ordem, repetição e restrições',
    assunto: 'Contagem',
    ideia:
      'Ao repartir objetos **iguais**, só importa quantos cada um recebe. Cada jeito de repartir vira uma fila de bolinhas e barras. Contar os jeitos é contar as filas.',
    partes: [
      {
        t: 'Uma fila para cada jeito',
        antes: [
          'Débora vai mandar 3 caixas de papel iguais para 3 salas, e alguma sala pode ficar sem nenhuma. **De quantos jeitos ela pode repartir?**',
        ],
        fig: desenho(
          640,
          180,
          'As dez filas de três bolinhas e duas barras, cada uma com quantas caixas vão para cada sala. Ao lado, a conta: 5 vezes 4 dividido por 2',
          ...filas(3).map((q, i) => {
            const [x, y] = [18 + Math.floor(i / 5) * 208, 38 + (i % 5) * 32]
            return (
              fila(x, y, comoFila(q)) + txt(x + 122, y + 6, q.join(', '), { t: 18, a: 'start' })
            )
          }),
          ...[0, 1].map((k) =>
            txt(170 + k * 208, 14, 'salas 1, 2, 3', { t: 15, c: 'cinza', p: 700 }),
          ),
          quadro(
            444,
            16,
            186,
            ['5 posições na fila', '2 para as barras', '5 × 4 = 20', '20 ÷ 2 = 10'],
            { t: 18, h: 150, fundo: 'amareloClaro' },
          ),
        ),
        depois: [
          'As bolinhas são as caixas, e as 2 barras separam as salas. Uma barra tem 5 lugares para ficar, e a outra, 4: 5 × 4 = 20. Trocar uma barra pela outra dá a mesma fila, contada 2 vezes: **10 jeitos**. Vale para objetos iguais e salas com nome.',
        ],
      },
      {
        t: 'Pelo menos um em cada',
        antes: [
          'André separa 6 sacos de cimento iguais para 3 obras, e cada obra precisa de pelo menos um. **Quantos jeitos há agora?**',
        ],
        fig: desenho(
          640,
          178,
          'À esquerda, a lista de Débora: 4, 1 e 1 em 3 ordens; 3, 2 e 1 em 6; 2, 2 e 2 em 1. À direita, André reserva um saco para cada obra e reparte os 3 que sobram',
          txt(128, 18, 'Débora lista', { t: 18 }),
          tabela(
            14,
            32,
            [128, 100],
            [
              ['sacos', 'ordens'],
              ['4, 1, 1', 3],
              ['3, 2, 1', 6],
              ['2, 2, 2', 1],
            ],
            { h: 29, t: 17 },
          ),
          txt(128, 174, '3 + 6 + 1 = 10', { t: 19, c: 'azul' }),
          txt(452, 18, 'André reserva', { t: 18 }),
          ...[1, 2, 3].map(
            (n, i) =>
              ret(286 + i * 72, 32, 62, 56, { c: 'papel', b: 'noite', e: 2, r: 5 }) +
              txt(317 + i * 72, 48, `obra ${n}`, { t: 15, p: 700 }) +
              saco(300 + i * 72, 57, 'verdeClaro'),
          ),
          ...[0, 1, 2].map((i) => saco(512 + i * 40, 57, 'amarelo')),
          txt(569, 47, 'sobram 3', { t: 16, c: OURO }),
          seta(569, 88, 500, 108, { b: 'cinza', e: 2.4 }),
          fila(404, 128, 'o|oo|', 26, 9),
          txt(452, 174, '5 × 4 ÷ 2 = 10', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Os 3 sacos que sobram podem ir para qualquer obra. A fila volta a ter 3 bolinhas e 2 barras: **10 jeitos**, como na lista. Com 12 sacos, a lista ficaria longa. Reservando 3, sobram 9; a fila tem 11 posições, e são 11 × 10 ÷ 2 = 55 jeitos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: os plantões da equipe',
      quem: 'debora',
      diz: 'Dez plantões iguais para três pessoas: conto as filas com duas barras.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha certa embaixo',
        [
          'São 10 plantões iguais e 3 pessoas. Cada uma faz pelo menos um.',
          'Cada jeito é uma fila de 10 plantões e 2 barras.',
          'A fila tem 12 posições: 12 × 11 ÷ 2 = 66.',
          'São 66 jeitos de montar a escala.',
        ],
        2,
        'Reservo um para cada pessoa. A fila tem 7 plantões e 2 barras.',
      ),
      p: [
        'Na fila de 10, uma barra pode encostar na outra, e isso é uma pessoa **sem plantão**. A conta 66 responde a outra pergunta, em que alguém pode ficar sem.',
        'Com a reserva, a fila tem 9 posições: 9 × 8 ÷ 2 = **36 jeitos**. Vale porque os plantões são iguais, e as pessoas, não. Se cada plantão tivesse data, seria outra contagem.',
      ],
    },
    lembre: 'Objetos iguais: conte filas. Se cada um precisa de pelo menos um, **reserve** antes.',
    vez: [
      {
        p: 'Helena vai doar 4 cestas iguais a 3 instituições, e alguma pode ficar sem. De quantos jeitos ela pode repartir?',
        r: 'A fila tem 4 bolinhas e 2 barras, 6 posições: 6 × 5 ÷ 2 = **15 jeitos**.',
      },
      {
        p: 'Uma escola tem 8 computadores iguais para 3 salas, e cada sala precisa de pelo menos um. De quantos jeitos dá para distribuir?',
        linhas: 2,
        r: 'Reservando um por sala, sobram 5. A fila tem 5 bolinhas e 2 barras, 7 posições: 7 × 6 ÷ 2 = **21 jeitos**.',
      },
      {
        p: 'Para repartir 5 cadeiras iguais entre 3 salas (alguma pode ficar sem), Júlio fez 3 × 3 × 3 × 3 × 3 = 243. O que ele contou a mais? Qual é o total certo?',
        linhas: 3,
        r: 'Ele escolheu a sala de cada cadeira e contou as **trocas entre cadeiras iguais**, que não mudam quantas cada sala recebe. O certo é a fila de 5 bolinhas e 2 barras: 7 × 6 ÷ 2 = **21 jeitos**.',
      },
    ],
    jogo: ['intermediario', 'Pode sobrar caixa vazia'],
  },
]
