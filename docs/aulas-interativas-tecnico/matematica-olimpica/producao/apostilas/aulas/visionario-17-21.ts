import type { AulaDoAluno } from '../modelo'
import {
  boneco,
  type Cor,
  cartao,
  certo,
  circ,
  desenho,
  errado,
  grupo,
  poli,
  ret,
  tabela,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  angulo,
  arvore,
  bloco3d,
  lado,
  type Ponto,
  plano,
  quadro,
  solucao,
} from '../pecas-avancadas'

const D = 'dede-visionario' as const
const B = 'debinha-visionario' as const

/** A solução em linhas do engano. `aoLado` põe uma figura à direita, e as linhas ficam com `larg`. */
const passos = (alt: string, ls: string[], errada: number, aoLado = '', larg = 420) =>
  desenho(
    640,
    alturaDaSolucao(ls.length, 16) + 6,
    alt,
    solucao(10, 2, aoLado ? larg : 620, ls, { t: 16, errada }),
    aoLado,
  )

/** As quadras da corrida: o caminho pelas ruas, 5 e 12, e a reta do drone. */
const quadras = (x: number, y: number, l: number) => {
  const em = (a: number, b: number): Ponto => [x + a * l, y + (12 - b) * l]
  return (
    Array.from({ length: 5 }, (_, a) =>
      Array.from({ length: 12 }, (_, b) =>
        ret(x + a * l + 1.5, y + b * l + 1.5, l - 3, l - 3, { c: 'linha', r: 2 }),
      ).join(''),
    ).join('') +
    traco([em(0, 0), em(5, 0), em(5, 12)], { b: 'coral', e: 4 }) +
    traco([em(0, 0), em(5, 12)], { b: 'azul', e: 4 }) +
    circ(...em(0, 0), 6, { c: 'noite' }) +
    circ(...em(5, 12), 6, { c: 'noite' }) +
    txt(x - 17, y + 12 * l + 5, 'A', { t: 17 }) +
    txt(x + 5 * l + 15, y + 5, 'B', { t: 17 }) +
    txt(x + 2.5 * l, y + 12 * l + 21, '5', { t: 17, c: 'coral' }) +
    txt(x + 5 * l + 10, y + 6 * l + 6, '12', { t: 17, c: 'coral', a: 'start' })
  )
}
/** Triângulo retângulo com o ângulo reto embaixo, à direita, e os três lados escritos. */
const catetos = (
  [x, base]: Ponto,
  [b, h]: Ponto,
  u: number,
  nomes: [string, string, string],
  c: Cor = 'azulClaro',
) => {
  const [p, q, r]: Ponto[] = [
    [x, base],
    [x + b * u, base],
    [x + b * u, base - h * u],
  ]
  return (
    poli([p!, q!, r!], { c, b: 'noite', e: 2.4 }) +
    angulo(q!, p!, r!, '', { reto: true, r: 17 }) +
    lado(p!, q!, nomes[0], 14, { t: 17 }) +
    txt(x + b * u + 8, base - (h * u) / 2 + 6, nomes[1], { t: 17, a: 'start' }) +
    lado(p!, r!, nomes[2], -14, { t: 17 })
  )
}

/** Pirâmide de base `w` por `f` (fuga), com a ponta deslocada `desvio` e as fatias nas alturas dadas. */
const pira = (
  x: number,
  y: number,
  [w, f, h]: [number, number, number],
  o: { desvio?: number; fatias?: number[]; c?: Cor; nomes?: [string, string, string] } = {},
) => {
  const [u, v] = [f * 0.72, -f * 0.5]
  const base: Ponto[] = [
    [x, y],
    [x + w, y],
    [x + w + u, y + v],
    [x + u, y + v],
  ]
  const [a, b, c, d] = base as [Ponto, Ponto, Ponto, Ponto]
  const meio: Ponto = [x + (w + u) / 2, y + v / 2]
  const topo: Ponto = [meio[0] + (o.desvio ?? 0), meio[1] - h]
  const cor = o.c ?? 'azulClaro'
  const some = { e: 1.8, b: 'cinza' as Cor, tracejado: true }
  return (
    poli([a, b, topo], { c: cor, b: 'noite', e: 2.2 }) +
    poli([b, c, topo], { c: cor, b: 'noite', e: 2.2 }) +
    poli([b, c, topo], { c: 'noite', op: 0.13 }) +
    traco([a, d, c], some) +
    (o.nomes ? '' : traco([d, topo], some)) +
    (o.fatias ?? [])
      .map((t) =>
        poli(
          base.map((p): Ponto => [p[0] + (topo[0] - p[0]) * t, p[1] + (topo[1] - p[1]) * t]),
          { c: 'amarelo', b: 'noite', e: 1.8 },
        ),
      )
      .join('') +
    (o.nomes
      ? traco([meio, topo], { e: 2.2, b: 'azul', tracejado: true }) +
        txt(x + w / 2, y + 22, o.nomes[0], { t: 17 }) +
        txt(x + w + u / 2 + 9, y + v / 2 + 14, o.nomes[1], { t: 17, a: 'start' }) +
        txt(topo[0] - 6, meio[1] - h * 0.24, o.nomes[2], { t: 17, c: 'azul', a: 'end' })
      : '')
  )
}

/** Uma casa da tabela dos chutes: a certa da 1ª é a letra C, e a da 2ª, a letra B. */
const chutes = (x: number, y: number, l: number) =>
  Array.from({ length: 25 }, (_, i) => {
    const [c, li] = [i % 5, Math.floor(i / 5)]
    return ret(x + c * l, y + li * l, l, l, {
      c: c === 1 || li === 2 ? 'verdeClaro' : 'papel',
      b: 'cinza',
      e: 1.5,
    })
  }).join('') +
  [...'ABCDE']
    .map(
      (s, i) =>
        txt(x + (i + 0.5) * l, y - 8, s, { t: 16, c: i === 1 ? 'verde' : 'cinza' }) +
        txt(x - 13, y + (i + 0.5) * l + 6, s, { t: 16, c: i === 2 ? 'verde' : 'cinza' }),
    )
    .join('') +
  txt(x + 2.5 * l, y - 27, 'letra na questão 2', { t: 15, c: 'cinza' }) +
  grupo(x - 32, y + 2.5 * l, txt(0, 0, 'letra na questão 1', { t: 15, c: 'cinza' }), 1, -90)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Escolher coordenadas para revelar relações',
    assunto: 'Coordenadas',
    ideia:
      'Com **coordenadas**, cada ponto vira um par de números: quanto andar para o lado e quanto subir. A distância em linha reta sai por Pitágoras.',
    partes: [
      {
        t: 'A corrida em linha reta',
        antes: [
          'O destino de Debinha fica 5 quadras para o leste e 12 para o norte. Pelas ruas, são 17 quadras. **Quantas quadras um drone percorre em linha reta?**',
        ],
        fig: desenho(
          640,
          190,
          'À esquerda, as quadras com o caminho pelas ruas, 5 e 12, e a reta do drone. No meio, dois pontos quaisquer, com as diferenças das coordenadas como catetos. À direita, a conta que dá 13',
          quadras(34, 8, 13),
          (() => {
            const [a, b]: Ponto[] = [
              [196, 144],
              [366, 48],
            ]
            const q: Ponto = [b![0], a![1]]
            return (
              poli([a!, q, b!], { c: 'azulClaro', b: 'noite', e: 2.4 }) +
              angulo(q, a!, b!, '', { reto: true, r: 18 }) +
              traco([a!, b!], { b: 'azul', e: 4 }) +
              circ(...a!, 6, { c: 'noite' }) +
              circ(...b!, 6, { c: 'noite' }) +
              txt(196, 170, 'A (x_{1}, y_{1})', { t: 16 }) +
              txt(366, 32, 'B (x_{2}, y_{2})', { t: 16 }) +
              txt(300, 168, 'Δx', { t: 18, c: 'coral' }) +
              txt(376, 102, 'Δy', { t: 18, c: 'coral', a: 'start' }) +
              txt(268, 86, 'd', { t: 20, c: 'azul' })
            )
          })(),
          quadro(438, 8, 192, ['Δx = 5 e Δy = 12', '25 + 144 = 169', 'd = 13'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(438, 112, 192, ['para o sul, Δy = −12', '(−12)^{2} = 144 também'], {
            t: 17,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'Os dois trechos de rua são os catetos, e a reta é a hipotenusa: 5^{2} + 12^{2} = 169 = 13^{2}. O drone percorre **13** quadras. Para dois pontos quaisquer, **d^{2} = (Δx)^{2} + (Δy)^{2}**, em que Δx e Δy são as diferenças das coordenadas. A ordem dos pontos não importa: o quadrado apaga o sinal.',
        ],
      },
      {
        t: 'Mudou a escala: recalcular ou usar a razão',
        antes: [
          'No jogo de Dedé, o tesouro fica 5 quadrados à direita e 12 acima da base. Com quadrados de 2 m, ele está a 26 m. **Na fase 2, cada quadrado vale 3 m. E agora?**',
        ],
        fig: desenho(
          640,
          196,
          'À esquerda, os triângulos de 10, 24 e 26 metros e de 15, 36 e 39 metros. No meio, as duas contas, que dão 39. À direita, um plano com A em (1, 1), B em (4, 5) e o dobro de B em (8, 10)',
          catetos([26, 144], [10, 24], 3.5, ['10', '24', '26']),
          catetos([126, 144], [15, 36], 3.5, ['15', '36', '39'], 'amareloClaro'),
          txt(44, 186, 'fase 1', { t: 16, c: 'cinza' }),
          txt(152, 186, 'fase 2', { t: 16, c: 'cinza' }),
          quadro(232, 24, 190, ['recalcular', '15^{2} + 36^{2} = 39^{2}'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(232, 104, 190, ['usar a razão', '26 × 3 ÷ 2 = 39'], {
            t: 17,
            fundo: 'amareloClaro',
          }),
          (() => {
            const g = plano(478, 22, 13.5, [0, 0], [9, 10], { grade: false, rotulos: 99 })
            return (
              g.svg +
              g.linha(
                [
                  [1, 1],
                  [8, 10],
                ],
                { b: 'coral', e: 2.6, tracejado: true },
              ) +
              g.linha(
                [
                  [1, 1],
                  [4, 5],
                ],
                { e: 4 },
              ) +
              g.ponto(1, 1, 'A (1, 1)', 'noite', 9, 4) +
              g.ponto(4, 5, 'B (4, 5)', 'azul', 9, 8) +
              g.ponto(8, 10, '(8, 10)', 'coral', -9, 2) +
              txt(538, 186, 'distância: de 5 para √{130}', { t: 16, c: 'coral' })
            )
          })(),
        ),
        depois: [
          '**Debinha** recalculou: 225 + 1 296 = 1 521 = 39^{2}. **Dedé** usou a razão: 26 × {{3|2}} = 39. Se as duas coordenadas de B ficam k vezes maiores, a distância também fica, mas só com **A na origem**. Com A em (1, 1) e B em (4, 5), a distância é 5. Dobre só B, e ela vira √{130}, e não 10.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a caixa de som no meio',
      quem: B,
      diz: 'Quero a caixa de som à mesma distância das três tendas.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada. Ao lado, as tendas A, B e C num plano, com o ponto médio de B e C',
        [
          'O ponto médio de B e C é (4, 3).',
          'Ele está a 5 de A, de B e de C.',
          'A caixa de som vai nele.',
          'Em todo triângulo, o meio de um lado serve.',
        ],
        4,
        (() => {
          const g = plano(486, 24, 14, [0, 0], [8, 6], { grade: false, rotulos: 99 })
          const m = g.em(4, 3)
          return (
            g.area(
              [
                [0, 0],
                [8, 0],
                [0, 6],
              ],
              { b: 'noite', op: 1 },
            ) +
            traco([g.em(0, 0), m], { e: 2, b: 'coral', tracejado: true }) +
            circ(...m, 6, { c: 'coral', b: 'papel', e: 1.5 }) +
            circ(...g.em(0, 0), 5, { c: 'noite' }) +
            circ(...g.em(8, 0), 5, { c: 'noite' }) +
            circ(...g.em(0, 6), 5, { c: 'noite' }) +
            txt(m[0] + 9, m[1] - 7, '(4, 3)', { t: 16, a: 'start', c: 'coral' }) +
            txt(484, 128, 'A (0, 0)', { t: 15 }) +
            txt(600, 128, 'B (8, 0)', { t: 15 }) +
            txt(496, 24, 'C (0, 6)', { t: 15, a: 'start' })
          )
        })(),
      ),
      p: [
        'O ponto médio é a média das coordenadas. Com C em (2, 6), ele vai para (5, 3). O quadrado da distância até A é 25 + 9 = 34, e até B, 9 + 9 = 18. A linha 2 só valeu porque o ângulo em A era **reto**.',
        'Com A na origem, B em (b, 0) e C em (0, c), o quadrado da distância é (b^{2} + c^{2}) ÷ 4 para os três. Vale em todo triângulo **retângulo**, no meio da hipotenusa.',
      ],
    },
    lembre: 'As diferenças das coordenadas são os **catetos**; a distância é a hipotenusa.',
    vez: [
      {
        p: 'Qual é a distância entre os pontos (2, 1) e (10, 16)?',
        r: 'Δx = 8 e Δy = 15. Então d^{2} = 64 + 225 = 289 = 17^{2}, e a distância é **17**.',
      },
      {
        p: 'O ponto (k, 0) está à distância 10 do ponto (1, 6). Quais são os dois valores de k?',
        linhas: 2,
        r: '(k − 1)^{2} + 6^{2} = 100, e (k − 1)^{2} = 64. Então k − 1 = 8 ou k − 1 = −8: **k = 9** ou **k = −7**.',
      },
      {
        p: 'A está na origem, e B é o ponto (x, y). Prove que, se as duas coordenadas de B são multiplicadas por k, com k positivo, a distância de A até B também é.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Antes, d^{2} = x^{2} + y^{2}. Depois, o quadrado da distância é (kx)^{2} + (ky)^{2} = k^{2} × (x^{2} + y^{2}) = (kd)^{2}. Como k é positivo, a distância nova é **kd**.',
      },
    ],
    jogo: ['basico', 'No meio de dois pontos'],
  },
  {
    titulo: 'Construções, vistas, planificações e volume',
    assunto: 'Volume',
    ideia:
      'O volume do prisma é a área da base vezes a altura. O da **pirâmide** com a mesma base e a mesma altura é **um terço** disso.',
    partes: [
      {
        t: 'Três pirâmides num prisma',
        antes: [
          'A vela de Debinha é uma pirâmide de base 6 por 4 cm e altura 9 cm. Ela encheu a forma de água e despejou num prisma de mesma base e altura: três vezes, e encheu. **São sempre três?**',
        ],
        fig: desenho(
          640,
          186,
          'Três pirâmides iguais enchem um prisma com a mesma base e a mesma altura. Ao lado, uma pirâmide reta e uma torta, com fatias iguais na mesma altura',
          pira(8, 146, [48, 44, 108]),
          txt(94, 100, '+', { t: 24 }),
          pira(102, 146, [48, 44, 108]),
          txt(188, 100, '+', { t: 24 }),
          pira(196, 146, [48, 44, 108]),
          txt(286, 100, '=', { t: 24 }),
          bloco3d(304, 146, 48, 108, 44),
          txt(142, 180, 'cada pirâmide: 72 cm^{3}', { t: 17 }),
          txt(346, 180, 'prisma: 216 cm^{3}', { t: 17 }),
          traco(
            [
              [440, 92],
              [632, 92],
            ],
            { e: 1.8, b: 'coral', tracejado: true },
          ),
          pira(440, 146, [48, 44, 108], { fatias: [0.4] }),
          pira(552, 146, [48, 44, 108], { fatias: [0.4], desvio: -34 }),
          txt(536, 180, 'fatias iguais', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Sim, com qualquer base: o volume da pirâmide é **{{área da base × altura|3}}**. Aqui, 24 × 9 ÷ 3 = 72 cm^{3}. Um caso que mostra o motivo: um cubo se corta em três pirâmides iguais. E se a ponta for torta? Fatias na mesma altura têm a mesma área, e os volumes são iguais. É o **princípio de Cavalieri**.',
        ],
      },
      {
        t: 'Uma vela mais fina: recalcular ou usar a proporção',
        antes: [
          'A outra vela tem base de 6 por 2 cm e a mesma altura, 9 cm. **Quanto de parafina ela gasta?**',
        ],
        fig: desenho(
          640,
          176,
          'A pirâmide de base 6 por 4 e altura 9, com 72 centímetros cúbicos, e a de base 6 por 2 e a mesma altura, com 36. Ao lado, as duas contas',
          pira(20, 138, [78, 56, 112], { nomes: ['6', '4', '9'] }),
          txt(172, 76, '72 cm^{3}', { t: 19 }),
          pira(228, 138, [78, 28, 112], { nomes: ['6', '2', '9'], c: 'amareloClaro' }),
          txt(356, 76, '36 cm^{3}', { t: 19 }),
          quadro(424, 14, 206, ['recalcular', '6 × 2 × 9 ÷ 3 = 36'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(424, 94, 206, ['metade da base', '72 ÷ 2 = 36'], {
            t: 17,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          '**Dedé** recalculou: 12 × 9 ÷ 3 = 36 cm^{3}. **Debinha** partiu da outra vela: a base caiu pela metade e a altura não mudou, então o volume cai pela metade. Com a **altura fixa**, a base k vezes maior dá um volume k vezes maior. Se a altura também muda, a conta de Dedé continua valendo, e a dela não.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o pote com o dobro da largura',
      quem: D,
      diz: 'Meu plano: dobrar a largura do pote e levar o dobro de pipoca.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'A caixa de base 10 por 8 cm e altura 12 cm leva 960 cm^{3}.',
          'Com a largura dobrada, 20 por 8 cm, ela leva 1 920 cm^{3}.',
          '1 920 é o dobro de 960.',
          'Logo, todo pote com o dobro da largura leva o dobro.',
        ],
        4,
      ),
      p: [
        'Num copo redondo, dobrar a largura dobra o raio. A área da base passa de πr^{2} para π(2r)^{2} = 4πr^{2}: ele leva **o quádruplo**. A linha 2 dobrou a largura e deixou, sem dizer, a profundidade igual.',
        'O volume dobra quando a **área da base** dobra e a altura não muda. Na caixa, isso acontece se só a largura dobra.',
      ],
    },
    lembre: 'Prisma e cilindro: área da base × altura. Pirâmide: **um terço** disso.',
    vez: [
      {
        p: 'Uma pirâmide tem base de área 45 cm^{2} e altura 8 cm. Qual é o volume dela?',
        r: '45 × 8 ÷ 3 = 360 ÷ 3 = **120 cm^{3}**.',
      },
      {
        p: 'Um cilindro tem raio 3 cm e altura 10 cm. Qual é o volume? E se só o raio dobrar? Deixe π na resposta.',
        linhas: 2,
        r: 'A base tem área 9π, e o volume é 9π × 10 = **90π cm^{3}**. Com raio 6, a base tem área 36π, e o volume é **360π cm^{3}**, o quádruplo.',
      },
      {
        p: 'O raio de um cilindro fica k vezes maior, e a altura é dividida por k. Prove que o volume fica k vezes maior.',
        linhas: 3,
        onde: 'Prova:',
        r: 'O volume era πr^{2} × h. O novo é π(kr)^{2} × (h ÷ k) = πk^{2}r^{2}h ÷ k = **k × πr^{2}h**. O raio entra duas vezes na conta, e a altura, uma: sobra um fator k.',
      },
    ],
    jogo: ['basico', 'A pilha de cartas que entortou'],
  },
  {
    titulo: 'Relacionar ângulos e medidas',
    assunto: 'Seno',
    ideia:
      'Num triângulo retângulo, o **seno** de um ângulo agudo é o cateto oposto dividido pela hipotenusa. Ele mede o ângulo, e não o tamanho da figura.',
    partes: [
      {
        t: 'A inclinação das rampas',
        antes: [
          'Na pista de skate, a rampa menor tem 13 dm de madeira e 5 dm de altura. A maior tem 26 dm de madeira e 10 dm de altura. **Qual é a mais íngreme?**',
        ],
        fig: desenho(
          640,
          176,
          'Duas rampas com o mesmo ângulo teta: uma com madeira 13 e altura 5, outra com madeira 26 e altura 10. As duas têm seno cinco treze avos',
          ...(
            [
              [16, 5, 13, 'azulClaro'],
              [192, 10, 26, 'amareloClaro'],
            ] as const
          ).map(([x, h, m, c]) => {
            const [p, q, r]: Ponto[] = [
              [x, 126],
              [x + h * 24, 126],
              [x + h * 24, 126 - h * 10],
            ]
            return (
              poli([p!, q!, r!], { c, b: 'noite', e: 2.4 }) +
              angulo(q!, p!, r!, '', { reto: true, r: 17 }) +
              angulo(p!, q!, r!, '', { r: 40 }) +
              txt(x + 57, 121, 'θ', { t: 17, c: 'coral' }) +
              txt(q![0] + 8, 126 - h * 5 + 6, h, { t: 18, a: 'start' }) +
              lado(p!, r!, String(m), -14, { t: 18 })
            )
          }),
          txt(76, 164, 'sen θ = 5/13', { t: 18 }),
          txt(312, 164, 'sen θ = 10/26 = 5/13', { t: 18 }),
          quadro(478, 44, 152, ['mesmo ângulo,', 'mesmo seno'], { t: 18, fundo: 'verdeClaro' }),
        ),
        depois: [
          'O **cateto oposto** fica de frente para θ: aqui, é a altura. Os senos são {{5|13}} e {{10|26}} = {{5|13}}: as rampas são **igualmente íngremes**. Com o mesmo θ, os triângulos são semelhantes: a altura e a madeira crescem k vezes, e a divisão não muda. O seno só cresce se o ângulo agudo cresce.',
        ],
      },
      {
        t: 'Traçar a altura ou usar a fórmula',
        antes: [
          'Debinha vai pintar um triângulo com lados de 12 e 10 cm e 30° entre eles. **Qual é a área?**',
        ],
        fig: desenho(
          640,
          184,
          'À esquerda, o triângulo equilátero de lado 2 cortado ao meio, com 30 graus e o lado 1. No meio, o triângulo de lados 12 e 10 com 30 graus entre eles e altura 5. À direita, as contas da área, 30',
          (() => {
            const [e, d, t, m]: Ponto[] = [
              [24, 142],
              [144, 142],
              [84, 38],
              [84, 142],
            ]
            return (
              poli([e!, d!, t!], { c: 'papel', b: 'noite', e: 2.2 }) +
              poli([e!, m!, t!], { c: 'azulClaro', b: 'noite', e: 2.2 }) +
              angulo(m!, e!, t!, '', { reto: true, r: 17 }) +
              angulo(t!, e!, m!, '', { r: 26 }) +
              txt(67, 108, '30°', { t: 15 }) +
              lado(e!, t!, '2', -13, { t: 17 }) +
              txt(54, 161, '1', { t: 17 }) +
              txt(84, 182, 'sen 30° = 1/2', { t: 17 })
            )
          })(),
          (() => {
            const u = 17
            const v: Ponto = [200, 142]
            const b: Ponto = [v[0] + 12 * u, v[1]]
            const t: Ponto = [v[0] + 10 * u * Math.cos(Math.PI / 6), v[1] - 5 * u]
            const pe: Ponto = [t[0], v[1]]
            return (
              poli([v, b, t], { c: 'amareloClaro', b: 'noite', e: 2.4 }) +
              traco([t, pe], { b: 'azul', e: 2.4, tracejado: true }) +
              angulo(pe, v, t, '', { reto: true, r: 17, c: 'azul' }) +
              angulo(v, b, t, '30°', { r: 34 }) +
              lado(v, t, '10', -14, { t: 18 }) +
              txt(v[0] + 6 * u, 163, '12', { t: 18 }) +
              txt(t[0] - 8, 108, '5', { t: 18, c: 'azul', a: 'end' })
            )
          })(),
          quadro(432, 12, 198, ['altura: 10 × 1/2 = 5', 'área: 12 × 5 ÷ 2 = 30'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(432, 98, 198, ['com letras:', 'a × b × sen θ ÷ 2'], {
            t: 17,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'A metade do triângulo equilátero mostra que sen 30° = {{1|2}}. **Debinha** traçou a altura, 10 × {{1|2}} = 5, e a área é 12 × 5 ÷ 2 = 30 cm^{2}. **Dedé** escreveu com letras: a altura é b × sen θ, e a área, **{{a × b × sen θ|2}}**. Vale para quaisquer lados a e b com um ângulo agudo θ **entre eles**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o seno pelo maior lado',
      quem: B,
      diz: 'Minha regra serve para o suporte do painel solar e para tudo.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada. Ao lado, o triângulo equilátero de lado 2',
        [
          'No 3, 4 e 5, o ângulo oposto ao 3 tem seno 3/5.',
          'Isso é o lado oposto dividido pelo maior lado.',
          'A regra vale nesse triângulo.',
          'Logo, ela vale em todo triângulo.',
        ],
        4,
        (() => {
          const [e, d, t]: Ponto[] = [
            [490, 118],
            [610, 118],
            [550, 14],
          ]
          return (
            poli([e!, d!, t!], { c: 'azulClaro', b: 'noite', e: 2.4 }) +
            angulo(e!, d!, t!, '60°', { r: 24, t: 16 }) +
            lado(e!, t!, '2', -13) +
            lado(t!, d!, '2', -13) +
            txt(550, 136, '2', { t: 17 })
          )
        })(),
        440,
      ),
      p: [
        'No equilátero de lado 2, a regra daria 2 ÷ 2 = 1 para 60°. Mas a altura dele é √{3}, porque 2^{2} − 1^{2} = 3, e sen 60° = √{3} ÷ 2, perto de 0,87. A linha 2 usou, sem dizer, um **ângulo reto**.',
        'Só com ângulo reto o maior lado é a hipotenusa. O certo: em todo triângulo **retângulo**, o seno de um ângulo agudo é o cateto oposto dividido pela hipotenusa.',
      ],
    },
    lembre: 'Seno: **cateto oposto ÷ hipotenusa**. Sem ângulo reto, trace a altura.',
    vez: [
      {
        p: 'Os catetos de um triângulo retângulo medem 12 e 35. Qual é o seno do ângulo oposto ao cateto 12?',
        r: 'A hipotenusa vem de 144 + 1 225 = 1 369 = 37^{2}: ela mede 37. O seno é **{{12|37}}**.',
      },
      {
        p: 'Um terreno triangular tem lados de 14 m e 9 m, com 30° entre eles. Qual é a área?',
        linhas: 2,
        r: 'A altura sobre o lado de 14 m é 9 × {{1|2}} = 4,5 m. A área é 14 × 4,5 ÷ 2 = **31,5 m^{2}**.',
      },
      {
        p: 'Prove que o seno de um ângulo agudo de um triângulo retângulo é sempre menor que 1.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Sejam a o cateto oposto, b o outro cateto e c a hipotenusa. Por Pitágoras, a^{2} = c^{2} − b^{2}, que é menor que c^{2}. Então a é menor que c, e {{a|c}} é **menor que 1**.',
      },
    ],
    jogo: ['basico', '8, 17 e um seno'],
  },
  {
    titulo: 'Dependência, condicionamento e equiprobabilidade',
    assunto: 'Probabilidade',
    ideia:
      'Contar casos só funciona quando todos têm a **mesma chance**. E, para multiplicar chances, é preciso saber se um resultado muda o outro.',
    partes: [
      {
        t: 'Dois chutes no simulado',
        antes: [
          'Dedé chutou duas questões de cinco alternativas. A aposta dele: ou acerta alguma, ou nenhuma, então é meio a meio. **Dois resultados possíveis são duas chances iguais?**',
        ],
        fig: desenho(
          640,
          184,
          'Tabela de cinco letras por cinco letras. As nove casas com pelo menos um acerto estão pintadas, e as outras dezesseis, não',
          chutes(66, 38, 28),
          quadro(262, 34, 200, ['nenhum acerto', '4 × 4 = 16 casas'], { t: 17 }),
          quadro(262, 114, 200, ['pelo menos um', '25 − 16 = 9 casas'], {
            t: 17,
            fundo: 'verdeClaro',
          }),
          txt(552, 66, '16/25 = 64%', { t: 19 }),
          txt(552, 146, '9/25 = 36%', { t: 19, c: 'verde' }),
        ),
        depois: [
          'Não. As 25 casas têm a mesma chance, e só 9 têm **pelo menos um** acerto: {{9|25}}, ou 36%. Cada casa ou tem acerto, ou não tem. Por isso, a chance de pelo menos um é 1 menos a chance de nenhum. Com n chutes, é 1 − ({{4|5}})^{n}, se eles são **independentes**: um não muda a chance do outro.',
        ],
      },
      {
        t: 'A tabela ou a árvore do primeiro dado',
        antes: [
          'No RPG de Dedé, o ataque soma dois dados de 4 faces. **Qual é a chance de a soma dar 5?**',
        ],
        fig: desenho(
          640,
          196,
          'À esquerda, a tabela das somas de dois dados de quatro faces, com quatro casas de soma 5. À direita, a árvore: cada valor do primeiro dado pede um só valor do segundo',
          tabela(
            10,
            20,
            [40, 40, 40, 40, 40],
            [
              ['+', 1, 2, 3, 4],
              [1, 2, 3, 4, 5],
              [2, 3, 4, 5, 6],
              [3, 4, 5, 6, 7],
              [4, 5, 6, 7, 8],
            ],
            {
              h: 30,
              t: 17,
              marca: (l, c) => (l && c ? (l + c === 5 ? 'verdeClaro' : null) : 'azulClaro'),
            },
          ),
          txt(110, 192, '4 casas em 16', { t: 17, c: 'verde' }),
          txt(362, 14, '1º dado', { t: 16, c: 'cinza' }),
          txt(462, 14, '2º dado', { t: 16, c: 'cinza' }),
          arvore(
            262,
            42,
            [
              '',
              [1, 2, 3, 4].map((n) => [String(n), [[String(5 - n), [], 'verdeClaro']]] as never),
            ],
            100,
            37,
            17,
          ),
          ...[0, 1, 2, 3].map((i) =>
            txt(498, 48 + i * 37, '1/4 × 1/4 = 1/16', { t: 17, a: 'start' }),
          ),
          txt(450, 192, '4 ramos de 1/16: 4/16 = 1/4', { t: 17, c: 'verde' }),
        ),
        depois: [
          '**Dedé** contou casas: {{4|16}} = {{1|4}}. **Debinha** abriu um ramo para cada valor do primeiro dado. A tabela exige casas com a **mesma chance**. A árvore serve também quando o segundo sorteio depende do primeiro: **P(A e B) = P(A) × P(B|A)**. P(B|A) é a chance de B, sabendo que A aconteceu.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o quarto da viagem',
      quem: D,
      diz: 'A chance de eu e Debinha cairmos juntos no quarto A é 1/9. Sempre.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a terceira marcada como errada. Ao lado, o quarto A com uma vaga só, já ocupada',
        [
          'Cada um sorteia entre três quartos.',
          'A chance de cada um cair no A é 1/3.',
          'As chances se multiplicam.',
          'Os dois no A: 1/3 × 1/3 = 1/9. Vale sempre.',
        ],
        3,
        ['A', 'B', 'C']
          .map(
            (s, i) =>
              ret(442 + i * 66, 30, 58, 62, { c: 'papel', b: 'noite', e: 2, r: 6 }) +
              txt(471 + i * 66, 22, s, { t: 17 }) +
              (i ? '' : boneco(471, 40, 48, 'azulClaro')),
          )
          .join('') + txt(537, 118, 'A com uma vaga só: lotado', { t: 15, c: 'coral' }),
        410,
      ),
      p: [
        'Se o quarto A tem **só uma vaga**, quem sorteia depois não cai mais nele, e a chance dos dois juntos é 0. A linha 3 usou, sem dizer, que o primeiro sorteio não muda o segundo.',
        'O certo é multiplicar {{1|3}} pela chance do segundo **depois do primeiro sorteio**. Com vagas de sobra, ela continua {{1|3}}, e só aí a conta dá {{1|9}}.',
      ],
    },
    lembre: 'Antes de multiplicar chances: o primeiro resultado **muda** o segundo?',
    vez: [
      {
        p: 'Chutei 3 questões de verdadeiro ou falso. Qual é a chance de acertar pelo menos uma?',
        r: 'A chance de nenhum acerto é {{1|2}} × {{1|2}} × {{1|2}} = {{1|8}}. Então, pelo menos um: 1 − {{1|8}} = **{{7|8}}**.',
      },
      {
        p: 'Uma urna tem 4 bolas azuis e 3 vermelhas. Tiro duas, sem devolver a primeira. Qual é a chance de as duas serem azuis?',
        linhas: 2,
        r: 'A primeira é azul com chance {{4|7}}. Depois dela, sobram 3 azuis em 6 bolas: {{3|6}}. Ao todo, {{4|7}} × {{3|6}} = {{12|42}} = **{{2|7}}**.',
      },
      {
        p: 'Em cada tentativa, a chance de sucesso é p. São n tentativas independentes. Prove que a chance de pelo menos um sucesso é 1 − (1 − p)^{n}.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Falhar uma vez tem chance 1 − p. Como as tentativas são independentes, falhar nas n tem chance (1 − p)^{n}. Ou há algum sucesso, ou não há nenhum: a chance é **1 − (1 − p)^{n}**.',
      },
    ],
    jogo: ['basico', 'Saiu par, e passou de 3?'],
  },
  {
    titulo: 'Argumentos com quantificadores e conectivos',
    assunto: 'Lógica',
    ideia:
      'Uma frase com **para todo** cai com um único contraexemplo. E “se p, então q” não garante a volta, “se q, então p”.',
    partes: [
      {
        t: 'O regulamento da feira de ciências',
        antes: [
          'O regulamento diz: todo projeto que usa eletricidade precisa de um professor orientador. O de Debinha usa uma placa solar. **Dá para concluir algo sem ler o resto?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, o grupo dos projetos que usam eletricidade, com a placa solar entre eles, e todos com orientador. À direita, os primos 2, 3, 5, 7 e 11: só o 2 não é ímpar',
          ret(10, 34, 290, 138, { c: 'azulClaro', b: 'azul', e: 2.4, r: 40 }),
          txt(155, 20, 'grupo G: usam eletricidade', { t: 17, c: 'azul' }),
          ...['placa solar', 'robô seguidor', 'semáforo'].map(
            (s, i) =>
              ret(34, 48 + i * 38, 242, 32, {
                c: i ? 'papel' : 'amareloClaro',
                b: 'noite',
                e: 1.8,
                r: 7,
              }) +
              txt(46, 70 + i * 38, s, { t: 16, a: 'start' }) +
              txt(246, 70 + i * 38, 'orientador', { t: 15, c: 'verde', a: 'end' }) +
              certo(262, 64 + i * 38, 8),
          ),
          txt(486, 20, 'todo número primo é ímpar?', { t: 17 }),
          ...[2, 3, 5, 7, 11].map(
            (n, i) =>
              cartao(341 + i * 61, 42, n, { c: i ? 'papel' : 'coralClaro' }) +
              (i ? certo(364 + i * 61, 118, 12) : errado(364, 118, 12)),
          ),
          txt(486, 160, '2 é primo e é par: derruba', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Sim: a regra vale para **todos** os do grupo G, e o projeto dela é um deles. Em símbolos, ∀x em G, P(x): para todo x de G, vale P(x). Para derrubar uma frase assim, basta **um** x do grupo sem a propriedade. O 2 derruba “todo primo é ímpar”. Com uma condição, ela vale: todo primo **maior que 2** é ímpar, porque os pares maiores que 2 se dividem por 2.',
        ],
      },
      {
        t: 'A porta aberta: contraexemplo ou tabela-verdade',
        antes: [
          'No jogo de Dedé, a regra é: se o personagem pega a chave, a porta abre. Um jogador viu a porta aberta. **Então ele pegou a chave?**',
        ],
        fig: desenho(
          640,
          186,
          'Tabela-verdade de se p, então q: só é falsa com p verdadeira e q falsa. Ao lado, a volta, que falha, e a contrapositiva, que vale',
          tabela(
            10,
            12,
            [134, 128, 122],
            [
              ['p: pega a chave', 'q: a porta abre', 'se p, então q'],
              ['V', 'V', 'V'],
              ['V', 'F', 'F'],
              ['F', 'V', 'V'],
              ['F', 'F', 'V'],
            ],
            {
              h: 32,
              t: 16,
              marca: (l, c) =>
                l === 3 ? 'amareloClaro' : l === 2 && c === 2 ? 'coralClaro' : null,
            },
          ),
          quadro(418, 12, 212, ['a volta', 'se q, então p'], { t: 17, fundo: 'coralClaro' }),
          errado(616, 26, 10),
          quadro(418, 112, 212, ['a contrapositiva', 'se não q, então não p'], {
            t: 17,
            fundo: 'verdeClaro',
          }),
          certo(616, 126, 10),
        ),
        depois: [
          '**Debinha** achou um caso no código: quando o tempo acaba, a porta abre sozinha. A **volta falha**. **Dedé** fez a tabela, que vale para toda regra assim: “se p, então q” só é falsa com p verdadeira e q falsa. Ela diz o mesmo que a **contrapositiva**: se a porta não abriu, ele não pegou a chave.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o livro da biblioteca',
      quem: B,
      diz: 'Dedé, sem a carteirinha, seu livro não sai hoje.',
      fig: desenho(
        640,
        alturaDaSolucao(3, 16) + 48,
        'A regra: o livro sai com a carteirinha ou com a assinatura de um professor. Embaixo, a solução de Debinha em três linhas, com a segunda marcada como errada',
        quadro(
          10,
          2,
          620,
          ['A regra: o livro sai com a carteirinha ou com a assinatura de um professor.'],
          { t: 16, fundo: 'amareloClaro', h: 34 },
        ),
        solucao(
          10,
          46,
          620,
          [
            'Dedé não tem a carteirinha.',
            'Para o livro sair, é preciso a carteirinha.',
            'Logo, o livro de Dedé não sai.',
          ],
          { t: 16, errada: 2 },
        ),
      ),
      p: [
        'Se a professora de física assina o pedido, o livro sai. A linha 2 trocou o **ou** por uma condição só. A frase “A ou B” só é falsa quando **as duas** são falsas.',
        'Por isso, a negação de “A ou B” é “não A **e** não B”. A linha 2 certa: o livro só não sai se faltam as duas coisas, a carteirinha e a assinatura.',
      ],
    },
    lembre: '**Para todo** cai com um contraexemplo. **Ou** só cai com as duas falsas.',
    vez: [
      {
        p: 'Escreva a negação da frase “todos os alunos entregaram o trabalho”.',
        r: '**Pelo menos um aluno não entregou o trabalho.** Dizer que ninguém entregou é mais do que negar: um só já derruba a frase.',
      },
      {
        p: 'A regra é: se o alarme toca, a porta trava. A porta está travada: o alarme tocou? E se ela está destravada?',
        linhas: 2,
        r: 'Travada: **não dá para saber**, porque ela pode travar por outro motivo. Destravada: **o alarme não tocou**, pela contrapositiva.',
      },
      {
        p: 'O número n é inteiro. Prove pela contrapositiva: se n^{2} é ímpar, então n é ímpar.',
        linhas: 3,
        onde: 'Prova:',
        r: 'A contrapositiva é: se n é par, então n^{2} é par. Se n = 2k, então n^{2} = 4k^{2} = 2 × (2k^{2}), que é **par**. A contrapositiva vale, e a frase também.',
      },
    ],
    jogo: ['basico', 'Um cartão triangular na mão'],
  },
]
