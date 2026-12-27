import type { AulaDoAluno } from '../modelo'
import {
  balanca,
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
  repetir,
  ret,
  seta,
  tabela,
  traco,
  txt,
  unidade,
} from '../pecas'
import { quadro, retaReal } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const
const P2 = { b: 'noite', e: 2 } as const

/** Porta com um cadeado da cor dada. */
const porta = (x: number, y: number, c: Cor) =>
  ret(x, y, 86, 140, { c: 'madeira', r: 4, ...P2 }) +
  ret(x + 14, y + 14, 58, 46, { c: 'madeiraClara', r: 3, ...P2 }) +
  ret(x + 14, y + 100, 58, 28, { c: 'madeiraClara', r: 3, ...P2 }) +
  caminho(`M${x + 33} ${y + 76} V${y + 68} Q${x + 43} ${y + 54} ${x + 53} ${y + 68} V${y + 76}`, {
    b: 'noite',
    e: 4,
  }) +
  ret(x + 27, y + 74, 32, 24, { c, r: 4, ...P2 })
/** Baú com uma pista de papel dentro, com ou sem a fita verde. */
const bau = (x: number, y: number, fita: boolean) =>
  ret(x + 44, y - 26, 30, 40, { c: 'papel', ...P2 }) +
  [0, 1, 2]
    .map((i) =>
      traco(
        [
          [x + 50, y - 18 + i * 7],
          [x + 68, y - 18 + i * 7],
        ],
        { e: 2, b: 'cinza' },
      ),
    )
    .join('') +
  ret(x, y, 92, 28, { c: 'madeira', r: 10, ...P2 }) +
  ret(x, y + 24, 92, 44, { c: 'madeira', r: 3, ...P2 }) +
  circ(x + 60, y + 34, 6, { c: 'amarelo', ...P2 }) +
  (fita ? ret(x + 14, y, 16, 68, { c: 'verde', ...P2 }) : '')
/** Bolinhas arrumadas de duas em duas; a que sobra fica com outra cor. */
const pares = (x: number, y: number, n: number, r = 9) =>
  Array.from({ length: n }, (_, i) =>
    circ(x + Math.floor(i / 2) * (2 * r + 8), y + (i % 2) * (2 * r + 4), r, {
      c: n % 2 && i === n - 1 ? 'coral' : 'azulClaro',
      ...P2,
    }),
  ).join('')
/** Colunas de pesinhos, de baixo para cima, a partir do prato (y = 0). */
const colunas = (x: number, alturas: number[], passo: number, cor: (i: number, c: number) => Cor) =>
  alturas
    .map((n, c) =>
      Array.from({ length: n }, (_, i) =>
        unidade(x + c * passo, -(i + 1) * 13, 12, cor(i, c)),
      ).join(''),
    )
    .join('')
const caixaFechada = (x: number, y: number, l = 28) =>
  ret(x, y, l, l, { c: 'roxoClaro', r: 3, ...P2 }) +
  txt(x + l / 2, y + l / 2 + 6, 'c', { t: 18, c: 'roxo' })
const coracao = (x: number, y: number, r = 17) =>
  caminho(
    `M${x} ${y + r} C${x - r * 1.9} ${y - r * 0.2} ${x - r * 0.9} ${y - r * 1.4} ${x} ${y - r * 0.4} C${x + r * 0.9} ${y - r * 1.4} ${x + r * 1.9} ${y - r * 0.2} ${x} ${y + r} Z`,
    { c: 'coral', ...P2 },
  )
const sol = (x: number, y: number, r = 11) =>
  Array.from({ length: 8 }, (_, i) => {
    const g = (i * Math.PI) / 4
    return traco(
      [
        [x + (r + 4) * Math.cos(g), y + (r + 4) * Math.sin(g)],
        [x + (r + 9) * Math.cos(g), y + (r + 9) * Math.sin(g)],
      ],
      { e: 3, b: '#b98900' },
    )
  }).join('') + circ(x, y, r, { c: 'amarelo', ...P2 })
/** Uma pista de símbolos: as peças com "+" entre elas e o total no fim. */
const pista = (
  x: number,
  y: number,
  pecas: ((x: number, y: number) => string)[],
  total: number,
  passo = 62,
) =>
  pecas
    .map(
      (p, i) => p(x + i * passo, y) + (i ? txt(x + (i - 0.5) * passo, y + 8, '+', { t: 22 }) : ''),
    )
    .join('') +
  txt(x + (pecas.length - 0.5) * passo - 4, y + 8, `= ${total}`, { t: 22, a: 'start' })
/** Uma fileira de cartões com números; o do meio ganha cor. */
const fileira = (x: number, y: number, ns: number[], meio: Cor) =>
  ns
    .map((n, i) =>
      cartao(x + i * 84, y, n, {
        w: 70,
        h: 46,
        t: 23,
        c: i === (ns.length - 1) / 2 ? meio : 'papel',
      }),
    )
    .join('')
/** Barras de pontos com a linha da média; a barra do meio, em ordem, é a mediana. */
const partidas = (x: number, y: number, ns: number[], media: number) => {
  const e = 4.3
  return (
    ns
      .map(
        (n, i) =>
          ret(x + i * 72, y - n * e, 50, n * e, { c: i === 1 ? 'amarelo' : 'azulClaro', ...P2 }) +
          txt(x + i * 72 + 25, y + 21, n, { t: 18 }) +
          (i === 1 ? txt(x + 97, y + 40, 'mediana', { t: 16 }) : ''),
      )
      .join('') +
    traco(
      [
        [x - 14, y],
        [x + 208, y],
      ],
      { e: 3 },
    ) +
    traco(
      [
        [x - 14, y - media * e],
        [x + 208, y - media * e],
      ],
      { e: 3, b: 'coral', tracejado: true },
    ) +
    txt(x + 214, y - media * e + 6, `média ${media}`, { t: 17, c: 'coral', a: 'start' })
  )
}

const casa = (n: number) => 38 + (n - 3) * 56
const reta40 = retaReal(40, 74, 520, 0, 40, { passo: 5 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Pistas, certezas e contraexemplos',
    assunto: 'Lógica',
    ideia:
      'Uma regra com **todo** garante algo sobre cada caso daquele tipo e não diz nada dos outros. Para derrubar uma conclusão, basta um **contraexemplo**.',
    partes: [
      {
        t: 'O que a placa garante',
        antes: [
          'Na sala de fuga da feira, a placa vale para **toda** porta com cadeado vermelho. Debinha tem a chave dourada na mão. **O que ela já sabe de cada porta, antes de testar?**',
        ],
        fig: desenho(
          640,
          230,
          'Placa: toda porta com cadeado vermelho abre com a chave dourada. A porta de cadeado vermelho abre com certeza. Da porta de cadeado azul, a placa não diz nada',
          ret(30, 6, 580, 40, { c: 'madeiraClara', r: 6, ...P2 }),
          txt(320, 32, 'Toda porta com cadeado vermelho abre com a chave dourada', { t: 18 }),
          porta(34, 68, 'coral'),
          txt(222, 92, 'cadeado vermelho', { t: 18, c: 'coral' }),
          seta(222, 104, 222, 140, { b: 'azul', e: 4 }),
          etiqueta(222, 164, 'a chave dourada abre', { t: 17, w: 182, fundo: 'verdeClaro' }),
          certo(222, 200, 12),
          porta(344, 68, 'azul'),
          txt(532, 92, 'cadeado azul', { t: 18, c: 'azul' }),
          seta(532, 104, 532, 140, { b: 'cinza', e: 4 }),
          etiqueta(532, 164, 'a placa não diz nada', { t: 17, w: 182, fundo: 'amareloClaro' }),
          txt(532, 206, 'pode abrir ou não', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Na porta de cadeado vermelho, a chave abre com certeza. Leia a seta assim: “**se** o cadeado é vermelho, **então** a chave dourada abre”. Da porta de cadeado azul, a placa não diz nada. Só testando para saber.',
        ],
      },
      {
        t: 'Três testes ou um contraexemplo',
        antes: [
          'Outra placa: todo baú com fita verde tem uma pista. Dedé achou pista em três baús, todos de fita verde. Concluiu: “Se tem pista, tem fita verde.” **Três testes bastam?**',
        ],
        fig: desenho(
          640,
          210,
          'Três baús com fita verde e pista, abertos por Dedé, e um baú sem fita, com pista, pensado por Debinha: o contraexemplo',
          ret(110, 4, 420, 38, { c: 'madeiraClara', r: 6, ...P2 }),
          txt(320, 29, 'Todo baú com fita verde tem uma pista', { t: 18 }),
          [30, 146, 262].map((x) => bau(x, 90, true)).join(''),
          txt(192, 186, 'os 3 baús que Dedé abriu', { t: 17 }),
          traco(
            [
              [404, 62],
              [404, 190],
            ],
            { e: 2, b: 'linha', tracejado: true },
          ),
          bau(476, 90, false),
          txt(522, 186, 'sem fita e com pista', { t: 17 }),
          etiqueta(522, 212, 'contraexemplo', { t: 17, fundo: 'coralClaro' }),
        ),
        depois: [
          'Não. Debinha pensou num baú **sem fita** e com pista. A placa não proíbe esse baú. Ele respeita a regra e derruba a conclusão: é um **contraexemplo**. Três testes certos só falam de três baús.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a seta ao contrário',
      quem: B,
      diz: 'Dedé está de capacete. Então ele vai ao passeio de domingo!',
      fig: desenho(
        600,
        132,
        'A regra vai do passeio para o capacete. Do capacete para o passeio, ela não garante nada',
        ...(
          [
            ['vai ao passeio', 'usa capacete', 'verdeClaro', 'azul', 'a regra garante'],
            ['usa capacete', 'vai ao passeio', 'coralClaro', 'coral', 'não garante'],
          ] as const
        ).map(([a, b, fundo, c, s], i) => {
          const y = 6 + i * 66
          return (
            quadro(6, y, 150, [a], { t: 18, h: 50 }) +
            seta(166, y + 25, 232, y + 25, { b: c, e: 4 }) +
            quadro(244, y, 150, [b], { t: 18, h: 50, fundo }) +
            (i ? errado(420, y + 25) : certo(420, y + 25)) +
            txt(442, y + 31, s, { t: 18, a: 'start', c: i ? 'coral' : 'verde' })
          )
        }),
      ),
      p: [
        'A regra do clube é: todo mundo que vai ao passeio usa capacete. Ela vai do passeio para o capacete, **num sentido só**.',
        'Dedé é o contraexemplo: usa capacete porque anda de skate. Nem bicicleta ele tem.',
      ],
    },
    lembre: '“Todo” vale no sentido da seta. Ao contrário, a regra não garante nada.',
    vez: [
      {
        p: 'Regra da biblioteca: todo livro de capa azul fica na estante 3. O que ela garante sobre um livro azul? E sobre um livro de capa verde?',
        linhas: 2,
        r: 'O azul **fica na estante 3**. Sobre o verde, ela **não garante nada**: ele pode estar na estante 3 ou em outra.',
      },
      {
        p: 'Nestes cartões, todo círculo é amarelo. Qual deles é um contraexemplo para a frase “todo cartão amarelo tem um círculo”?',
        fig: desenho(
          600,
          70,
          'Cartão A, círculo amarelo. Cartão B, quadrado azul. Cartão C, quadrado amarelo. Cartão D, triângulo verde',
          ...(['A', 'B', 'C', 'D'] as const).map((l, i) => {
            const x = 12 + i * 146
            const m = x + 45
            return (
              ret(x, 4, 136, 62, { c: 'papel', r: 8, ...P2 }) +
              txt(x + 13, 22, l, { t: 17 }) +
              [
                circ(m, 38, 20, { c: 'amarelo', ...P2 }),
                ret(m - 18, 20, 36, 36, { c: 'azul', ...P2 }),
                ret(m - 18, 20, 36, 36, { c: 'amarelo', ...P2 }),
                poli(
                  [
                    [m, 16],
                    [m + 22, 56],
                    [m - 22, 56],
                  ],
                  { c: 'verde', ...P2 },
                ),
              ][i] +
              txt(x + 101, 42, ['amarelo', 'azul', 'amarelo', 'verde'][i]!, { t: 15, c: 'cinza' })
            )
          }),
        ),
        onde: 'Cartão:',
        r: 'O **cartão C**: é amarelo e não tem círculo. Ele respeita a regra e derruba a frase.',
      },
      {
        p: 'Num jogo, toda fase com chefe tem música rápida. Debinha ouviu música rápida e disse: “Esta fase tem chefe!” Ela pode ter certeza? Explique.',
        linhas: 3,
        r: '**Não.** A regra vai do chefe para a música, e não da música para o chefe. Contraexemplo: uma fase sem chefe e com música rápida. Ela respeita a regra e derruba a conclusão.',
      },
    ],
    jogo: ['basico', 'Um cartão triangular, uma regra'],
  },
  {
    titulo: 'O que uma transformação não consegue mudar',
    assunto: 'O que não muda',
    ideia:
      'Para saber se algo é impossível, procure o que **nenhuma jogada muda**: é o **invariante**. Se o começo e o fim não combinam nisso, não dá para chegar.',
    partes: [
      {
        t: 'O que nenhuma jogada muda',
        antes: [
          'O peão começa na casa **7**. Cada carta anda 2 casas para a frente ou 2 para trás. **Com as cartas certas, ele cai na casa 10, a do prêmio?**',
        ],
        fig: desenho(
          640,
          240,
          'Casas de 3 a 12, com as ímpares pintadas. O peão pula de 7 para 9, de 9 para 11 e de 7 para 5. Embaixo, 7, 9 e 10 bolinhas em pares: em 7 e 9 sobra uma, em 10 não sobra',
          Array.from({ length: 10 }, (_, i) => i + 3)
            .map(
              (n) =>
                ret(casa(n), 66, 56, 44, {
                  c: n === 10 ? 'amarelo' : n % 2 ? 'azulClaro' : 'papel',
                  ...P2,
                }) + txt(casa(n) + 28, 96, n, { t: 22 }),
            )
            .join(''),
          ...[
            [7, 9, '+2', 'azul'],
            [9, 11, '+2', 'azul'],
            [7, 5, '−2', 'coral'],
          ].map(([a, b, s, c]) => {
            const [i, f] = [casa(Number(a)) + 28, casa(Number(b)) + 28]
            const d = f > i ? 5 : -5
            return (
              seta(i + d, 60, f - d, 60, { b: String(c), e: 3.5, curva: 32 }) +
              txt((i + f) / 2, 20, String(s), { t: 18, c: String(c) })
            )
          }),
          estrela(casa(10) + 28, 48, 13),
          pares(60, 146, 7),
          pares(262, 146, 9),
          pares(478, 146, 10),
          txt(99, 204, '7: sobra 1', { t: 18 }),
          txt(314, 204, '9: sobra 1', { t: 18 }),
          txt(530, 204, '10: não sobra', { t: 18 }),
        ),
        depois: [
          'Em pares, o 7 deixa **1 bolinha sozinha**. Andar 2 casas põe ou tira um par inteiro, e ela continua lá. O peão fica sempre em casa **ímpar**, e 10 é par: nunca chega. Jogar 100 vezes não provaria isso; achar o que não muda, sim.',
        ],
      },
      {
        t: 'Tentar muito ou achar o que não muda',
        antes: [
          'Dedé tem 4 fichas e Debinha tem 10. Em cada rodada, 1 ficha passa do monte dela para o dele. **Dá para os montes ficarem com 7 e 8?**',
        ],
        fig: desenho(
          640,
          226,
          'No alto, as 4 fichas de Dedé e as 10 de Debinha, com uma seta de lá para cá. Embaixo, a tabela das rodadas, com a soma sempre 14',
          repetir(4, 4, 25, 0, (x, y) => circ(x, y, 10, { c: 'azulClaro', ...P2 }), 40, 22),
          repetir(10, 10, 25, 0, (x, y) => circ(x, y, 10, { c: 'coralClaro', ...P2 }), 372, 22),
          seta(352, 22, 140, 22, { b: 'azul', e: 3.5 }),
          txt(246, 14, '1 ficha por rodada', { t: 16, c: 'azul' }),
          tabela(
            26,
            48,
            [138, 90, 90, 90, 90, 90],
            [
              ['rodada', 'começo', 1, 2, 3, 4],
              ['Dedé', 4, 5, 6, 7, 8],
              ['Debinha', 10, 9, 8, 7, 6],
              ['soma', 14, 14, 14, 14, 14],
            ],
            { h: 33, t: 18, marca: (l) => (l === 3 ? 'amareloClaro' : null) },
          ),
          txt(320, 210, '7 + 8 = 15, e não 14', { t: 20, c: 'coral' }),
        ),
        depois: [
          'Debinha jogou e anotou: 7 e 8 não apareceu. Mas a tabela só mostra as rodadas jogadas. Dedé olhou a **soma**: a ficha que sai de um monte entra no outro, então ela é sempre 14. Como 7 + 8 = 15, **nunca vai dar**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o invariante errado',
      quem: D,
      diz: 'O 4 é par e fica sempre par. O 11 é ímpar, então nunca aparece!',
      fig: desenho(
        600,
        150,
        'O jogo começa no 4 e soma 3 em cada jogada: 4, 7, 10, 13. A paridade muda, e o resto na divisão por 3 é sempre 1. O 11 deixa resto 2',
        ...[0, 1, 2].map(
          (i) =>
            seta(232 + i * 76, 34, 292 + i * 76, 34, { b: 'azul', e: 3, curva: 11 }) +
            txt(262 + i * 76, 12, '+3', { t: 16, c: 'azul' }),
        ),
        tabela(
          6,
          40,
          [184, 76, 76, 76, 76],
          [
            ['número', 4, 7, 10, 13],
            ['par ou ímpar', 'par', 'ímpar', 'par', 'ímpar'],
            ['resto na divisão por 3', 1, 1, 1, 1],
          ],
          {
            h: 34,
            t: 17,
            marca: (l, c) => (c && l === 1 ? 'coralClaro' : c && l === 2 ? 'verdeClaro' : null),
          },
        ),
        tabela(518, 40, [76], [[11], ['ímpar'], [2]], {
          h: 34,
          t: 17,
          marca: (l) => (l === 2 ? 'amareloClaro' : null),
        }),
      ),
      p: [
        'O jogo começa no 4 e soma 3 em cada jogada. A conclusão está certa, mas o porquê falha: 4 + 3 = 7, que é ímpar.',
        'O que não muda é o **resto na divisão por 3**: 4, 7, 10 e 13 deixam resto 1, e 11 deixa 2.',
      ],
    },
    lembre: 'Antes de usar um invariante, teste: cada jogada conserva mesmo isso?',
    vez: [
      {
        p: 'O placar começa em 6. Cada jogada soma 4 ou tira 2. Ele pode marcar 31? Diga o que não muda.',
        linhas: 2,
        r: '**Não.** O 6 é par, e somar 4 ou tirar 2 mantém o número par. O 31 é ímpar.',
      },
      {
        p: 'Duas caixas têm 9 e 6 bolas. Cada jogada passa 1 bola de uma caixa para a outra. Quais pares podem aparecer: 12 e 3, 8 e 8, 10 e 5?',
        onde: 'Pares:',
        r: 'A soma é sempre 9 + 6 = 15. Podem aparecer **12 e 3** e **10 e 5**. O par 8 e 8 soma 16, então não aparece.',
      },
      {
        p: 'Um jogo começa no 2, e cada jogada soma 5. Debinha disse: “O número fica sempre par.” Ache a falha. Depois explique se dá para chegar ao 34.',
        linhas: 3,
        r: '2 + 5 = 7, que já é ímpar. O que não muda é o resto na divisão por 5, sempre 2. Como 34 = 6 × 5 + 4 deixa resto 4, **não dá para chegar**.',
      },
    ],
    jogo: ['basico', 'Duas peças a menos'],
  },
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Enigmas',
    ideia:
      'Para achar um número escondido, tire dos dois lados o que você já conhece. Só depois reparta. Com várias pistas, comece pela que tem **um símbolo só**.',
    partes: [
      {
        t: 'Tirar o que você já conhece',
        antes: [
          'A balança está reta. De um lado há **3 caixas iguais e 4 pesinhos**. Do outro, **25 pesinhos**. **Quantos pesinhos há em cada caixa?**',
        ],
        fig: desenho(
          640,
          230,
          'Primeira balança: 3 caixas e 4 pesinhos de um lado, 25 do outro. Depois de tirar 4 de cada lado, ficam 3 caixas e 21 pesinhos, em três grupos de 7',
          balanca(
            150,
            118,
            [-57, -27, 3].map((x) => caixaFechada(x, -28)).join('') +
              colunas(34, [2, 2], 13, () => 'coral'),
            colunas(-32, [5, 5, 5, 5, 5], 13, (i, c) => (c === 4 && i > 0 ? 'coral' : 'amarelo')),
            0,
            88,
            66,
          ),
          balanca(
            490,
            118,
            [-48, -14, 20].map((x) => caixaFechada(x, -28)).join(''),
            colunas(-34, [7, 7, 7], 28, () => 'amarelo'),
            0,
            88,
            66,
          ),
          seta(300, 150, 340, 150, { b: 'coral', e: 5 }),
          txt(320, 176, 'tire 4 de', { t: 16, c: 'coral' }),
          txt(320, 196, 'cada lado', { t: 16, c: 'coral' }),
          txt(150, 212, '3c + 4 = 25', { t: 21 }),
          txt(490, 212, '3c = 21, então c = 7', { t: 21 }),
        ),
        depois: [
          'Tire 4 pesinhos de cada prato: a balança continua reta, com 3 caixas e 21 pesinhos. Repartindo 21 em 3 grupos iguais, dá **7**. A letra c guarda o lugar do número escondido, e 3c quer dizer 3 vezes c. Confira: 7 + 7 + 7 + 4 = 25.',
        ],
      },
      {
        t: 'Começar pela pista mais simples',
        antes: [
          'Na mensagem cifrada, cada desenho vale um número. Debinha chutou 5 e 5, que só acerta a segunda pista. **Por onde é melhor começar?**',
        ],
        fig: desenho(
          640,
          200,
          'Três pistas: coração mais coração é 12, coração mais sol é 10, sol mais sol mais coração é 14. Ao lado, as contas: coração 6, sol 4 e a conferência',
          pista(50, 36, [coracao, coracao], 12),
          pista(50, 100, [coracao, sol], 10),
          pista(50, 164, [sol, sol, coracao], 14),
          ...[0, 1, 2].map((i) =>
            seta(302, 36 + i * 64, 344, 36 + i * 64, { b: ['coral', '#b98900', 'verde'][i], e: 4 }),
          ),
          coracao(382, 36),
          txt(412, 43, 'vale 12 ÷ 2 = 6', { t: 20, a: 'start' }),
          sol(382, 100),
          txt(412, 107, 'vale 10 − 6 = 4', { t: 20, a: 'start' }),
          txt(366, 171, 'confira: 4 + 4 + 6 = 14', { t: 20, a: 'start' }),
          certo(612, 164),
        ),
        depois: [
          'Pela primeira pista, que tem um símbolo só: dois corações valem 12, então cada um vale **6**. Na segunda, o sol vale **4**. Confira também a terceira: um chute pode acertar uma pista por sorte, mas os valores certos servem em **todas**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: repartir cedo demais',
      quem: D,
      diz: 'É só repartir os 25 pesinhos pelas 3 caixas!',
      fig: desenho(
        600,
        150,
        'À esquerda, 25 pesinhos em três grupos de 8 e sobra 1. À direita, 4 pesinhos separados e três grupos de 7',
        ...[0, 1, 2].map((g) =>
          repetir(8, 2, 17, 17, (x, y) => unidade(x, y, 15), 30 + g * 58, 14),
        ),
        unidade(212, 65, 15),
        txt(130, 110, '8, 8, 8 e sobra 1', { t: 18 }),
        errado(130, 134, 12),
        traco(
          [
            [286, 6],
            [286, 144],
          ],
          { e: 2, b: 'linha' },
        ),
        repetir(4, 2, 17, 17, (x, y) => unidade(x, y, 15, 'coral'), 322, 48),
        txt(340, 110, 'soltos: 4', { t: 18, c: 'coral' }),
        ...[0, 1, 2].map((g) =>
          repetir(7, 2, 17, -17, (x, y) => unidade(x, y, 15), 412 + g * 58, 65),
        ),
        txt(494, 110, '21 ÷ 3 = 7 em cada', { t: 18 }),
        certo(494, 134, 12),
      ),
      p: [
        'Repartindo os 25, os 4 pesinhos **soltos** entram na conta como se estivessem dentro das caixas. E 25 ÷ 3 nem dá um número inteiro.',
        'Tire os 4 primeiro. Sobram 21 só das caixas, e 21 ÷ 3\u00a0=\u00a0**7**.',
      ],
    },
    lembre: 'Tire dos dois lados o que conhece. Depois reparta e confira.',
    vez: [
      {
        p: 'A balança está reta: 4 caixas iguais e 6 pesinhos de um lado, 38 pesinhos do outro. Quantos pesinhos há em cada caixa?',
        onde: 'Em cada caixa:',
        r: '38 − 6 = 32, e 32 ÷ 4\u00a0=\u00a0**8 pesinhos**. Confira: 4 × 8 + 6 = 38.',
      },
      {
        p: 'Cada desenho vale um número. Quanto valem a estrela, a bola e o quadrado?',
        fig: desenho(
          600,
          64,
          'Três pistas: três estrelas somam 24, estrela mais bola é 13, bola mais bola mais quadrado é 17',
          pista(24, 32, [estrela, estrela, estrela], 24, 50),
          pista(250, 32, [estrela, (x, y) => circ(x, y, 15, { c: 'azul', ...P2 })], 13, 50),
          pista(
            416,
            32,
            [
              (x, y) => circ(x, y, 15, { c: 'azul', ...P2 }),
              (x, y) => circ(x, y, 15, { c: 'azul', ...P2 }),
              (x, y) => ret(x - 14, y - 14, 28, 28, { c: 'coral', ...P2 }),
            ],
            17,
            50,
          ),
        ),
        onde: 'Valores:',
        r: 'Estrela: 24 ÷ 3\u00a0=\u00a0**8**. Bola: 13 − 8\u00a0=\u00a0**5**. Quadrado: 17 − 5 − 5\u00a0=\u00a0**7**.',
      },
      {
        p: 'Debinha resolveu 5c + 10 = 45 assim: “45 ÷ 5 = 9, então c = 9.” Ache o valor certo e explique onde a conta dela falhou.',
        linhas: 3,
        r: 'O certo é **c = 7**: 45 − 10 = 35, e 35 ÷ 5 = 7. Ela repartiu antes de tirar os 10 que já conhecia. Com 9, a conferência falha: 5 × 9 + 10 = 55, e não 45.',
      },
    ],
    jogo: ['basico', 'O número dobrou e ganhou três'],
  },
  {
    titulo: 'Média, mediana e conclusões sustentadas pelos dados',
    assunto: 'Média e mediana',
    ideia:
      'A **mediana** é o valor do meio, com tudo em ordem. A **média** é a soma repartida igualmente. Um valor exagerado puxa a média, mas quase não mexe na mediana.',
    partes: [
      {
        t: 'O valor do meio',
        antes: [
          'Os cinco últimos vídeos de violão de Debinha tiveram 40, 300, 25, 90 e 60 visualizações. Dedé apontou o do meio da lista. **25 representa bem um vídeo dela?**',
        ],
        fig: desenho(
          640,
          216,
          'Na lista como veio, 40, 300, 25, 90 e 60, o do meio é 25. Em ordem, 25, 40, 60, 90 e 300, o do meio é 60',
          txt(128, 40, 'como veio', { t: 18, a: 'end', c: 'cinza' }),
          fileira(150, 10, [40, 300, 25, 90, 60], 'coralClaro'),
          errado(353, 74, 12),
          txt(128, 132, 'em ordem', { t: 18, a: 'end', c: 'cinza' }),
          fileira(150, 102, [25, 40, 60, 90, 300], 'amarelo'),
          chave(152, 302, 156, '2 com menos', { t: 17 }),
          chave(404, 554, 156, '2 com mais', { t: 17 }),
          txt(353, 184, 'mediana', { t: 19 }),
        ),
        depois: [
          'Não: 25 é o **menor** de todos. A lista estava fora de ordem. Do menor para o maior, o do meio é **60**: dois vídeos tiveram menos e dois tiveram mais. Esse valor do meio se chama **mediana**. Primeiro ordene, depois olhe o meio.',
        ],
      },
      {
        t: 'Uma ponta que cresce',
        antes: [
          'Dedé fez 4, 7 e 10 pontos em três partidas. Numa jogada de sorte, os 10 viraram 40. **O que muda mais: a média ou a mediana?**',
        ],
        fig: desenho(
          640,
          232,
          'Duas vezes as três partidas em barras. Com 4, 7 e 10, a média é 7. Com 4, 7 e 40, a média é 17. A barra do meio, a mediana, é 7 nas duas',
          partidas(24, 200, [4, 7, 10], 7),
          partidas(348, 200, [4, 7, 40], 17),
          txt(128, 100, '4 + 7 + 10 = 21', { t: 18 }),
          txt(128, 124, '21 ÷ 3 = 7', { t: 18 }),
          txt(408, 40, '4 + 7 + 40 = 51', { t: 18 }),
          txt(408, 64, '51 ÷ 3 = 17', { t: 18 }),
        ),
        depois: [
          'A **média** é a soma repartida igualmente: pulou de 7 para **17**. A mediana continua **7**, porque o 7 ainda está no meio. A média usa todos os valores; a mediana resiste a uma ponta exagerada. Nenhuma das duas é sempre a melhor.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a média não é o que sempre acontece',
      quem: D,
      diz: 'Minha média é 17. Então faço uns 17 pontos em cada partida!',
      fig: desenho(
        600,
        112,
        'Reta de 0 a 40 com as partidas em 4, 7 e 40. A média, 17, fica longe das três',
        reta40.svg,
        [4, 7, 40]
          .map((n) => circ(reta40.em(n), 58, 9, { c: n === 7 ? 'amarelo' : 'azul', ...P2 }))
          .join(''),
        txt(reta40.em(7), 22, 'mediana 7', { t: 17 }),
        seta(reta40.em(7), 28, reta40.em(7), 46, { b: 'noite', e: 3 }),
        txt(reta40.em(17), 22, 'média 17', { t: 17, c: 'coral' }),
        seta(reta40.em(17), 28, reta40.em(17), 64, { b: 'coral', e: 3 }),
        txt(reta40.em(38), 40, 'a jogada de sorte', { t: 17, a: 'end' }),
      ),
      p: [
        'As partidas foram 4, 7 e 40: **nenhuma** ficou perto de 17. O 40 sozinho puxou a média para cima.',
        'Aqui, a mediana **7** mostra melhor uma partida comum. Antes de concluir, olhe os dados, e não só o resumo.',
      ],
    },
    lembre: 'Mediana: ordene e olhe o meio. Média: some tudo e reparta igual.',
    vez: [
      {
        p: 'Em cinco corridas, Debinha fez 38, 31, 45, 29 e 36 segundos. Qual é a mediana?',
        onde: 'Mediana:',
        r: 'Em ordem: 29, 31, 36, 38 e 45. A mediana é **36 segundos**.',
      },
      {
        p: 'Dedé leu 12, 20 e 16 páginas em três dias. Qual é a média? E se o 20 virar 50, quais ficam sendo a média e a mediana?',
        linhas: 2,
        r: '12 + 20 + 16 = 48, e 48 ÷ 3\u00a0=\u00a0**16**. Com o 50, a soma é 78, e a média vira 78 ÷ 3\u00a0=\u00a0**26**. Em ordem, 12, 16 e 50: a mediana é **16**.',
      },
      {
        p: 'Cinco amigos têm 3, 4, 4, 5 e 44 figurinhas repetidas. A média é 12. Qual número representa melhor o grupo: a média ou a mediana? Explique.',
        linhas: 3,
        r: 'A **mediana, 4**. Quatro dos cinco amigos têm de 3 a 5 figurinhas. A média subiu para 12 só por causa do 44, e ninguém tem perto de 12.',
      },
    ],
    jogo: ['basico', 'Gols repartidos por igual'],
  },
]
