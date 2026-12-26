import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  caminho,
  certo,
  circ,
  desenho,
  errado,
  linhas,
  malha,
  ret,
  tabela,
  traco,
  txt,
} from '../pecas'
import { quadro } from '../pecas-avancadas'
import { revisao } from './arquiteto-01-05'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/** As piscadas de uma luz ao longo do tempo, com o segundo de cada uma embaixo. */
const piscadas = (x: number, y: number, p: number, cada: number, ate: number, c: Cor) =>
  traco(
    [
      [x, y],
      [x + ate * p + 14, y],
    ],
    { e: 3 },
  ) +
  Array.from({ length: ate / cada + 1 }, (_, i) => {
    const s = i * cada
    return circ(x + s * p, y, 8, { c, b: 'noite', e: 2 }) + txt(x + s * p, y + 27, s, { t: 16 })
  }).join('')

/** Os fatores primos em colunas: cada primo numa bolinha, com a coluna vazia quando ele falta. */
const fatores = (x: number, y: number, nome: string, fs: (number | null)[], c: Cor) =>
  txt(x, y + 7, nome, { t: 20, a: 'end' }) +
  fs
    .map((f, i) =>
      f
        ? circ(x + 30 + i * 44, y, 17, { c, b: 'noite', e: 2 }) +
          txt(x + 30 + i * 44, y + 7, f, { t: 20 })
        : circ(x + 30 + i * 44, y, 17, { b: 'linha', e: 2, tracejado: true }),
    )
    .join('')

/** Parafusos em grupos: a caixa de um kit com `n` peças em duas fileiras. */
const kit = (x: number, y: number, n: number, c: Cor, caixa = true) =>
  (caixa ? ret(x, y, 78, 50, { c, b: 'noite', e: 2, r: 8 }) : '') +
  Array.from({ length: n }, (_, i) =>
    circ(x + 12 + (i % 4) * 18, y + 15 + Math.floor(i / 4) * 20, 6.5, {
      c: 'cinza',
      b: 'noite',
      e: 1.5,
    }),
  ).join('')

/** Uma quantidade em bolinhas, duas a duas; a sozinha fica no fim (ou no começo, com `antes`). */
function bolinhas(x: number, y: number, n: number, c: Cor, antes = false) {
  const p = 26
  const pares = Math.floor(n / 2)
  const dx = antes ? p : 0
  return (
    Array.from({ length: pares }, (_, i) =>
      [0, 1].map((k) => circ(x + dx + i * p, y + k * p, 10.5, { c, b: 'noite', e: 1.6 })).join(''),
    ).join('') + circ(x + (antes ? 0 : pares * p), y, 10.5, { c: 'coral', b: 'noite', e: 1.6 })
  )
}

type Casa = [number, number]
/** As três arrumações de Debinha: sete placas de dois quadrados e um quadrado que sobra. */
const arrumacoes: { placas: [Casa, Casa][]; sobra: Casa }[] = [
  {
    sobra: [4, 2],
    placas: [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [2, 0],
        [3, 0],
      ],
      [
        [4, 0],
        [4, 1],
      ],
      [
        [0, 1],
        [1, 1],
      ],
      [
        [2, 1],
        [3, 1],
      ],
      [
        [0, 2],
        [1, 2],
      ],
      [
        [2, 2],
        [3, 2],
      ],
    ],
  },
  {
    sobra: [2, 0],
    placas: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 2],
        [1, 2],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [2, 1],
        [2, 2],
      ],
      [
        [3, 0],
        [4, 0],
      ],
      [
        [3, 1],
        [3, 2],
      ],
      [
        [4, 1],
        [4, 2],
      ],
    ],
  },
  {
    sobra: [1, 1],
    placas: [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [2, 0],
        [2, 1],
      ],
      [
        [1, 2],
        [2, 2],
      ],
      [
        [0, 1],
        [0, 2],
      ],
      [
        [3, 0],
        [4, 0],
      ],
      [
        [3, 1],
        [4, 1],
      ],
      [
        [3, 2],
        [4, 2],
      ],
    ],
  },
]
for (const { placas, sobra } of arrumacoes) {
  const casas = new Set([...placas.flat(), sobra].map(String))
  if (casas.size !== 15) throw new Error('Aula 8: a arrumação não cobre o canteiro.')
}
const canteiro = (x: number, y: number, l: number, a: (typeof arrumacoes)[number]) =>
  malha(x, y, 5, 3, l, (c, r) => (c === a.sobra[0] && r === a.sobra[1] ? 'coralClaro' : null)) +
  a.placas
    .map(([p, q]) => {
      const [c, r] = [Math.min(p[0], q[0]), Math.min(p[1], q[1])]
      const deitada = p[1] === q[1]
      return ret(
        x + c * l + 3,
        y + r * l + 3,
        (deitada ? 2 : 1) * l - 6,
        (deitada ? 1 : 2) * l - 6,
        {
          c: 'verdeClaro',
          b: 'verde',
          e: 2,
          r: 5,
        },
      )
    })
    .join('')

/** Duas equações somadas em coluna: a letra que some fica em coral. */
const somaDeEquacoes = (
  x: number,
  y: number,
  [a, b]: [string, string],
  soma: number,
  diferenca: number,
  t = 22,
) => {
  const linha = (ly: number, sinal: string, valor: number) =>
    txt(x, ly, a, { t }) +
    txt(x + t * 1.5, ly, `${sinal} ${b}`, { t, c: 'coral' }) +
    txt(x + t * 2.9, ly, '=', { t }) +
    txt(x + t * 3.6, ly, valor, { t, a: 'start' })
  return (
    linha(y, '+', soma) +
    linha(y + t * 1.45, '−', diferenca) +
    traco(
      [
        [x - t * 1.1, y + t * 1.9],
        [x + t * 5, y + t * 1.9],
      ],
      { e: 2.5 },
    ) +
    txt(x - t * 0.2, y + t * 3, `2${a}`, { t, c: 'azul' }) +
    txt(x + t * 2.9, y + t * 3, '=', { t, c: 'azul' }) +
    txt(x + t * 3.6, y + t * 3, soma + diferenca, { t, a: 'start', c: 'azul' })
  )
}
/** Uma conferência: a conta escrita e o visto (ou o x) do lado. */
const confere = (x: number, y: number, conta: string, ok: boolean) =>
  (ok ? certo(x, y - 6, 11) : errado(x, y - 6, 11)) + txt(x + 20, y, conta, { t: 19, a: 'start' })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Fatores, primos, representações e relações',
    assunto: 'Primos e MMC',
    ideia:
      'O primeiro encontro de dois ritmos é o **menor múltiplo comum**, o MMC. O produto dos dois também é um encontro, mas nem sempre é o primeiro.',
    partes: [
      {
        t: 'O produto é um encontro, mas é o primeiro?',
        antes: [
          'Debinha montou duas luzes que acendem juntas no começo. A vermelha pisca a cada 8 segundos, e a azul, a cada 12. Dedé aposta em 8 × 12 = 96 segundos. **É o primeiro encontro?**',
        ],
        fig: desenho(
          640,
          180,
          'Linha do tempo de 0 a 96 segundos. A luz vermelha pisca de 8 em 8 e a azul, de 12 em 12. Elas se encontram em 24, 48, 72 e 96',
          ...[24, 48, 72, 96].map(
            (s, i) =>
              ret(40 + s * 5.9 - 17, 26, 34, 150, { c: i ? 'amareloClaro' : 'amarelo', r: 8 }) +
              txt(40 + s * 5.9, 16, `${i + 1}º`, { t: 17, c: i ? 'cinza' : 'noite' }),
          ),
          txt(40, 46, 'vermelha', { t: 16, a: 'start', c: 'coral' }),
          piscadas(40, 66, 5.9, 8, 96, 'coral'),
          txt(40, 122, 'azul', { t: 16, a: 'start', c: 'azul' }),
          piscadas(40, 142, 5.9, 12, 96, 'azul'),
        ),
        depois: [
          'O 96 é múltiplo de 8 e de 12, mas é o quarto encontro. O primeiro é o menor múltiplo comum: **MMC(8, 12) = 24**. O produto só é o primeiro quando o único divisor comum dos dois números é o 1, como em 5 e 7.',
        ],
      },
      {
        t: 'Listar ou decompor',
        antes: [
          'No grêmio, a coleta de pilhas repete a cada 20 dias, e o brechó, a cada 30. As duas começaram no mesmo dia. **Quando elas coincidem de novo?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, as listas 20, 40, 60 e 30, 60, com o 60 marcado. À direita, 20 é 2 vezes 2 vezes 5, 30 é 2 vezes 3 vezes 5 e o MMC, 60, é 2 vezes 2 vezes 3 vezes 5',
          txt(126, 18, 'Debinha: listar', { t: 17, c: 'cinza' }),
          ...(
            [
              [[20, 40, 60], 46],
              [[30, 60], 106],
            ] as [number[], number][]
          ).map(([ns, y]) =>
            ns
              .map(
                (n, i) =>
                  ret(20 + i * 74, y, 64, 42, {
                    c: n === 60 ? 'amarelo' : 'papel',
                    b: 'noite',
                    e: 2,
                    r: 8,
                  }) + txt(52 + i * 74, y + 28, n, { t: 20 }),
              )
              .join(''),
          ),
          traco(
            [
              [274, 6],
              [274, 172],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(470, 18, 'Dedé: decompor em primos', { t: 17, c: 'cinza' }),
          fatores(400, 52, '20 =', [2, 2, null, 5], 'azulClaro'),
          fatores(400, 96, '30 =', [2, null, 3, 5], 'coralClaro'),
          traco(
            [
              [320, 121],
              [586, 121],
            ],
            { e: 2.5 },
          ),
          fatores(400, 148, 'MMC =', [2, 2, 3, 5], 'amarelo'),
          txt(585, 155, '= 60', { t: 20, a: 'start' }),
        ),
        depois: [
          'No dia **60**. Número primo só tem dois divisores: 1 e ele mesmo. No MMC, cada primo entra **o maior número de vezes** em que aparece: o 2 entra duas vezes, e o 3 e o 5, uma. A lista mostra os dias. A decomposição serve para números grandes.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o maior é múltiplo do menor?',
      quem: B,
      diz: 'O 10 é o maior dos dois. Então, no dia 10, rego os dois canteiros.',
      fig: revisao(
        [
          'A couve é regada a cada 4 dias, e o tomate, a cada 10. Hoje os dois foram',
          'regados juntos. Daqui a quantos dias isso acontece de novo?',
        ],
        [
          'Couve: de 4 em 4 dias. Tomate: de 10 em 10.',
          '10 é múltiplo de 4: no dia 10, rego os dois.',
          'Resposta: dia 10.',
        ],
        { errada: 2, nova: '4 = 2 × 2 e 10 = 2 × 5. O MMC é 2 × 2 × 5 = 20: dia 20.' },
      ),
      p: [
        'A couve é regada nos dias 4, 8 e 12, e pula o 10. Ser o maior não basta: confira o número **na lista do menor**. Pelos primos, o 2 aparece duas vezes no 4, e por isso entra duas vezes no MMC.',
      ],
    },
    lembre: 'No MMC, cada primo entra o maior número de vezes em que aparece.',
    vez: [
      {
        p: 'Dois robôs saem juntos da largada. Um leva 9 segundos por volta, e o outro, 15. Depois de quantos segundos os dois estão juntos na largada de novo?',
        r: '9 = 3 × 3 e 15 = 3 × 5. MMC = 3 × 3 × 5 = **45** segundos.',
      },
      {
        p: 'Decomponha 28 e 42 em primos e ache o MMC. Quantas vezes o MMC cabe no produto 28 × 42?',
        linhas: 2,
        r: '28 = 2 × 2 × 7 e 42 = 2 × 3 × 7. MMC = 2 × 2 × 3 × 7 = **84**. O produto é 1\u00a0176, e 1\u00a0176 ÷ 84 = **14** vezes.',
      },
      {
        p: 'Dedé diz: “O MMC de dois números diferentes é sempre maior que os dois.” Ele está certo? Justifique ou ache um contraexemplo.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** Contraexemplo: MMC(5, 10) = 10, que não é maior que 10. Quando o maior é múltiplo do menor, ele mesmo é o MMC.',
      },
    ],
    jogo: ['basico', 'Um número que aceita cinco divisões'],
  },
  {
    titulo: 'Divisibilidade e o que sobra',
    assunto: 'Restos',
    ideia:
      'Dividir é formar grupos iguais até não caber mais nenhum. Por isso, o **resto** é sempre menor que o divisor.',
    partes: [
      {
        t: 'O resto é menor que o divisor',
        antes: [
          'A equipe de robótica tem 53 parafusos, e cada kit leva 8. Dedé fechou 5 kits e anotou que sobram 13. **A conta está terminada?**',
        ],
        fig: desenho(
          640,
          190,
          'Cinco kits de 8 parafusos em azul, um sexto kit em amarelo e 5 parafusos soltos. Embaixo, 53 é igual a 8 vezes 6 mais 5, com o nome de cada número',
          ...Array.from({ length: 6 }, (_, i) =>
            kit(10 + i * 86, 26, 8, i < 5 ? 'azulClaro' : 'amarelo'),
          ),
          kit(532, 26, 5, 'papel', false),
          txt(224, 16, '5 kits', { t: 16, c: 'cinza' }),
          txt(479, 16, 'cabe mais um', { t: 16, c: 'coral' }),
          txt(570, 92, 'sobram 5', { t: 16, c: 'cinza' }),
          ...(
            [
              [170, '53', 'n', 'total'],
              [222, '=', '=', ''],
              [280, '8', 'd', 'cada grupo'],
              [334, '×', '×', ''],
              [386, '6', 'q', 'grupos'],
              [434, '+', '+', ''],
              [482, '5', 'r', 'sobra'],
            ] as [number, string, string, string][]
          ).map(
            ([x, a, b, c]) =>
              txt(x, 124, a, { t: 24 }) +
              txt(x, 154, b, { t: 24, c: 'azul' }) +
              (c ? txt(x, 180, c, { t: 16, c: 'cinza' }) : ''),
          ),
        ),
        depois: [
          'Não: com 13 soltos, ainda cabe um kit. Com 6 kits sobram 5, e 5 < 8. Em geral, **n = d × q + r**, com r de 0 até d − 1. Essa condição deixa o resto único: 53 = 8 × 5 + 13 também fecha a conta, mas 13 passa do divisor.',
        ],
      },
      {
        t: 'Três testes ou uma conta com o resto',
        antes: [
          'Debinha criou um truque: pense num número de resto 2 na divisão por 5, triplique e some 4. Dedé testou 7, 12 e 17. **O resultado é sempre múltiplo de 5?**',
        ],
        fig: desenho(
          640,
          184,
          'À esquerda, os testes 7, 12 e 17 dão 25, 40 e 55. À direita, três barras de 5q mais 2 e um pedaço de 4: ao todo, 15q mais 10',
          txt(104, 16, 'Dedé: três testes', { t: 17, c: 'cinza' }),
          tabela(
            14,
            28,
            [70, 110],
            [
              ['n', '3n + 4'],
              [7, 25],
              [12, 40],
              [17, 55],
            ],
            { h: 36, t: 19 },
          ),
          traco(
            [
              [224, 6],
              [224, 180],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(432, 16, 'Debinha: n = 5q + 2, três vezes, e mais 4', { t: 17, c: 'cinza' }),
          ...[0, 1, 2].map(
            (i) =>
              ret(250, 28 + i * 40, 230, 34, { c: 'azulClaro', b: 'noite', e: 2 }) +
              txt(365, 52 + i * 40, '5q', { t: 20 }) +
              ret(480, 28 + i * 40, 44, 34, { c: 'amareloClaro', b: 'noite', e: 2 }) +
              txt(502, 52 + i * 40, '2', { t: 20 }),
          ),
          ret(536, 68, 88, 34, { c: 'amareloClaro', b: 'noite', e: 2 }),
          txt(580, 92, '4', { t: 20 }),
          txt(437, 176, '3n + 4 = 15q + 10 = 5 × (3q + 2)', { t: 21, c: 'azul' }),
        ),
        depois: [
          'São 15q, e 2 + 2 + 2 + 4 = 10. Dá 5 × (3q + 2): múltiplo de 5 para **qualquer** q. Os testes cobrem três números, e a conta vale para todos. O atalho: os grupos de 5 não mudam a sobra. Basta usar o resto: 3 × 2 + 4 = 10, resto zero.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a sobra maior que o grupo',
      quem: D,
      diz: 'Fecho 6 times e sobram 8 alunos. A conta bate: 36 + 8 = 44.',
      fig: revisao(
        [
          'Os 44 alunos do 9º ano vão formar times de 6 para o vôlei.',
          'Quantos times fecham, e quantos alunos sobram?',
        ],
        [
          'Times de 6 com 44 alunos.',
          'Fecho 6 times: 6 × 6 = 36, e sobram 8.',
          'Então 44 = 6 × 6 + 8.',
        ],
        { errada: 2, nova: 'Fecho 7 times: 6 × 7 = 42, e sobram 2. Então 44 = 6 × 7 + 2.' },
      ),
      p: [
        'A soma bate, mas Dedé parou cedo: com 8 alunos soltos, ainda cabe um time. O critério é comparar o **resto com o divisor**: 8 não é menor que 6. Com 7 times sobram 2, e 2 < 6. Os dois viram juízes.',
      ],
    },
    lembre: 'n = d × q + r, com **r menor que d**. Se a sobra forma um grupo, continue.',
    vez: [
      {
        p: 'São 100 fotos, e cada página do álbum leva 7. Quantas páginas ficam cheias, e quantas fotos sobram? Escreva na forma n = d × q + r.',
        r: '100 = 7 × 14 + 2: **14 páginas** cheias, e sobram **2 fotos**. Confira: 2 < 7.',
      },
      {
        p: 'Um número deixa resto 3 na divisão por 8. Que resto deixa o dobro dele, na divisão por 8? E o número mais 30?',
        linhas: 2,
        r: 'Faça a conta com o resto. Dobro: 2 × 3 = 6, resto **6**. Mais 30: 3 + 30 = 33 = 8 × 4 + 1, resto **1**.',
      },
      {
        p: 'Um número que deixa resto 4 na divisão por 6 é sempre par? E um que deixa resto 4 na divisão por 7? Justifique ou ache um contraexemplo.',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'Por 6: **sempre par**, pois n = 6q + 4 = 2 × (3q + 2). Por 7: **nem sempre**. Contraexemplo: 11 = 7 × 1 + 4 é ímpar.',
      },
    ],
    jogo: ['basico', 'Mudou o divisor, mudou o resto?'],
  },
  {
    titulo: 'Pares, ímpares e impossibilidades',
    assunto: 'Par e ímpar',
    ideia:
      'Todo ímpar são pares de bolinhas e uma **sozinha**: 2a + 1. Contando as sozinhas, dá para provar que uma coisa é impossível sem testar tudo.',
    partes: [
      {
        t: 'Duas sozinhas formam um par',
        antes: [
          'Na gincana, a equipe de Dedé venceu provas de 15 e de 21 pontos: 36 ao todo. Debinha acha que dois ímpares darem par foi coincidência. **Acontece sempre, às vezes ou nunca?**',
        ],
        fig: desenho(
          640,
          172,
          '15 bolinhas em 7 pares e uma sozinha, ao lado de 21 bolinhas em 10 pares e uma sozinha. As duas sozinhas se juntam num par. Embaixo, a mesma conta com as letras a e b',
          bolinhas(40, 44, 15, 'azulClaro'),
          bolinhas(300, 44, 21, 'amareloClaro', true),
          caminho('M222 28 Q261 -4 300 28', { b: 'coral', e: 3 }),
          txt(261, 74, 'par novo', { t: 17, c: 'coral' }),
          txt(118, 112, '15 = 2 × 7 + 1', { t: 20 }),
          txt(443, 112, '21 = 2 × 10 + 1', { t: 20 }),
          txt(300, 162, '(2a + 1) + (2b + 1) = 2a + 2b + 2 = 2 × (a + b + 1)', {
            t: 21,
            c: 'azul',
          }),
        ),
        depois: [
          'Sempre. As duas sozinhas formam um par novo. Com letras no lugar do 7 e do 10, a soma é 2\u00a0×\u00a0(a\u00a0+\u00a0b\u00a0+\u00a01): o dobro de um inteiro, ou seja, **par**. Como a e b podem ser quaisquer, vale para todos os ímpares.',
        ],
      },
      {
        t: 'Tentar arrumações ou contar as casas',
        antes: [
          'Um canteiro de 5 × 3 quadrados vai receber placas de grama, e cada placa cobre 2 quadrados vizinhos. Debinha tentou três vezes, e sempre sobrou um. **Alguma arrumação cobre tudo?**',
        ],
        fig: desenho(
          640,
          184,
          'Três arrumações de sete placas num canteiro de 5 por 3, cada uma com um quadrado vazio em outro lugar. Ao lado, d placas cobrem 2d quadrados, e 15 é ímpar',
          ...arrumacoes.map(
            (a, i) =>
              canteiro(12 + i * 214, 4, 37, a) +
              txt(104 + i * 214, 134, `tentativa ${i + 1}`, { t: 16, c: 'cinza' }),
          ),
          quadro(12, 146, 613, ['d placas cobrem 2d quadrados: sempre par. O canteiro tem 15.'], {
            t: 20,
            fundo: 'azulClaro',
          }),
        ),
        depois: [
          '**Dedé** só contou os quadrados. Como 15 é ímpar, nenhum d serve, em arrumação **nenhuma**. As tentativas dão a suspeita, e a conta prova. Cuidado: se o total fosse par, a conta sozinha não garantiria que dá.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: conte as sozinhas',
      quem: B,
      diz: 'As sozinhas formam pares. Então a soma de cinco ímpares é par.',
      fig: revisao(
        ['A soma de cinco números ímpares é par ou é ímpar?'],
        [
          'Cada ímpar são pares de bolinhas e uma sozinha.',
          'Cinco ímpares têm cinco sozinhas.',
          'As sozinhas formam pares: a soma é par.',
        ],
        { errada: 3, nova: 'Cinco sozinhas formam 2 pares, e uma fica de fora: a soma é ímpar.' },
      ),
      p: [
        'As linhas 1 e 2 estão certas. Mas 5 = 2 × 2 + 1: uma sozinha fica sem par. O critério é **contar as sozinhas** e ver se a quantidade delas é par. Confira num exemplo: 1 + 3 + 5 + 7 + 9 = 25.',
      ],
    },
    lembre: 'Uma soma só é ímpar quando a **quantidade de ímpares** nela é ímpar.',
    vez: [
      {
        p: 'Sem somar, diga se 37 + 51 + 83 + 19 + 45 + 71 + 20 é par ou ímpar. Por quê?',
        r: '**Par.** São 6 ímpares, e as 6 sozinhas formam 3 pares. O 20 não tem sozinha.',
      },
      {
        p: 'Cada prova da gincana vale 3, 5 ou 9 pontos. Uma equipe diz que venceu 9 provas e fez 50 pontos. É possível? Justifique.',
        linhas: 2,
        r: '**Não.** Toda prova vale um número ímpar. Nove ímpares têm 9 sozinhas, e uma fica sem par: o total é ímpar, e 50 é par.',
      },
      {
        p: 'Esta figura tem 4 quadrados. Dá para cobri-la com 2 placas de 2 quadrados vizinhos? O que isso diz da frase “com total par, sempre dá”?',
        fig: desenho(
          600,
          64,
          'Três quadrados em fila e um quarto quadrado embaixo do que fica no meio',
          malha(255, 2, 3, 1, 30),
          malha(285, 32, 1, 1, 30),
        ),
        linhas: 2,
        r: '**Não dá.** Cada quadrado da ponta só é vizinho do quadrado do meio, e o do meio entra numa placa só. A frase é falsa, e esta figura é um **contraexemplo**.',
      },
    ],
    jogo: ['basico', 'Dedé soma sete ímpares'],
  },
  {
    titulo: 'Transformar relações em equações',
    assunto: 'Equações',
    ideia:
      'Dê uma letra à quantidade menor, escreva a maior com ela e monte a equação. A resposta precisa valer em **todas as condições** do problema.',
    partes: [
      {
        t: 'A barra vira equação',
        antes: [
          'Duas chapas somaram 52 votos, e a azul teve 10 a mais que a rosa. Dedé deu metade a cada uma e mais 10 à azul: 36 e 26. **Esses votos fecham as duas condições?**',
        ],
        fig: desenho(
          640,
          178,
          'A barra da chapa rosa mede y. A da azul mede y mais um pedaço de 10. Juntas, as duas valem 52. Ao lado, a equação resolvida: y é 21, e a azul tem 31',
          txt(56, 50, 'rosa', { t: 18, a: 'end' }),
          ret(66, 22, 210, 44, { c: 'coralClaro', b: 'noite', e: 2 }),
          txt(171, 51, 'y', { t: 24 }),
          txt(56, 106, 'azul', { t: 18, a: 'end' }),
          ret(66, 78, 210, 44, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(171, 107, 'y', { t: 24 }),
          ret(276, 78, 100, 44, { c: 'amareloClaro', b: 'noite', e: 2 }),
          txt(326, 107, '10', { t: 22 }),
          txt(221, 154, 'juntas: 52 votos', { t: 18, c: 'azul' }),
          quadro(
            408,
            10,
            222,
            ['y + (y + 10) = 52', '2y = 52 − 10 = 42', 'y = 21 (rosa)', '21 + 10 = 31 (azul)'],
            { t: 20 },
          ),
          txt(519, 151, '31 + 21 = 52', { t: 18, c: 'verde' }),
          txt(519, 174, '31 − 21 = 10', { t: 18, c: 'verde' }),
        ),
        depois: [
          'A diferença fecha, mas 36 + 26 = 62: os 10 votos já estavam nos 52. Chame de **y** os votos da rosa. A azul tem y + 10. Tirando esse pedaço, sobram duas barras iguais: 2y = 42. Rosa 21, azul 31, e as duas condições fecham.',
        ],
      },
      {
        t: 'A tabela ou as duas equações',
        antes: [
          'No show da banda de Debinha, um ingresso de estudante e um de convidado somam R$ 28. O de convidado custa R$ 6 a mais. **Quanto custa cada um?**',
        ],
        fig: desenho(
          640,
          180,
          'À esquerda, a tabela de pares que somam 28 com a diferença 0, 2, 4 e 6. À direita, x mais y igual a 28 e x menos y igual a 6, somadas: 2x igual a 34',
          txt(150, 14, 'Dedé: tabela', { t: 17, c: 'cinza' }),
          tabela(
            10,
            26,
            [98, 98, 90],
            [
              ['convidado', 'estudante', 'diferença'],
              [14, 14, 0],
              [15, 13, 2],
              [16, 12, 4],
              [17, 11, 6],
            ],
            { h: 30, t: 17, marca: (l) => (l === 4 ? 'verdeClaro' : null) },
          ),
          traco(
            [
              [324, 6],
              [324, 174],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(484, 14, 'Debinha: somar as equações', { t: 17, c: 'cinza' }),
          somaDeEquacoes(392, 52, ['x', 'y'], 28, 6),
          linhas(572, 50, ['x: convidado', 'y: estudante'], { t: 16, c: 'cinza' }),
          txt(484, 164, 'x = 17   e   y = 28 − 17 = 11', { t: 19 }),
        ),
        depois: [
          'Na soma das equações, + y e − y se cancelam: 2x = 34. Convidado R$ 17, estudante R$ 11. Na tabela, a diferença cresce de 2 em 2, e ela serve para números pequenos. As equações valem para qualquer soma S e diferença D: o maior é **x = {{S + D|2}}**.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: as duas barras não são o maior',
      quem: D,
      diz: 'Tirei a diferença: 44 − 10 = 34. A segunda semana teve 34 cestas.',
      fig: revisao(
        [
          'A horta montou 44 cestas em duas semanas. Na segunda, foram 10 cestas a',
          'mais que na primeira. Quantas cestas foram montadas em cada semana?',
        ],
        [
          'A segunda semana é a primeira mais 10.',
          '44 − 10 = 34. A segunda semana teve 34.',
          'A primeira teve 44 − 34 = 10.',
        ],
        { errada: 2, nova: '44 − 10 = 34 = 2x, e x = 17. A segunda teve 17 + 10 = 27.' },
      ),
      p: [
        'A soma fecha, 34 + 10 = 44, mas a diferença dá 24, e não 10. Sem o pedaço a mais, **34 são duas barras iguais**, e não a maior. O critério é conferir nas duas condições: 27 + 17 = 44 e 27 − 17 = 10.',
      ],
    },
    lembre: 'Tirou a diferença? O que sobra são **duas** partes iguais. Falta dividir por 2.',
    vez: [
      {
        p: 'Dois números somam 75, e a diferença entre eles é 19. Quais são os números?',
        r: 'O maior é (75 + 19) ÷ 2 = **47**, e o menor é 75 − 47 = **28**. Confira: 47 − 28 = 19.',
      },
      {
        p: 'Um suco e um sanduíche custam juntos R$ 23, e o sanduíche custa R$ 5 a mais. Diga o que é a sua letra, escreva a equação e ache os dois preços.',
        linhas: 2,
        onde: 'Equação e preços:',
        r: 's é o preço do suco: s + (s + 5) = 23, então 2s = 18 e s = 9. Suco **R$ 9** e sanduíche **R$ 14**. Confira: 9 + 14 = 23 e 14 − 9 = 5.',
      },
      {
        p: 'Dois números têm soma S e diferença D. Você viu que o maior é (S + D) ÷ 2. Mostre, com barras ou com letras, que o menor é (S − D) ÷ 2.',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'Se o menor é y, o maior é y + D. Então y\u00a0+\u00a0y\u00a0+\u00a0D\u00a0=\u00a0S, e 2y = S − D. Logo, **y\u00a0=\u00a0(S\u00a0−\u00a0D)\u00a0÷\u00a02**. Nas barras: tirando o pedaço D, sobram duas barras iguais ao menor.',
      },
    ],
    jogo: ['basico', 'Somam 16, diferem em quatro'],
  },
  {
    titulo: 'Equações, restrições e soluções que precisam voltar ao início',
    assunto: 'Sistemas',
    ideia:
      'Com duas quantidades desconhecidas, escreva **duas equações**. Some ou substitua para uma letra sumir e, no fim, volte ao enunciado para conferir.',
    partes: [
      {
        t: 'Somar as condições',
        antes: [
          'Chegaram 18 camisetas da formatura, médias e grandes, com 4 médias a mais que grandes. Dedé arriscou: 18 ÷ 2 + 4 = 13 médias. **Como testar esse 13?**',
        ],
        fig: desenho(
          640,
          178,
          'À esquerda, o teste do palpite: 13 mais 5 dá 18, mas 13 menos 5 dá 8, e não 4. À direita, as equações somadas: 2x igual a 22, com x igual a 11 e y igual a 7',
          txt(140, 16, 'o palpite de Dedé', { t: 17, c: 'cinza' }),
          confere(56, 58, '13 + 5 = 18', true),
          confere(56, 96, '13 − 5 = 8, e não 4', false),
          linhas(140, 142, ['x: camisetas médias', 'y: camisetas grandes'], { t: 17, p: 700 }),
          traco(
            [
              [282, 6],
              [282, 172],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(460, 16, 'as duas condições somadas', { t: 17, c: 'cinza' }),
          somaDeEquacoes(342, 58, ['x', 'y'], 18, 4),
          txt(394, 164, 'x = 11   e   y = 7', { t: 20 }),
          confere(494, 72, '11 + 7 = 18', true),
          confere(494, 110, '11 − 7 = 4', true),
        ),
        depois: [
          'Volte ao enunciado: 13 médias deixam 5 grandes, e a diferença seria 8. Somando as equações, + y e − y se cancelam: 2x = 22. São **11** médias e **7** grandes. Com 5 médias a mais, daria 2x = 23: sem solução, pois não há meia camiseta.',
        ],
      },
      {
        t: 'Somar ou substituir',
        antes: [
          'No treino, Dedé e Debinha acertaram juntos 10 cestas, e ela fez 2 a mais que ele. B são as cestas dela, e D, as dele. **Dá para resolver sem somar as equações?**',
        ],
        fig: desenho(
          640,
          174,
          'Dedé soma as duas equações e acha B igual a 6. Debinha troca B por D mais 2 e acha D igual a 4. Quando B é o dobro de D, só a troca resolve',
          ...(
            [
              ['Dedé: somar', 'papel', ['B + D = 10', 'B − D = 2', '2B = 12', 'B = 6 e D = 4']],
              [
                'Debinha: substituir',
                'papel',
                ['B = D + 2', '(D + 2) + D = 10', '2D = 8', 'D = 4 e B = 6'],
              ],
              [
                'outras condições',
                'amareloClaro',
                ['B + D = 12', 'B = 2D', '2D + D = 12', 'D = 4 e B = 8'],
              ],
            ] as [string, Cor, string[]][]
          ).map(
            ([t, c, ls], i) =>
              txt(108 + i * 212, 16, t, { t: 17, c: 'cinza' }) +
              quadro(8 + i * 212, 28, 200, ls, { t: 20, fundo: c, h: 122 }),
          ),
          txt(532, 170, 'aqui, somar não ajuda', { t: 16, c: 'coral' }),
        ),
        depois: [
          'Dá: **Debinha** trocou B por D + 2. Somar só faz uma letra sumir se ela aparece com **sinais opostos**. Substituir serve quando uma letra se escreve com a outra. Confira as duas condições: 7 e 3 somam 10, mas a diferença é 4.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a resposta que não voltou ao enunciado',
      quem: D,
      diz: 'Tirei os 8 a mais e deu 18. Então a caixa de sensores custa R$ 18.',
      fig: revisao(
        [
          'Uma caixa de sensores e uma de cabos custam juntas R$ 26. A de sensores',
          'custa R$ 8 a mais que a de cabos. Quanto custa a de sensores?',
        ],
        [
          'Juntas: R$ 26. Sensores: R$ 8 a mais.',
          'Tiro a diferença: 26 − 8 = 18.',
          'Então os sensores custam R$ 18.',
        ],
        { errada: 3, nova: '18 são duas caixas de cabos: 9 cada uma. Sensores: 9 + 8 = 17.' },
      ),
      p: [
        'Volte ao enunciado: com sensores a R$ 18, os cabos custariam R$ 8, e a diferença seria 10, e não 8. A linha 2 está certa. O engano foi dar o 18 a uma caixa só. Conferindo a nova: 17 + 9 = 26 e 17 − 9 = 8.',
      ],
    },
    lembre: 'Um par só é solução se cumpre **todas** as condições. Termine conferindo.',
    vez: [
      {
        p: 'Resolva somando as equações: x + y = 40 e x − y = 12. Confira nas duas.',
        onde: 'x e y:',
        r: '2x = 52, então **x = 26** e **y = 14**. Confira: 26 + 14 = 40 e 26 − 14 = 12.',
      },
      {
        p: 'Dedé respondeu 20 questões e acertou o triplo das que errou. Escreva duas equações e resolva substituindo. Quantas ele acertou?',
        linhas: 2,
        onde: 'Equações e resposta:',
        r: 'A são os acertos, e E, os erros: A + E = 20 e A = 3E. Então 3E + E = 20, 4E = 20 e E = 5. Ele acertou **15**. Confira: 15 + 5 = 20 e 15 = 3 × 5.',
      },
      {
        p: 'Uma caixa tem 25 fichas, azuis e verdes. Por que não pode haver 6 azuis a mais que verdes? Que diferenças são possíveis?',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'Com a azuis e v verdes, a + v = 25 e a\u00a0−\u00a0v\u00a0=\u00a06 dariam 2a = 31, e não existe meia ficha. O dobro de a é par, e 25 é ímpar: a diferença precisa ser **ímpar**.',
      },
    ],
    jogo: ['basico', 'Um par para duas contas'],
  },
]
