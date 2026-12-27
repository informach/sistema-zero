import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  type Cor,
  cartao,
  circ,
  desenho,
  errado,
  malha,
  poli,
  ret,
  seta,
  tabela,
  txt,
} from '../pecas'
import { alturaDaSolucao, type Ponto, quadro, setores, solucao } from '../pecas-avancadas'
import { mapa, mapaDeSomas } from './realizador-05-08'

/** Pesos lado a lado, apoiados no prato (o prato fica em y = 0). */
const pesos = (l: [string, number, Cor][]) => {
  const total = l.reduce((s, [, w]) => s + w + 3, -3)
  let x = -total / 2
  return l
    .map(([r, w, c]) => {
      const s =
        ret(x, -38, w, 38, { c, b: 'noite', e: 2, r: 5 }) + txt(x + w / 2, -12, r, { t: 19 })
      x += w + 3
      return s
    })
    .join('')
}
const SACO: [string, number, Cor] = ['x', 25, 'madeiraClara']

/** Um passo da conta: a caixa com o número e a seta até a próxima. */
const caixinha = (x: number, y: number, s: string, c: Cor = 'papel') =>
  cartao(x - 32, y - 20, s, { w: 64, h: 40, t: 22, c })
const passo = (x1: number, x2: number, y: number, s: string, c: Cor) =>
  seta(x1, y, x2, y, { b: c }) + txt((x1 + x2) / 2, y - 12, s, { t: 18, c })

/** Um L: o retângulo de `b` por `h` sem o canto de cima à direita, de `cb` por `ch`. */
export const cantos = (
  x: number,
  y: number,
  l: number,
  b: number,
  h: number,
  cb: number,
  ch: number,
): Ponto[] => [
  [x, y],
  [x + (b - cb) * l, y],
  [x + (b - cb) * l, y + ch * l],
  [x + b * l, y + ch * l],
  [x + b * l, y + h * l],
  [x, y + h * l],
]
export const falta = (
  x: number,
  y: number,
  l: number,
  b: number,
  cb: number,
  ch: number,
  c: Cor = 'cinza',
) => ret(x + (b - cb) * l, y, cb * l, ch * l, { b: c, e: 2, tracejado: true })

const CINCO = ['NLLLL', 'LNLLL', 'LLNLL', 'LLLNL', 'LLLLN']
const correios = mapa(452, 134, 36, 4, 3)
const fechado = mapa(190, 92, 38, 5, 2)

const TREINOS: [string, Cor][] = [
  ['perna', 'azulClaro'],
  ['costas', 'verdeClaro'],
  ['peito', 'amareloClaro'],
  ['ombro', 'roxoClaro'],
]
const AREAS: [string, Cor][] = [
  ['matemática', 'azulClaro'],
  ['natureza', 'verdeClaro'],
  ['linguagens', 'amareloClaro'],
]
const sabado = (n: number) => 14 + (n - 10) * 23.6

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Igualdades que se mantêm',
    assunto: 'Equações',
    ideia:
      'O sinal de igual diz que os dois lados valem o mesmo, como uma balança parada. O que você faz com um lado **inteiro** precisa fazer com o outro. Assim a igualdade se mantém.',
    partes: [
      {
        t: 'A balança do rejunte',
        antes: [
          'Na balança da loja, três sacos iguais de rejunte e um balde de 4 kg pesam 22 kg. Chame de **x** o peso de um saco: 3x + 4 = 22. **Quanto pesa um saco?**',
        ],
        fig: desenho(
          640,
          190,
          'Duas balanças em equilíbrio. Na primeira, três sacos x e um balde de 4 contra 22. Tirando 4 dos dois lados, a segunda tem três sacos contra 18',
          balanca(
            148,
            54,
            pesos([SACO, SACO, SACO, ['4', 28, 'coralClaro']]),
            pesos([['22', 78, 'azulClaro']]),
            0,
            80,
            62,
          ),
          txt(148, 146, '3x + 4 = 22', { t: 21 }),
          txt(320, 42, '− 4', { t: 20, c: 'coral' }),
          seta(292, 56, 348, 56, { b: 'coral' }),
          txt(320, 80, 'dos dois', { t: 15, p: 700 }),
          txt(320, 98, 'lados', { t: 15, p: 700 }),
          balanca(492, 54, pesos([SACO, SACO, SACO]), pesos([['18', 64, 'azulClaro']]), 0, 80, 62),
          txt(492, 146, '3x = 18', { t: 21 }),
          txt(492, 182, 'x = 18 ÷ 3 = 6', { t: 21, c: 'verde' }),
        ),
        depois: [
          'Tire 4 kg dos dois pratos: 3x = 18. Os sacos são iguais, e cada um leva um terço: **6 kg**. Para conferir, ponha o valor de volta: 3 × 6 + 4 = 22. Tirar só de um prato faria a balança pender, e o sinal de igual deixaria de valer.',
        ],
      },
      {
        t: 'Tentar valores ou desfazer a conta',
        antes: [
          'André fez 4 entregas de mesmo valor e ganhou R$ 10 de bônus: ao todo, R$ 58. **Quanto valeu cada entrega?** Ele tenta valores. Débora desfaz a conta.',
        ],
        fig: desenho(
          640,
          168,
          'À esquerda, as tentativas 10, 13 e 12. À direita, a conta de ida, vezes 4 e mais 10, e a volta: 58 menos 10, 48, dividido por 4, 12',
          tabela(
            6,
            14,
            [82, 70, 84],
            [
              ['entrega', 'total', ''],
              ...[10, 13, 12].map((v) => {
                const total = 4 * v + 10
                return [v, total, total > 58 ? 'passou' : total < 58 ? 'faltou' : 'bateu']
              }),
            ],
            { h: 35, t: 17, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          caixinha(316, 44, 'x'),
          caixinha(456, 44, '4x'),
          caixinha(598, 44, '58', 'azulClaro'),
          passo(354, 418, 44, '× 4', 'azul'),
          passo(494, 560, 44, '+ 10', 'azul'),
          txt(316, 14, 'a conta', { t: 16, c: 'cinza' }),
          seta(598, 70, 598, 104, { b: 'coral' }),
          caixinha(598, 130, '58', 'azulClaro'),
          caixinha(456, 130, '48'),
          caixinha(316, 130, '12', 'verdeClaro'),
          passo(560, 494, 130, '− 10', 'coral'),
          passo(418, 354, 130, '÷ 4', 'coral'),
          txt(316, 100, 'desfazer', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Os dois chegam a **R$ 12**. Tentar já confere cada palpite, mas pode demorar. Desfazer vai direto, de trás para a frente: o bônus entrou por último, então sai primeiro. Com um bônus maior e o mesmo total, cada entrega valeria menos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a mensalidade do curso de inglês',
      quem: 'andre',
      diz: 'Divido os 700 por quatro e tiro a matrícula: 75 por mês.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha 3 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Matrícula de 100 mais 4 mensalidades iguais: 700 reais.',
            '700 ÷ 4 = 175.',
            'Tiro os 100 da matrícula: 175 − 100 = 75.',
            'Cada mensalidade custa R$ 75.',
          ],
          { t: 16, errada: 3, nova: 'A matrícula também foi dividida: 175 − 25 = 150.' },
        ),
      ),
      p: [
        'Ponha o 75 de volta: 4 × 75 + 100 = 400, e não 700. A linha 2 dividiu tudo por 4, inclusive a matrícula, que ali virou 25. A linha 3 tirou os 100 inteiros.',
        'O jeito seguro é tirar primeiro a parte fixa: 700 − 100 = 600, e 600 ÷ 4 = **R$ 150**. Conferindo: 4 × 150 + 100 = 700.',
      ],
    },
    lembre: 'Tire a parte fixa, reparta o resto e ponha o valor de volta para conferir.',
    vez: [
      {
        p: 'Cinco caixas iguais e uma bandeja de 3 kg pesam juntas 38 kg. Quanto pesa cada caixa?',
        r: '5x + 3 = 38, então 5x = 35 e x = **7 kg**. Conferindo: 5 × 7 + 3 = 38.',
      },
      {
        p: 'Uma corrida custa R$ 6 fixos mais R$ 4 por quilômetro. Débora pagou R$ 50. Escreva a equação e ache quantos quilômetros ela andou.',
        linhas: 2,
        onde: 'Equação e resposta:',
        r: '4x + 6 = 50, então 4x = 44 e x = **11 quilômetros**.',
      },
      {
        p: 'A adesão de R$ 30 e 6 parcelas iguais somam R$ 390. Júlio diz que a parcela é R$ 65. Ponha o valor na conta, confira e corrija se for preciso.',
        linhas: 3,
        r: '6 × 65 + 30 = 420, e não 390: Júlio dividiu a adesão junto. Tirando antes: 390 − 30 = 360, e 360 ÷ 6 = **R$ 60**.',
      },
    ],
    jogo: ['basico', 'O número preso na conta'],
  },
  {
    titulo: 'Caminhos possíveis, curtos e permitidos',
    assunto: 'Caminhos na malha',
    ideia:
      'Numa malha de ruas, andar só para leste e para norte dá sempre o caminho mais curto. O que muda é a ordem dos passos. Para contar, **some os caminhos que chegam a cada esquina**.',
    partes: [
      {
        t: 'Rotas de bicicleta até o cursinho',
        antes: [
          'O cursinho fica 3 quadras para leste e 3 para norte do apartamento de André. Ele quer variar, sempre pelo caminho mais curto. **Quantas rotas ele tem?**',
        ],
        fig: desenho(
          640,
          206,
          'Mapa de 3 quadras por 3 com o número de caminhos em cada esquina, de 1 na partida a 20 no cursinho. Ao lado, a última soma: 10 da esquerda mais 10 de baixo',
          mapaDeSomas(66, 168, 48, 3, 3, {
            r: 17,
            cor: (a, b) =>
              a + b === 6 ? 'amarelo' : a + b === 5 ? 'azulClaro' : a && b ? 'papel' : 'fundo',
          }),
          txt(66, 204, 'apartamento', { t: 16 }),
          txt(236, 30, 'cursinho', { t: 16, a: 'start' }),
          seta(270, 168, 270, 132, { b: 'cinza', e: 2.4 }),
          seta(270, 168, 306, 168, { b: 'cinza', e: 2.4 }),
          txt(270, 122, 'norte', { t: 15, c: 'cinza' }),
          txt(312, 173, 'leste', { t: 15, a: 'start', c: 'cinza' }),
          ...(
            [
              [400, 74, 10, 'azulClaro'],
              [540, 74, 20, 'amarelo'],
              [540, 170, 10, 'azulClaro'],
            ] as [number, number, number, Cor][]
          ).map(
            ([x, y, n, c]) =>
              circ(x, y, 26, { c, b: 'noite', e: 2.4 }) + txt(x, y + 9, n, { t: 25 }),
          ),
          seta(432, 74, 506, 74, { b: 'coral', e: 4 }),
          seta(540, 138, 540, 108, { b: 'coral', e: 4 }),
          txt(400, 34, 'da esquerda', { t: 17, c: 'coral' }),
          txt(500, 176, 'de baixo', { t: 17, a: 'end', c: 'coral' }),
        ),
        depois: [
          'Na borda, só há 1 jeito de chegar. Nas outras esquinas, toda rota entra por baixo ou pela esquerda, nunca pelas duas: por isso as entradas se somam. No cursinho, 10 + 10 = **20 rotas**, todas de 6 quadras. Esquina fechada vale 0.',
        ],
      },
      {
        t: 'Listar as rotas ou escolher os passos',
        antes: [
          'Do escritório à padaria são 4 quadras para leste e 1 para norte. **Quantas rotas há?** Débora desenha cada uma. André escreve filas de 5 passos, com L e N.',
        ],
        fig: desenho(
          640,
          160,
          'As cinco rotas desenhadas e, embaixo de cada uma, a fila de passos: o N vai do primeiro ao quinto lugar',
          ...CINCO.map((p, i) => {
            const x = 16 + i * 126
            const m = mapa(x, 48, 26, 4, 1)
            return (
              m.svg +
              m.rota(p, 'azul') +
              [...p]
                .map((s, k) =>
                  cartao(x - 1 + k * 21.4, 70, s, {
                    w: 20,
                    h: 30,
                    t: 16,
                    c: s === 'N' ? 'amarelo' : 'papel',
                  }),
                )
                .join('') +
              txt(x + 52, 124, `N no ${i + 1}º lugar`, { t: 15, p: 700 })
            )
          }),
          txt(320, 158, '5 lugares para o N: 5 rotas', { t: 20, c: 'verde' }),
        ),
        depois: [
          'São **5** nos dois jeitos. Com 2 quadras para norte, seriam filas de 6 passos com dois N: 15 rotas, muito para desenhar. Escolher os lugares serve quando nenhuma esquina está fechada. Com obra, use o mapa de somas.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a rota com menos curvas',
      quem: 'debora',
      diz: 'Menos curvas, menos caminho: vou sempre pela rota de uma curva só.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 3 marcada como errada e corrigida. Ao lado, a rota A, com uma curva, e a rota B, com quatro, no mapa de 4 quadras por 3',
        solucao(
          4,
          2,
          404,
          [
            '4 quadras para leste e 3 para norte.',
            'Rota A: 1 curva. Rota B: 4 curvas.',
            'Cada curva a mais é caminho a mais.',
            'A rota A é a mais curta.',
          ],
          { t: 16, errada: 3, nova: 'As duas têm 4 + 3 = 7 quadras.' },
        ),
        correios.svg,
        correios.rota('LLLLNNN', 'azul', [0, 0], 3),
        correios.rota('LLNLNNL', 'coral', [0, 0], -3),
        txt(616, 87, 'A', { t: 20, c: 'azul' }),
        txt(541, 87, 'B', { t: 20, c: 'coral' }),
        txt(470, 160, 'escritório', { t: 15 }),
        txt(596, 14, 'Correios', { t: 15 }),
      ),
      p: [
        'Conte as quadras: cada rota tem 4 para leste e 3 para norte. A curva muda a **ordem** dos passos, não o total. A linha 3 usou, sem dizer, que curva custa distância.',
        'A curva pode custar tempo, num cruzamento com semáforo. Mas aí a pergunta é outra.',
      ],
    },
    lembre: 'Só para leste e norte, toda rota mede o mesmo. Conte quadras, não curvas.',
    vez: [
      {
        p: 'A academia fica 2 quadras para leste e 3 para norte de casa. Quantas quadras tem a rota mais curta? Quantas dessas rotas há?',
        onde: 'Quadras e rotas:',
        r: '2 + 3 = **5 quadras**. Pelo mapa de somas, a última esquina recebe 4 + 6 = **10 rotas**.',
      },
      {
        p: 'A esquina com X está fechada. Escreva em cada bolinha quantas rotas chegam a ela.',
        onde: 'Rotas até o fim:',
        fig: desenho(
          600,
          108,
          'Mapa de 5 quadras para leste por 2 para norte, com bolinhas vazias nas esquinas e a esquina 3, 1 fechada',
          fechado.svg,
          ...[0, 1, 2].flatMap((b) =>
            [0, 1, 2, 3, 4, 5].map((a) =>
              circ(...fechado.em(a, b), 13, { c: a + b ? 'papel' : 'amarelo', b: 'noite', e: 2 }),
            ),
          ),
          txt(190, 98, '1', { t: 16 }),
          errado(...fechado.em(3, 1), 14),
          txt(168, 98, 'partida', { t: 16, a: 'end' }),
          txt(402, 22, 'fim', { t: 16, a: 'start' }),
        ),
        r: 'Fila do meio: 1, 2, 3, **0**, 1, 2. Fila de cima: 1, 3, 6, 6, 7, 9. Chegam **9 rotas**.',
      },
      {
        p: 'Num bairro de quadras iguais, o aplicativo mostra duas rotas para o mesmo lugar, as duas só para leste e para norte: 900 m e 1 100 m. É possível? Explique.',
        linhas: 2,
        r: '**Não.** Só para leste e para norte, as duas têm as mesmas quadras em cada direção, então medem o mesmo. A de 1 100 m só pode voltar um trecho, ou a medida está errada.',
      },
    ],
    jogo: ['basico', 'Três passos, quantos trajetos?'],
  },
  {
    titulo: 'Compor sem perder a geometria',
    assunto: 'Áreas por partes',
    ideia:
      '**Área** é quantos quadrados de 1 m de lado cobrem uma superfície. A área do todo é a soma das áreas das partes. Por isso você pode cortar a figura ou completar e tirar o que falta.',
    partes: [
      {
        t: 'O piso da cozinha em L',
        antes: [
          'Um cliente traz a planta da cozinha: um retângulo de 5 m por 6 m, sem um canto de 2 m por 2 m, que é da área de serviço. **De quantos metros quadrados de piso ele precisa?**',
        ],
        fig: desenho(
          640,
          196,
          'Planta quadriculada de 6 por 5 sem o canto de 2 por 2. Ao lado, as contas: 30, menos 4, 26 metros quadrados',
          malha(64, 8, 6, 5, 32, (c, r) => (c > 3 && r < 2 ? null : 'azulClaro')),
          ret(192, 7, 65, 65, { c: 'fundo' }),
          falta(64, 8, 32, 6, 2, 2, 'coral'),
          txt(224, 46, '2 × 2', { t: 18, c: 'coral' }),
          txt(160, 190, '6 m', { t: 18 }),
          txt(52, 94, '5 m', { t: 18, a: 'end' }),
          quadro(330, 12, 290, ['retângulo todo: 5 × 6 = 30'], { t: 18, h: 44, fundo: 'papel' }),
          quadro(330, 66, 290, ['canto que sai: 2 × 2 = 4'], {
            t: 18,
            h: 44,
            fundo: 'coralClaro',
          }),
          quadro(330, 120, 290, ['piso: 30 − 4 = 26 m²'], { t: 20, h: 48, fundo: 'azulClaro' }),
        ),
        depois: [
          'O retângulo tem 5 fileiras de 6 quadrados: em letras, A = b × h, base vezes altura. O canto sai inteiro, e sobram **26 m²**. A conta vale porque as partes não se sobrepõem e tudo está em metros.',
        ],
      },
      {
        t: 'Cortar em partes ou tirar o que falta',
        antes: [
          'A sala nova de Débora também é em L: 8 m por 5 m, sem um canto de 3 m por 2 m. André corta a planta em dois retângulos. Débora completa e tira o canto. **Dá a mesma área?**',
        ],
        fig: desenho(
          640,
          196,
          'A mesma sala em L duas vezes. À esquerda, cortada em 5 por 5 e 3 por 3: 25 mais 9. À direita, completada em 8 por 5, menos o canto de 3 por 2: 40 menos 6',
          txt(142, 14, 'André corta', { t: 17, c: 'azul' }),
          ret(42, 26, 125, 125, { c: 'azulClaro', b: 'noite', e: 2.4 }),
          ret(167, 76, 75, 75, { c: 'verdeClaro', b: 'noite', e: 2.4 }),
          txt(104, 84, '5 × 5', { t: 18 }),
          txt(104, 108, '25', { t: 22 }),
          txt(204, 108, '3 × 3', { t: 18 }),
          txt(204, 132, '9', { t: 22 }),
          txt(142, 184, '25 + 9 = 34 m²', { t: 21 }),
          txt(478, 14, 'Débora completa e tira', { t: 17, c: 'azul' }),
          poli(cantos(378, 26, 25, 8, 5, 3, 2), { c: 'azulClaro', b: 'noite', e: 2.4 }),
          falta(378, 26, 25, 8, 3, 2, 'coral'),
          txt(540, 48, '3 × 2', { t: 18, c: 'coral' }),
          txt(540, 70, '− 6', { t: 20, c: 'coral' }),
          txt(440, 100, '8 × 5 = 40', { t: 18 }),
          txt(478, 168, '8 m', { t: 15, c: 'cinza' }),
          txt(368, 94, '5 m', { t: 15, a: 'end', c: 'cinza' }),
          txt(478, 194, '40 − 6 = 34 m²', { t: 21 }),
        ),
        depois: [
          'Dá: **34 m²** nos dois. Cortar mostra cada pedaço. Tirar o que falta continua fácil quando a peça que sai fica no meio, como um pilar: é só mais uma subtração, e o corte viraria vários retângulos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a tela da horta',
      quem: 'andre',
      diz: 'Tirei um canto da horta, então compro menos metros de tela.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André com a linha 3 marcada como errada e corrigida. Ao lado, a horta de 6 por 4 sem o canto de 2 por 2: os dois lados que saíram e os dois que entraram medem 2 metros cada',
        solucao(
          4,
          2,
          404,
          [
            'A horta tem 4 m por 6 m.',
            'Sem o canto, a área vai de 24 para 20 m².',
            'Tirou área, tirou contorno.',
            'Compro menos tela que antes.',
          ],
          { t: 16, errada: 3, nova: 'Saem 2 + 2 e entram 2 + 2: mesma borda.' },
        ),
        poli(cantos(450, 24, 27, 6, 4, 2, 2), { c: 'verdeClaro', b: 'noite', e: 4 }),
        falta(450, 24, 27, 6, 2, 2, 'coral'),
        txt(585, 16, '2 m', { t: 15, c: 'coral' }),
        txt(617, 56, '2 m', { t: 15, a: 'start', c: 'coral' }),
        txt(552, 56, '2 m', { t: 15, a: 'end' }),
        txt(585, 96, '2 m', { t: 15 }),
        txt(531, 152, '6 m', { t: 15, c: 'cinza' }),
        txt(442, 84, '4 m', { t: 15, a: 'end', c: 'cinza' }),
      ),
      p: [
        'Siga a borda. Antes: 4 + 6 + 4 + 6 = 20 m. Sem o canto, dois trechos de 2 m saem e outros dois entram, virados para dentro: continua **20 m**, a mesma tela.',
        'A área conta os quadrados de dentro; o contorno mede a borda. Um pode mudar sem o outro.',
      ],
    },
    lembre: 'O todo é a soma das partes. Área menor não garante contorno menor.',
    vez: [
      {
        p: 'Uma parede de 6 m por 3 m tem uma porta de 1 m por 2 m. Qual é a área a pintar?',
        r: '6 × 3 = 18 e 1 × 2 = 2. Sobram 18 − 2 = **16 m²**.',
      },
      {
        p: 'Calcule a área da varanda de dois jeitos: cortando em retângulos e tirando o que falta.',
        fig: desenho(
          600,
          112,
          'Varanda em L: 7 metros embaixo, 4 metros à esquerda, 2 metros à direita e 3 metros no degrau',
          poli(cantos(200, 4, 22, 7, 4, 3, 2), { c: 'azulClaro', b: 'noite', e: 2.6 }),
          txt(277, 109, '7 m', { t: 17 }),
          txt(190, 54, '4 m', { t: 17, a: 'end' }),
          txt(364, 76, '2 m', { t: 17, a: 'start' }),
          txt(321, 41, '3 m', { t: 17 }),
        ),
        linhas: 2,
        r: 'Tirando: 7 × 4 = 28, e o canto que falta tem 3 × 2 = 6: **22 m²**. Cortando: 4 × 4 + 3 × 2 = 16 + 6 = **22 m²**.',
      },
      {
        p: 'Um jardim de 7 m por 5 m perde um canto de 3 m por 1 m. Júlio diz que a área e a cerca diminuem. Confira as duas medidas.',
        linhas: 2,
        onde: 'Área e cerca:',
        r: 'A área diminui: 35 − 3 = **32 m²**. A cerca não: 7 + 5 + 7 + 5 = **24 m** antes e depois, porque os trechos de 3 m e 1 m só viram para dentro.',
      },
    ],
    jogo: ['basico', 'Canteiro com um canto faltando'],
  },
  {
    titulo: 'Padrões em números, tabelas e desenhos',
    assunto: 'Ciclos e distância',
    ideia:
      'Num ciclo, blocos inteiros não mudam nada. Duas posições têm o mesmo elemento quando a **distância** entre elas é um número inteiro de blocos.',
    partes: [
      {
        t: 'O treino do dia vinte e oito',
        antes: [
          'A academia de Débora alterna quatro treinos, um por dia: perna, costas, peito e ombro. O dia 1 foi de perna. **Que treino cai no dia 31? E no dia 28?**',
        ],
        fig: desenho(
          640,
          196,
          'Roda de quatro treinos com os restos 1, 2, 3 e 0. Ao lado, os dias 25 a 32 em dois blocos de quatro: o 28 é ombro e o 31 é peito',
          setores(
            128,
            98,
            76,
            TREINOS.map(([s, c]) => [1, c, s]),
            16,
          ),
          txt(206, 34, 'resto 1', { t: 16, a: 'start', c: 'cinza' }),
          txt(206, 172, 'resto 2', { t: 16, a: 'start', c: 'cinza' }),
          txt(50, 172, 'resto 3', { t: 16, a: 'end', c: 'cinza' }),
          txt(50, 34, 'resto 0', { t: 16, a: 'end', c: 'cinza' }),
          ...Array.from({ length: 8 }, (_, i) => {
            const x = 300 + (i % 4) * 82
            const y = i < 4 ? 24 : 112
            const n = 25 + i
            const forte = n === 28 || n === 31
            return (
              ret(x + 2, y, 78, 44, {
                c: TREINOS[i % 4]![1],
                b: forte ? 'coral' : 'noite',
                e: forte ? 5 : 2,
                r: 4,
              }) + txt(x + 41, y + 30, n, { t: 22 })
            )
          }),
          txt(302, 14, '7º bloco', { t: 15, a: 'start', c: 'cinza' }),
          txt(626, 90, '28 = 4 × 7 + 0', { t: 17, a: 'end', c: 'coral' }),
          txt(302, 102, '8º bloco', { t: 15, a: 'start', c: 'cinza' }),
          txt(626, 180, '31 = 4 × 7 + 3', { t: 17, a: 'end', c: 'coral' }),
        ),
        depois: [
          'O dia 31 deixa resto 3: é o terceiro treino, **peito**. O dia 28 deixa resto 0: ele fecha o sétimo bloco, e quem fecha o bloco é o **último** treino, ombro. A perna só volta no dia 29. A conta vale porque o bloco começa no dia 1.',
        ],
      },
      {
        t: 'Contar de bloco em bloco ou olhar a diferença',
        antes: [
          'As revisões de sábado alternam matemática, natureza e linguagens. O sábado 10 foi de matemática. **Que área cai no sábado 35?** Débora pula de 3 em 3. André olha a diferença.',
        ],
        fig: desenho(
          640,
          166,
          'Fita com os sábados de 10 a 35, uma cor para cada área. Oito saltos de 3 levam do 10 ao 34, de matemática, e mais 1 leva ao 35, de natureza',
          ...Array.from({ length: 8 }, (_, i) => {
            const [a, b] = [sabado(10 + 3 * i) + 11.8, sabado(13 + 3 * i) + 11.8]
            return (
              seta(a + 2, 48, b - 2, 48, { b: 'azul', e: 2.4, curva: 13 }) +
              txt((a + b) / 2, 26, '+ 3', { t: 15, c: 'azul' })
            )
          }),
          seta(sabado(34) + 13, 48, sabado(35) + 12, 48, { b: 'coral', e: 2.4, curva: 8 }),
          txt(sabado(35) + 4, 26, '+ 1', { t: 15, c: 'coral' }),
          ...Array.from({ length: 26 }, (_, i) =>
            ret(sabado(10 + i), 54, 23.6, 36, { c: AREAS[i % 3]![1], b: 'noite', e: 1.4 }),
          ),
          ...Array.from({ length: 26 }, (_, i) =>
            txt(sabado(10 + i) + 11.8, 77, 10 + i, { t: 14 }),
          ),
          ret(sabado(35), 54, 23.6, 36, { b: 'coral', e: 4 }),
          ...AREAS.map(
            ([s, c], i) =>
              ret(90 + i * 170, 106, 20, 20, { c, b: 'noite', e: 1.6 }) +
              txt(118 + i * 170, 122, s, { t: 16, a: 'start', p: 700 }),
          ),
          txt(320, 160, '35 − 10 = 25 = 3 × 8 + 1', { t: 21 }),
        ),
        depois: [
          'Pulando, chega-se ao 34, ainda matemática; o 35 vem depois. Pela diferença, são 25 sábados: 8 blocos de 3, que não mudam a área, e sobra 1. Os dois acham **natureza**, mas a diferença vai direto a qualquer sábado.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o boleto de trinta em trinta dias',
      quem: 'debora',
      diz: 'Trinta dias é um mês. O próximo boleto cai de novo numa segunda.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 3 marcada como errada e corrigida. Ao lado, os 30 dias em semanas a partir da terça: o 28 cai na segunda e o 30, na quarta',
        solucao(
          4,
          2,
          404,
          [
            'O boleto vence a cada 30 dias.',
            'O deste mês venceu numa segunda-feira.',
            '30 dias é um mês, e o mês fecha semanas.',
            'O próximo vence de novo numa segunda.',
          ],
          { t: 16, errada: 3, nova: '30 = 7 × 4 + 2: o dia anda 2.' },
        ),
        ...['ter', 'qua', 'qui', 'sex', 'sáb', 'dom', 'seg'].map((d, i) =>
          txt(444 + i * 29, 16, d, { t: 13, c: i === 6 ? 'azul' : 'cinza' }),
        ),
        ...Array.from({ length: 30 }, (_, i) => {
          const [x, y] = [430 + (i % 7) * 29, 24 + Math.floor(i / 7) * 27]
          return (
            ret(x, y, 28, 26, {
              c: i > 27 ? 'coralClaro' : i % 7 === 6 ? 'azulClaro' : 'papel',
              b: 'cinza',
              e: 1.2,
            }) + txt(x + 14, y + 18, i + 1, { t: 14 })
          )
        }),
      ),
      p: [
        'A semana é um bloco de 7 dias. Em 30 dias cabem 4 semanas, que não mudam o dia, e sobram 2, que mudam: o próximo vence na **quarta-feira**.',
        'O dia da semana só se repete quando a distância é múltiplo de 7, isto é, um número inteiro de semanas. Para cair sempre na segunda, o prazo teria de ser de 28 dias, por exemplo.',
      ],
    },
    lembre: 'Blocos inteiros não mudam nada; a **sobra** diz quantos lugares andar.',
    vez: [
      {
        p: 'Uma equipe alterna os turnos: manhã, tarde e noite, um por semana. A semana 1 foi de manhã. Que turno cai na semana 23? E na 24?',
        onde: 'Semanas 23 e 24:',
        r: '23 = 3 × 7 + 2: segundo turno, **tarde**. 24 = 3 × 8 + 0: fecha o bloco, **noite**.',
      },
      {
        p: 'André tem folga de 5 em 5 dias, e o dia 12 foi de folga. O dia 47 é de folga? E o dia 63?',
        onde: 'Dias 47 e 63:',
        r: '47 − 12 = 35, que são 7 blocos de 5: **é folga**. 63 − 12 = 51 = 5 × 10 + 1: **não é**; a folga foi no dia 62.',
      },
      {
        p: 'Hoje é sexta-feira, e um prazo vence daqui a 90 dias. Júlio diz: “são três meses certos, então cai numa sexta”. Confira.',
        linhas: 2,
        r: 'Não cai. 90 = 7 × 12 + 6: depois de 12 semanas, sobram 6 dias. Sexta mais 6 dias é **quinta-feira**.',
      },
    ],
    jogo: ['intermediario', 'Cabine no minuto dezenove'],
  },
]
