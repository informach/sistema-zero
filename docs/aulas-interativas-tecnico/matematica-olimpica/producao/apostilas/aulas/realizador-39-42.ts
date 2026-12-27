import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  certo,
  circ,
  desenho,
  errado,
  grupo,
  linhas,
  ret,
  reta,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, quadro, solucao } from '../pecas-avancadas'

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

/** Uma nota fiscal pequena, com o valor. */
const notaFiscal = (x: number, y: number, valor: string, c: Cor) =>
  ret(x, y, 96, 58, { c, b: 'noite', e: 2, r: 4 }) +
  txt(x + 48, y + 21, 'nota de', { t: 15, p: 700 }) +
  txt(x + 48, y + 44, valor, { t: 18 })

/** Uma linha "total = divisor × quociente + resto", com as casas alinhadas. */
const CASAS = [150, 288, 426, 560]
const divisao = (y: number, vs: string[], c: Cor[], t = 21) =>
  vs
    .map(
      (v, i) =>
        ret(CASAS[i]! - 48, y, 96, 36, { c: c[i], b: 'noite', e: 2, r: 7 }) +
        txt(CASAS[i]!, y + 25, v, { t }) +
        (i ? txt((CASAS[i - 1]! + CASAS[i]!) / 2, y + 26, ['', '=', '×', '+'][i]!, { t: 22 }) : ''),
    )
    .join('')

/** Os termos de cada linha da divisão pela chave, um por coluna (x³, x², x e número). */
const chaveDaDivisao = (x: number, y: number) => {
  const p = 25
  const col = [x + 44, x + 108, x + 164, x + 212]
  const contas: string[][] = [
    ['x^{3}', '+ 0x^{2}', '+ 2x', '+ 3'],
    ['− x^{3}', '+ 2x^{2}', '', ''],
    ['', '2x^{2}', '+ 2x', ''],
    ['', '− 2x^{2}', '+ 4x', ''],
    ['', '', '6x', '+ 3'],
    ['', '', '− 6x', '+ 12'],
    ['', '', '', '15'],
  ]
  return (
    contas
      .map((l, i) =>
        l
          .map((s, c) =>
            s
              ? txt(col[c]!, y + i * p, s, {
                  t: 18,
                  a: 'end',
                  p: 700,
                  c: i === 6 ? 'coral' : 'noite',
                })
              : '',
          )
          .join(''),
      )
      .join('') +
    [1, 3, 5]
      .map((i) =>
        traco(
          [
            [col[(i - 1) / 2]! - 46, y + i * p + 6],
            [col[Math.min(3, (i + 1) / 2)]! + 2, y + i * p + 6],
          ],
          { e: 1.6 },
        ),
      )
      .join('') +
    traco(
      [
        [x + 224, y - 18],
        [x + 224, y + 8],
        [x + 352, y + 8],
      ],
      { e: 2.4 },
    ) +
    txt(x + 236, y, 'x − 2', { t: 18, a: 'start', p: 700 }) +
    txt(x + 236, y + 30, 'x^{2} + 2x + 6', { t: 18, a: 'start', c: 'azul' })
  )
}

/** Barra de uma semana: os pedidos da semana 1 em amarelo, e os da semana 2 em azul. */
const semana = (n: number, ordem: number[], conta: string) => {
  const y = 22 + (n - 1) * 32
  const u = 17
  const total = ordem.reduce((s, i) => s + (i === 1 ? 2 : 5), 0)
  return (
    txt(84, y + 18, `semana ${n}`, { t: 16, a: 'end', p: 700 }) +
    barra(
      94,
      y,
      25,
      ordem.map((i) => [
        (i === 1 ? 2 : 5) * u,
        i === 1 ? '2' : '5',
        i === 1 ? 'amarelo' : 'azulClaro',
      ]),
      { t: 16 },
    ) +
    txt(94 + total * u + 12, y + 18, total, { t: 19, a: 'start', c: 'coral' }) +
    txt(556, y + 19, conta, { t: 18 })
  )
}

/** Quadrado de pastilhas com a última camada em L pintada. */
const pastilhas = (x: number, chao: number, n: number, l: number) =>
  Array.from({ length: n * n }, (_, i) => {
    const [c, li] = [i % n, Math.floor(i / n)]
    return ret(x + c * l, chao - (li + 1) * l, l, l, {
      c: Math.max(c, li) === n - 1 ? 'amarelo' : 'azulClaro',
      b: 'noite',
      e: 1.6,
    })
  }).join('')

/** Dominó de pé, ou caindo para a direita com o giro dado. */
const domino = (x: number, chao: number, giro: number, c: Cor) =>
  grupo(x, chao, ret(-12, -52, 12, 52, { c, b: 'noite', e: 2, r: 2 }), 1, giro)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Dedução em cadeia e análise de procedimentos',
    assunto: 'Lógica',
    ideia:
      'A regra **se A, então B** garante que todo caso de A é caso de B. Ela nada diz sobre os casos fora de A. E também não garante a **volta**: se B, então A.',
    partes: [
      {
        t: 'Quando a regra vale para todos',
        antes: [
          'No escritório de Débora, toda nota fiscal acima de R$ 1 000 vai para a pasta da auditoria. Chegaram duas: de R$ 1 200 e de R$ 700. **O que a regra garante sobre cada uma?**',
        ],
        fig: desenho(
          640,
          190,
          'A nota de 1 200 reais está no grupo A, das notas acima de mil, e vai para a pasta da auditoria. A nota de 700 está fora do grupo, e a regra não diz para onde ela vai',
          ret(10, 6, 250, 104, { c: 'azulClaro', b: 'azul', e: 3, r: 14 }),
          txt(135, 30, 'A: acima de R$ 1 000', { t: 17, c: 'azul' }),
          notaFiscal(87, 42, 'R$ 1 200', 'papel'),
          seta(268, 60, 392, 60),
          txt(330, 48, 'garantido', { t: 16, c: 'azul' }),
          quadro(400, 30, 230, ['B: pasta da auditoria'], { t: 18, h: 60, fundo: 'verdeClaro' }),
          certo(630, 32, 13),
          notaFiscal(87, 124, 'R$ 700', 'papel'),
          traco(
            [
              [194, 153],
              [392, 153],
            ],
            { b: 'cinza', e: 3, tracejado: true },
          ),
          quadro(400, 124, 230, ['? A regra não diz.'], {
            t: 18,
            h: 58,
            fundo: 'papel',
            b: 'cinza',
          }),
        ),
        depois: [
          'A regra fala de **todas** as notas acima de mil. A de R$ 1 200 é uma delas e vai para a auditoria. Sobre a de R$ 700, a regra se cala: quem decide é outra regra. Se ela valesse só na maioria das vezes, nada estaria garantido.',
        ],
      },
      {
        t: 'A volta da regra',
        antes: [
          'Na loja, todo cliente com o cartão da casa ganha frete grátis. Um cliente ganhou frete grátis. **É certo que ele tem o cartão?**',
        ],
        fig: desenho(
          640,
          184,
          'O grupo de quem tem o cartão fica dentro do grupo de quem ganhou frete grátis. Um cliente da promoção está no grupo do frete, mas fora do grupo do cartão. A ida vale, e a volta não',
          ret(10, 6, 372, 172, { c: 'amareloClaro', b: '#b98900', e: 3, r: 20 }),
          txt(196, 30, 'B: ganhou frete grátis', { t: 17, c: '#8a6500' }),
          ret(26, 44, 188, 120, { c: 'azulClaro', b: 'azul', e: 3, r: 18 }),
          txt(120, 68, 'A: tem o cartão', { t: 17, c: 'azul' }),
          ...[
            [60, 98],
            [104, 118],
            [150, 96],
            [178, 136],
            [76, 142],
            [128, 146],
          ].map(([a, b]) => circ(a!, b!, 7, { c: 'azul', b: 'papel', e: 1.5 })),
          circ(296, 84, 9, { c: 'coral', b: 'papel', e: 1.5 }),
          linhas(296, 114, ['compra grande,', 'sem cartão,', 'na promoção'], { t: 16, p: 700 }),
          quadro(410, 14, 220, ['A regra: se A, então B'], { t: 17, h: 60, fundo: 'verdeClaro' }),
          certo(628, 18, 13),
          quadro(410, 104, 220, ['A volta: se B, então A'], { t: 17, h: 60, fundo: 'coralClaro' }),
          errado(628, 108, 13),
        ),
        depois: [
          'Nos últimos pedidos com frete grátis, André viu quase só clientes com cartão. Isso ajuda a estimar, mas não garante. Débora achou uma compra grande, sem cartão, com frete grátis pela promoção. A regra segue cumprida, e a volta cai com **um só caso**.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o crachá da portaria',
      quem: 'andre',
      diz: 'Mostrou o crachá, então é aluno. Pode entrar no simulado.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Todo aluno matriculado tem crachá.',
          'Uma pessoa mostrou um crachá na portaria.',
          'Quem tem crachá é aluno matriculado.',
          'Então ela é aluna e pode entrar na sala do simulado.',
        ],
        3,
        'Ter crachá não garante ser aluno. Confiro o nome na lista.',
      ),
      p: [
        'A linha 3 é a **volta** da regra, e ninguém a garantiu. Professores e funcionários também têm crachá e cumprem a linha 1 sem ser alunos. Basta um deles para a linha 3 cair.',
        'A volta só valeria com outra regra no prédio: **só** aluno matriculado tem crachá. Sem ela, quem decide é a lista.',
      ],
    },
    lembre: 'Para derrubar a volta, basta **um caso** que cumpre a regra e quebra a volta.',
    vez: [
      {
        p: 'Regra do banco: toda conta com saldo acima de R$ 5 000 fica sem tarifa. A conta de Helena tem R$ 6 200. O que a regra garante?',
        r: 'A conta de Helena está no grupo das que passam de R$ 5 000. A regra garante que ela **fica sem tarifa**.',
      },
      {
        p: 'No mesmo banco, a conta de Júlio também está sem tarifa. É certo que ela tem mais de R$ 5 000? Se não for, descreva um caso que mostre isso.',
        linhas: 2,
        r: '**Não é certo.** Um caso: uma conta de estudante, com R$ 300, isenta por outro motivo. Ela respeita a regra e quebra a volta.',
      },
      {
        p: 'Júlio escreveu: “1. Quem paga a inscrição recebe uma mensagem. 2. Débora recebeu uma mensagem. 3. Logo, ela pagou a inscrição.” Ache a linha que falha e corrija.',
        linhas: 3,
        r: 'Falha a **linha 3**, que usa a volta. A mensagem pode ser, por exemplo, um aviso de que falta pagar. Correção: receber a mensagem não garante o pagamento; é preciso conferir a inscrição.',
      },
    ],
    jogo: ['intermediario', 'Listrado, logo triangular?'],
  },
  {
    titulo: 'Estrutura algébrica para economizar contas',
    assunto: 'Polinômios',
    ideia:
      'Um **polinômio** é uma soma de potências de x multiplicadas por números, como x^{2} + 3x + 1. O resto da divisão dele por x − a é o valor dele em x = a. Não é preciso dividir.',
    partes: [
      {
        t: 'O resto sem dividir',
        antes: [
          'Na lista do cursinho, André lê: qual é o resto da divisão de P(x) = x^{2} + 3x + 1 por x − 2? P(x) é o valor da conta para cada x. **Dá para achar o resto sem dividir?**',
        ],
        fig: desenho(
          640,
          204,
          'Na mesma forma, 17 é 5 vezes 3 mais 2, e P de x é x menos 2 vezes Q de x mais r. Com x igual a 2, o divisor vale zero e sobra o resto: 4 mais 6 mais 1 é 11',
          ...['total', 'divisor', 'quociente', 'resto'].map((s, i) =>
            txt(CASAS[i]!, 15, s, { t: 16, c: 'cinza' }),
          ),
          divisao(22, ['17', '5', '3', '2'], ['papel', 'papel', 'papel', 'amareloClaro']),
          divisao(70, ['P(x)', 'x − 2', 'Q(x)', 'r'], ['papel', 'papel', 'papel', 'amareloClaro']),
          txt(46, 144, 'x = 2', { t: 20, c: 'coral' }),
          divisao(
            118,
            ['P(2)', '0', 'Q(2)', 'r'],
            ['amareloClaro', 'coralClaro', 'coralClaro', 'amareloClaro'],
          ),
          txt(330, 194, 'r = P(2) = 2^{2} + 3 × 2 + 1 = 4 + 6 + 1 = 11', { t: 20, c: 'azul' }),
        ),
        depois: [
          'Em x = 2, o divisor vale zero. A parcela com o quociente some, e **sobra o resto**: 11. Se o divisor for x + 1, quem o zera é −1, e não 1. O resto de x^{3} − x + 5 por x + 1 é, então, −1 + 1 + 5 = 5.',
        ],
      },
      {
        t: 'Trocar x ou dividir',
        antes: [
          'Agora o polinômio é x^{3} + 2x + 3, e o divisor, x − 2. Débora faz a divisão inteira, pela chave. André troca x por 2. **Os dois chegam ao mesmo resto?**',
        ],
        fig: desenho(
          640,
          172,
          'À esquerda, a divisão pela chave de x ao cubo mais 2x mais 3 por x menos 2: quociente x ao quadrado mais 2x mais 6 e resto 15. À direita, a troca de x por 2: 8 mais 4 mais 3 é 15',
          chaveDaDivisao(4, 20),
          quadro(424, 14, 206, ['x = 2', 'x^{3} = 8', '2x = 4', '8 + 4 + 3 = 15'], {
            t: 20,
            h: 140,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'Os dois acham **15**. A chave mostra também o quociente, útil quando você precisa dele. Trocar x dá só o resto, e depressa, com uma condição: o divisor é x menos um número. Com x^{2} − 4, o resto pode ter x, e um valor só não basta.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: duas fórmulas na planilha',
      quem: 'debora',
      diz: 'Deu igual nos dois testes, então posso trocar a fórmula.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a quarta marcada como errada, e a linha certa embaixo. Ao lado, os valores das duas fórmulas para n de 0 a 3: só são iguais em 1 e em 2',
        [
          'Fórmula antiga: 7n + 4.',
          'Fórmula nova: n^{2} + 4n + 6.',
          'Em n = 1, as duas dão 11; em n = 2, 18.',
          'Então elas dão sempre o mesmo.',
        ],
        4,
        'Só coincidem em n = 1 e em n = 2.',
        {
          w: 404,
          ao: [
            tabela(
              430,
              8,
              [48, 76, 76],
              [
                ['n', 'antiga', 'nova'],
                ...[0, 1, 2, 3].map((n) => [n, 7 * n + 4, n * n + 4 * n + 6]),
              ],
              {
                h: 30,
                t: 17,
                marca: (l, c) =>
                  !l || !c ? null : l === 2 || l === 3 ? 'verdeClaro' : 'coralClaro',
              },
            ),
          ],
        },
      ),
      p: [
        'Um terceiro valor já mostra: com n = 0, a antiga dá 4, e a nova, 6. A nova menos a antiga é n^{2} − 3n + 2 = (n − 1)(n − 2), que só vale zero em 1 e em 2.',
        'Dois testes iguais mostram dois pontos em comum, e só isso. Para trocar, as fórmulas têm de dar o mesmo para **todo n** que a planilha usa.',
      ],
    },
    lembre:
      'Para dividir por x − a, troque x por **a** e leia o resto. Por x + a, troque por **−a**.',
    vez: [
      {
        p: 'Qual é o resto da divisão de x^{2} + 5x + 4 por x − 3? Resolva sem dividir.',
        r: 'Troque x por 3: 9 + 15 + 4 = **28**.',
      },
      {
        p: 'E o resto da divisão de x^{3} + 4x^{2} + 1 por x + 2? Diga primeiro por qual número você troca x.',
        linhas: 2,
        r: 'O divisor zera em **−2**. O valor ali é −8 + 4 × 4 + 1 = −8 + 16 + 1 = **9**.',
      },
      {
        p: 'Um frete de n quilos era 3n reais, e a loja testa n^{2} + 2. Com n = 1 e n = 2, deu igual. Júlio já quer trocar a fórmula. Teste outro valor e decida.',
        linhas: 3,
        r: 'Com n = 3, a antiga dá 9, e a nova, 9 + 2 = **11**. As fórmulas são diferentes: só coincidem em 1 e em 2. **Não dá para trocar** sem mudar o preço.',
      },
    ],
    jogo: ['intermediario', 'Resto sem fazer a divisão'],
  },
  {
    titulo: 'Sequências definidas pelo próximo passo',
    assunto: 'Sequências',
    ideia:
      'Numa **sequência**, a_{n} é o termo da posição n. Às vezes, a regra diz como cada termo sai dos anteriores. Para ela andar, é preciso dar também o começo.',
    partes: [
      {
        t: 'A regra do próximo termo',
        antes: [
          'No treino de bicicleta de André, os quilômetros por dia de cada semana são os das duas anteriores somados. Ele começa com 1 e depois 2. **Quantos faz por dia na semana 5?**',
        ],
        fig: desenho(
          640,
          204,
          'Em cima, os termos 1, 2, 3, 5 e 8, cada um a soma dos dois anteriores. Embaixo, a mensalidade de 90 reais no mês 1 com nove aumentos de 5 reais, até 135 no mês 10',
          ...[1, 2, 3, 5, 8].map((v, i) => {
            const x = 60 + i * 130
            return (
              ret(x - 30, 34, 60, 42, {
                c: i < 2 ? 'azulClaro' : i === 4 ? 'amarelo' : 'papel',
                b: 'noite',
                e: 2,
                r: 8,
              }) +
              txt(x, 63, v, { t: 24 }) +
              txt(x, 24, `a_{${i + 1}}`, { t: 18, c: 'cinza' }) +
              (i > 1
                ? txt(x - 65, 62, i === 2 ? '1 + 2 =' : i === 3 ? '2 + 3 =' : '3 + 5 =', {
                    t: 16,
                    c: 'azul',
                  })
                : '')
            )
          }),
          traco(
            [
              [10, 96],
              [630, 96],
            ],
            { e: 1.4, b: 'linha' },
          ),
          reta(
            40,
            160,
            560,
            Array.from({ length: 10 }, (_, i) => [i / 9, String(i + 1)] as [number, string]),
            Array.from({ length: 9 }, (_, i) => ({
              de: i / 9,
              ate: (i + 1) / 9,
              rotulo: '+ 5',
            })),
            13,
          ),
          txt(24, 134, 'R$ 90', { t: 17, a: 'middle' }),
          txt(622, 134, 'R$ 135', { t: 17, a: 'middle', c: 'coral' }),
          txt(320, 210, 'mensalidade da academia, do mês 1 ao mês 10', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Ele faz **8**. Em letras, a_{n+2} = a_{n+1} + a_{n}: é preciso dar os dois primeiros termos. Na academia, a soma é fixa: R$ 90 no mês 1 e R$ 5 a mais por mês. Até o mês 10 são **9 passos**, não 10: 90 + 45 = 135.',
        ],
      },
      {
        t: 'Termo a termo ou pelos dois do começo',
        antes: [
          'No estoque, o pedido de cada semana é a soma dos dois anteriores. A semana 1 teve 2 pacotes, e a semana 2, 5. **Se a semana 1 tivesse 3, quanto mudaria a semana 5?**',
        ],
        fig: desenho(
          640,
          184,
          'Barras das semanas 1 a 5, de 2, 5, 7, 12 e 19 pacotes, montadas só com pedaços de 2, da semana 1, e de 5, da semana 2. Na semana 5 há dois pedaços de 2 e três de 5',
          semana(1, [1], 'a_{1}'),
          semana(2, [2], 'a_{2}'),
          semana(3, [1, 2], 'a_{1} + a_{2}'),
          semana(4, [2, 1, 2], 'a_{1} + 2a_{2}'),
          semana(5, [1, 2, 2, 1, 2], '2a_{1} + 3a_{2}'),
        ),
        depois: [
          'O pedido da semana 1 entra **duas vezes** na semana 5. Um pacote a mais no começo vira 2 a mais lá na frente: de 19 para 21. Termo a termo, seria preciso refazer tudo. A escrita pelos dois do começo mostra quanto cada um pesa.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: os minutos de estudo',
      quem: 'andre',
      diz: 'São dez dias de plano, então são dez aumentos.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Dia 1: 40 minutos de estudo.',
          'Cada dia tem 5 minutos a mais que o anterior.',
          'Até o dia 10 são 10 aumentos: 10 × 5 = 50.',
          'No dia 10, estudo 90 minutos.',
        ],
        3,
        'Do dia 1 ao dia 10 são 9 aumentos: 9 × 5 = 45.',
      ),
      p: [
        'Do dia 1 ao dia 2 há um aumento; do dia 1 ao dia 3, dois. O dia 1 já vem com os 40 minutos, sem aumento. Do termo 1 ao termo n, os passos são sempre **n − 1**.',
        'No dia 10 são 40 + 45 = **85 minutos**. A conta vale enquanto a soma for fixa. Se ele dobrasse o tempo a cada dia, a regra seria outra.',
      ],
    },
    lembre:
      'Do termo 1 ao termo n há **n − 1** passos. Com soma fixa r: a_{n} = a_{1} + (n − 1) × r.',
    vez: [
      {
        p: 'Uma sequência começa com 3 e 4, e cada termo seguinte é a soma dos dois anteriores. Quais são os termos a_{3}, a_{4} e a_{5}?',
        r: '3 + 4 = **7**, 4 + 7 = **11** e 7 + 11 = **18**.',
      },
      {
        p: 'Para quitar uma dívida, Débora paga R$ 120 no primeiro mês e aumenta R$ 15 por mês. Quanto ela paga no mês 12?',
        linhas: 2,
        r: 'Do mês 1 ao mês 12 são 11 aumentos: 120 + 11 × 15 = 120 + 165 = **R$ 285**.',
      },
      {
        p: 'Helena guarda R$ 50 na semana 1 e R$ 10 a mais a cada semana. Júlio calculou que, na semana 20, ela guarda R$ 250. Confira e explique.',
        linhas: 3,
        r: 'Ele contou 20 aumentos. Da semana 1 à semana 20 são **19**: 50 + 19 × 10 = **R$ 240**.',
      },
    ],
    jogo: ['basico', 'Lugares na décima fila'],
  },
  {
    titulo: 'Passar de exemplos para uma prova',
    assunto: 'Indução',
    ideia:
      'Muitos exemplos não provam uma afirmação sobre **todo** número. A prova por **indução** tem duas partes: a base confere o primeiro caso, e o passo leva de cada caso ao seguinte.',
    partes: [
      {
        t: 'Camadas que fecham quadrados',
        antes: [
          'Na loja, André monta um mostruário de pastilhas: começa com 1 e cola faixas em L de 3, 5, 7 pastilhas. O total é sempre um quadrado. **Isso vale para qualquer número de camadas?**',
        ],
        fig: desenho(
          640,
          176,
          'Quadrados de 1, 4, 9 e 16 pastilhas, com a última camada em L pintada. Ao lado, um quadrado de lado k com a camada nova: dois braços de k pastilhas e uma no canto',
          ...[1, 2, 3, 4].map((n) => {
            const x = [14, 72, 146, 244][n - 1]!
            const m = x + (n * 26) / 2
            return (
              pastilhas(x, 118, n, 26) +
              txt(m, 142, `+ ${2 * n - 1}`.replace('+ 1', '1'), { t: 18, c: '#8a6500' }) +
              txt(m, 168, `${n * n} = ${n}^{2}`, { t: 18 })
            )
          }),
          traco(
            [
              [372, 8],
              [372, 170],
            ],
            { e: 1.4, b: 'linha' },
          ),
          ret(420, 40, 104, 104, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(472, 99, 'k × k', { t: 21 }),
          ret(420, 14, 104, 26, { c: 'amarelo', b: 'noite', e: 2 }),
          txt(472, 33, 'k', { t: 19 }),
          ret(524, 40, 26, 104, { c: 'amarelo', b: 'noite', e: 2 }),
          txt(537, 98, 'k', { t: 19 }),
          ret(524, 14, 26, 26, { c: 'coralClaro', b: 'noite', e: 2 }),
          txt(537, 33, '1', { t: 19 }),
          txt(485, 168, 'camada nova: 2k + 1', { t: 18, c: '#8a6500' }),
        ),
        depois: [
          'Num quadrado de lado k, a camada nova tem dois braços de k e uma pastilha no canto: 2k + 1, que é o próximo ímpar. O lado vira k + 1, **qualquer que seja k**. Com n camadas, a soma 1 + 3 + … + (2n − 1) dá n^{2}.',
        ],
      },
      {
        t: 'Muitos casos ou base e passo',
        antes: [
          'Débora testou a soma dos ímpares na planilha, de n = 1 até 100, e deu n^{2} em todas as linhas. **Cem testes provam que vale sempre?**',
        ],
        fig: desenho(
          640,
          184,
          'Uma fila de dominós com os primeiros caindo. Embaixo, a base: o primeiro cai, 1 é 1 ao quadrado. E o passo: cada um derruba o próximo, k ao quadrado mais 2k mais 1 é k mais 1 ao quadrado',
          seta(20, 32, 54, 32, { b: 'coral', e: 4 }),
          ...[54, 40, 23, ...Array.from({ length: 12 }, () => 0)].map((g, i) =>
            domino(70 + i * 36, 74, g, i ? (i < 3 ? 'amarelo' : 'papel') : 'coralClaro'),
          ),
          traco(
            [
              [20, 76],
              [600, 76],
            ],
            { e: 3, b: 'cinza' },
          ),
          txt(612, 58, '…', { t: 26 }),
          quadro(10, 96, 256, ['Base: o primeiro cai', '1 = 1^{2}'], {
            t: 19,
            h: 80,
            fundo: 'coralClaro',
          }),
          quadro(
            284,
            96,
            346,
            ['Passo: cada um derruba o próximo', 'k^{2} + (2k + 1) = (k + 1)^{2}'],
            { t: 19, h: 80, fundo: 'amareloClaro' },
          ),
        ),
        depois: [
          'Não: falta o 101, e todos os seguintes. Na indução, a **base** confere n = 1, e o **passo** mostra que, se vale para k, vale para k + 1. Juntos, cobrem todo n. Só o passo não serve: “n + 1\u00a0=\u00a0n” passa de k para k + 1, mas nunca é verdade.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a fórmula dos primos',
      quem: 'debora',
      diz: 'Testei até 40 na planilha, e todos deram primo. Vale sempre.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a quarta marcada como errada, e a linha certa embaixo',
        [
          'Em n = 1, n^{2} − n + 41 dá 41, que é primo.',
          'Em n = 2, dá 43, que é primo.',
          'Testei na planilha até n = 40: todos primos.',
          'Então a fórmula dá primo para todo n.',
        ],
        4,
        'Dá primo de n = 1 até n = 40. Em n = 41, falha.',
      ),
      p: [
        '**Primo** é o número maior que 1 que só se divide, sem sobra, por 1 e por ele mesmo. Em n = 41, a conta dá 41 × 41 − 41 + 41 = 41 × 41 = **1 681**, que se divide por 41.',
        'Quarenta exemplos levantam uma suspeita, mas não provam. Faltou um passo de k para k + 1, e ele não existe: de 40 para 41, a afirmação falha.',
      ],
    },
    lembre: 'Exemplos sugerem. Para valer para **todo n**, prove a base e o passo.',
    vez: [
      {
        p: 'Um quadrado de pastilhas tem lado 9. Quantas pastilhas tem a camada em L que fecha o quadrado de lado 10?',
        r: '2 × 9 + 1 = **19** pastilhas.',
      },
      {
        p: 'Na soma 1 + 3 + 5 + … + 29, quantas parcelas há? Quanto ela dá?',
        onde: 'Parcelas e soma:',
        linhas: 2,
        r: 'A última parcela é 2n − 1 = 29, e n = 15: são **15 parcelas**. A soma é 15^{2} = **225**.',
      },
      {
        p: 'Júlio testou n^{2} + n + 1 com n = 1, 2 e 3: deu 3, 7 e 13, todos primos. Ele concluiu que a conta dá primo para todo n. Teste o próximo caso e decida.',
        linhas: 3,
        r: 'Em n = 4, a conta dá 16 + 4 + 1 = 21 = 3 × 7, que **não é primo**. Um caso basta: a conclusão é falsa. Três exemplos não eram uma prova.',
      },
    ],
    jogo: ['basico', 'Sete ímpares somados'],
  },
]
