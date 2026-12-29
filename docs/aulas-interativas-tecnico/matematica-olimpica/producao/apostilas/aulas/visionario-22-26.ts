import type { AulaDoAluno } from '../modelo'
import { barra, type Cor, circ, desenho, etiqueta, poli, ret, seta, traco, txt } from '../pecas'
import { alturaDaSolucao, type Ponto, quadro, retaReal, solucao } from '../pecas-avancadas'

/** Fórmula que não quebra no meio da linha. */
const j = (s: string) => s.replaceAll(' ', '\u00a0')

const DEDE = 'dede-visionario' as const
const DEBINHA = 'debinha-visionario' as const

/** `n` créditos em pares de pé, com o que sobra pintado de coral. */
const pares = (x: number, y: number, n: number) =>
  Array.from({ length: n }, (_, i) =>
    circ(x + Math.floor(i / 2) * 21, y + (i % 2) * 21, 8.5, {
      c: i === n - 1 && n % 2 ? 'coral' : 'azulClaro',
      b: 'noite',
      e: 1.8,
    }),
  ).join('')

/** Casas numeradas em fila, de `de` até `ate`, com a cor de cada uma. */
const casas = (
  x: number,
  y: number,
  l: number,
  de: number,
  ate: number,
  cor: (n: number) => Cor | null,
  t = 17,
) =>
  Array.from(
    { length: ate - de + 1 },
    (_, i) =>
      ret(x + i * l, y, l, l, { c: cor(de + i) ?? 'papel', b: 'noite', e: 1.8, r: 4 }) +
      txt(x + (i + 0.5) * l, y + l / 2 + t * 0.36, de + i, { t }),
  ).join('')

/** A solução com o nome de cada linha à esquerda. */
const comNomes = (x: number, y: number, w: number, t: number, ls: [string, string][]) =>
  ls
    .map(([nome], i) =>
      etiqueta(x + 52, y + i * (t * 1.75 + 5) + t * 0.875, nome, { t: t - 1, w: 104 }),
    )
    .join('') +
  solucao(
    x + 114,
    y,
    w - 114,
    ls.map(([, s]) => s),
    { t },
  )

/** Três eixos no papel: x para a direita, y para a frente, z para cima. */
const noEspaco =
  (ox: number, oy: number) =>
  ([a, b, c]: [number, number, number]): Ponto => [ox + a * 11 - b * 4.5, oy + b * 3.5 - c * 8.5]

/** Pirâmide de base retangular, com a mesma fuga do `bloco3d`. `ponta` é o lugar do topo na base (0 a 1). */
const piramideDe = (
  x: number,
  y: number,
  w: number,
  f: number,
  h: number,
  ponta: Ponto = [0.5, 0.5],
) => {
  const [u, v] = [f * 0.72, -f * 0.5]
  const pe: Ponto = [x + ponta[0] * w + ponta[1] * u, y + ponta[1] * v]
  const topo: Ponto = [pe[0], pe[1] - h]
  const [a, b, c, d]: Ponto[] = [
    [x, y],
    [x + w, y],
    [x + w + u, y + v],
    [x + u, y + v],
  ] as Ponto[]
  const atras = { b: 'cinza' as Cor, e: 1.8, tracejado: true }
  return {
    pe,
    topo,
    cantos: [a, b, c, d] as Ponto[],
    svg:
      poli([a!, b!, topo], { c: 'azulClaro', b: 'noite', e: 2.4 }) +
      poli([b!, c!, topo], { c: '#aac4f5', b: 'noite', e: 2.4 }) +
      traco([a!, d!, c!], atras) +
      traco([d!, topo], atras),
  }
}
/** Bloco com a mesma fuga, em três cores (frente, lado e tampa). */
const blocoDe = (
  x: number,
  y: number,
  w: number,
  f: number,
  h: number,
  [frente, lado, tampa]: [Cor, Cor, Cor],
) => {
  const [u, v] = [f * 0.72, -f * 0.5]
  const o = { b: 'noite' as Cor, e: 2.4 }
  return (
    ret(x, y - h, w, h, { c: frente, ...o }) +
    poli(
      [
        [x + w, y],
        [x + w + u, y + v],
        [x + w + u, y - h + v],
        [x + w, y - h],
      ],
      { c: lado, ...o },
    ) +
    poli(
      [
        [x, y - h],
        [x + w, y - h],
        [x + w + u, y - h + v],
        [x + u, y - h + v],
      ],
      { c: tampa, ...o },
    )
  )
}

const E = noEspaco(86, 160)
const furo = E([16, 8, 16])
const mais = (p: Ponto, a: number, b: number): Ponto => [
  p[0] + a * 15.5 - b * 4.5,
  p[1] - a * 3.5 + b * 12,
]
const daAreia = piramideDe(270, 134, 105, 84, 63)
const comAresta = piramideDe(10, 128, 110, 88, 66)
const embalagem1 = piramideDe(70, 152, 6 * 21, 5 * 17, 5 * 21)
const embalagem2 = piramideDe(394, 152, 6 * 21, 3 * 17, 5 * 21)
const segundos = retaReal(86, 74, 510, 0, 9)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'O que uma transformação não consegue mudar',
    assunto: 'Invariantes',
    ideia:
      '**Invariante** é o que nenhuma jogada permitida muda. Se ele vale uma coisa no começo e outra no alvo, nenhuma sequência de jogadas chega lá.',
    partes: [
      {
        t: 'O saldo que nunca zera',
        antes: [
          'Debinha tem 15 créditos no app de bicicletas. Cada viagem curta gasta 2, e cada recarga dá 2. O saldo já foi 15, 13, 11 e voltou a 13. **Dá para chegar a zero?**',
        ],
        fig: desenho(
          640,
          184,
          'Os saldos 15, 13 e 11 em pares de créditos, sempre com um de sobra. Embaixo, os números de 0 a 15, com os ímpares pintados e o zero marcado como alvo',
          pares(26, 20, 15),
          txt(100, 74, '15 = 2 × 7 + 1', { t: 18 }),
          seta(198, 30, 236, 30),
          txt(217, 20, '−2', { t: 16, c: 'azul' }),
          pares(262, 20, 13),
          txt(325, 74, '13 = 2 × 6 + 1', { t: 18 }),
          seta(414, 30, 452, 30),
          txt(433, 20, '−2', { t: 16, c: 'azul' }),
          pares(480, 20, 11),
          txt(532, 74, '11 = 2 × 5 + 1', { t: 18 }),
          casas(24, 100, 37, 0, 15, (n) => (n === 0 ? 'coralClaro' : n % 2 ? 'azulClaro' : null)),
          txt(42, 162, 'alvo', { t: 17, c: 'coral' }),
          txt(338, 162, 'com saltos de 2, só as casas azuis aparecem', { t: 17, c: 'azul' }),
        ),
        depois: [
          'Escreva n = 2q + r: q pares e a sobra r. Uma jogada leva 2q + r para 2(q ± 1) + r. **Só o q muda.** O saldo começa com sobra 1, e zero tem sobra 0: não dá. Com jogadas de ± k, o que não muda é a sobra na divisão por k.',
        ],
      },
      {
        t: 'Tentar ou olhar o total',
        antes: [
          'No trabalho de química, há 9 pessoas no grupo A e 14 no B. Cada troca leva uma pessoa de B para A. Dedé quer 12 em cada. **Algum número de trocas resolve?**',
        ],
        fig: desenho(
          640,
          184,
          'Barras com os dois grupos depois de cada troca, todas com 23 pessoas, e a barra do alvo, com 24, um pouco mais comprida',
          ...(
            [
              ['começo', 9, 14],
              ['troca 1', 10, 13],
              ['troca 2', 11, 12],
              ['troca 3', 12, 11],
              ['alvo', 12, 12],
            ] as const
          ).map(([nome, a, b], i) => {
            const y = 6 + i * 36
            const alvo = i === 4
            return (
              txt(84, y + 20, nome, { t: 17, a: 'end', c: alvo ? 'coral' : 'noite' }) +
              barra(
                96,
                y,
                28,
                [
                  [a * 18, `A: ${a}`, alvo ? 'coralClaro' : 'azulClaro'],
                  [b * 18, `B: ${b}`, alvo ? 'coralClaro' : 'amareloClaro'],
                ],
                { t: 16 },
              ) +
              txt(544, y + 20, `total ${a + b}`, { t: 17, a: 'start', c: alvo ? 'coral' : 'noite' })
            )
          }),
        ),
        depois: [
          `**Dedé** tentou: quando A chegou a 12, B já tinha 11. **Debinha** olhou a soma: A ganha 1, B perde 1, e ${j('A + B')} não muda. É 23 para sempre, e o alvo pede 24. Isso vale para qualquer número de trocas, mesmo com gente voltando de A para B.`,
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a arte que muda de formato',
      quem: DEDE,
      diz: 'A área não muda, então repito esse passo quantas vezes eu quiser.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'A arte começa com 7 de largura e 36 de altura: 252 pixels.',
            'Um passo dobra a largura e corta a altura ao meio.',
            '2L × (A ÷ 2) = L × A: a área continua 252.',
            'Logo, dá para repetir o passo para sempre.',
          ],
          { t: 16, errada: 4, nova: 'Enquanto a altura for par, há passo, e a área continua 252.' },
        ),
      ),
      p: [
        'Acompanhe: 7 × 36, 14 × 18, 28 × 9. A metade de 9 não é um número inteiro de pixels, e o passo para ali. A conta da linha 3 está certa, mas usou, sem dizer, que a altura é par.',
        'O invariante diz o que não muda. Ele não promete que exista **mais uma jogada**.',
      ],
    },
    lembre: 'Prove o que não muda em **uma jogada qualquer** e compare começo e alvo.',
    vez: [
      {
        p: 'Um placar começa em 22. Cada jogada soma 4 ou tira 4. Ele pode chegar a 60? Por quê?',
        linhas: 2,
        r: '**Não.** 22 = 4 × 5 + 2, e 60 = 4 × 15 + 0. A sobra na divisão por 4 não muda: começa em 2, e o alvo tem 0.',
      },
      {
        p: 'Dois potes têm 17 e 26 balas. A cada vez, uma bala passa de um pote para o outro. Dá para os dois ficarem com quantidades iguais? Justifique.',
        linhas: 2,
        r: '**Não.** O total é sempre 17 + 26 = 43. Quantidades iguais dariam um total par, e 43 é ímpar.',
      },
      {
        p: 'Um placar começa no inteiro a. Cada jogada soma 5 ou tira 5. Prove: se o placar chega a b, então b − a é múltiplo de 5.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Escreva a = 5q + r, com r a sobra. Uma jogada leva 5q + r para 5(q ± 1) + r: a sobra não muda. Então b = 5p + r, com p inteiro, e b − a = 5p − 5q = **5(p − q)**, múltiplo de 5.',
      },
    ],
    jogo: ['basico', 'Par vira ímpar tirando duas?'],
  },
  {
    titulo: 'Escrever para que outra pessoa possa conferir',
    assunto: 'Argumentação',
    ideia:
      'Uma boa prova dá nome às coisas, faz a conta para **um caso qualquer** e termina na conclusão pedida. Quem lê confere cada linha, sem adivinhar nada.',
    partes: [
      {
        t: 'A planilha que a banca confere',
        antes: [
          'Na viagem, o caixa do transporte tem 5 mil reais, e o da hospedagem, 16 mil. Cada transferência passa mil da hospedagem para o transporte. Debinha quer 11 mil em cada. Dedé testou cinco vezes e escreveu “não dá”. **O que falta?**',
        ],
        fig: desenho(
          640,
          196,
          'Barra do começo, com 5 e 16, menor que a barra do alvo, com 11 e 11. Embaixo, a prova em quatro linhas, cada uma com o seu nome',
          barra(
            20,
            22,
            28,
            [
              [5 * 12.5, 't: 5', 'azulClaro'],
              [16 * 12.5, 'h: 16', 'amareloClaro'],
            ],
            { t: 16 },
          ),
          txt(151, 14, 'começo: total 21', { t: 16 }),
          barra(
            346,
            22,
            28,
            [
              [11 * 12.5, 't: 11', 'azulClaro'],
              [11 * 12.5, 'h: 11', 'amareloClaro'],
            ],
            { t: 16 },
          ),
          txt(483, 14, 'alvo: total 22', { t: 16 }),
          comNomes(10, 62, 620, 16, [
            ['nomes', 'Sejam t e h os caixas, em mil reais, e S = t + h.'],
            ['o que fica', '(t + 1) + (h − 1) = t + h: a transferência não muda S.'],
            ['compare', 'No começo, S = 5 + 16 = 21. No alvo, S = 11 + 11 = 22.'],
            ['conclua', 'Logo, nenhuma sequência de transferências chega ao alvo.'],
          ]),
        ),
        depois: [
          'As letras valem para uma transferência qualquer. Só testar engana: “h é maior que t” valeu nas cinco transferências e caiu na sexta, com t = 11 e h = 10.',
        ],
      },
      {
        t: 'O elevador de três em três',
        antes: [
          'Com defeito, o elevador só sobe 3 andares ou desce 3. Debinha está no 2º e quer ir ao 9º. Ela listou aonde chega: 2, 5, 8, 11, 8… **Essa lista prova que não dá?**',
        ],
        fig: desenho(
          640,
          206,
          'Os andares de 1 a 14, com 2, 5, 8, 11 e 14 pintados e ligados por saltos de três, e o 9 marcado. Embaixo, as quatro linhas de Dedé',
          ...[2, 5, 8, 11].map((n) =>
            seta(26 + (n - 0.5) * 42 + 4, 34, 26 + (n + 2.5) * 42 - 4, 34, { curva: 13, e: 2.6 }),
          ),
          casas(26, 38, 42, 1, 14, (n) =>
            n === 9 ? 'coralClaro' : n % 3 === 2 ? 'azulClaro' : null,
          ),
          solucao(
            26,
            92,
            588,
            [
              'Andar n = 3q + r, em que r é a sobra na divisão por 3.',
              'Uma viagem qualquer: n ± 3 = 3(q ± 1) + r.',
              'A sobra começa em 2 (2 = 3 × 0 + 2) e não muda.',
              '9 = 3 × 3 + 0 tem sobra 0. Logo, nenhuma sequência chega lá.',
            ],
            { t: 14.5 },
          ),
        ),
        depois: [
          'Não: a lista não acaba. “Ainda não cheguei” não é “não chego”. **Dedé** escreveu o que não muda, e as linhas dele cobrem todas as viagens. A lista de **Debinha** ajuda antes: sugere olhar a sobra por 3.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: dois ímpares quaisquer',
      quem: DEBINHA,
      diz: 'Soma de dois ímpares sempre dá múltiplo de 4. A prova está pronta.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a primeira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Sejam os ímpares 2k + 1 e 2k + 3.',
            'A soma é 4k + 4.',
            '4k + 4 = 4(k + 1).',
            'Logo, a soma de dois ímpares é sempre múltiplo de 4.',
          ],
          { t: 16, errada: 1, nova: 'Sejam os ímpares 2k + 1 e 2m + 1, com k e m inteiros.' },
        ),
      ),
      p: [
        'Um caso derruba: 1 + 5 = 6. A linha 1 escolheu, sem dizer, dois ímpares **seguidos**.',
        'Com letras diferentes, a soma é 2k + 2m + 2 = 2(k + m + 1): sempre **par**. Ela só é múltiplo de 4 quando k + m + 1 é par, como em 1 + 3 (k = 0 e m = 1).',
      ],
    },
    lembre: 'Letras iguais dizem números iguais. Para dois números **quaisquer**, use duas letras.',
    vez: [
      {
        p: 'Para provar que a soma de dois pares quaisquer é par, alguém começou assim: “Sejam os pares 2k e 2k”. O que está errado? Corrija a linha.',
        linhas: 2,
        r: 'Com a mesma letra, os dois pares são **iguais**, como 6 e 6. Para dois pares quaisquer, escreva **2k e 2m**, com k e m inteiros. A soma é 2(k + m).',
      },
      {
        p: 'Um robô está na casa 4 e só anda 6 casas para a frente ou 6 para trás. Escreva, em linhas que outra pessoa possa conferir, por que ele nunca para na casa 21.',
        linhas: 3,
        r: 'Seja n = 6q + r a casa, com r a sobra por 6. Um passo leva a n ± 6 = 6(q ± 1) + r: r não muda. No começo, r = 4. Mas 21 = 6 × 3 + 3 tem sobra 3. Logo, **nenhuma sequência de passos chega à casa 21**.',
      },
      {
        p: 'Prove: o produto de dois ímpares quaisquer é ímpar.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Sejam 2k + 1 e 2m + 1, com k e m inteiros. O produto é 4km + 2k + 2m + 1 = **2(2km + k + m) + 1**. É o dobro de um inteiro, mais 1: ímpar.',
      },
    ],
    jogo: ['avancado', 'Encontre o passo que precisa de hipótese'],
  },
  {
    titulo: 'Equações funcionais: escolhas que revelam a regra',
    assunto: 'Funções',
    ideia:
      'Uma **equação funcional** diz como a função se comporta, sem dar a fórmula. Bons valores de x e y revelam a regra, e a prova mostra para que números ela vale.',
    partes: [
      {
        t: 'A regra dos pontos do jogo',
        antes: [
          `No jogo de Dedé, os pontos de um trecho são a soma dos pontos dos pedaços: **${j('f(x + y) = f(x) + f(y)')}**. Aqui, x e y são comprimentos inteiros positivos. O trecho de 1 vale 9 pontos. **Quanto vale um trecho de comprimento n?**`,
        ],
        fig: desenho(
          640,
          184,
          'Trechos de comprimento 1, 2, 3 e n, feitos de pedaços que valem 9 pontos cada',
          ...[1, 2, 3].map((n) => {
            const y = 8 + (n - 1) * 44
            return (
              txt(126, y + 23, `trecho de ${n}`, { t: 18, a: 'end' }) +
              barra(
                142,
                y,
                34,
                Array.from({ length: n }, () => [58, '9', 'azulClaro'] as [number, string, Cor]),
              ) +
              txt(470, y + 23, n === 1 ? 'f(1) = 9' : `f(${n}) = f(${n - 1}) + f(1) = ${9 * n}`, {
                t: 18,
              })
            )
          }),
          txt(126, 163, 'trecho de n', { t: 18, a: 'end' }),
          barra(142, 140, 34, [
            [58, '9', 'amareloClaro'],
            [58, '9', 'amareloClaro'],
            [58, '…', 'amareloClaro'],
            [58, '9', 'amareloClaro'],
          ]),
          txt(470, 163, 'f(n) = n × 9', { t: 18 }),
        ),
        depois: [
          'Escolha y = 1: a regra vira f(n + 1) = f(n) + f(1). Cada passo soma f(1). Começando em f(1), são n − 1 passos até **f(n) = n × f(1)**, para todo n inteiro positivo.',
        ],
      },
      {
        t: 'Um passo de cada vez ou dobrando',
        antes: [
          'No treino, a regra da soma é a mesma, e f(1) = 11. **Como achar f(8) com poucas escolhas de x e y?**',
        ],
        fig: desenho(
          640,
          184,
          'Em cima, o caminho de Dedé, de f(1) a f(8) de um em um, com sete setas. Embaixo, o de Debinha, de f(1) a f(2), f(4) e f(8), com três setas',
          ...Array.from({ length: 8 }, (_, i) => {
            const x = 16 + i * 77
            const n = i + 1
            const caixa = (y: number, c: Cor) =>
              ret(x, y, 54, 46, { c, b: 'noite', e: 2, r: 7 }) +
              txt(x + 27, y + 18, `f(${n})`, { t: 15, c: 'cinza' }) +
              txt(x + 27, y + 38, 11 * n, { t: 19 })
            return (
              caixa(8, 'azulClaro') +
              (i ? seta(x - 21, 31, x - 4, 31, { e: 2.4 }) : '') +
              ([1, 2, 4, 8].includes(n) ? caixa(128, 'verdeClaro') : '')
            )
          }),
          ...[1, 2, 4].map((n) =>
            seta(16 + (n - 1) * 77 + 30, 124, 16 + (2 * n - 1) * 77 + 24, 124, {
              b: 'verde',
              e: 2.6,
              curva: 10 + n * 1.5,
            }),
          ),
          txt(82, 107, '1 + 1', { t: 16, c: 'verde' }),
          txt(196, 104, '2 + 2', { t: 16, c: 'verde' }),
          txt(428, 100, '4 + 4', { t: 16, c: 'verde' }),
        ),
        depois: [
          '**Dedé** faz sete escolhas e vê todos os valores: o padrão aparece. **Debinha** usa x = y e dobra: três escolhas. Para f(64) seriam 63 contra 6, porque 64 = 2^{6}. Dobrar chega direto só às potências de 2. Nos outros casos, some: f(5) = f(4) + f(1).',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: toda reta serve?',
      quem: DEBINHA,
      diz: 'O gráfico é uma reta. Então a regra da soma vale.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'f(x) = 9x cumpre a regra da soma, e o gráfico é uma reta.',
            'O gráfico de f(x) = 9x + 1 também é uma reta.',
            'Toda reta cumpre a regra da soma.',
            'Então, para 9x + 1, f(2) = f(1) + f(1) = 10 + 10 = 20.',
          ],
          { t: 16, errada: 3, nova: 'Só cumpre a regra a reta que passa pela origem: f(0) = 0.' },
        ),
      ),
      p: [
        'Direto na fórmula, f(2) = 9 × 2 + 1 = **19**, e não 20. O 1 entra uma vez em f(2), mas duas vezes em f(1) + f(1).',
        'De onde sai a condição? Ponha x = 0 e y = 0 na regra: f(0) = f(0) + f(0). Tirando f(0) dos dois lados, sobra f(0) = 0.',
      ],
    },
    lembre:
      'Escolha x e y para achar valores. Depois **prove** a regra e diga para que números vale.',
    vez: [
      {
        p: 'Vale f(x + y) = f(x) + f(y) para x e y inteiros positivos, e f(1) = 7. Quanto valem f(3) e f(40)?',
        onde: 'f(3) e f(40):',
        r: 'f(3) = 3 × 7 = **21** e f(40) = 40 × 7 = **280**.',
      },
      {
        p: 'Com a mesma regra da soma, outra função tem f(6) = 48. Quanto vale f(1)? E f(10)?',
        linhas: 2,
        r: 'f(6) = 6 × f(1) = 48, então f(1) = **8**. Daí, f(10) = 10 × 8 = **80**.',
      },
      {
        p: 'A função g cumpre g(x + y) = g(x) × g(y), para x e y inteiros positivos, e g(1) = 2. Prove que g(n) = 2^{n} para todo n inteiro positivo.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Com y = 1, g(n + 1) = g(n) × g(1) = 2 × g(n): cada passo multiplica por 2. Começando em g(1) = 2 = 2^{1}, depois de n − 1 passos o valor é 2 × 2^{n − 1} = **2^{n}**.',
      },
    ],
    jogo: ['avancado', 'Uma regra que respeita somas'],
  },
  {
    titulo: 'Retas, planos e distâncias em três dimensões',
    assunto: 'Espaço',
    ideia:
      'No espaço, um ponto tem três coordenadas: x, y e z. Para achar onde uma reta fura um plano, **troque x, y e z** pelos valores da reta: sobra uma conta só em t.',
    partes: [
      {
        t: 'O drone e o teto de segurança',
        antes: [
          'O drone de Debinha sai do chão, na origem. A cada segundo, anda 2 para leste (x), 1 para norte (y) e 2 para cima (z). O plano de segurança é x + y + z = 40. **Em que segundo t o drone chega nele?**',
        ],
        fig: desenho(
          640,
          206,
          'O caminho do drone nos eixos x, y e z, até furar o plano no ponto 16, 8, 16. Ao lado, a conta em quatro passos',
          seta(E([0, 0, 0])[0], E([0, 0, 0])[1], ...E([20, 0, 0]), { b: 'noite', e: 2 }),
          seta(E([0, 0, 0])[0], E([0, 0, 0])[1], ...E([0, 12, 0]), { b: 'noite', e: 2 }),
          seta(E([0, 0, 0])[0], E([0, 0, 0])[1], ...E([0, 0, 17]), { b: 'noite', e: 2 }),
          txt(E([20, 0, 0])[0] + 14, E([20, 0, 0])[1] + 5, 'x', { t: 17 }),
          txt(E([0, 12, 0])[0] - 10, E([0, 12, 0])[1] + 4, 'y', { t: 17 }),
          txt(E([0, 0, 17])[0] - 13, E([0, 0, 17])[1] + 10, 'z', { t: 17 }),
          traco([E([16, 0, 0]), E([16, 8, 0]), E([0, 8, 0])], {
            b: 'cinza',
            e: 1.8,
            tracejado: true,
          }),
          traco([E([16, 8, 0]), furo], { b: 'cinza', e: 1.8, tracejado: true }),
          poli([mais(furo, -3, -3), mais(furo, 3, -3), mais(furo, 3, 3), mais(furo, -3, 3)], {
            c: 'amareloClaro',
            b: '#b98900',
            e: 2.2,
            op: 0.85,
          }),
          traco([E([0, 0, 0]), furo], { b: 'azul', e: 3.4 }),
          ...Array.from({ length: 8 }, (_, t) => circ(...E([2 * t, t, 2 * t]), 3.4, { c: 'azul' })),
          circ(...furo, 6, { c: 'coral', b: 'papel', e: 1.5 }),
          txt(172, 178, '16', { t: 16, c: 'cinza' }),
          txt(256, 188, '8', { t: 16, c: 'cinza' }),
          txt(233, 138, '16', { t: 16, c: 'cinza', a: 'start' }),
          quadro(352, 6, 276, ['x = 2t,  y = t,  z = 2t'], {
            t: 18,
            h: 38,
            fundo: 'azulClaro',
          }),
          seta(490, 45, 490, 58, { b: 'noite', e: 2.4 }),
          quadro(352, 60, 276, ['2t + t + 2t = 40'], { t: 18, h: 38 }),
          seta(490, 99, 490, 112, { b: 'noite', e: 2.4 }),
          quadro(352, 114, 276, ['5t = 40, então t = 8'], { t: 18, h: 38 }),
          seta(490, 153, 490, 166, { b: 'noite', e: 2.4 }),
          quadro(352, 168, 276, ['ponto (16, 8, 16)'], { t: 18, h: 36, fundo: 'coralClaro' }),
        ),
        depois: [
          'Em **t = 8**, e não em 40: a cada segundo, a soma x + y + z cresce 5. Saindo da origem na direção (a, b, c), o t é o número do plano dividido por a + b + c, se essa soma não for zero.',
        ],
      },
      {
        t: 'Mudar o número do plano',
        antes: [
          'Agora a direção é (2, 2, 1), e o plano x + y + z = 20 muda para x + y + z = 45. **Em que segundo o drone chega ao plano novo?**',
        ],
        fig: desenho(
          640,
          150,
          'Reta com os segundos de 0 a 9 e, embaixo, a soma das coordenadas de 5 em 5, de 0 a 45. O 20 fica no segundo 4 e o 45 no segundo 9',
          segundos.svg,
          txt(18, 102, 't', { t: 18, a: 'start' }),
          txt(8, 136, 'soma', { t: 17, a: 'start', c: 'azul' }),
          ...Array.from({ length: 10 }, (_, t) =>
            t === 4 || t === 9
              ? etiqueta(segundos.em(t), 130, String(5 * t), { t: 17, fundo: 'amarelo', w: 40 })
              : txt(segundos.em(t), 136, 5 * t, { t: 17, c: 'azul' }),
          ),
          ...[4, 9].map(
            (t) =>
              circ(segundos.em(t), 74, 7, { c: 'coral', b: 'papel', e: 1.5 }) +
              txt(segundos.em(t) - (t === 9 ? 24 : 0), 50, `ponto (${2 * t}, ${2 * t}, ${t})`, {
                t: 17,
                c: 'coral',
              }),
          ),
          txt(segundos.em(4), 22, 'plano 20', { t: 17 }),
          txt(segundos.em(9) - 24, 22, 'plano 45', { t: 17 }),
        ),
        depois: [
          '**Debinha** somou 5 por segundo: 45 aparece em t = 9. **Dedé** dividiu: 45 ÷ 5 = 9. O desenho mostra cada ponto; a divisão vai direto, mas só quando a reta sai da origem. Se ela sai de outro ponto, a soma já começa no total das coordenadas dele.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o ponto é sempre inteiro?',
      quem: DEBINHA,
      diz: 'A direção tem números inteiros. Então o ponto no plano também tem.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'A direção é (2, 1, 2), e o plano é x + y + z = 42.',
            '2t + t + 2t = 42, ou seja, 5t = 42.',
            'O ponto tem de ser inteiro, então t = 8.',
            'O drone fura o plano em (16, 8, 16).',
          ],
          { t: 16, errada: 3, nova: 't = 42 ÷ 5 = 8,4, e o ponto é (16,8; 8,4; 16,8).' },
        ),
      ),
      p: [
        'Ponha o ponto na equação: 16 + 8 + 16 = 40, e não 42. Ele nem está no plano. Já 16,8 + 8,4 + 16,8 dá 42.',
        'Com esta direção, o ponto só é inteiro quando o número do plano é **múltiplo de 5**, a soma 2 + 1 + 2. Com 40 dava certo; com 42, não.',
      ],
    },
    lembre: 'Troque x, y e z pela reta, ache t e **confira o ponto** na equação do plano.',
    vez: [
      {
        p: 'Um drone sai da origem na direção (3, 1, 2). Em que t ele chega ao plano x + y + z = 54? Em que ponto?',
        onde: 't e ponto:',
        r: '3t + t + 2t = 6t = 54, então **t = 9**, no ponto **(27, 9, 18)**. Confira: 27 + 9 + 18 = 54.',
      },
      {
        p: 'Outro drone parte do ponto (4, 0, 2) e, a cada segundo, anda (1, 2, 2). Em que ponto ele encontra o plano x + y + z = 31?',
        linhas: 2,
        r: 'A soma começa em 4 + 0 + 2 = 6 e cresce 5 por segundo: 6 + 5t = 31, e t = 5. O ponto é (4 + 5, 0 + 10, 2 + 10) = **(9, 10, 12)**, e 9 + 10 + 12 = 31.',
      },
      {
        p: `Uma reta sai da origem na direção (2, 1, −3). Prove que ela nunca encontra o plano ${j('x + y + z = 10')}. Que número, no lugar do 10, poria a reta inteira no plano?`,
        linhas: 3,
        onde: 'Prova:',
        r: 'Para qualquer t, a soma é 2t + t − 3t = 0. Ela nunca vale 10, então nenhum ponto da reta está no plano. Com **0** no lugar do 10, todos os pontos da reta ficam no plano.',
      },
    ],
    jogo: ['intermediario', 'Esse ponto alcança o plano?'],
  },
  {
    titulo: 'Área e volume nos sólidos usuais',
    assunto: 'Volumes',
    ideia:
      'A pirâmide ocupa **um terço** do prisma de mesma base e mesma altura: V = A_{b} × h ÷ 3. A altura h é medida em pé, perpendicular à base de área A_{b}.',
    partes: [
      {
        t: 'Quantas pirâmides enchem o prisma',
        antes: [
          'Um prisma e uma pirâmide têm a mesma base, de 5 cm por 4 cm, e a mesma altura, 3 cm. Dedé apostou que uma é metade do outro. **Quantas pirâmides de areia enchem o prisma?**',
        ],
        fig: desenho(
          640,
          184,
          'Um prisma de 5 por 4 por 3 igual a três pirâmides de mesma base e altura. Ao lado, um cubo repartido em três pirâmides com a ponta no canto escondido e uma face visível como base de cada uma',
          blocoDe(28, 134, 105, 84, 63, ['azulClaro', '#aac4f5', 'papel']),
          txt(80, 154, '5 cm', { t: 16 }),
          txt(172, 134, '4 cm', { t: 16, a: 'start' }),
          txt(22, 108, '3', { t: 16, a: 'end' }),
          txt(100, 178, '60 cm³', { t: 19 }),
          txt(230, 104, '= 3 ×', { t: 24 }),
          daAreia.svg,
          traco([daAreia.topo, daAreia.pe], { b: 'azul', e: 2.4, tracejado: true }),
          circ(...daAreia.pe, 3.4, { c: 'azul' }),
          txt(daAreia.pe[0] - 7, daAreia.pe[1] - 5, '3', { t: 16, c: 'azul', a: 'end' }),
          txt(344, 178, '20 cm³ cada', { t: 19 }),
          blocoDe(480, 140, 84, 84, 84, ['azulClaro', 'amareloClaro', 'verdeClaro']),
          ...[
            [480, 140],
            [480, 56],
            [564, 140],
            [540.5, 14],
            [624.5, 14],
            [624.5, 98],
            [564, 56],
          ].map((p) => traco([[540.5, 98], p as Ponto], { b: 'cinza', e: 1.6, tracejado: true })),
          circ(540.5, 98, 5.5, { c: 'coral', b: 'papel', e: 1.5 }),
          txt(552, 178, 'um cubo: 3 pirâmides', { t: 17 }),
        ),
        depois: [
          'Três. Por que um terço? O cubo se divide em três pirâmides iguais: a ponta de todas é o canto vermelho, e a base de cada uma é uma face colorida. Nos outros prismas, compara-se fatia a fatia, na mesma altura.',
        ],
      },
      {
        t: 'Mudar só a base',
        antes: [
          'O grêmio vende chocolate em pirâmides de 5 cm de altura. Uma tem base de 6 cm por 5 cm; a outra, de 6 cm por 3 cm. **Quanto cabe em cada uma?**',
        ],
        fig: desenho(
          640,
          214,
          'Duas pirâmides de altura 5. A primeira tem base 6 por 5 e volume 50. A segunda tem base 6 por 3 e volume 30',
          ...(
            [
              [embalagem1, 5, 30, 50],
              [embalagem2, 3, 18, 30],
            ] as const
          ).map(([p, f, a, v]) => {
            const [x] = p.cantos[0]!
            return (
              p.svg +
              traco([p.topo, p.pe], { b: 'azul', e: 2.4, tracejado: true }) +
              circ(...p.pe, 3.4, { c: 'azul' }) +
              txt(p.pe[0] - 8, p.pe[1] - 34, '5', { t: 17, c: 'azul', a: 'end' }) +
              txt(x + 63, 172, '6 cm', { t: 17 }) +
              txt(
                (p.cantos[1]![0] + p.cantos[2]![0]) / 2 + 10,
                (p.cantos[1]![1] + p.cantos[2]![1]) / 2 + 14,
                `${f} cm`,
                { t: 17, a: 'start' },
              ) +
              txt(x + 90, 204, `${a} × 5 ÷ 3 = ${v} cm³`, { t: 19 })
            )
          }),
          seta(300, 96, 366, 96, { b: 'coral' }),
          txt(333, 82, '× 3 ÷ 5', { t: 17, c: 'coral' }),
        ),
        depois: [
          '**Dedé** fez as duas contas. **Debinha** olhou a razão: a base foi de 30 cm² para 18 cm², {{3|5}} da primeira. A altura não mudou, então o volume também fica com {{3|5}}. Se a altura mudasse junto, seria preciso multiplicar as duas razões.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a aresta inclinada',
      quem: DEBINHA,
      diz: 'Medi a aresta inclinada da pirâmide. Essa é a altura.',
      fig: desenho(
        640,
        150,
        'Uma pirâmide de base 5 por 4 com a altura de 3 em pé e a aresta inclinada de 4,4. Ao lado, a solução de Debinha com a segunda linha marcada como errada e reescrita embaixo',
        comAresta.svg,
        traco([comAresta.topo, comAresta.pe], { b: 'azul', e: 2.6, tracejado: true }),
        circ(...comAresta.pe, 3.4, { c: 'azul' }),
        traco([comAresta.topo, comAresta.cantos[1]!], { b: 'coral', e: 4 }),
        txt(comAresta.pe[0] - 7, comAresta.pe[1] - 4, '3', { t: 16, c: 'azul', a: 'end' }),
        txt(119, 104, '4,4', { t: 16, c: 'coral', a: 'start' }),
        txt(65, 148, '5', { t: 17 }),
        txt(164, 122, '4', { t: 17 }),
        solucao(
          196,
          4,
          438,
          [
            'Base de 5 cm por 4 cm: área de 20 cm².',
            'A altura é a aresta: cerca de 4,4 cm.',
            'V = 20 × 4,4 ÷ 3, cerca de 29,3 cm³.',
          ],
          { t: 16.5, errada: 2, nova: 'A altura, em pé, é 3 cm: V = 20 cm³.' },
        ),
      ),
      p: [
        'Confira enchendo: três pirâmides de 29,3 passariam de 87 cm³, e no prisma só cabem 60. A altura vai da ponta até o plano da base, **em pé**.',
        'Uma aresta só serve de altura quando é perpendicular à base. É o caso da pirâmide com a ponta bem em cima de um canto da base.',
      ],
    },
    lembre:
      'Pirâmide: área da base vezes altura, dividido por 3. A altura fica **em pé** sobre a base.',
    vez: [
      {
        p: 'Uma pirâmide tem base de 9 cm por 4 cm e altura de 7 cm. Qual é o volume dela? E o do prisma de mesma base e mesma altura?',
        onde: 'Volumes:',
        r: 'Base: 36 cm². O prisma tem 36 × 7 = **252 cm³**, e a pirâmide, 252 ÷ 3 = **84 cm³**.',
      },
      {
        p: 'Uma pirâmide tem 40 cm³. Outra tem o triplo da área da base e metade da altura. Qual é o volume da outra?',
        linhas: 2,
        r: 'Multiplique as duas razões: 40 × 3 × {{1|2}} = **60 cm³**.',
      },
      {
        p: 'Uma pirâmide de base quadrada tem lado a e altura h. Prove que, se só o lado da base dobra, o volume fica 4 vezes maior.',
        linhas: 3,
        onde: 'Prova:',
        r: 'No começo, V = {{a² × h|3}}. Com o lado 2a, a base tem área (2a)² = 4a². O volume novo é {{4a² × h|3}} = **4V**, para quaisquer a e h positivos.',
      },
    ],
    jogo: ['intermediario', 'Pirâmide baixa de base larga'],
  },
]
