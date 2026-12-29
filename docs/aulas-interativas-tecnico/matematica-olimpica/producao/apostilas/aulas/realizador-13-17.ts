import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  circ,
  desenho,
  malha,
  poli,
  relogio,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  fracao,
  type Ponto,
  quadro,
  rodaDeRestos,
  setores,
  solucao,
} from '../pecas-avancadas'
import { cantos, falta } from './realizador-09-12'

/** Os parafusos de um tamanho, em pé e lado a lado, com a ponta em y = `y`. */
const parafusos = (x: number, y: number, n: number, h: number, c: Cor) =>
  Array.from({ length: n }, (_, i) => {
    const m = x + (i - (n - 1) / 2) * 24
    return (
      ret(m - 4, y - h, 8, h, { c, b: 'noite', e: 2 }) +
      ret(m - 9, y - h - 8, 18, 9, { c, b: 'noite', e: 2, r: 3 })
    )
  }).join('')

/** O botão do cofre depois de `q` quartos de volta. */
const botao = (x: number, y: number, q: number, c: Cor) => {
  const g = (q * Math.PI) / 2
  return (
    circ(x, y, 34, { c, b: 'noite', e: 2.6 }) +
    seta(x, y, x + 27 * Math.sin(g), y - 27 * Math.cos(g), { b: 'noite', e: 4 }) +
    circ(x, y, 5, { c: 'noite' })
  )
}

/** O ponto da espiral depois de `n` quartos de volta. */
const espiral = (n: number): Ponto => {
  const g = (n * Math.PI) / 2
  const r = 14 + n * 2.9
  return [130 + r * Math.sin(g), 112 - r * Math.cos(g)]
}

/** O retângulo de 2 por 3 casas: a coluna do piso, a casa das paredes e as duas que sobram. */
const sacos = (x: number, y: number, n: number) =>
  [0, 1, 2]
    .flatMap((l) =>
      [0, 1].map((c) => {
        const cor = c === 0 ? 'azulClaro' : l === 0 ? 'coralClaro' : 'verdeClaro'
        return (
          ret(x + c * 72, y + l * 38, 72, 38, { c: cor, b: 'noite', e: 2 }) +
          txt(x + c * 72 + 36, y + l * 38 + 26, n, { t: 20 })
        )
      }),
    )
    .join('')

const TELHA = 5.4
const CORES: [string, Cor][] = [
  ['branca', 'papel'],
  ['cinza', 'linha'],
  ['azul', 'azulClaro'],
]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Pior caso',
    ideia:
      'Garantir é dar certo até no **pior caso**: o sorteio mais teimoso, que espalha tudo sem chegar à meta. Ache esse caso e tire mais um.',
    partes: [
      {
        t: 'Sorte não é garantia',
        antes: [
          'Uma caixa tem muitas tampas de três cores. Um cliente quer 4 da mesma cor, e André tira sem olhar. **Quantas ele precisa tirar para ter certeza?**',
        ],
        fig: desenho(
          640,
          194,
          'Três colunas, uma por cor, com três tampas em cada e um lugar vazio em cima, na altura da meta 4. Ao lado, o pior caso: 9 tampas, e a décima completa 4',
          ...CORES.flatMap(([s, c], i) => {
            const x = 114 + i * 92
            return [
              ...[0, 1, 2].map(
                (k) =>
                  circ(x, 148 - k * 38, 17, { c, b: 'noite', e: 2.4 }) +
                  txt(x, 154 - k * 38, k + 1, { t: 16 }),
              ),
              circ(x, 34, 17, { b: 'coral', e: 2.4, tracejado: true }),
              txt(x, 41, '?', { t: 19, c: 'coral' }),
              txt(x, 190, s, { t: 17 }),
            ]
          }),
          txt(76, 40, 'meta 4', { t: 16, a: 'end', c: 'coral' }),
          quadro(376, 14, 256, ['pior caso: 3 × 3 = 9'], { t: 19, h: 46 }),
          quadro(376, 74, 256, ['a próxima completa 4'], { t: 19, h: 46, fundo: 'coralClaro' }),
          quadro(376, 134, 256, ['9 + 1 = 10 tampas'], { t: 19, h: 46, fundo: 'verdeClaro' }),
        ),
        depois: [
          'O pior caso põe 3 de cada cor: 9 tampas, e nenhuma cor com 4. A seguinte, de qualquer cor, completa 4: **10**. Em letras, n × (k − 1) + 1, com n cores e meta k. Tirar 4 iguais de primeira é sorte. A conta garante **pelo menos** 4.',
        ],
      },
      {
        t: 'Mais caixas, a mesma meta',
        antes: [
          'Débora tem notas de 8 fornecedores, misturadas. A auditoria pede 3 do mesmo fornecedor. **Quantas notas garantem?** André desenha o pior caso. Débora faz a conta.',
        ],
        fig: desenho(
          640,
          160,
          'Oito colunas, uma por fornecedor, com duas notas em cada, de 1 a 16. A nota 17 vai para a quinta coluna e completa três. Ao lado, as contas para 8 e para 30 fornecedores',
          ...Array.from(
            { length: 8 },
            (_, i) =>
              [0, 1]
                .map(
                  (k) =>
                    ret(10 + i * 48, 92 - k * 40, 38, 34, { c: 'papel', b: 'noite', e: 2, r: 3 }) +
                    txt(29 + i * 48, 115 - k * 40, i + 1 + k * 8, { t: 17 }),
                )
                .join('') + txt(29 + i * 48, 150, 'ABCDEFGH'[i]!, { t: 16, c: 'cinza' }),
          ),
          ret(202, 12, 38, 34, { c: 'amarelo', b: 'coral', e: 3, r: 3 }),
          txt(221, 35, 17, { t: 17 }),
          traco(
            [
              [6, 130],
              [388, 130],
            ],
            { e: 3 },
          ),
          txt(528, 22, '8 fornecedores', { t: 16, c: 'cinza' }),
          quadro(424, 30, 208, ['8 × 2 + 1 = 17'], { t: 21, h: 44, fundo: 'amareloClaro' }),
          txt(528, 100, '30 fornecedores', { t: 16, c: 'cinza' }),
          quadro(424, 108, 208, ['30 × 2 + 1 = 61'], { t: 21, h: 44 }),
        ),
        depois: [
          'Os dois acham **17**. O desenho mostra por que esse é o pior caso: 2 notas em cada coluna, e a próxima faz 3 em alguma. A conta serve para qualquer número de fornecedores. Com 30, desenhar cansa, e a conta chega na hora: 61.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o parafuso que faltava',
      quem: 'andre',
      diz: 'Três tamanhos, meta três: o menor número que garante é sete.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André com a linha 2 marcada como errada e corrigida. Ao lado, o pior caso de verdade: dois parafusos pequenos, dois médios e o único grande',
        solucao(
          4,
          2,
          404,
          [
            'Muitos pequenos, muitos médios e 1 grande.',
            'Pior caso: 2 de cada tamanho.',
            '3 × 2 + 1 = 7.',
            'O menor número que garante é 7.',
          ],
          { t: 16, errada: 2, nova: 'Só há 1 grande: 2 + 2 + 1 = 5.' },
        ),
        parafusos(456, 118, 2, 28, 'azulClaro'),
        parafusos(532, 118, 2, 48, 'verdeClaro'),
        parafusos(604, 118, 1, 72, 'amarelo'),
        txt(456, 142, 'pequeno', { t: 15 }),
        txt(532, 142, 'médio', { t: 15 }),
        txt(604, 142, 'grande', { t: 15 }),
        txt(530, 166, 'o pior caso tem 5', { t: 16, c: 'verde' }),
      ),
      p: [
        'Só existe **um** parafuso grande: a linha 2 contou com dois. O pior caso tem 5 parafusos, e o sexto completa três iguais. Bastam **6**.',
        'A conta n × (k − 1) + 1 vale quando há pelo menos k − 1 de cada tipo. Senão, conte o que há.',
      ],
    },
    lembre: 'Imagine o pior sorteio e some um. Conte só o que existe na caixa.',
    vez: [
      {
        p: 'Uma caixa tem muitas lâmpadas de 5 marcas. Quantas tirar, sem olhar, para garantir duas da mesma marca?',
        r: 'No pior caso, sai uma de cada marca: 5. Mais uma: **6 lâmpadas**.',
      },
      {
        p: 'Qual é o menor número de funcionários que garante três aniversários no mesmo mês?',
        r: 'São 12 meses e, no pior caso, 2 pessoas em cada: 24. Mais uma: **25 funcionários**.',
      },
      {
        p: 'Uma gaveta tem 10 canetas azuis, 10 pretas e 2 vermelhas. Para garantir 4 da mesma cor, Júlio fez 3 × 3 + 1 = 10. É o menor número? Confira.',
        linhas: 2,
        r: '**Não.** Só há 2 vermelhas: o pior caso é 3 + 3 + 2 = 8. Mais uma: **9 canetas**. Com 10 também dá certo, mas 9 já garantem.',
      },
    ],
    jogo: ['basico', 'Meias na gaveta, sem olhar'],
  },
  {
    titulo: 'Tempo, unidades e escalas',
    assunto: 'Horas e minutos',
    ideia:
      'Uma hora tem **60 minutos**, e a calculadora conta em base dez. Para achar a duração, vá até a hora cheia, some as horas inteiras e junte os minutos que faltam.',
    partes: [
      {
        t: 'A hora tem sessenta minutos',
        antes: [
          'André entrou às 13h50 e saiu às 17h20. Na calculadora, 17,20 − 13,50 = 3,70, mas 3 horas e 70 minutos não existe no relógio. **Quantos minutos ele trabalhou?**',
        ],
        fig: desenho(
          640,
          206,
          'Um relógio marca 13h50 e outro, 17h20. Na linha do tempo entre eles, saltos de 10 minutos até as 14h, 180 minutos até as 17h e 20 minutos até as 17h20',
          relogio(62, 46, 42, 13, 50),
          relogio(586, 46, 42, 17, 20),
          seta(62, 134, 87, 134, { b: 'coral', curva: 14 }),
          seta(87, 134, 536, 134, { b: 'azul', curva: 40 }),
          seta(536, 134, 586, 134, { b: 'coral', curva: 14 }),
          txt(75, 114, '10', { t: 18, c: 'coral' }),
          txt(312, 80, '3 horas = 3 × 60 = 180', { t: 19, c: 'azul' }),
          txt(561, 114, '20', { t: 18, c: 'coral' }),
          traco(
            [
              [40, 142],
              [608, 142],
            ],
            { e: 3 },
          ),
          ...[62, 87, 237, 386, 536, 586].map((x) =>
            traco(
              [
                [x, 136],
                [x, 148],
              ],
              { e: 3 },
            ),
          ),
          txt(70, 168, '13h50', { t: 16, a: 'end' }),
          txt(80, 168, '14h', { t: 16, a: 'start' }),
          txt(237, 168, '15h', { t: 16, c: 'cinza' }),
          txt(386, 168, '16h', { t: 16, c: 'cinza' }),
          txt(536, 168, '17h', { t: 16 }),
          txt(592, 168, '17h20', { t: 16 }),
          txt(320, 202, '10 + 180 + 20 = 210 minutos', { t: 21 }),
        ),
        depois: [
          'São 10 minutos até as 14h, 3 horas inteiras até as 17h e mais 20 minutos: **210 minutos**, ou 3h30. A hora cheia é um bom lugar para parar porque ali os minutos zeram, e dali em diante cada hora vale 60 minutos.',
        ],
      },
      {
        t: 'Pela hora cheia ou desde a meia-noite',
        antes: [
          'No domingo, André fez entregas das 18h35 às 21h20. **Quantos minutos foram?** Débora para na hora cheia. André conta os minutos desde a meia-noite.',
        ],
        fig: desenho(
          640,
          174,
          'À esquerda, a tabela de Débora: 25, 120 e 20 minutos, soma 165. À direita, a conta de André: 1 280 menos 1 115, 165',
          tabela(
            6,
            6,
            [156, 94],
            [
              ['trecho', 'minutos'],
              ['18h35 a 19h', '25'],
              ['19h a 21h', '120'],
              ['21h a 21h20', '20'],
              ['total', '165'],
            ],
            { h: 32, t: 17, marca: (l) => (l === 4 ? 'verdeClaro' : null) },
          ),
          quadro(296, 6, 338, ['21h20: 21 × 60 + 20 = 1 280'], { t: 18, h: 44 }),
          quadro(296, 62, 338, ['18h35: 18 × 60 + 35 = 1 115'], { t: 18, h: 44 }),
          quadro(296, 118, 338, ['1 280 − 1 115 = 165'], { t: 21, h: 48, fundo: 'verdeClaro' }),
        ),
        depois: [
          'Os dois acham **165 minutos**. Desde a meia-noite, vira uma subtração só, boa para a planilha, mas o início e o fim precisam ser no mesmo dia. Das 23h à 1h30, a hora cheia continua servindo: 60 até a meia-noite, mais 90, são 150 minutos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a vírgula da planilha',
      quem: 'debora',
      diz: 'Três vírgula cinco horas: lanço três horas e cinquenta.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 2 marcada como errada e corrigida. Ao lado, um círculo de 60 minutos com a metade pintada: 0,5 hora são 30 minutos',
        solucao(
          4,
          2,
          404,
          [
            'A planilha marca 3,5 horas extras.',
            'O que vem depois da vírgula são os minutos.',
            '3,5 horas são 3 horas e 50 minutos.',
            'Lanço 3h50 no ponto.',
          ],
          { t: 16, errada: 2, nova: 'Multiplico por 60: 0,5 × 60 = 30 min.' },
        ),
        setores(
          528,
          72,
          64,
          [
            [30, 'amareloClaro', '30'],
            [30, 'papel', '30'],
          ],
          22,
        ),
        txt(528, 162, '0,5 hora = 30 min', { t: 17, c: 'verde' }),
      ),
      p: [
        'A planilha escreve a hora em base dez: 0,5 hora é metade de 60 minutos, **30 minutos**. O certo é lançar 3h30.',
        'Para voltar, divida por 60: 15 minutos são 15 ÷ 60 = 0,25 hora.',
      ],
    },
    lembre: 'Hora decimal para minutos: vezes 60. Minutos para hora decimal: dividido por 60.',
    vez: [
      {
        p: 'Um treinamento vai das 8h45 às 11h10. Quantos minutos ele dura?',
        r: 'Até 9h, 15 minutos; até 11h, 2 × 60 = 120; mais 10: **145 minutos**.',
      },
      {
        p: 'Quantos minutos são 1,2 hora? E quanto são 3 horas e 18 minutos em horas, com vírgula?',
        onde: 'Minutos e horas:',
        r: '1,2 × 60 = **72 minutos**. Na volta, 18 ÷ 60 = 0,3: **3,3 horas**.',
      },
      {
        p: 'Um plantão vai das 22h40 às 3h15. Júlio fez 22,40 − 3,15 = 19,25 e anotou mais de 19 horas. Explique o engano e ache a duração.',
        linhas: 3,
        r: 'O plantão passa da meia-noite, e hora não é número decimal. Até 23h, 20 minutos; até 3h, 4 × 60 = 240; mais 15: **275 minutos**, ou 4h35.',
      },
    ],
    jogo: ['basico', 'Duas vírgula cinco horas'],
  },
  {
    titulo: 'Frações com um inteiro de referência',
    assunto: 'Fração do que restou',
    ideia:
      'Uma fração é sempre **de alguma coisa**. Quando o problema diz “do que sobrar”, o inteiro passa a ser o que restou, e não mais o total do começo.',
    partes: [
      {
        t: 'O inteiro muda a cada passo',
        antes: [
          'Chegaram 90 telhas. Um terço vai para uma obra, e metade do que sobrar vai para outra. **Quantas telhas ficam no estoque?**',
        ],
        fig: desenho(
          640,
          180,
          'Três barras. A primeira tem 90 telhas. A segunda separa 30 para a primeira obra e 60 que restam. A terceira, embaixo das 60, separa 30 para a segunda obra e 30 que ficam',
          txt(132, 32, 'o total', { t: 17, a: 'end' }),
          barra(146, 6, 40, [[90 * TELHA, '90 telhas', 'azulClaro']], { t: 20 }),
          fracao(18, 88, 1, 3, { t: 19, c: 'coral' }),
          txt(132, 94, 'do total sai', { t: 17, a: 'end' }),
          barra(
            146,
            68,
            40,
            [
              [30 * TELHA, '30', 'coralClaro'],
              [60 * TELHA, 'restam 60', 'azulClaro'],
            ],
            { t: 20 },
          ),
          fracao(18, 150, 1, 2, { t: 19, c: 'coral' }),
          txt(132, 156, 'do resto sai', { t: 17, a: 'end' }),
          barra(
            146 + 30 * TELHA,
            130,
            40,
            [
              [30 * TELHA, '30', 'coralClaro'],
              [30 * TELHA, 'ficam 30', 'verdeClaro'],
            ],
            { t: 20 },
          ),
          ...[146 + 30 * TELHA, 146 + 90 * TELHA].map((x) =>
            traco(
              [
                [x, 108],
                [x, 130],
              ],
              { b: 'azul', e: 2.4, tracejado: true },
            ),
          ),
        ),
        depois: [
          'Um terço de 90 são 30, e restam 60. A metade é das 60, não das 90: saem mais 30, e ficam **30 telhas**. Numa conta só, 90 × {{2|3}} × {{1|2}} = 30: cada passo multiplica pelo que fica. Vale porque a segunda fração é do que restou.',
        ],
      },
      {
        t: 'O que sobra acompanha o total',
        antes: [
          'De 42 sacos de argamassa, metade vai para o piso, e um terço do que restar, para as paredes. **Quantos sobram? E se fossem 60?** André faz por passos. Débora usa uma fração só.',
        ],
        fig: desenho(
          640,
          184,
          'Dois retângulos de seis casas iguais. Três casas são o piso, uma é a parede e duas sobram. Com 42 sacos, cada casa vale 7 e sobram 14. Com 60, cada casa vale 10 e sobram 20',
          txt(104, 18, '42 sacos', { t: 18 }),
          sacos(32, 28, 7),
          txt(104, 174, 'sobram 14', { t: 19, c: 'verde' }),
          txt(536, 18, '60 sacos', { t: 18 }),
          sacos(464, 28, 10),
          txt(536, 174, 'sobram 20', { t: 19, c: 'verde' }),
          ...(
            [
              ['piso', 'azulClaro'],
              ['paredes', 'coralClaro'],
              ['sobra', 'verdeClaro'],
            ] as [string, Cor][]
          ).map(
            ([s, c], i) =>
              ret(252, 26 + i * 28, 20, 20, { c, b: 'noite', e: 1.8 }) +
              txt(282, 42 + i * 28, s, { t: 17, a: 'start' }),
          ),
          fracao(262, 142, 1, 2, { t: 20 }),
          txt(286, 149, '×', { t: 20 }),
          fracao(310, 142, 2, 3, { t: 20 }),
          txt(334, 149, '=', { t: 20 }),
          fracao(358, 142, 1, 3, { t: 20, c: 'verde' }),
        ),
        depois: [
          'Por passos: 42 − 21 = 21 e 21 − 7 = **14**. Sobram 2 das 6 casas, {{1|3}} do total, e um terço de 42 é 14. Com 60, um terço é 20. Se um passo tirasse uma quantidade fixa, como 2 sacos, a fração única não serviria.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: de quem é a metade',
      quem: 'andre',
      diz: 'Um terço mais metade são cinco sextos. Falta só um sexto.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André com a linha 2 marcada como errada e corrigida. Ao lado, a conta de 270 em três partes de 90: entrega, 30 dias e o que falta',
        solucao(
          4,
          2,
          404,
          [
            'Conta de 270: um terço pago na entrega.',
            'Com a metade, são cinco sextos pagos.',
            'Falta um sexto de 270, que é 45.',
            'Anoto: faltam R$ 45.',
          ],
          { t: 16, errada: 2, nova: 'Metade de 180 é 90: pagos 90 + 90 = 180.' },
        ),
        txt(530, 16, 'a conta de 270', { t: 16 }),
        ...(
          [
            ['na entrega: 90', 'azulClaro'],
            ['em 30 dias: 90', 'azulClaro'],
            ['faltam 90', 'coralClaro'],
          ] as [string, Cor][]
        ).map(
          ([s, c], i) =>
            ret(446, 26 + i * 46, 168, 46, { c, b: 'noite', e: 2 }) +
            txt(530, 55 + i * 46, s, { t: 17 }),
        ),
      ),
      p: [
        'O cliente vai pagar, em 30 dias, metade do **restante**. Depois da entrega restam 180, e metade deles é 90. Faltam 270 − 180 = **R$ 90**.',
        'Só some frações do mesmo inteiro. Aqui, uma é da conta toda; a outra, do que restou.',
      ],
    },
    lembre: 'Antes da conta, pergunte: fração de quê? Do total ou do que restou?',
    vez: [
      {
        p: 'De R$ 2 400, um quarto vai para o aluguel, e um terço do que resta, para o mercado. Quanto vai para o mercado? Quanto sobra?',
        onde: 'Mercado e sobra:',
        r: 'Aluguel: 600; restam 1 800. Mercado: um terço de 1 800, **R$ 600**. Sobram **R$ 1 200**.',
      },
      {
        p: 'Um rolo tem 36 m de fio. Usa-se metade e, depois, um sexto do que restou. Quantos metros sobram? Que fração do rolo é isso?',
        onde: 'Metros e fração:',
        r: '36 − 18 = 18, e 18 − 3 = **15 m**. A fração é {{1|2}} × {{5|6}} = **{{5|12}}** do rolo.',
      },
      {
        p: 'Um tênis de R$ 100 tem desconto de um quinto e, no caixa, mais um quarto do novo preço. O cartaz promete R$ 45 de desconto. Confira.',
        linhas: 3,
        r: '**Não confere.** 100 − 20 = 80, e um quarto de 80 é 20: o preço cai para 60, desconto de **R$ 40**. O cartaz somou 20 + 25, como se o quarto fosse do preço inicial.',
      },
    ],
    jogo: ['intermediario', 'Metade e um terço do resto'],
  },
  {
    titulo: 'O que muda e o que se conserva',
    assunto: 'Giros e rodízios',
    ideia:
      'Num giro ou num rodízio, a volta inteira devolve tudo ao começo. Só o **resto** da divisão muda a posição: ele diz quantos passos andar a partir de agora.',
    partes: [
      {
        t: 'A volta inteira não muda nada',
        antes: [
          'O botão do cofre tem uma marca para cima e gira um quarto de volta a cada clique, no sentido do relógio. **Depois de 19 cliques, para onde a marca aponta?**',
        ],
        fig: desenho(
          640,
          184,
          'Quatro posições do botão. Para cima: 0, 4, 8, 12 e 16 cliques. Direita: 1, 5, 9, 13 e 17. Para baixo: 2, 6, 10, 14 e 18. Esquerda: 3, 7, 11, 15 e 19',
          ...[0, 1, 2, 3].flatMap((q) => {
            const x = 80 + q * 160
            return [
              botao(x, 40, q, q === 3 ? 'amarelo' : 'papel'),
              q < 3 ? seta(x + 46, 40, x + 112, 40, { b: 'azul', e: 2.6 }) : '',
              q < 3 ? txt(x + 78, 28, 'clique', { t: 15, c: 'azul' }) : '',
              txt(x, 100, `resto ${q}`, { t: 17, c: q === 3 ? 'coral' : 'cinza' }),
              txt(x, 126, [0, 1, 2, 3, 4].map((k) => 4 * k + q).join(', '), {
                t: 17,
                c: q === 3 ? 'coral' : 'noite',
              }),
            ]
          }),
          txt(320, 172, '19 = 4 × 4 + 3', { t: 22 }),
        ),
        depois: [
          'Quatro cliques fazem uma volta, e a marca volta para cima. Como 19 = 4 × 4 + 3, são 4 voltas, que não mudam nada, e 3 cliques: a marca aponta para a **esquerda**. Em letras, n = 4 × q + r, com r de 0 a 3.',
        ],
      },
      {
        t: 'De quatro em quatro ou pela divisão',
        antes: [
          'O mostruário de tintas tem 4 faces e gira uma face a cada cliente, a partir da branca. **Quanto ele girou depois de 27 clientes?** Débora conta de 4 em 4. André divide.',
        ],
        fig: desenho(
          640,
          212,
          'Uma espiral com um ponto por cliente: seis voltas inteiras até o 24 e mais três quartos até o 27. Ao lado, 27 é 4 vezes 6 mais 3, e 201 é 4 vezes 50 mais 1',
          traco(
            Array.from({ length: 24 * 8 + 1 }, (_, i) => espiral(i / 8)),
            { b: 'azul', e: 2.4 },
          ),
          traco(
            Array.from({ length: 25 }, (_, i) => espiral(24 + i / 8)),
            { b: 'coral', e: 4 },
          ),
          ...Array.from({ length: 28 }, (_, i) =>
            circ(...espiral(i), i % 4 && i !== 27 ? 2.8 : 4.6, {
              c: i > 24 ? 'coral' : i % 4 ? 'azul' : 'noite',
            }),
          ),
          txt(130, 18, '24', { t: 18 }),
          txt(28, 118, '27', { t: 20, a: 'end', c: 'coral' }),
          txt(300, 30, 'de 4 em 4: 4, 8, 12, 16, 20, 24', { t: 17, a: 'start' }),
          txt(300, 56, '6 voltas e mais 3 clientes', { t: 17, a: 'start', c: 'cinza' }),
          quadro(300, 78, 330, ['27 = 4 × 6 + 3'], { t: 22, h: 50, fundo: 'coralClaro' }),
          quadro(300, 142, 330, ['201 = 4 × 50 + 1'], { t: 22, h: 50 }),
        ),
        depois: [
          'Nos dois jeitos sobram 3: o mostruário parou **3 faces depois** da branca. Quem decide é o 3; o 6 só conta voltas inteiras. Com 201 clientes, contar de 4 em 4 cansa, e a divisão responde logo: resto 1, uma face depois.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o resto zero',
      quem: 'debora',
      diz: 'O resto deu zero, e posição zero não existe. É a quarta pessoa.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 4 marcada como errada e corrigida. Ao lado, o rodízio em roda: Débora, hoje, na posição zero, e as outras três pessoas nas posições 1, 2 e 3',
        solucao(
          4,
          2,
          404,
          [
            'O café roda entre 4 pessoas, uma por dia.',
            'Hoje é o meu dia. E daqui a 28 dias?',
            '28 = 4 × 7 + 0.',
            'Resto zero: o café é da quarta pessoa.',
          ],
          { t: 16, errada: 4, nova: 'Resto zero: ando 0 lugares. O café é meu.' },
        ),
        rodaDeRestos(530, 98, 48, 4, (i) => (i === 0 ? 'amarelo' : null), 18),
        txt(530, 22, 'Débora, hoje', { t: 17, c: 'verde' }),
      ),
      p: [
        'O resto diz quantos lugares **andar a partir de hoje**. Resto zero é não andar: depois de 7 rodadas inteiras, o café volta para Débora.',
        'Numa lista que começa no dia 1, resto zero é o último do bloco. Aqui a contagem parte de hoje, e hoje é a posição zero.',
      ],
    },
    lembre: 'A partir de agora, o resto diz quanto andar. Resto zero: o mesmo lugar.',
    vez: [
      {
        p: 'Uma seta aponta para cima e dá um quarto de volta por minuto, no sentido do relógio. Para onde ela aponta depois de 42 minutos?',
        r: '42 = 4 × 10 + 2: dez voltas e mais dois quartos. Ela aponta **para baixo**.',
      },
      {
        p: 'Agora são 16h. Que horas o relógio vai marcar daqui a 75 horas?',
        r: 'O dia tem 24 horas, e 75 = 24 × 3 + 3. De 16h, ande 3 horas: **19h**.',
      },
      {
        p: 'André, Helena e Júlio fecham a loja em rodízio, nessa ordem, um por dia. Hoje é Helena. Júlio diz que daqui a 30 dias será ele. Confira.',
        linhas: 2,
        r: '**Não será.** 30 = 3 × 10 + 0: são 10 rodadas inteiras, e a vez volta para **Helena**. Júlio fecha no dia seguinte.',
      },
    ],
    jogo: ['basico', 'Daqui a cinquenta horas'],
  },
  {
    titulo: 'Área e perímetro são perguntas diferentes',
    assunto: 'Área e contorno',
    ideia:
      'O **perímetro** mede a borda, em metros. A **área** conta quantos quadrados de 1 m de lado cobrem a superfície, em metros quadrados. Antes da conta, veja qual delas a pergunta pede.',
    partes: [
      {
        t: 'A borda que só dobra',
        antes: [
          'Um canteiro de 5 m por 3 m perde um canto de 2 m por 1 m para a caixa d’água. **Quantos metros de tela cercam o canteiro? Qual é a área de terra?**',
        ],
        fig: desenho(
          640,
          184,
          'O mesmo canteiro duas vezes. À esquerda, só a borda, com os lados 5, 2, 2, 1, 3 e 3: soma 16 metros. À direita, só o chão, com 13 quadrados',
          poli(cantos(58, 26, 38, 5, 3, 2, 1), { b: 'coral', e: 6 }),
          falta(58, 26, 38, 5, 2, 1),
          txt(115, 16, '3', { t: 17 }),
          txt(160, 51, '1', { t: 17 }),
          txt(210, 84, '2', { t: 17 }),
          txt(262, 108, '2', { t: 17 }),
          txt(153, 132, '5', { t: 17 }),
          txt(42, 90, '3', { t: 17 }),
          txt(153, 176, '5 + 2 + 2 + 1 + 3 + 3 = 16 m', { t: 18, c: 'coral' }),
          malha(390, 26, 5, 3, 38, (c, r) => (c > 2 && r < 1 ? null : 'verdeClaro')),
          ret(505, 24, 80, 39, { c: 'fundo' }),
          falta(390, 26, 38, 5, 2, 1),
          txt(485, 176, '15 − 2 = 13 m²', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Saem trechos de 2 m e 1 m e entram outros iguais, para dentro. O perímetro fica em **16 m**, como no retângulo inteiro: 2 × (5 + 3). A área cai de 15 para **13 m²**. Isso vale para recorte num **canto**; no meio de um lado, a borda cresce.',
        ],
      },
      {
        t: 'Somar pedaços ou tirar o que falta',
        antes: [
          'A sala de 8 m por 5 m não tem um canto de 3 m por 2 m, e há um pilar de 1 m por 1 m no meio. **Quanto piso comprar?** André soma pedaços. Débora tira o que falta.',
        ],
        fig: desenho(
          640,
          184,
          'A sala em L com um pilar, duas vezes. À esquerda, cortada em cinco pedaços: 10, 2, 2, 10 e 9. À direita, inteira: 40 menos o canto, 6, menos o pilar, 1',
          ret(42, 8, 135, 54, { c: 'azulClaro', b: 'noite', e: 2.2 }),
          ret(42, 62, 54, 27, { c: 'amareloClaro', b: 'noite', e: 2.2 }),
          ret(96, 62, 27, 27, { c: 'cinza', b: 'noite', e: 2.2 }),
          ret(123, 62, 54, 27, { c: 'amareloClaro', b: 'noite', e: 2.2 }),
          ret(42, 89, 135, 54, { c: 'azulClaro', b: 'noite', e: 2.2 }),
          ret(177, 62, 81, 81, { c: 'verdeClaro', b: 'noite', e: 2.2 }),
          txt(109, 41, '5 × 2 = 10', { t: 18 }),
          txt(69, 82, '2', { t: 18 }),
          txt(150, 82, '2', { t: 18 }),
          txt(109, 122, '5 × 2 = 10', { t: 18 }),
          txt(217, 108, '3 × 3 = 9', { t: 16 }),
          txt(150, 176, '10 + 2 + 2 + 10 + 9 = 33 m²', { t: 18 }),
          poli(cantos(378, 8, 27, 8, 5, 3, 2), { c: 'azulClaro', b: 'noite', e: 2.4 }),
          falta(378, 8, 27, 8, 3, 2, 'coral'),
          ret(432, 62, 27, 27, { c: 'cinza', b: 'coral', e: 3 }),
          txt(553, 42, '− 6', { t: 20, c: 'coral' }),
          txt(467, 82, '− 1', { t: 18, a: 'start', c: 'coral' }),
          txt(486, 124, '8 × 5 = 40', { t: 18 }),
          txt(486, 176, '40 − 6 − 1 = 33 m²', { t: 18 }),
        ),
        depois: [
          'São **33 m²** nos dois. Por causa do pilar, André precisou de 5 pedaços; Débora só tirou mais 1. Somar pedaços serve para toda figura feita de retângulos. Tirar o que falta é mais curto num retângulo com buracos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o recorte no meio',
      quem: 'andre',
      diz: 'Recortar não muda a volta: 5,20 m de perfil bastam.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André com a linha 2 marcada como errada e corrigida. Ao lado, o tampo de 2 metros por 0,60 com o recorte de 0,40 por 0,25 no meio da borda da frente; as duas laterais do recorte aparecem em destaque',
        solucao(
          4,
          2,
          404,
          [
            'Tampo de 2 m por 0,60 m, com um recorte.',
            'Recortar não muda o contorno.',
            '2 + 0,60 + 2 + 0,60 = 5,20 m.',
            'Corto 5,20 m de perfil.',
          ],
          { t: 16, errada: 2, nova: 'No meio, entram 2 laterais de 0,25 m.' },
        ),
        poli(
          [
            [430, 40],
            [630, 40],
            [630, 100],
            [550, 100],
            [550, 75],
            [510, 75],
            [510, 100],
            [430, 100],
          ],
          { c: 'madeiraClara', b: 'noite', e: 2.4 },
        ),
        ...[510, 550].map((x) =>
          traco(
            [
              [x, 75],
              [x, 100],
            ],
            { b: 'coral', e: 6 },
          ),
        ),
        txt(530, 30, '2 m', { t: 15 }),
        txt(436, 60, '0,60 m', { t: 14, a: 'start' }),
        txt(530, 69, '0,40 m', { t: 14 }),
        txt(503, 94, '0,25 m', { t: 14, a: 'end' }),
        txt(557, 94, '0,25 m', { t: 14, a: 'start' }),
        txt(530, 134, '5,20 + 0,50 = 5,70 m', { t: 17, c: 'verde' }),
      ),
      p: [
        'O trecho de 0,40 m que saiu volta no fundo do recorte. As duas laterais são borda nova: 2 × 0,25 = 0,50. O perfil mede **5,70 m**.',
        'Recorte no canto conserva o contorno. No meio de um lado, acrescenta duas vezes o fundo.',
      ],
    },
    lembre: 'Borda em metros, superfície em metros quadrados. Recorte no meio cria borda.',
    vez: [
      {
        p: 'Uma sala de 7 m por 4 m vai ganhar piso e rodapé em toda a volta. Quanto de cada um?',
        onde: 'Piso e rodapé:',
        r: 'Piso é área: 7 × 4 = **28 m²**. Rodapé é borda: 2 × (7 + 4) = **22 m**, sem descontar a porta.',
      },
      {
        p: 'Ache o perímetro e a área deste terreno.',
        fig: desenho(
          600,
          112,
          'Terreno em L: 9 metros embaixo, 5 metros à esquerda, 3 metros à direita e 4 metros no degrau',
          poli(cantos(200, 4, 17.6, 9, 5, 4, 2), { c: 'verdeClaro', b: 'noite', e: 2.6 }),
          txt(279, 109, '9 m', { t: 17 }),
          txt(190, 54, '5 m', { t: 17, a: 'end' }),
          txt(368, 72, '3 m', { t: 17, a: 'start' }),
          txt(323, 32, '4 m', { t: 17 }),
        ),
        onde: 'Perímetro e área:',
        r: 'O recorte é num canto: o perímetro é o do retângulo, 2 × (9 + 5) = **28 m**. Área: 45 − 4 × 2 = **37 m²**.',
      },
      {
        p: 'Uma mesa de 1,50 m por 0,80 m tem, no meio de um lado, um recorte de 0,30 m por 0,10 m de fundo. Júlio tem 4,70 m de fita para a borda. Basta?',
        linhas: 2,
        r: '**Não.** Sem o recorte, 2 × (1,50 + 0,80) = 4,60 m. As laterais acrescentam 2 × 0,10 = 0,20: são **4,80 m**, e faltam 0,10 m.',
      },
    ],
    jogo: ['basico', 'Contorno de um canteiro em L'],
  },
]
