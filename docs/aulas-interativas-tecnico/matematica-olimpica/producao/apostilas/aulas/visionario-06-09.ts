import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  chave,
  circ,
  desenho,
  linhas,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, type Ponto, plano, quadro, solucao } from '../pecas-avancadas'

const D = 'dede-visionario' as const
const B = 'debinha-visionario' as const

/** A solução em linhas do engano, na largura da caixa. */
const passos = (alt: string, ls: string[], errada: number) =>
  desenho(640, alturaDaSolucao(ls.length, 16) + 6, alt, solucao(10, 2, 620, ls, { t: 16, errada }))
/** Contas uma embaixo da outra, com um traço antes da última. */
const somadas = (x: number, y: number, w: number, ls: string[], t = 19) =>
  linhas(x, y, ls.slice(0, -1), { t }) +
  traco(
    [
      [x - w / 2, y + (ls.length - 2) * t * 1.25 + 10],
      [x + w / 2, y + (ls.length - 2) * t * 1.25 + 10],
    ],
    { e: 2.2 },
  ) +
  txt(x, y + (ls.length - 1) * t * 1.25 + 8, ls.at(-1)!, { t, c: 'azul' })

/** Dois preços que mudam com a distância: escalas diferentes em cada eixo. */
const precos = (x: number, y: number, w: number, h: number) => {
  const em = (a: number, b: number): Ponto => [x + (a / 6) * w, y + h - (b / 24) * h]
  const regra = (f: (n: number) => number, c: Cor) => traco([em(0, f(0)), em(6, f(6))], { b: c })
  const [px, py] = em(4, 17)
  return (
    [0, 1, 2, 3, 4, 5, 6]
      .map(
        (k) =>
          traco([em(k, 0), [em(k, 0)[0], y + h + 5]], { e: 2 }) +
          txt(em(k, 0)[0], y + h + 21, k, { t: 14, c: 'cinza' }),
      )
      .join('') +
    [0, 5, 10, 15, 20]
      .map(
        (v) =>
          traco([em(0, v), [x - 5, em(0, v)[1]]], { e: 2 }) +
          (v ? txt(x - 10, em(0, v)[1] + 5, v, { t: 14, c: 'cinza', a: 'end' }) : ''),
      )
      .join('') +
    seta(x, y + h, x + w + 16, y + h, { b: 'noite', e: 2.2 }) +
    seta(x, y + h, x, y - 12, { b: 'noite', e: 2.2 }) +
    traco([em(4, 0), [px, py], em(0, 17)], { e: 1.8, b: 'cinza', tracejado: true }) +
    regra((n) => 3 * n + 5, 'azul') +
    regra((n) => 2 * n + 9, 'coral') +
    circ(px, py, 6, { c: 'noite' }) +
    txt(px - 10, py - 12, '(4, 17)', { t: 16, a: 'end' }) +
    txt(em(6, 23)[0] + 8, em(6, 23)[1] + 4, 'A', { t: 18, c: 'azul', a: 'start' }) +
    txt(em(6, 21)[0] + 8, em(6, 21)[1] + 12, 'B', { t: 18, c: 'coral', a: 'start' }) +
    txt(x + 8, y - 2, 'reais', { t: 14, c: 'cinza', a: 'start' }) +
    txt(x + w + 24, y + h + 21, 'km', { t: 14, c: 'cinza', a: 'middle' })
  )
}

/** Uma igualdade em caixas: cada pedaço com o nome em cima e o valor em baixo. */
const caixas: [
  largura: number,
  sinal: string,
  nome: string,
  em: string,
  valor: string,
  cor: Cor,
][] = [
  [152, '', 'P(x)', 'x^{3} − 2x + 4', '27 − 6 + 4', 'papel'],
  [92, '=', 'divisor', 'x − 3', '0', 'coralClaro'],
  [150, '×', 'quociente', 'x^{2} + 3x + 7', 'Q(3)', 'azulClaro'],
  [76, '+', 'resto', '25', '25', 'verdeClaro'],
]
const igualdade = (x: number, y: number, qual: 3 | 4, nomes: boolean) => {
  let p = x
  return caixas
    .map((c) => {
      p += c[1] ? 38 : 0
      const s =
        (c[1] ? txt(p - 19, y + 27, c[1], { t: 22 }) : '') +
        ret(p, y, c[0], 40, { c: c[5], b: 'noite', e: 2, r: 8 }) +
        txt(p + c[0] / 2, y + 27, c[qual], { t: 20 }) +
        (nomes ? txt(p + c[0] / 2, y - 9, c[2], { t: 15, c: 'cinza' }) : '')
      p += c[0]
      return s
    })
    .join('')
}

/** A conta encaixada: os coeficientes, o que vem de "vezes 3" e as somas. */
const encaixada = (x: number, y: number) => {
  const p = 90
  const cel = (i: number, l: number, s: string, c: Cor) =>
    ret(x + i * p, y + l * 82, 46, 34, { c, b: 'noite', e: 2, r: 7 }) +
    txt(x + i * p + 23, y + l * 82 + 24, s, { t: 19 })
  return (
    ['2', '−3', '4', '−1'].map((s, i) => cel(i, 0, s, 'papel')).join('') +
    ['6', '9', '39']
      .map((s, i) => txt(x + (i + 1) * p + 24, y + 64, `+${s}`, { t: 18, c: 'coral' }))
      .join('') +
    ['2', '3', '13', '38']
      .map((s, i) => cel(i, 1, s, i === 3 ? 'verdeClaro' : 'azulClaro'))
      .join('') +
    [0, 1, 2]
      .map(
        (i) =>
          seta(x + i * p + 48, y + 86, x + (i + 1) * p + 2, y + 62, { b: 'coral', e: 2.2 }) +
          txt(x + i * p + 56, y + 64, '×3', { t: 15, c: 'coral' }),
      )
      .join('')
  )
}

/** A escada com os jeitos de chegar a cada degrau. */
const escada = (x: number, base: number) => {
  const [w, h] = [50, 25]
  const topo = (i: number): Ponto => [x + (i - 0.5) * w, base - i * h]
  return (
    [1, 2, 3, 4, 5]
      .map(
        (i) =>
          ret(x + (i - 1) * w, base - i * h, w, i * h, {
            c: i === 5 ? 'amareloClaro' : 'azulClaro',
            b: 'noite',
            e: 2,
          }) +
          txt(topo(i)[0], base + 20, `${i}º`, { t: 16, c: 'cinza' }) +
          txt(topo(i)[0], base - 7, [1, 2, 3, 5, '?'][i - 1]!, { t: 20 }),
      )
      .join('') +
    seta(topo(4)[0], topo(4)[1] - 4, topo(5)[0] - 10, topo(5)[1] - 4, { curva: 11, b: 'azul' }) +
    seta(topo(3)[0], topo(3)[1] - 4, topo(5)[0] + 10, topo(5)[1] - 4, { curva: 34, b: 'coral' })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Equações, restrições e soluções que precisam voltar ao início',
    assunto: 'Equações',
    ideia:
      'Resolver a equação dá **candidatos**. Só é solução o candidato que volta ao enunciado e cumpre o que ele pede: ser inteiro, não ser negativo, conferir na conta original.',
    partes: [
      {
        t: 'Os cristais dos dois baús',
        antes: [
          'No jogo de Dedé, dois baús guardam 15 cristais, e o dourado tem 3 a mais que o prateado. **Quantos cristais há em cada um?**',
        ],
        fig: desenho(
          640,
          166,
          'Barras dos dois baús: o dourado é igual ao prateado mais 3. Ao lado, o sistema com os números e com as letras, somado linha com linha',
          txt(10, 28, 'dourado: x', { t: 16, a: 'start' }),
          barra(
            10,
            36,
            38,
            [
              [156, 'y', 'azulClaro'],
              [78, '3', 'amareloClaro'],
            ],
            { t: 20 },
          ),
          txt(10, 104, 'prateado: y', { t: 16, a: 'start' }),
          barra(10, 112, 38, [[156, 'y', 'azulClaro']], { t: 20 }),
          txt(362, 22, 'nesta fase', { t: 16, c: 'cinza' }),
          somadas(362, 52, 130, ['x + y = 15', 'x − y = 3', '2x = 18']),
          txt(362, 150, 'x = 9 e y = 6', { t: 19 }),
          txt(550, 22, 'em qualquer fase', { t: 16, c: 'cinza' }),
          somadas(550, 52, 130, ['x + y = S', 'x − y = D', '2x = S + D']),
          txt(550, 150, 'S soma, D diferença', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Somando as equações, o y cancela: 2x = 18, x = 9 e y = 6. Em letras, x = {{S + D|2}} e y = {{S − D|2}}, e não existe outro par. Mas cristal não se parte: com soma 15 e diferença 4, x daria 9,5. Para x e y saírem inteiros, **S + D precisa ser par**.',
        ],
      },
      {
        t: 'A raiz que não volta',
        antes: [
          'Dedé resolveu √{x + 6} = x elevando os dois lados ao quadrado: x + 6 = x^{2}. Isso é o mesmo que (x − 3) × (x + 2) = 0, e saem dois candidatos: 3 e −2. **Os dois servem?**',
        ],
        fig: (() => {
          const g = plano(16, 26, 24, [-6, -3], [5, 4], { grade: false, rotulos: 99 })
          return desenho(
            640,
            200,
            'As curvas y igual a raiz de x mais 6 e y igual a x se cruzam só em x igual a 3. Em x igual a menos 2, uma vale 2 e a outra vale menos 2. Ao lado, a tabela com o teste dos dois candidatos',
            g.svg,
            g.curva((v) => Math.sqrt(v + 6), -6, 5),
            g.linha(
              [
                [-3, -3],
                [4, 4],
              ],
              { b: 'coral' },
            ),
            traco([g.em(-2, 2), g.em(-2, -2)], { e: 2, b: 'cinza', tracejado: true }),
            traco([g.em(3, 3), g.em(3, 0)], { e: 2, b: 'cinza', tracejado: true }),
            circ(...g.em(-2, 2), 5.5, { c: 'papel', b: 'azul', e: 2.6 }),
            circ(...g.em(-2, -2), 5.5, { c: 'papel', b: 'coral', e: 2.6 }),
            g.ponto(3, 3, '(3, 3)', 'verde', -8, -10),
            txt(g.em(-2, 0)[0] - 17, g.em(0, 0)[1] + 17, '−2', { t: 15, c: 'cinza' }),
            txt(g.em(3, 0)[0], g.em(0, 0)[1] + 17, '3', { t: 15, c: 'cinza' }),
            txt(g.em(-2, 2)[0] - 8, g.em(-2, 2)[1] - 10, '(−2, 2)', { t: 15, a: 'end' }),
            txt(g.em(-2, -2)[0] - 10, g.em(-2, -2)[1] + 5, '(−2, −2)', { t: 15, a: 'end' }),
            txt(...g.em(5.2, 3.1), 'y = √{x + 6}', { t: 16, c: 'azul', a: 'start' }),
            txt(...g.em(4.2, 4.1), 'y = x', { t: 16, c: 'coral', a: 'start' }),
            tabela(
              388,
              52,
              [46, 98, 108],
              [
                ['x', '√{x + 6}', 'é igual a x?'],
                ['3', '√{9} = 3', 'sim'],
                ['−2', '√{4} = 2', 'não'],
              ],
              {
                h: 38,
                t: 16,
                marca: (l, c) => (l && c === 2 ? (l === 1 ? 'verdeClaro' : 'coralClaro') : null),
              },
            ),
          )
        })(),
        depois: [
          'Só o **3** volta: √{9} = 3. Com −2, a raiz dá 2, e o outro lado é −2. Os dois têm o mesmo quadrado, e por isso elevar ao quadrado pode criar candidatos falsos. Debinha escreveu a restrição antes: raiz quadrada nunca é negativa, então **x ≥ 0**, e o −2 já fica de fora.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o placar que não existe',
      quem: D,
      diz: 'Com a soma S e a diferença D, descubro o placar de qualquer súmula.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'x + y = S e x − y = D.',
          'Somando, x = (S + D) ÷ 2, e y = (S − D) ÷ 2.',
          'S e D são pares. Então x e y são inteiros.',
          'Logo, para quaisquer S e D pares, existe um placar.',
        ],
        4,
      ),
      p: [
        'Com S = 4 e D = 10, a conta dá x = 7 e y = −3, e nenhuma equipe faz −3 pontos. As linhas 1 a 3 estão certas. A linha 4 esqueceu que y não pode ser negativo.',
        'Como y = {{S − D|2}}, isso pede **D ≤ S**. Com S e D pares e D ≤ S, o placar existe.',
      ],
    },
    lembre: 'Escreva a restrição **antes**. Depois, confira cada candidato na equação original.',
    vez: [
      {
        p: 'Dois números somam 34, e a diferença entre eles é 8. Quais são os números?',
        r: 'O maior é {{34 + 8|2}} = **21**, e o menor é {{34 − 8|2}} = **13**.',
      },
      {
        p: 'Resolva √{x + 12} = x. Que candidato aparece na conta e não serve? Por quê?',
        linhas: 3,
        r: 'x + 12 = x^{2} é o mesmo que (x − 4)(x + 3) = 0. Os candidatos são 4 e −3. O **4** serve: √{16} = 4. O −3 não serve: √{9} é 3, e não −3.',
      },
      {
        p: 'Dois baús guardam S cristais ao todo, e um tem D a mais que o outro. Prove que S e D são os dois pares ou os dois ímpares.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Se o maior tem x e o menor tem y, então S + D = (x + y) + (x − y) = 2x, que é **par**. Um par mais um ímpar daria ímpar. Logo, S e D são os dois pares ou os dois ímpares.',
      },
    ],
    jogo: ['basico', 'Soma nove, diferença três'],
  },
  {
    titulo: 'Ligar tabelas, expressões e gráficos',
    assunto: 'Funções',
    ideia:
      'Uma **função** dá uma única saída para cada entrada x. Tabela, fórmula e gráfico contam a mesma regra, e cada um deixa ver uma coisa.',
    partes: [
      {
        t: 'Dois aplicativos, um empate',
        antes: [
          'O aplicativo A cobra R$ 5 de saída e R$ 3 por quilômetro: A(x) = 3x + 5. O B cobra R$ 9 de saída e R$ 2 por quilômetro: B(x) = 2x + 9. **Em que distância os dois cobram o mesmo?**',
        ],
        fig: desenho(
          640,
          194,
          'À esquerda, a tabela dos preços de A e B de 0 a 5 quilômetros e a diferença entre eles. À direita, as duas retas, que se cruzam em 4 quilômetros e 17 reais',
          tabela(
            10,
            4,
            [52, 52, 52, 64],
            [
              ['km', 'A', 'B', 'B − A'],
              ...Array.from({ length: 6 }, (_, x) => [
                x,
                3 * x + 5,
                2 * x + 9,
                String(4 - x).replace('-', '−'),
              ]),
            ],
            { h: 26, t: 16, marca: (l) => (l === 5 ? 'amareloClaro' : null) },
          ),
          precos(290, 18, 296, 150),
        ),
        depois: [
          'B − A começa em 4 e cai 1 por quilômetro, porque A sobe 3 e B sobe 2. Zera em **x = 4**, e os dois cobram R$ 17. Em letras, ax + b = cx + d dá x = {{d − b|a − c}}, com a ≠ c. Cobrar menos na saída só garante o menor preço **antes do empate**: com 10 km, A cobra 35, e B, 29.',
        ],
      },
      {
        t: 'Onde a tabela termina',
        antes: [
          'O canal de Dedé tem 120 inscritos e ganha 5 por dia. O de um colega tem 150 e ganha 2 por dia. Na tabela do dia 0 ao dia 7, eles não empatam. **Então nunca vão empatar?**',
        ],
        fig: desenho(
          640,
          196,
          'Barras com quantos inscritos faltam para o empate em cada dia: 30, 27, 24, 21, 18, 15, 12 e 9 na tabela, depois 6, 3 e zero no dia 10. Ao lado, a equação resolvida',
          txt(10, 8, 'quanto falta para o empate', { t: 16, a: 'start', c: 'cinza' }),
          ...Array.from({ length: 11 }, (_, d) => {
            const falta = 30 - 3 * d
            const [x, h] = [12 + d * 36, falta * 3.4]
            return (
              (falta
                ? ret(x, 142 - h, 28, h, {
                    c: d < 8 ? 'azulClaro' : 'papel',
                    b: d < 8 ? 'noite' : 'cinza',
                    e: 2,
                    tracejado: d > 7,
                  })
                : circ(x + 14, 142, 6, { c: 'coral' })) +
              txt(x + 14, 136 - h - (falta ? 0 : 4), falta, {
                t: 16,
                c: falta ? 'noite' : 'coral',
              }) +
              txt(x + 14, 160, d, { t: 15, c: 'cinza' })
            )
          }),
          traco([
            [6, 142],
            [406, 142],
          ]),
          chave(12, 292, 166, 'dias da tabela', { t: 15 }),
          chave(300, 400, 166, 'depois dela', { t: 15, c: 'coral' }),
          quadro(
            438,
            34,
            196,
            ['120 + 5x = 150 + 2x', '5x − 2x = 150 − 120', '3x = 30', 'x = 10'],
            {
              t: 17,
            },
          ),
        ),
        depois: [
          'A diferença começa em 30 e cai 3 por dia: no dia 7 ainda faltam 9. O empate existe, no **dia 10**, fora da tabela. Ela mostra os valores e a tendência, mas só até onde foi feita. A equação alcança qualquer x, com duas condições: taxas diferentes e um x que faça sentido, inteiro e não negativo.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a poupança que sempre ganha',
      quem: B,
      diz: 'Comecei bem na frente de Dedé: aposto que fico na frente sempre.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada',
        [
          'Depois de x semanas, Dedé tem 3x + 2 reais, e eu, x + 12.',
          'Na semana 0 e na semana 3, eu tenho mais que ele.',
          'O gráfico da diferença é uma reta: não troca de sinal entre 0 e 3.',
          'Logo, eu tenho mais que ele em qualquer semana.',
        ],
        4,
      ),
      p: [
        'A linha 3 está certa, mas só fala das semanas de 0 a 3. A linha 4 levou a conclusão para **fora desse intervalo**. Na semana 6, Dedé tem R$ 20, e Debinha, R$ 18.',
        'A diferença é (x + 12) − (3x + 2) = 10 − 2x. Ela é positiva só enquanto x < 5.',
      ],
    },
    lembre: 'O que foi provado num intervalo vale **nesse intervalo**. Fora dele, confira de novo.',
    vez: [
      {
        p: 'O plano A cobra R$ 30 mais R$ 2 por gigabyte extra. O B cobra R$ 18 mais R$ 5 por gigabyte extra. Com quantos gigabytes extras eles empatam? Em que valor?',
        onde: 'Gigabytes e valor:',
        r: '30 + 2x = 18 + 5x dá 12 = 3x, e x = 4. Empatam com **4** gigabytes extras, em 30 + 2 × 4 = **R$ 38**.',
      },
      {
        p: 'A tabela segue uma regra do tipo y = ax + b. Escreva a regra e ache o y de x = 50.',
        fig: desenho(
          600,
          66,
          'Tabela: para x igual a 0, 1, 2 e 3, y vale 7, 11, 15 e 19',
          tabela(
            170,
            2,
            [52, 52, 52, 52, 52],
            [
              ['x', 0, 1, 2, 3],
              ['y', 7, 11, 15, 19],
            ],
            { h: 30, t: 17 },
          ),
        ),
        onde: 'Regra e valor:',
        r: 'Com x = 0, y é 7. A cada passo de x, y sobe 4. A regra é **y = 4x + 7**. Com x = 50, y = 200 + 7 = **207**.',
      },
      {
        p: 'Dois canais ganham os mesmos k inscritos por dia. Um começou com b inscritos e o outro com d, e b ≠ d. Prove que eles nunca empatam.',
        linhas: 3,
        onde: 'Prova:',
        r: 'No dia x, os canais têm kx + b e kx + d inscritos. A diferença é (kx + b) − (kx + d) = **b − d**. Ela não depende de x e não é zero. Logo, eles não empatam em dia nenhum.',
      },
    ],
    jogo: ['intermediario', 'Quando f e g concordam'],
  },
  {
    titulo: 'Estrutura algébrica para economizar contas',
    assunto: 'Polinômios',
    ideia:
      'O resto da divisão de um polinômio P(x) por x − a é **P(a)**. Em vez de fazer a divisão, basta trocar x por a.',
    partes: [
      {
        t: 'A divisão que vira substituição',
        antes: [
          'Debinha dividiu P(x) = x^{3} − 2x + 4 por x − 3 e achou resto 25. Depois, trocou x por 3 em P(x): 27 − 6 + 4 = 25, de novo. **Coincidência, ou vale sempre?**',
        ],
        fig: desenho(
          640,
          180,
          'A divisão escrita como igualdade: x ao cubo menos 2x mais 4 é igual a x menos 3, vezes o quociente, mais 25. Trocando x por 3, o divisor vira zero e sobra o resto 25',
          igualdade(28, 28, 3, true),
          seta(320, 78, 320, 114, { b: 'azul' }),
          txt(334, 101, 'troque x por 3', { t: 17, c: 'azul', a: 'start' }),
          igualdade(28, 124, 4, false),
        ),
        depois: [
          'Toda divisão por x − a se escreve P(x) = (x − a) × Q(x) + r. O r é um número, porque o divisor tem grau 1. Com x = a, o produto zera e sobra **P(a) = r**, para qualquer polinômio e qualquer número a. O resto por x − 1, por exemplo, sai de cabeça: P(1) = 1 − 2 + 4 = 3.',
        ],
      },
      {
        t: 'Parcela por parcela ou encaixado',
        antes: [
          'Agora é o resto de P(x) = 2x^{3} − 3x^{2} + 4x − 1 na divisão por x − 3. Ele é P(3). **Como fazer essa conta com menos esforço?**',
        ],
        fig: desenho(
          640,
          190,
          'À esquerda, cada parcela calculada e somada: 54, menos 27, 12 e menos 1 dão 38. À direita, a conta encaixada, que passa por 2, 3 e 13 e chega a 38',
          ...(
            [
              ['2 × 27', '54'],
              ['−3 × 9', '−27'],
              ['4 × 3', '12'],
              ['−1', '−1'],
            ] as const
          ).map(
            ([a, b], i) =>
              txt(110, 52 + i * 26, a, { t: 18, a: 'end' }) +
              txt(130, 52 + i * 26, '=', { t: 18 }) +
              txt(190, 52 + i * 26, b, { t: 18, a: 'end' }),
          ),
          txt(114, 18, 'Dedé', { t: 16, c: 'cinza' }),
          traco([
            [30, 140],
            [196, 140],
          ]),
          txt(190, 164, '38', { t: 20, a: 'end', c: 'azul' }),
          txt(110, 164, 'soma', { t: 18, a: 'end', c: 'azul' }),
          txt(454, 18, 'Debinha', { t: 16, c: 'cinza' }),
          encaixada(312, 30),
          txt(300, 53, 'coeficientes', { t: 15, c: 'cinza', a: 'end' }),
          txt(300, 135, 'somas', { t: 15, c: 'cinza', a: 'end' }),
          chave(312, 538, 151, 'quociente', { t: 16 }),
          txt(605, 185, 'resto', { t: 16, c: 'verde' }),
        ),
        depois: [
          '**Dedé** calcula cada parcela e soma. **Debinha** usa a forma encaixada, ((2x − 3)x + 4)x − 1, de dentro para fora: 2 × 3 − 3 = 3; 3 × 3 + 4 = 13; 13 × 3 − 1 = **38**. O jeito dela só multiplica por 3 e soma, serve para qualquer grau e ainda dá o quociente: 2x^{2} + 3x + 13.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a curva que zera em dois pontos',
      quem: D,
      diz: 'Zera em 2 e em 3, então já sei a fórmula da curva.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'P(2) = 0, então P(x) = (x − 2) × Q(x).',
          'P(3) = 0, e 3 − 2 não é zero. Então Q(3) = 0.',
          'Por isso, Q(x) = (x − 3) × R(x).',
          'Logo, P(x) = (x − 2) × (x − 3).',
        ],
        4,
      ),
      p: [
        'O polinômio x(x − 2)(x − 3) também zera em 2 e em 3, e tem grau 3. A linha 4 trocou R(x) por 1 sem avisar.',
        'O certo é P(x) = (x − 2)(x − 3) × **R(x)**, para algum polinômio R. Ele só é 1 quando P tem grau 2 e o coeficiente de x^{2} é 1.',
      ],
    },
    lembre: 'O resto da divisão por x − a é **P(a)**. Se P(a) = 0, então x − a é um fator de P.',
    vez: [
      {
        p: 'Qual é o resto da divisão de x^{3} + 5x − 6 por x − 2?',
        r: 'Troque x por 2: 8 + 10 − 6 = **12**.',
      },
      {
        p: 'O resto da divisão de x^{2} + kx + 3 por x − 4 é 7. Quanto vale k?',
        linhas: 2,
        r: 'O resto é o valor em x = 4: 16 + 4k + 3 = 7. Então 4k = −12, e **k = −3**.',
      },
      {
        p: 'Prove que x − 1 divide x^{n} − 1 sem deixar resto, para todo n inteiro positivo.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Chame P(x) = x^{n} − 1. O resto da divisão por x − 1 é P(1) = 1^{n} − 1. Como 1^{n} é 1 para todo n, o resto é 1 − 1 = **0**, e a divisão é exata.',
      },
    ],
    jogo: ['basico', 'O k que zera P(2)'],
  },
  {
    titulo: 'Sequências definidas pelo próximo passo',
    assunto: 'Recorrências',
    ideia:
      'Numa **recorrência**, cada termo sai dos anteriores. A regra sozinha não basta: é preciso dizer também com que valores a sequência começa.',
    partes: [
      {
        t: 'Os jeitos de subir a escada',
        antes: [
          'Dedé sobe 1 ou 2 degraus por passada. Contando à mão, ele achou 1, 2, 3 e 5 jeitos de chegar aos degraus 1, 2, 3 e 4. **Quantos jeitos há para chegar ao 5º?**',
        ],
        fig: desenho(
          640,
          176,
          'Uma escada de cinco degraus com os jeitos de chegar a cada um: 1, 2, 3 e 5. Ao 5º degrau se chega do 4º, com uma passada de 1, ou do 3º, com uma passada de 2',
          escada(20, 154),
          quadro(322, 10, 300, ['última passada de 1 degrau', 'antes, no 4º: 5 jeitos'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(322, 82, 300, ['última passada de 2 degraus', 'antes, no 3º: 3 jeitos'], {
            t: 17,
            fundo: 'coralClaro',
          }),
          txt(472, 170, '5 + 3 = 8 jeitos', { t: 20 }),
        ),
        depois: [
          'Olhe a **última passada**: ela veio do 4º degrau ou do 3º, e nunca dos dois. São 5 + 3 = **8**. Se a_{n} conta os jeitos de chegar ao degrau n, então a_{n} = a_{n−1} + a_{n−2}, para n ≥ 3. Cada termo usa os dois anteriores. Por isso, a regra só anda depois de dois valores: a_{1} = 1 e a_{2} = 2.',
        ],
      },
      {
        t: 'O peso de cada começo',
        antes: [
          'Numa fábrica de robôs do jogo, cada rodada tem os robôs da última mais o dobro dos da penúltima. **Se a 1ª rodada tiver um robô a mais, quanto muda a 5ª?**',
        ],
        fig: desenho(
          640,
          176,
          'Tabela da sequência com começo 1 e 1, com começo 2 e 1, a mudança em cada termo e os termos escritos com letras',
          tabela(
            14,
            4,
            [132, 60, 60, 112, 122, 122],
            [
              ['', 'a_{1}', 'a_{2}', 'a_{3}', 'a_{4}', 'a_{5}'],
              ['começo 1 e 1', 1, 1, 3, 5, 11],
              ['começo 2 e 1', 2, 1, 5, 7, 17],
              ['mudança', '+1', '0', '+2', '+2', '+6'],
              [
                'com letras',
                'a_{1}',
                'a_{2}',
                'a_{2} + 2a_{1}',
                '3a_{2} + 2a_{1}',
                '5a_{2} + 6a_{1}',
              ],
            ],
            {
              h: 34,
              t: 17,
              marca: (l, c) => (l === 3 ? 'amareloClaro' : l && !c ? 'fundo' : null),
            },
          ),
        ),
        depois: [
          '**Debinha** gerou a sequência duas vezes: a 5ª rodada foi de 11 para 17. **Dedé** usou letras e achou a_{5} = 5a_{2} + 6a_{1}. O 6 é o **peso** de a_{1}: um robô a mais na 1ª rodada vira 6 a mais na 5ª, seja qual for a_{2}. A tabela é refeita a cada começo; as letras valem para todos.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: um par a cada três',
      quem: B,
      diz: 'Se cada termo é a soma dos dois anteriores, um a cada três é par.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a terceira marcada como errada',
        [
          'A regra é a_{n+2} = a_{n+1} + a_{n}.',
          'Ímpar mais ímpar é par, e ímpar mais par é ímpar.',
          'A sequência segue ímpar, ímpar, par, e o bloco se repete.',
          'Logo, em toda sequência dessa regra, um termo a cada três é par.',
        ],
        3,
      ),
      p: [
        'Comece por 2 e 4: 2, 4, 6, 10, 16… Todos são pares. A linha 3 supôs, sem dizer, que a sequência começa com dois ímpares.',
        'Se os dois primeiros **não são ambos pares**, cada bloco de três tem um par só. Se são ambos pares, par mais par dá par, e a sequência fica par para sempre.',
      ],
    },
    lembre: 'Recorrência é **regra e começo**. Mudou o começo, os outros termos podem mudar.',
    vez: [
      {
        p: 'Uma sequência começa com a_{1} = 3 e a_{2} = 4. Depois, cada termo é a soma dos dois anteriores. Quanto vale a_{6}?',
        r: 'Os termos são 3, 4, 7, 11, 18 e 29. Então a_{6} = **29**.',
      },
      {
        p: 'Um robô sobe 1 ou 3 degraus por passada. Há 1 jeito de chegar ao 1º degrau, 1 ao 2º e 2 ao 3º. Quantos jeitos há para chegar ao 5º?',
        linhas: 2,
        r: 'A última passada veio de 1 ou de 3 degraus antes. Para o 4º: 2 + 1 = 3 jeitos. Para o 5º: 3 (do 4º) + 1 (do 2º) = **4** jeitos.',
      },
      {
        p: 'Na regra a_{n} = a_{n−1} + a_{n−2}, somei 1 aos dois primeiros termos. Prove que a_{5} aumenta 5, seja qual for o começo.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Com letras: a_{3} = a_{2} + a_{1}, a_{4} = 2a_{2} + a_{1} e a_{5} = 3a_{2} + 2a_{1}. Somar 1 a a_{1} e a a_{2} soma 3 + 2 = **5** a a_{5}. O começo não aparece nessa mudança.',
      },
    ],
    jogo: ['intermediario', 'Cada termo soma os dois anteriores'],
  },
]
