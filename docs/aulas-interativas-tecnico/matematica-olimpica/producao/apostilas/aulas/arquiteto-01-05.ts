import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  camiseta,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  linhas,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { quadro, solucao } from '../pecas-avancadas'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/**
 * A revisão com critério: o problema numa faixa e, embaixo, a solução em linhas com a linha errada
 * marcada. `nova` é a linha refeita; `ao` põe um desenho ao lado da solução, que então fica com `w`.
 */
export function revisao(
  problema: string[],
  ls: string[],
  o: { errada: number; nova?: string; t?: number; w?: number; ao?: (y: number) => string },
) {
  const t = o.t ?? (problema.length > 1 ? 15 : 16)
  const topo = problema.length * t * 1.25 + 12
  const altura = topo + 7 + (ls.length + (o.nova ? 1 : 0)) * (t * 1.75 + 5)
  return desenho(
    640,
    altura,
    `O problema: ${problema.join(' ')} A solução em ${ls.length} linhas, com a linha ${o.errada} marcada como errada${o.nova ? ' e refeita embaixo' : ''}`,
    ret(10, 0, 620, topo, { c: 'azulClaro', r: 7 }),
    linhas(24, 6 + t * 0.98, problema, { t, a: 'start', p: 700 }),
    solucao(10, topo + 7, o.w ?? 620, ls, { t, errada: o.errada, nova: o.nova }),
    o.ao?.(topo + 7) ?? '',
  )
}

/** Três cartões nas casas da centena, da dezena e da unidade, com a conta do valor ao lado. */
const nasCasas = (
  x: number,
  y: number,
  algarismos: string[],
  cores: Cor[],
  valor: string,
  w = 40,
  h = 44,
) =>
  algarismos
    .map((a, i) => cartao(x + i * (w + 5), y, a, { c: cores[i], w, h, t: h * 0.58 }))
    .join('') + txt(x + 3 * (w + 5) + 8, y + h * 0.66, valor, { t: 19, a: 'start' })

const golpes = ['pulo', 'soco', 'escudo', 'giro']
/** As posições em linhas de quatro: cada coluna é um golpe e um resto. */
const grade = (x: number, y: number, blocos: number, w: number, h: number) =>
  golpes
    .map(
      (g, c) =>
        ret(x + c * w, y, w, 42, { c: 'azulClaro', b: 'cinza', e: 1.4 }) +
        txt(x + (c + 0.5) * w, y + 18, g, { t: 17 }) +
        txt(x + (c + 0.5) * w, y + 36, `resto ${(c + 1) % 4}`, { t: 14, c: 'cinza' }),
    )
    .join('') +
  Array.from({ length: blocos * 4 }, (_, i) => {
    const [c, l] = [i % 4, Math.floor(i / 4)]
    const n = i + 1
    const cor: Cor = n === 30 ? 'amarelo' : n === 14 || n === 24 ? 'coralClaro' : 'papel'
    return (
      ret(x + c * w, y + 42 + l * h, w, h, { c: cor, b: 'linha', e: 1.4 }) +
      txt(x + (c + 0.5) * w, y + 42 + (l + 0.74) * h, n, { t: 16, p: n === 30 ? 900 : 700 })
    )
  }).join('') +
  Array.from({ length: blocos }, (_, l) =>
    txt(x - 10, y + 42 + (l + 0.74) * h, `bloco ${l + 1}`, { t: 14, a: 'end', c: 'cinza' }),
  ).join('')

const musicas: [string, Cor][] = [
  ['funk', 'azulClaro'],
  ['rock', 'amareloClaro'],
  ['samba', 'verdeClaro'],
]
/** Um bloco da playlist: as três músicas com a posição em cima e o resto embaixo. */
const blocoDeMusicas = (x: number, y: number, bloco: number, w: number) =>
  chave(x + 4, x + 3 * w - 4, y - 6, `bloco ${bloco}`, { acima: true, t: 16 }) +
  musicas
    .map(([nome, cor], i) => {
      const n = (bloco - 1) * 3 + i + 1
      const fecha = i === 2
      return (
        ret(x + i * w, y, w, 62, { c: cor, b: 'noite', e: fecha ? 4 : 2, r: 6 }) +
        txt(x + (i + 0.5) * w, y + 27, n, { t: 22 }) +
        txt(x + (i + 0.5) * w, y + 50, nome, { t: 16, p: 700 }) +
        txt(x + (i + 0.5) * w, y + 84, `resto ${n % 3}`, { t: 15, c: fecha ? 'coral' : 'cinza' })
      )
    })
    .join('')

/** A figura de cada lugar do bloco de cinco. */
const figurasDoBloco = 'CCQCT'
const figuraDaFila = (x: number, y: number, tipo: string) =>
  tipo === 'C'
    ? circ(x, y, 15, { c: 'azulClaro', b: 'noite', e: 2 })
    : tipo === 'Q'
      ? ret(x - 14, y - 14, 28, 28, { c: 'amareloClaro', b: 'noite', e: 2 })
      : poli(
          [
            [x, y - 16],
            [x + 17, y + 14],
            [x - 17, y + 14],
          ],
          { c: 'verdeClaro', b: 'noite', e: 2 },
        )

const camisetas: [string, Cor][] = [
  ['branca', 'papel'],
  ['azul', 'azulClaro'],
  ['amarela', 'amarelo'],
  ['verde', 'verdeClaro'],
]
/** A árvore da camiseta, de cima para baixo: 4 camisetas, 2 estampas em cada uma, 2 posições em cada estampa. */
const arvoreDaCamiseta = (x: number, p: number) =>
  camisetas
    .map(([, cor], i) => {
      const cx = x + (i * 4 + 2) * p
      return [0, 1]
        .map((e) => {
          const ex = x + (i * 4 + e * 2 + 1) * p
          const branca = e === 0
          return (
            traco(
              [
                [cx, 56],
                [ex, 88],
              ],
              { e: 2, b: 'cinza' },
            ) +
            [0, 1]
              .map((k) => {
                const fx = x + (i * 4 + e * 2 + k + 0.5) * p
                return (
                  traco(
                    [
                      [ex, 100],
                      [fx, 134],
                    ],
                    { e: 2, b: 'cinza' },
                  ) +
                  (i === 0 && branca ? errado(fx, 147, 12) : txt(fx, 153, k ? 'C' : 'F', { t: 17 }))
                )
              })
              .join('') +
            circ(ex, 96, 12, { c: branca ? 'papel' : 'coral', b: 'noite', e: 2 })
          )
        })
        .concat(camiseta(cx, 30, cor, 0.95))
        .join('')
    })
    .join('')

const sucos = ['laranja', 'uva']
/** A tabela dos combos: as linhas são os sanduíches e as colunas, os sucos. */
const combos = (x: number, y: number, w: number, h: number) =>
  ['atum', 'queijo', 'frango']
    .map((s, l) => {
      const cy = y + 34 + l * h
      return (
        ret(x, cy, 96, h, { c: 'azulClaro', b: 'cinza', e: 1.4 }) +
        txt(x + 48, cy + h / 2 + 6, s, { t: 17 }) +
        Array.from({ length: 5 }, (_, c) => {
          const nao = l === 0 && c < 2
          const cx = x + 96 + c * w
          return (
            ret(cx, cy, w, h, { c: nao ? 'coralClaro' : 'papel', b: 'cinza', e: 1.4 }) +
            (nao ? errado(cx + w / 2, cy + h / 2, 11) : certo(cx + w / 2, cy + h / 2, 9))
          )
        }).join('') +
        txt(x + 96 + 5 * w + 14, cy + h / 2 + 7, l ? '5' : '3', { t: 20, a: 'start' })
      )
    })
    .join('') +
  sucos
    .map(
      (s, c) =>
        ret(x + 96 + c * w, y, w, 34, { c: 'azulClaro', b: 'cinza', e: 1.4 }) +
        txt(x + 96 + (c + 0.5) * w, y + 23, s, { t: 16 }),
    )
    .join('') +
  ret(x + 96 + 2 * w, y, 3 * w, 34, { c: 'azulClaro', b: 'cinza', e: 1.4 }) +
  txt(x + 96 + 3.5 * w, y + 23, 'os outros três sucos', { t: 16 })

/** Pulseira vista de frente. */
const pulseira = (x: number, y: number, c: Cor) =>
  circ(x, y, 16, { b: 'noite', e: 11 }) + circ(x, y, 16, { b: c, e: 7 })
const LARANJA: Cor = '#f28c28'

const gemas: Cor[] = ['azul', 'verde', 'amarelo', 'coral', 'roxo', 'madeira']
const gema = (x: number, y: number, c: Cor) =>
  poli(
    [
      [x - 18, y - 6],
      [x - 10, y - 18],
      [x + 10, y - 18],
      [x + 18, y - 6],
      [x, y + 18],
    ],
    { c, b: 'noite', e: 2 },
  ) +
  traco(
    [
      [x - 18, y - 6],
      [x + 18, y - 6],
    ],
    { e: 1.6 },
  )

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'Valor da casa',
    ideia:
      'Um teste que dá certo não prova uma regra. Com **letras** no lugar dos algarismos, uma conta só mostra se a regra vale para quaisquer cartões.',
    partes: [
      {
        t: 'A regra que o robô precisa seguir',
        antes: [
          'O robô de Dedé monta o maior número com três cartões: maior na centena, segundo na dezena, menor na unidade. Com 3, 8 e 1, deu 831. **Um teste certo prova a regra?**',
        ],
        fig: desenho(
          640,
          206,
          'Os cartões 8, 3 e 1 formam 831; trocando a centena com a dezena, formam 381, que é 450 a menos. Ao lado, a mesma troca com as letras a, b e c',
          txt(150, 16, 'com os números 8, 3 e 1', { t: 16, c: 'cinza' }),
          nasCasas(30, 30, ['8', '3', '1'], ['azulClaro', 'amareloClaro', 'papel'], '= 831'),
          nasCasas(30, 96, ['3', '8', '1'], ['amareloClaro', 'azulClaro', 'papel'], '= 381'),
          txt(150, 172, '831 − 381 = 450', { t: 19 }),
          txt(150, 197, '= 90 × (8 − 3)', { t: 19, c: 'azul' }),
          traco(
            [
              [292, 8],
              [292, 200],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(470, 16, 'com quaisquer cartões a, b e c', { t: 16, c: 'cinza' }),
          nasCasas(
            322,
            30,
            ['a', 'b', 'c'],
            ['azulClaro', 'amareloClaro', 'papel'],
            '= 100a + 10b + c',
          ),
          nasCasas(
            322,
            96,
            ['b', 'a', 'c'],
            ['amareloClaro', 'azulClaro', 'papel'],
            '= 100b + 10a + c',
          ),
          txt(470, 172, '90a − 90b', { t: 19 }),
          txt(470, 197, '= 90 × (a − b)', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Ainda não: é um caso só. Com letras, trocar a centena com a dezena tira 90 × (a − b), positivo sempre que **a > b**. Entre a dezena e a unidade é igual, com 9 no lugar de 90. Por isso, a regra vale para quaisquer cartões.',
        ],
      },
      {
        t: 'Dois cartões iguais',
        antes: [
          'No treino, os cartões são 4, 4 e 1. Dedé lista todas as ordens, e Debinha olha o valor de cada casa. **Por que a lista tem só três números, e não seis?**',
        ],
        fig: desenho(
          640,
          190,
          'As seis ordens dos cartões 4 azul, 4 amarelo e 1, em pares que formam o mesmo número. Ao lado, 441 aberto em 400, 40 e 1',
          txt(140, 16, 'Dedé: todas as ordens', { t: 17, c: 'cinza' }),
          ...['441', '414', '144'].map((n, i) => {
            const y = 32 + i * 54
            const fila = (x: number, primeiro: Cor, segundo: Cor) => {
              let quatros = 0
              return [...n]
                .map((a, k) =>
                  cartao(x + k * 33, y, a, {
                    c: a === '1' ? 'papel' : quatros++ ? segundo : primeiro,
                    w: 30,
                    h: 38,
                    t: 22,
                  }),
                )
                .join('')
            }
            return (
              fila(10, 'azulClaro', 'amareloClaro') +
              fila(122, 'amareloClaro', 'azulClaro') +
              txt(236, y + 26, `= ${n}`, { t: 20, a: 'start' })
            )
          }),
          traco(
            [
              [318, 8],
              [318, 184],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(486, 16, 'Debinha: a casa decide', { t: 17, c: 'cinza' }),
          ...(
            [
              ['4', 'azulClaro', '100 × 4', '400'],
              ['4', 'amareloClaro', '10 × 4', '40'],
              ['1', 'papel', '1 × 1', '1'],
            ] as [string, Cor, string, string][]
          ).map(
            ([a, c, conta, vale], i) =>
              cartao(368 + i * 92, 36, a, { c, w: 52, h: 60, t: 34 }) +
              txt(394 + i * 92, 120, conta, { t: 17, c: 'cinza' }) +
              txt(394 + i * 92, 146, vale, { t: 20 }),
          ),
          txt(486, 178, '400 + 40 + 1 = 441', { t: 20, c: 'azul' }),
        ),
        depois: [
          'Trocar um 4 pelo outro não muda o número. A lista mostra que nada escapou; as casas explicam por que 441 vence. Para o **menor** número há uma condição: o 0 não abre a centena. Com 0, 3 e 8, o menor é 308.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o zero não guarda a casa',
      quem: D,
      diz: 'O maior é 602. Com o zero no meio, o número fica mais redondo.',
      fig: revisao(
        ['Nas rifas da festa junina: qual é o maior número com os cartões 6, 0 e 2?'],
        [
          'O 6 vai na centena.',
          'O 0 vai na dezena, porque número redondo é maior.',
          'O 2 fica na unidade. Resposta: 602.',
        ],
        { errada: 2, nova: 'O 2 vai na dezena, e o 0 fica na unidade. Resposta: 620.' },
      ),
      p: [
        '“Cara de redondo” é impressão de leitura. O critério é o **valor da casa**: na dezena, o 0 vale 0 × 10 = 0, e o 2 vale 2 × 10 = 20.',
        'Para formar o maior número, o 0 vai para a casa que vale menos: a unidade.',
      ],
    },
    lembre:
      'No maior número, o maior algarismo ocupa a casa que vale mais. As letras mostram que isso vale sempre.',
    vez: [
      {
        p: 'Use os cartões 7, 0 e 5, cada um uma vez. Qual é o maior número de três algarismos? E o menor?',
        onde: 'Maior e menor:',
        r: 'Maior: **750**. Menor: **507**, porque o 0 não pode abrir a centena.',
      },
      {
        p: 'No número 962, troque a centena com a dezena: quanto ele perde? Volte ao 962 e troque a dezena com a unidade: quanto ele perde?',
        onde: 'Perdas:',
        linhas: 2,
        r: 'Centena com dezena: 90 × (9 − 6) = **270**, e 962 − 692 = 270. Dezena com unidade: 9 × (6 − 2) = **36**, e 962 − 926 = 36.',
      },
      {
        p: 'A centena trocou de lugar com a dezena, e o número aumentou 270. Qual dos dois algarismos era maior, e de quanto? A unidade importa? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'O da **dezena, 3 a mais**. A troca muda o número em 90 vezes a diferença dos dois, e 90 × 3 = 270. Como aumentou, o maior foi para a centena. A unidade não importa: ela não sai do lugar.',
      },
    ],
    jogo: ['basico', 'Quatro algarismos trocando de lugar'],
  },
  {
    titulo: 'Frações com um inteiro de referência',
    assunto: 'Frações',
    ideia:
      'Toda fração é de alguma coisa: o **inteiro**. Quando o problema passa a falar do resto, o inteiro muda. Por isso, a fração da fração se multiplica.',
    partes: [
      {
        t: 'Um terço de quê?',
        antes: [
          'O treino de Debinha tem 120 minutos: {{1|4}} para revisar a prova passada e {{1|3}} do resto para problemas novos. **Quanto sobra para a correção em grupo?**',
        ],
        fig: desenho(
          640,
          186,
          'Uma barra de 120 minutos com um quarto, 30, para a revisão e 90 de resto. Embaixo do resto, outra barra partida em três partes de 30: uma para problemas novos e duas que sobram',
          chave(22, 618, 34, '120 minutos', { acima: true }),
          ret(20, 40, 150, 46, { c: 'coralClaro', b: 'noite', e: 2 }),
          txt(95, 70, 'revisão: 30'),
          ret(170, 40, 450, 46, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(395, 70, 'resto: 90, o novo inteiro'),
          ret(170, 98, 150, 46, { c: 'amareloClaro', b: 'noite', e: 2 }),
          txt(245, 128, 'novos: 30'),
          ...[320, 470].map(
            (x) =>
              ret(x, 98, 150, 46, { c: 'verdeClaro', b: 'noite', e: 2 }) + txt(x + 75, 128, '30'),
          ),
          chave(324, 616, 148, 'sobram 60 minutos', { c: 'verde' }),
          txt(95, 128, '30 = 120 ÷ 4', { t: 16, c: 'cinza' }),
          txt(245, 172, '30 = 90 ÷ 3', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'O segundo passo é {{1|3}} de 90, e não de 120: sobram 60 minutos. Em partes do treino, sobram {{2|3}} dos {{3|4}} que restavam: {{2|3}} × {{3|4}} = {{1|2}}. Essa multiplicação só vale porque a segunda fração é **do resto**, e não do treino todo.',
        ],
      },
      {
        t: 'Se a verba muda',
        antes: [
          'O grêmio guardou R$ 800 para a viagem: {{1|4}} para o transporte e {{1|3}} do resto para a hospedagem. Com a rifa, a verba foi a R$ 1\u00a0200. **Dá para saber quanto sobra sem refazer tudo?**',
        ],
        fig: desenho(
          640,
          176,
          'Duas barras na mesma escala, de 800 e de 1\u00a0200 reais. Nas duas, um quarto é do transporte, um quarto é da hospedagem e a metade sobra',
          ...[800, 1200].map((v, i) => {
            const y = 8 + i * 66
            const k = 0.44
            return (
              txt(98, y + 34, `R$ ${v === 800 ? '800' : '1\u00a0200'}`, { t: 19, a: 'end' }) +
              (
                [
                  [v / 4, 'coralClaro'],
                  [v / 4, 'amareloClaro'],
                  [v / 2, 'verdeClaro'],
                ] as [number, Cor][]
              )
                .map(([n, c], j) => {
                  const x = 110 + (j * v * k) / 4
                  return (
                    ret(x, y, n * k, 52, { c, b: 'noite', e: 2 }) +
                    txt(x + (n * k) / 2, y + 33, n, { t: 20 })
                  )
                })
                .join('')
            )
          }),
          ...(
            [
              [110, 'coralClaro', 'transporte'],
              [250, 'amareloClaro', 'hospedagem'],
              [400, 'verdeClaro', 'sobra: a metade, sempre'],
            ] as [number, Cor, string][]
          ).map(
            ([x, c, s]) =>
              ret(x, 150, 18, 18, { c, b: 'noite', e: 1.6 }) +
              txt(x + 26, 165, s, { t: 17, a: 'start' }),
          ),
        ),
        depois: [
          '**Debinha** refez os passos e conferiu: 300 + 300 + 600 = 1\u00a0200. **Dedé** usou {{2|3}} × {{3|4}} = {{1|2}}: sobra sempre a metade. Isso só vale se todos os passos forem frações. Com R$ 100 fixos de hospedagem, não serviria.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: de qual inteiro é o quinto?',
      quem: B,
      diz: 'Sobram 21 mudas. Somei as três partes, e deu 70 certinho.',
      fig: revisao(
        [
          'A horta recebeu 70 mudas. Metade foi para a escola, e um quinto do resto,',
          'para a creche. Quantas sobraram?',
        ],
        [
          'Metade de 70 é 35. Restam 35.',
          'Um quinto de 70 é 14.',
          '35 − 14 = 21. Sobram 21 mudas.',
        ],
        { errada: 2, nova: 'Um quinto do resto, 35, é 7. Sobram 35 − 7 = 28 mudas.' },
      ),
      p: [
        'A soma 35 + 14 + 21 = 70 fecha, mas não mostra de quem é a fração. O critério é dizer, **em cada passo, qual é o inteiro**. No segundo, é o resto, 35: um quinto dele é 7, e 5 × 7 = 35 confere.',
      ],
    },
    lembre: 'Antes de calcular, pergunte: **fração de quê?** “Do resto” troca o inteiro.',
    vez: [
      {
        p: 'Uma playlist tem 60 músicas. Dedé apaga metade e, depois, {{1|6}} do que restou. Quantas músicas sobram?',
        r: 'Metade de 60 é 30. Um sexto de 30 é 5. Sobram 30 − 5 = **25** músicas.',
      },
      {
        p: 'Debinha gastou {{1|5}} do pacote de internet e, depois, metade do resto. Que fração do pacote sobrou? Se sobraram 8 GB, de quantos GB era o pacote?',
        linhas: 2,
        r: 'Sobrou {{1|2}} × {{4|5}} = **{{2|5}}** do pacote. Se {{2|5}} são 8 GB, {{1|5}} são 4 GB, e o pacote tinha 5 × 4 = **20 GB**.',
      },
      {
        p: 'Dedé diz: “Gastar {{1|4}} da bateria e, depois, {{1|4}} do que resta é o mesmo que gastar metade.” Ele está certo? Justifique com uma conta.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Não.** O segundo quarto é do resto, que é menor. Sobram {{3|4}} × {{3|4}} = {{9|16}} da bateria, e metade seria {{8|16}}.',
      },
    ],
    jogo: ['intermediario', 'Uma coleção encolhendo em duas etapas'],
  },
  {
    titulo: 'Do desenho à generalização',
    assunto: 'Padrões',
    ideia:
      'Num padrão que se repete, divida a posição pelo tamanho do bloco. O **quociente** conta os blocos inteiros, e o **resto** diz o lugar dentro do bloco.',
    partes: [
      {
        t: 'Do desenho à regra: n = 4q + r',
        antes: [
          'No jogo de Dedé, o chefão repete quatro golpes, sempre nesta ordem: pulo, soco, escudo e giro. **Como saber o golpe 30 sem desenhar 30 golpes?**',
        ],
        fig: desenho(
          640,
          220,
          'As posições de 1 a 32 em oito linhas de quatro. Cada coluna é um golpe: pulo tem resto 1, soco tem resto 2, escudo tem resto 3 e giro tem resto 0. O 30 está na coluna do soco, o 14 também, e o 24 na do giro',
          grade(74, 0, 8, 78, 22),
          txt(520, 44, '30 = 4 × 7 + 2', { t: 22, c: 'azul' }),
          linhas(520, 72, ['7 blocos inteiros', 'e o 2º do bloco 8'], { t: 17, p: 700 }),
          txt(520, 124, 'golpe 30: soco', { t: 19 }),
          traco(
            [
              [420, 146],
              [620, 146],
            ],
            { e: 2, b: 'linha' },
          ),
          linhas(520, 174, ['14 = 4 × 3 + 2: soco', '24 = 4 × 6 + 0: giro'], { t: 17, p: 700 }),
        ),
        depois: [
          'Cada linha é um bloco de 4, e cada coluna tem um golpe só. Toda posição é **n = 4q + r**: q blocos inteiros e r golpes do bloco seguinte. O golpe 30 é **soco**. A última casa não serve de atalho: 14 e 24 terminam em 4 e têm golpes diferentes.',
        ],
      },
      {
        t: 'Resto zero: o fim do bloco',
        antes: [
          'A rádio da escola repete funk, rock e samba. Dedé quer saber a música 33, e Debinha escreve 33 = 3 × 11 + 0. **Resto zero é a primeira música de um bloco ou a última?**',
        ],
        fig: desenho(
          640,
          172,
          'A fila de músicas nos blocos 1, 2 e 11. As posições 3, 6 e 33, que são samba, fecham o bloco e têm resto zero',
          blocoDeMusicas(10, 44, 1, 62),
          blocoDeMusicas(210, 44, 2, 62),
          txt(423, 82, '…', { t: 30 }),
          blocoDeMusicas(448, 44, 11, 62),
          ...(
            [
              [103, '3 = 3 × 1 + 0'],
              [303, '6 = 3 × 2 + 0'],
              [541, '33 = 3 × 11 + 0'],
            ] as [number, string][]
          ).map(([x, s]) => txt(x, 164, s, { t: 18, c: 'azul' })),
        ),
        depois: [
          'É a **última**: resto zero fecha o bloco. Confira com um número pequeno: 3 também deixa resto 0, e a terceira música é samba. A conta serve para qualquer posição, desde que o bloco se repita igual desde o começo.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: onde termina o bloco',
      quem: D,
      diz: 'O dia 20 começa um bloco novo. Então o dia 23 é flexão.',
      fig: revisao(
        [
          'A ficha repete 5 exercícios, um por dia: corrida, prancha, agachamento, flexão',
          'e alongamento. Qual é o exercício do dia 23?',
        ],
        [
          'O bloco tem 5 exercícios.',
          'Quatro blocos de 5 chegam ao dia 20, e sobram 3.',
          'O dia 20 é corrida. Então o dia 23 é flexão.',
        ],
        { errada: 3, nova: 'O dia 20 é alongamento. Então o dia 23 é agachamento.' },
      ),
      p: [
        'O engano está na fronteira. Confira com um dia pequeno que também fecha um bloco: o dia 5 é alongamento, e o dia 20 também. Pela conta, 23 = 5 × 4 + 3, e resto 3 é o terceiro do bloco: **agachamento**.',
      ],
    },
    lembre: 'Resto 1 é o primeiro do bloco, e resto 0 é o **último**. Teste com um caso pequeno.',
    vez: [
      {
        p: 'Um letreiro repete seis cores: azul, verde, rosa, branco, lilás e amarelo. Qual é a cor da luz 47? Mostre a conta com q e r.',
        onde: 'Conta e cor:',
        r: '47 = 6 × 7 + 5. Resto 5 é a quinta cor: **lilás**.',
      },
      {
        p: 'A fila repete o bloco de cinco figuras do desenho. Nas 48 primeiras figuras, quantas são círculos?',
        fig: desenho(
          600,
          62,
          'Dez figuras em fila, dois blocos iguais: círculo, círculo, quadrado, círculo, triângulo',
          ...Array.from({ length: 10 }, (_, i) => {
            const x = 70 + i * 46 + (i > 4 ? 14 : 0)
            return figuraDaFila(x, 18, figurasDoBloco[i % 5]!) + txt(x, 54, i + 1, { t: 16 })
          }),
          txt(544, 26, '…', { t: 28 }),
        ),
        r: '48 = 5 × 9 + 3. Os 9 blocos têm 9 × 3 = 27 círculos. As 3 figuras que sobram são círculo, círculo e quadrado: mais 2. São **29** círculos.',
      },
      {
        p: 'Num bloco de 6 figuras diferentes, as posições n e n + 12 têm sempre a mesma figura? E as posições n e n + 10? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: 'n e n + 12: **sempre**. Somar 12 é andar dois blocos inteiros: q aumenta 2, e o resto não muda. n e n + 10: **não**. Contraexemplo: a posição 1 tem resto 1, e a 11 tem resto 5.',
      },
    ],
    jogo: ['basico', 'As luzes azuis da fila'],
  },
  {
    titulo: 'Contagem em etapas e por casos',
    assunto: 'Contagem',
    ideia:
      'Se cada escolha deixa sempre a mesma quantidade de opções na etapa seguinte, **multiplique**. Se há combinação proibida, conte por casos ou tire só as proibidas.',
    partes: [
      {
        t: 'A camiseta da formatura',
        antes: [
          'São 4 cores de camiseta, 2 cores de estampa, e a estampa vai na frente ou nas costas. Dedé somou 4 + 2 + 2 = 8. **Essa soma conta modelos ou conta peças?**',
        ],
        fig: desenho(
          640,
          206,
          'Árvore: quatro camisetas, cada uma com duas estampas, e cada estampa na frente ou nas costas. São 16 pontas, e as duas da estampa branca na camiseta branca estão riscadas',
          arvoreDaCamiseta(104, 33),
          ...(
            [
              [36, '4 camisetas'],
              [102, '2 estampas'],
              [153, '2 posições'],
            ] as [number, string][]
          ).map(([y, s]) => txt(0, y, s, { t: 16, a: 'start', c: 'cinza' })),
          txt(236, 196, '4 × 2 × 2 = 16 pontas', { t: 19, c: 'azul' }),
          txt(500, 196, '16 − 2 = 14 modelos', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Conta peças. Cada camiseta abre 2 estampas, e cada estampa abre 2 posições (**F**rente ou **C**ostas): 4 × 2 × 2 = 16. Em geral, **a × b × c**. Mas a estampa branca some na camiseta branca. Tire só esses modelos, 1 × 1 × 2 = 2: ficam **14**.',
        ],
      },
      {
        t: 'Complemento ou casos',
        antes: [
          'Na feira de ciências há 5 sucos e 3 sanduíches. O de atum não combina com laranja nem com uva. **Quantos combos de um suco e um sanduíche a turma pode vender?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela de três sanduíches por cinco sucos. Atum com laranja e atum com uva estão proibidos. Sobram 3, 5 e 5 combos em cada linha',
          combos(30, 0, 92, 40),
          txt(160, 188, 'casos: 3 + 5 + 5 = 13', { t: 19, c: 'azul' }),
          txt(464, 188, 'complemento: 15 − 2 = 13', { t: 19, c: 'azul' }),
        ),
        depois: [
          '**Debinha** contou por casos, uma linha de cada vez. **Dedé** usou o complemento: do total, 5 × 3 = 15, tirou os 2 proibidos. Os casos mostram onde está cada proibição. O complemento é mais curto quando os proibidos são poucos.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: tirar o proibido, e só ele',
      quem: B,
      diz: 'Um monitor não pode às sete. Tiro um horário de cada: 10 plantões.',
      fig: revisao(
        [
          'São 5 monitores e 3 horários, e um dos monitores não pode no horário das',
          'sete. Cada par de monitor e horário é um plantão. Quantos plantões há?',
        ],
        [
          'Cada monitor tem 3 horários.',
          '5 × 3 = 15 plantões.',
          'Um par não pode.',
          'Tiro um de cada monitor: 15 − 5 = 10.',
        ],
        {
          errada: 4,
          w: 420,
          ao: (y) =>
            tabela(
              452,
              y,
              [58, 58, 58],
              [['sete', '…', '…'], ...Array.from({ length: 5 }, () => ['', '', ''])],
              { h: 21, t: 15, marca: (l, c) => (l === 3 && c === 0 ? 'coralClaro' : null) },
            ) + errado(481, y + 3.5 * 21, 9),
        },
      ),
      p: [
        'Tirar um de cada monitor tira 5 pares, e só **um** é proibido. O critério é apontar na tabela cada casa que sai: aqui, é uma só. A linha 4 refeita fica 15 − 1 = **14** plantões.',
      ],
    },
    lembre: 'Multiplique as etapas. Depois, tire do total cada caso proibido, **uma vez só**.',
    vez: [
      {
        p: 'Num jogo, o personagem tem 5 cabelos, 3 roupas e 4 cores de tênis. Quantos visuais dá para montar, com um item de cada tipo?',
        r: '5 × 3 × 4 = **60** visuais.',
      },
      {
        p: 'Há 4 carros e 6 pistas. O vermelho não corre na areia nem no gelo, e o azul, na areia. Quantas duplas de carro e pista valem? Conte dos dois jeitos.',
        linhas: 2,
        onde: 'Os dois jeitos:',
        r: 'Casos: 4 com o vermelho, 5 com o azul e 6 com cada um dos outros dois: 4 + 5 + 6 + 6 = **21**. Complemento: 4 × 6 − 3 = **21**.',
      },
      {
        p: 'Um caderno tem capa e elástico de cores diferentes, entre 5 cores. Dedé conta 25 − 5 modelos, e Debinha, 5 × 4. Por que as duas contas estão certas?',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'Dedé tira do total, 5 × 5 = 25, os 5 pares de cor igual. Debinha vê que, para cada capa, sobram sempre 4 elásticos. As duas contam os mesmos **20** cadernos.',
      },
    ],
    jogo: ['basico', 'Bonés, óculos e mochilas do Zappy'],
  },
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Pior caso',
    ideia:
      'Garantir é dar certo em **qualquer** sorteio, até no mais azarado. Monte o pior caso, o que mais adia o resultado, e some um.',
    partes: [
      {
        t: 'Sorte não é garantia',
        antes: [
          'Numa caixa fechada há pulseiras de três cores, muitas de cada. As quatro primeiras podem sair todas azuis, mas isso é sorte. **Quantas é preciso tirar para garantir quatro da mesma cor?**',
        ],
        fig: desenho(
          640,
          190,
          'Três colunas com três pulseiras cada: azul, verde e laranja. São nove, e nenhuma cor tem quatro. A décima completa uma das colunas',
          ...(
            [
              ['azul', 'azul'],
              ['verde', 'verde'],
              ['laranja', LARANJA],
            ] as [string, Cor][]
          ).map(([nome, c], i) => {
            const x = 60 + i * 92
            return (
              [0, 1, 2].map((k) => pulseira(x, 142 - k * 45, c)).join('') +
              txt(x, 184, nome, { t: 17 })
            )
          }),
          traco(
            [
              [20, 25],
              [284, 25],
            ],
            { b: 'coral', e: 2.5, tracejado: true },
          ),
          txt(152, 14, 'até aqui, nenhuma cor tem 4', { t: 16, c: 'coral' }),
          txt(470, 40, 'pior caso: 3 × 3 = 9', { t: 20 }),
          txt(470, 74, 'a 10ª completa uma cor', { t: 18, c: 'cinza' }),
          seta(470, 86, 470, 106, { b: 'noite', e: 2.5 }),
          quadro(326, 112, 290, ['c cores e meta m:', 'c × (m − 1) + 1'], {
            t: 20,
            fundo: 'azulClaro',
          }),
        ),
        depois: [
          'O sorteio mais azarado espalha: 3 de cada cor, 9 no total. A próxima completa uma cor: **10** garantem, e 9 ainda não. A regra **c × (m − 1) + 1** vale se há pelo menos m − 1 de cada cor.',
        ],
      },
      {
        t: 'Cem sorteios ou um pior caso',
        antes: [
          'Um baú solta gemas de 6 tipos, ao acaso. Dedé abriu o baú 100 vezes, e a espera mais longa por uma repetida foi de 6 gemas. **Seis gemas garantem duas do mesmo tipo?**',
        ],
        fig: desenho(
          640,
          172,
          'Seis gemas de tipos diferentes em fila e uma sétima caixinha, que repete algum tipo. Embaixo, a simulação mostra o que é comum, e o pior caso, o que é garantido',
          ...gemas.map(
            (c, i) =>
              ret(16 + i * 78, 4, 66, 58, { c: 'papel', b: 'cinza', e: 2, r: 8 }) +
              gema(49 + i * 78, 34, c) +
              txt(49 + i * 78, 82, `${i + 1}ª`, { t: 16, c: 'cinza' }),
          ),
          ret(484, 4, 140, 58, { c: 'amareloClaro', b: 'noite', e: 2.5, r: 8 }),
          txt(554, 40, 'repete uma', { t: 19 }),
          txt(554, 82, '7ª', { t: 16, c: 'cinza' }),
          quadro(16, 100, 296, ['100 sorteios de Dedé:', 'o que é comum'], { t: 18 }),
          quadro(328, 100, 296, ['Pior caso de Debinha:', 'o que é garantido'], {
            t: 18,
            fundo: 'verdeClaro',
          }),
        ),
        depois: [
          'Não. **Debinha** montou o sorteio mais azarado: uma gema de cada tipo. Só a sétima obriga uma repetição: 6 × (2 − 1) + 1 = **7**. Testar muitas vezes mostra o que costuma acontecer. O pior caso mostra o que sempre acontece.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: quem garante não escolhe',
      quem: D,
      diz: 'Se os três primeiros forem do 9º A, pronto: três inscrições bastam.',
      fig: revisao(
        [
          'Quatro turmas podem se inscrever no torneio de xadrez. Quantas inscrições',
          'garantem três alunos de uma mesma turma?',
        ],
        [
          'Quero 3 inscritos da mesma turma.',
          'Se os 3 primeiros forem do 9º A, pronto.',
          'Então 3 inscrições bastam.',
        ],
        { errada: 2, nova: 'No pior caso, há 2 de cada turma: 4 × 2 = 8. A 9ª garante.' },
      ),
      p: [
        'Dedé escolheu a ordem mais favorável. Quem garante **não escolhe**: precisa dar certo em qualquer ordem. Com 8 inscrições, pode haver 2 de cada turma. A nona completa 3 numa delas: 4 × (3 − 1) + 1 = **9**.',
      ],
    },
    lembre: 'Pior caso: cada grupo com **um a menos** que a meta. Para garantir, some um.',
    vez: [
      {
        p: 'Uma gaveta escura tem muitas meias de 5 cores. Quantas é preciso tirar, sem olhar, para garantir duas da mesma cor?',
        r: 'No pior caso, saem 5 meias, uma de cada cor. A sexta repete: **6** meias.',
      },
      {
        p: 'Um pote tem muitas balas de 4 sabores. Quantas é preciso tirar, sem olhar, para garantir 6 do mesmo sabor? Descreva o pior caso.',
        onde: 'Pior caso e resposta:',
        r: 'Pior caso: 5 de cada sabor, 4 × 5 = 20 balas. A seguinte completa 6 de um sabor: **21** balas.',
      },
      {
        p: 'Um saco tem 5 fichas vermelhas, 2 azuis e 8 verdes. Pela regra, 3 × (4 − 1) + 1 = 10 garantem 4 da mesma cor. Menos fichas já garantem? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Sim, 9.** Só há 2 azuis; o pior caso é 3 vermelhas, 2 azuis e 3 verdes: 8 fichas. A nona completa 4 vermelhas ou 4 verdes. A regra pedia 3 de cada cor, e aqui falta azul.',
      },
    ],
    jogo: ['basico', 'Três balas do mesmo sabor'],
  },
]
