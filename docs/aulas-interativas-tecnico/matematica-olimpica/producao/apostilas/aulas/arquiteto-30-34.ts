import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  chave,
  circ,
  desenho,
  linhas,
  poli,
  relogio,
  ret,
  reta,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, quadro, regular } from '../pecas-avancadas'
import { revisao } from './arquiteto-20-24'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/** Quadrado mágico: nove casas; as de `cor` ganham fundo, e a soma de cada linha sai à direita. */
const magico = (
  x: number,
  y: number,
  l: number,
  ns: (string | number)[],
  soma = '',
  cor: Record<number, Cor> = {},
) =>
  ns
    .map((n, i) => {
      const [a, b] = [x + (i % 3) * l, y + Math.floor(i / 3) * l]
      return (
        ret(a, b, l, l, { c: cor[i] ?? 'papel', b: 'noite', e: 2 }) +
        txt(a + l / 2, b + l / 2 + 7, n, { t: 20 })
      )
    })
    .join('') +
  (soma
    ? [0, 1, 2]
        .map((i) =>
          txt(x + 3 * l + 10, y + (i + 0.5) * l + 6, `= ${soma}`, {
            t: 18,
            a: 'start',
            c: 'azul',
          }),
        )
        .join('')
    : '')

/** Polígono cortado em triângulos por um canto, que fica amarelo. */
function leque(p: [number, number][], numeros = false) {
  const cores: Cor[] = ['azulClaro', 'verdeClaro']
  return (
    p
      .slice(1, -1)
      .map((a, i) => {
        const b = p[i + 2]!
        return (
          poli([p[0]!, a, b], { c: cores[i % 2], b: 'noite', e: 2.4 }) +
          (numeros
            ? txt(
                (p[0]![0] + 1.3 * (a[0] + b[0])) / 3.6,
                (p[0]![1] + 1.3 * (a[1] + b[1])) / 3.6 + 6,
                p.length - 2 - i,
                {
                  t: 17,
                },
              )
            : '')
        )
      })
      .join('') + circ(p[0]![0], p[0]![1], 7, { c: 'amarelo', b: 'noite', e: 2 })
  )
}

const van = (x: number, y: number, gente: number, c: Cor) =>
  ret(x, y, 132, 60, { c, b: 'noite', e: 2.4, r: 12 }) +
  [0, 1, 2]
    .map((i) => ret(x + 12 + i * 38, y + 9, 30, 17, { c: 'papel', b: 'noite', e: 1.6, r: 4 }))
    .join('') +
  txt(x + 66, y + 45, `${gente} alunos`, { t: 17 }) +
  [30, 102].map((d) => circ(x + d, y + 62, 10, { c: 'noite', b: 'papel', e: 3 })).join('')

/** Caixinha de quatro lugares com os brigadeiros. */
const caixinha = (x: number, y: number, n: number) =>
  ret(x, y, 48, 48, { c: n === 4 ? 'papel' : 'amareloClaro', b: 'noite', e: 2, r: 6 }) +
  [0, 1, 2, 3]
    .map((i) =>
      circ(x + 14 + (i % 2) * 20, y + 14 + Math.floor(i / 2) * 20, 8, {
        c: i < n ? 'madeira' : undefined,
        b: i < n ? undefined : 'cinza',
        e: 1.6,
        tracejado: i >= n,
      }),
    )
    .join('')

/** Garrafa de 2 L com a escala em mL e a água até `ml`. */
function garrafa(x: number, base: number, ml: number) {
  const k = 128 / 2000
  return (
    ret(x, base - ml * k, 86, ml * k, { c: 'azulClaro' }) +
    ret(x, base - 128, 86, 128, { b: 'noite', e: 2.6, r: 8 }) +
    ret(x + 28, base - 146, 30, 18, { c: 'azul', b: 'noite', e: 2, r: 4 }) +
    [500, 1000, 1500, 2000]
      .map(
        (n) =>
          traco(
            [
              [x - 7, base - n * k],
              [x + 9, base - n * k],
            ],
            { e: 2 },
          ) +
          txt(
            x - 13,
            base - n * k + 6,
            n >= 1000 ? `${n / 1000 - ((n / 500) % 2) / 2} ${n % 1000 || '000'}` : n,
            {
              t: 15,
              a: 'end',
            },
          ),
      )
      .join('')
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Somar linhas, colunas e diagonais sem tentar às cegas',
    assunto: 'Quadrado mágico',
    ideia:
      'No **quadrado mágico**, toda linha, coluna e diagonal tem a mesma soma. Some todos os números e divida por 3: essa é a soma de cada linha.',
    partes: [
      {
        t: 'A soma que cada linha precisa ter',
        antes: [
          'Debinha quer pôr os números de 10 a 90, de 10 em 10, num quadrado mágico. **Quanto cada linha precisa somar? E que número vai na casa vazia?**',
        ],
        fig: desenho(
          640,
          168,
          'Quadrado mágico com 20, 70 e uma casa vazia na primeira linha; 90, 50 e 10 na segunda; 40, 30 e 80 na terceira. Ao lado, 450 dividido por 3 é 150, e a casa vazia é 60',
          magico(20, 9, 50, [20, 70, '?', 90, 50, 10, 40, 30, 80], '150', { 2: 'amarelo' }),
          seta(262, 84, 308, 84, { b: 'noite' }),
          quadro(326, 12, 302, ['10 + 20 + … + 90 = 450', '450 ÷ 3 = 150 em cada linha'], {
            t: 19,
            fundo: 'azulClaro',
          }),
          quadro(326, 98, 302, ['a casa vazia:', '150 − 20 − 70 = 60'], {
            t: 19,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'As três linhas usam cada número uma vez: juntas, somam 450. Cada uma soma 450 ÷ 3 = **150**. Com L para a soma da linha e S para a total, **3L = S**. Comece por uma linha com uma casa só vazia: ali vai 60. Confira na coluna: 60 + 10 + 80 = 150.',
        ],
      },
      {
        t: 'Todos crescem igual',
        antes: [
          'Agora os números vão de 20 a 100: cada casa cresceu 10. **Quanto soma cada linha do novo quadrado?**',
        ],
        fig: desenho(
          640,
          160,
          'O quadrado de 10 a 90, com linhas de soma 150, vira o quadrado de 20 a 100, com linhas de soma 180: cada casa cresce 10, e cada linha cresce 30',
          magico(20, 5, 50, [20, 70, 60, 90, 50, 10, 40, 30, 80], '150', {
            0: 'azulClaro',
            1: 'azulClaro',
            2: 'azulClaro',
          }),
          txt(322, 56, '+ 10 na casa', { t: 17, c: 'cinza' }),
          seta(266, 78, 376, 78, { b: 'noite' }),
          txt(322, 106, '+ 30 na linha', { t: 17, c: 'verde' }),
          magico(396, 5, 50, [30, 80, 70, 100, 60, 20, 50, 40, 90], '180', {
            0: 'verdeClaro',
            1: 'verdeClaro',
            2: 'verdeClaro',
          }),
        ),
        depois: [
          '**Debinha** refez a conta: a soma total é 540, e 540 ÷ 3 = 180. **Dedé** olhou uma linha: três números crescem 10 cada um, e ela cresce 3 × 10 = 30. São 150 + 30 = **180**. O atalho vale porque **todos** crescem igual. Se só uma casa crescesse, mudariam só as linhas que passam por ela.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: quantos números tem a linha?',
      quem: B,
      diz: 'Cada número cresceu 10. Então, cada linha cresceu 10: deu 160.',
      fig: revisao(
        ['Cada linha somava 150. Cada casa cresceu 10. Quanto soma cada linha agora?'],
        ['Cada número cresceu 10.', 'Cada linha cresce 10.', '150 + 10 = 160.'],
        { errada: 2, nova: 'São 3 números na linha: ela cresce 3 × 10 = 30.' },
      ),
      p: [
        'O crescimento de 10 é de **cada casa**, e a linha tem três casas. Veja na primeira: 20 + 70 + 60 = 150 vira 30 + 80 + 70 = 180. Antes de somar, conte quantos números mudam na linha.',
      ],
    },
    lembre: 'Soma de cada linha: **a soma de todos os números, dividida por 3**.',
    vez: [
      {
        p: 'Um quadrado mágico usa uma vez cada número de 11 a 19. Quanto soma cada linha?',
        r: '11 + 12 + … + 19 = 135, e 135 ÷ 3 = **45**.',
      },
      {
        p: 'Complete o quadrado mágico. Cada linha, coluna e diagonal soma 36.',
        fig: desenho(
          600,
          118,
          'Quadrado de nove casas com 6 e 16 na primeira linha, 12 no centro e as outras casas vazias',
          magico(243, 2, 38, [6, 16, '', '', 12, '', '', '', '']),
        ),
        onde: 'A coluna que conferi:',
        r: 'De cima para baixo: **6, 16, 14; 20, 12, 4; 10, 8, 18**. Comece pela primeira linha, 36 − 6 − 16 = 14, e pelas linhas que passam pelo 12.',
      },
      {
        p: 'Dedé multiplicou por 4 todos os números de um quadrado mágico. O novo quadrado também é mágico? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Sim.** Numa linha com a, b e c, a nova soma é 4a + 4b + 4c = 4 × (a + b + c). Todas as somas eram iguais e ficam 4 vezes maiores, ainda iguais.',
      },
    ],
    jogo: ['basico', 'Canto vazio do quadrado mágico'],
  },
  {
    titulo: 'Lados, cantos e decomposições de polígonos',
    assunto: 'Ângulos',
    ideia:
      'Corte o polígono em triângulos com diagonais que saem de **um canto só**. Cada triângulo soma 180°, e os triângulos juntos dão a soma dos ângulos.',
    partes: [
      {
        t: 'Triângulos que não se sobrepõem',
        antes: [
          'Um robô desenha polígonos e já sabe que os ângulos de um triângulo somam 180°. **Quanto somam os ângulos do pentágono, de 5 lados?**',
        ],
        fig: desenho(
          640,
          180,
          'Três polígonos cortados por diagonais de um canto amarelo: o quadrado em 2 triângulos, 360 graus; o pentágono em 3, 540 graus; o hexágono em 4, 720 graus',
          leque(regular(108, 66, 64, 4, -45), true),
          leque(regular(320, 68, 60, 5), true),
          leque(regular(532, 66, 60, 6), true),
          [
            [108, '4 lados, 2 triângulos', '2 × 180° = 360°'],
            [320, '5 lados, 3 triângulos', '3 × 180° = 540°'],
            [532, '6 lados, 4 triângulos', '4 × 180° = 720°'],
          ]
            .map(
              ([x, a, b]) =>
                txt(Number(x), 150, a!, { t: 17, c: 'cinza' }) +
                txt(Number(x), 173, b!, { t: 18, c: 'azul' }),
            )
            .join(''),
        ),
        depois: [
          'Os ângulos dos triângulos formam os do polígono, sem sobra. Cada lado dá um triângulo, menos os 2 que tocam o canto amarelo: com n lados, a soma é **(n − 2) × 180°**. O pentágono soma **540°**. Vale para polígonos convexos, sem canto para dentro.',
        ],
      },
      {
        t: 'Um lado a mais',
        antes: [
          'O robô já sabe que o hexágono soma 720°. **Quanto somam os ângulos do heptágono, de 7 lados?**',
        ],
        fig: desenho(
          640,
          184,
          'À esquerda, o heptágono cortado em 5 triângulos numerados, 900 graus. À direita, o hexágono de 720 graus com um triângulo de 180 graus encostado em um lado',
          rosto(D, 34, 34, 26),
          leque(regular(174, 74, 68, 7), true),
          txt(174, 172, '5 × 180° = 900°', { t: 19, c: 'azul' }),
          traco(
            [
              [320, 8],
              [320, 176],
            ],
            { e: 2, b: 'linha' },
          ),
          rosto(B, 358, 34, 26),
          (() => {
            const h = regular(474, 74, 66, 6)
            return (
              poli(h, { c: 'azulClaro', b: 'noite', e: 2.4 }) +
              poli([h[1]!, [h[1]![0] + 40, 74], h[2]!], { c: 'amarelo', b: 'noite', e: 2.4 }) +
              txt(474, 81, '720°', { t: 20 }) +
              txt(h[1]![0] + 50, 81, '+ 180°', { t: 18, a: 'start' })
            )
          })(),
          txt(478, 172, '720° + 180° = 900°', { t: 19, c: 'azul' }),
        ),
        depois: [
          '**Dedé** traçou as diagonais e contou 5 triângulos: 5 × 180° = **900°**. **Debinha** partiu do hexágono: um lado a mais é um triângulo a mais. O jeito de Dedé mostra cada triângulo; o de Debinha evita desenhar tudo de novo. Para achar **cada** ângulo, só divida por n se todos forem iguais.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: ângulos que não são do quadrado',
      quem: D,
      diz: 'Ligo os cantos ao centro: 4 triângulos. O quadrado soma 720°.',
      fig: revisao(
        ['Quanto somam os ângulos de um quadrado?'],
        [
          'Quadrado: 4 lados.',
          'Do centro saem 4 triângulos.',
          '4 × 180° = 720°.',
          'O quadrado soma 720°.',
        ],
        {
          errada: 3,
          nova: 'Tiro a volta do centro: 720° − 360° = 360°.',
          t: 15,
          w: 424,
          ao: (y) => {
            const q = regular(538, y + 62, 68, 4, -45)
            return (
              poli(q, { c: 'azulClaro', b: 'noite', e: 2.4 }) +
              q.map((p) => traco([p, [538, y + 62]], { e: 2.2 })).join('') +
              circ(538, y + 62, 17, { b: 'coral', e: 4 }) +
              linhas(538, y + 134, ['a volta do centro', 'não é do quadrado'], {
                t: 15,
                c: 'coral',
              })
            )
          },
        },
      ),
      p: [
        'Um quadrado tem 4 ângulos retos: 4 × 90° = 360°, e não 720°. Os triângulos do centro também têm ângulos **em volta do centro**, que somam 360° e não são do quadrado. Do canto, isso não acontece.',
      ],
    },
    lembre: 'De um canto só: n lados dão n − 2 triângulos. Soma: **(n − 2) × 180°**.',
    vez: [
      {
        p: 'Quanto somam os ângulos de um polígono convexo de 10 lados? Se todos forem iguais, quanto mede cada um?',
        onde: 'A soma e cada ângulo:',
        r: '(10 − 2) × 180° = **1 440°**. Com todos iguais, 1 440° ÷ 10 = **144°**.',
      },
      {
        p: 'Quatro ângulos de um pentágono medem 90°, 120°, 100° e 130°. Quanto mede o quinto ângulo?',
        linhas: 2,
        r: 'O pentágono soma 540°. Os quatro somam 440°. O quinto mede 540° − 440° = **100°**.',
      },
      {
        p: 'Debinha diz que desenhou um polígono convexo com ângulos que somam 1 000°. Isso é possível? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Não.** A soma é um número inteiro de vezes 180°. Como 5 × 180° = 900° e 6 × 180° = 1 080°, o 1 000° fica entre as duas.',
      },
    ],
    jogo: ['basico', 'Somando os cantos do hexágono'],
  },
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Quociente e resto',
    ideia:
      'Na divisão, o **quociente** conta os grupos cheios, e o **resto**, o que sobrou. Quem decide o que fazer com o resto é a pergunta do problema.',
    partes: [
      {
        t: 'Quem fica sem van',
        antes: [
          'Uma turma de 52 alunos vai de van, e cada van leva 15. Na calculadora, 52 ÷ 15 dá 3,46… **Quantas vans a turma precisa?**',
        ],
        fig: desenho(
          640,
          158,
          'Três vans cheias, com 15 alunos cada uma, e a quarta van com 7 alunos',
          van(22, 34, 15, 'azulClaro'),
          van(172, 34, 15, 'azulClaro'),
          van(322, 34, 15, 'azulClaro'),
          van(486, 34, 7, 'amareloClaro'),
          chave(22, 454, 112, '15 × 3 = 45', { t: 20 }),
          txt(552, 20, 'o resto', { t: 17, c: '#8a6500' }),
          txt(552, 149, '52 − 45 = 7', { t: 20, c: '#8a6500' }),
        ),
        depois: [
          'Três vans levam 45 alunos, e os 7 que sobram também viajam: são **4 vans**. Escreva 52 = 15 × 3 + 7 ou, em letras, **a = b × q + r**: total, grupo, quociente e resto. O resto é sempre menor que b: se sobrassem 15 alunos, mais uma van ficaria cheia.',
        ],
      },
      {
        t: 'Caixinha por caixinha ou a igualdade',
        antes: [
          'Debinha e Dedé guardam 38 brigadeiros em caixinhas de 4. **Quantas ficam cheias? Quantas são necessárias para guardar todos?**',
        ],
        fig: desenho(
          640,
          146,
          'Nove caixinhas cheias, com 4 brigadeiros cada uma, e a décima com 2 brigadeiros e 2 lugares vazios',
          ...Array.from({ length: 9 }, (_, i) => caixinha(16 + i * 58, 8, 4)),
          caixinha(566, 8, 2),
          chave(16, 528, 64, '9 cheias: 4 × 9 = 36', { t: 19 }),
          txt(590, 101, 'sobram 2', { t: 18, c: '#8a6500' }),
          txt(320, 138, '38 = 4 × 9 + 2', { t: 22 }),
        ),
        depois: [
          '**Debinha** encheu caixinha por caixinha e viu a sobra. **Dedé** escreveu a igualdade, que serve para qualquer quantidade. A mesma conta responde a duas perguntas: ficam **9** cheias, e são necessárias **10** para guardar todos. Leia a pergunta antes de escolher.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: todo mundo viaja?',
      quem: B,
      diz: '3,46 arredonda para 3. Então, bastam três vans.',
      fig: revisao(
        ['São 52 alunos, e cada van leva 15. Quantas vans são necessárias?'],
        ['52 alunos, vans de 15.', '52 ÷ 15 dá 3,46…', 'Arredondo: 3 vans.'],
        { errada: 3, nova: '3 vans levam 45, e sobram 7 alunos: são 4 vans.' },
      ),
      p: [
        'A conta está certa, mas arredondar não olha para quem sobrou. Volte ao problema: três vans levam 3 × 15 = 45, e **7 alunos ficam sem lugar**. Se a pergunta fosse “quantas vans vão cheias?”, aí sim a resposta seria 3.',
      ],
    },
    lembre: 'Total = grupo × quociente + resto. A **pergunta** diz o que fazer com o resto.',
    vez: [
      {
        p: 'Num elevador cabem 8 pessoas. Quantas viagens são necessárias para subir 75 pessoas?',
        linhas: 2,
        r: '75 = 8 × 9 + 3. Nove viagens levam 72 pessoas, e 3 ainda esperam: são **10 viagens**.',
      },
      {
        p: 'Um laço gasta 12 cm de fita. Quantos laços inteiros Debinha faz com 100 cm? Quanto sobra?',
        linhas: 2,
        r: '100 = 12 × 8 + 4. Ela faz **8 laços**, e sobram **4 cm**. Aqui o resto não vira mais um laço.',
      },
      {
        p: 'Dedé dividiu 59 por 7 e escreveu 59 = 7 × 7 + 10. A igualdade é verdadeira, mas o resto está errado. Por quê? Corrija.',
        linhas: 2,
        onde: 'Justificativa:',
        r: 'O resto precisa ser **menor que 7**. Em 10 ainda cabe mais um grupo de 7. O certo é **59 = 7 × 8 + 3**.',
      },
    ],
    jogo: ['basico', 'O que o resto conta'],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Medidas',
    ideia:
      'Só dá para comparar, somar ou tirar medidas que estão na **mesma unidade**. Primeiro converta; depois faça a conta.',
    partes: [
      {
        t: 'Dois litros e 1 350 mililitros',
        antes: [
          'Uma garrafa leva 2 L e já tem 1 350 mL de água. **Quanto ainda cabe na garrafa?**',
        ],
        fig: desenho(
          640,
          168,
          'Garrafa com a escala de 500 em 500 mililitros até 2 000 e a água em 1 350. Ao lado, 2 litros são 2 000 mililitros, e 2 000 menos 1 350 são 650. No canto, as trocas: 1 litro, 1 000 mililitros; 1 quilo, 1 000 gramas; 1 metro, 100 centímetros',
          garrafa(72, 158, 1350),
          txt(115, 57, 'cabe?', { t: 18, c: 'coral' }),
          traco(
            [
              [72, 71.6],
              [168, 71.6],
            ],
            { e: 2.6, b: 'azul' },
          ),
          txt(174, 78, '1 350 mL', { t: 18, a: 'start', c: 'azul' }),
          linhas(268, 48, ['2 L = 2 × 1 000 mL', '2 L = 2 000 mL'], { t: 18, a: 'start' }),
          traco(
            [
              [268, 84],
              [436, 84],
            ],
            { e: 2, b: 'linha' },
          ),
          linhas(268, 112, ['2 000 − 1 350', '= 650 mL'], { t: 20, a: 'start', c: 'azul' }),
          txt(548, 20, 'as trocas', { t: 17, c: 'cinza' }),
          tabela(
            466,
            32,
            [64, 100],
            [
              ['1 L', '1 000 mL'],
              ['1 kg', '1 000 g'],
              ['1 m', '100 cm'],
            ],
            { h: 38, t: 18, marca: (_, c) => (c ? 'papel' : 'azulClaro') },
          ),
        ),
        depois: [
          'O 2 conta litros, e o 1 350 conta mililitros: não dá para tirar um do outro assim. Troque tudo para mL: 2 L são 2 000 mL, e 2 000 − 1 350 = **650 mL**. Faz sentido: a garrafa já passou da metade, então cabe menos de 1 000 mL. A troca muda o número, mas a água é a mesma.',
        ],
      },
      {
        t: 'Tirar ou completar',
        antes: [
          'Na viagem, a mochila pode ter até 3 kg, e a de Dedé já pesa 2 480 g. **Quantos gramas ele ainda pode pôr?**',
        ],
        fig: desenho(
          640,
          166,
          'À esquerda, a conta armada 3 000 menos 2 480, que dá 520. À direita, dois saltos: mais 20, de 2 480 até 2 500, e mais 500, até 3 000',
          rosto(D, 34, 34, 26),
          armada(176, 62, '−', ['3000', '2480', '520'], { t: 28 }),
          txt(136, 24, '3 kg = 3 000 g', { t: 18, c: 'cinza' }),
          traco(
            [
              [246, 8],
              [246, 158],
            ],
            { e: 2, b: 'linha' },
          ),
          rosto(B, 282, 34, 26),
          reta(
            308,
            92,
            282,
            [
              [0, '2 480'],
              [0.28, '2 500'],
              [1, '3 000'],
            ],
            [
              { de: 0, ate: 0.28, rotulo: '+ 20' },
              { de: 0.28, ate: 1, rotulo: '+ 500' },
            ],
          ),
          txt(449, 156, '20 + 500 = 520', { t: 20, c: 'azul' }),
        ),
        depois: [
          '**Dedé** converteu e tirou: 3 000 − 2 480 = **520 g**. **Debinha** completou até o limite, em saltos redondos: + 20 e + 500. A conta de Dedé é curta, mas pede trocas nos zeros. Os saltos já são a conferência: 2 480 + 520 = 3 000. Nos dois jeitos, 3 kg viraram gramas **antes** da conta.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: litro não é mililitro',
      quem: D,
      diz: 'Fiz 1 350 menos 2. Ainda cabem 1 348 mL.',
      fig: revisao(
        ['A garrafa leva 2 L e já tem 1 350 mL. Quanto ainda cabe?'],
        ['Leva 2 L e já tem 1 350 mL.', '1 350 − 2 = 1 348.', 'Cabem mais 1 348 mL.'],
        { errada: 2, nova: '2 L = 2 000 mL, e 2 000 − 1 350 = 650 mL.' },
      ),
      p: [
        'A linha 2 tira **litros** de **mililitros**. Confira pelo tamanho: 1 350 mL mais 1 348 mL são quase 2 700 mL, e a garrafa só leva 2 000 mL. Escreva a unidade ao lado de cada número, e o erro aparece.',
      ],
    },
    lembre: 'Unidades diferentes? **Converta antes** de somar, tirar ou comparar.',
    vez: [
      {
        p: 'De uma fita de 4 m, Debinha cortou 265 cm. Quantos centímetros sobraram?',
        r: '4 m = 400 cm, e 400 − 265 = **135 cm**.',
      },
      {
        p: 'Uma jarra tem 1,8 L de suco. Quantos copos de 250 mL ela enche por completo? Quanto suco sobra?',
        linhas: 2,
        r: '1,8 L = 1 800 mL. Como 1 800 = 250 × 7 + 50, ela enche **7 copos**, e sobram **50 mL**.',
      },
      {
        p: 'Um armário tem 1,2 m de largura, e o vão da parede, 118 cm. Dedé diz: “1,2 é menor que 118, então cabe.” Ele está certo? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** 1,2 é de metros, e 118, de centímetros. Na mesma unidade, 1,2 m = 120 cm, e 120 cm é maior que 118 cm: não cabe.',
      },
    ],
    jogo: ['basico', 'O último vídeo cabe no cartão?'],
  },
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Tempo',
    ideia:
      'Quando o tempo passa por uma hora cheia, parta o intervalo em dois: **até o marco** e **depois do marco**. Com datas, o marco é o fim do mês.',
    partes: [
      {
        t: 'O minuto do relógio não é o que falta',
        antes: [
          'A live de Debinha começa às 18h35 e dura 75 minutos. O preço da internet muda às 19h. **Quantos minutos da live passam das 19h?**',
        ],
        fig: desenho(
          640,
          166,
          'Relógio marcando 18h35. Na linha do tempo, já passaram 35 minutos das 18h, faltam 25 até as 19h, e passam 50, até as 19h50',
          relogio(82, 82, 70, 18, 35),
          reta(
            206,
            104,
            400,
            [
              [0, '18h'],
              [35 / 120, '18h35'],
              [0.5, '19h'],
              [110 / 120, '19h50'],
            ],
            [
              { de: 0, ate: 35 / 120, rotulo: 'já foram 35', c: 'cinza' },
              { de: 35 / 120, ate: 0.5, rotulo: 'faltam 25', c: 'coral' },
              { de: 0.5, ate: 110 / 120, rotulo: 'passam 50', c: 'azul' },
            ],
            30,
          ),
        ),
        depois: [
          'O 35 são os minutos que **já passaram** das 18h. Até as 19h, faltam 60 − 35 = 25, e 75 − 25 = **50 minutos**. Com datas é igual, mas a troca é de 30 ou 31 dias (fevereiro, 28 ou 29). No dia 22 de abril, que tem 30 dias, faltam 8 para o fim do mês.',
        ],
      },
      {
        t: 'O fim do ensaio ou o marco',
        antes: [
          'O ensaio da banda começa às 16h50 e dura 95 minutos. O vizinho pediu silêncio depois das 17h. **Quanto do ensaio passa das 17h?**',
        ],
        fig: desenho(
          640,
          186,
          'Duas linhas do tempo de 16h50 a 18h25. Na de Debinha, saltos de 1 hora e de 35 minutos. Na de Dedé, 10 minutos até as 17h e 85 minutos depois',
          rosto(B, 34, 52, 26),
          reta(
            96,
            54,
            500,
            [
              [0, '16h50'],
              [60 / 95, '17h50'],
              [1, '18h25'],
            ],
            [
              { de: 0, ate: 60 / 95, rotulo: '+ 1 hora' },
              { de: 60 / 95, ate: 1, rotulo: '+ 35 min' },
            ],
            18,
          ),
          rosto(D, 34, 148, 26),
          reta(
            96,
            150,
            500,
            [
              [0, '16h50'],
              [10 / 95, '17h'],
              [1, '18h25'],
            ],
            [
              { de: 0, ate: 10 / 95, rotulo: '10 min', c: 'coral' },
              { de: 10 / 95, ate: 1, rotulo: '95 − 10 = 85 min', c: 'verde' },
            ],
            18,
          ),
        ),
        depois: [
          '**Debinha** achou o fim, 18h25: das 17h até lá, 1 hora e 25 minutos, ou **85 minutos**. **Dedé** contou até o marco e tirou da duração: 95 − 10 = 85. O jeito de Debinha diz também a que horas acaba. O de Dedé é uma conta só.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o que falta para a hora cheia',
      quem: B,
      diz: 'Faltam 35 minutos até as 19h. Passam 75 menos 35: são 40.',
      fig: revisao(
        ['A live começa às 18h35 e dura 75 minutos. Quantos minutos passam das 19h?'],
        [
          'Começa às 18h35 e dura 75 min.',
          'Até as 19h faltam 35 min.',
          'Depois das 19h: 75 − 35 = 40 min.',
        ],
        { errada: 2, nova: 'Faltam 60 − 35 = 25 min. Depois: 75 − 25 = 50 min.' },
      ),
      p: [
        'O 35 é o minuto que o relógio marca, e não o que falta. Faça o teste: 18h35 mais 35 minutos dá 19h10, e não 19h. O que já passou e o que falta completam 60: 35 + **25** = 60.',
      ],
    },
    lembre: 'Até a hora cheia falta **60 menos o minuto** que o relógio marca.',
    vez: [
      {
        p: 'Um filme começa às 20h25 e dura 110 minutos. Quantos minutos passam das 21h? A que horas ele acaba?',
        linhas: 2,
        r: 'Até as 21h faltam 60 − 25 = 35. Passam 110 − 35 = **75 minutos**, ou 1 hora e 15 minutos. Acaba às **22h15**.',
      },
      {
        p: 'Hoje é 19 de março, e março tem 31 dias. Que dia será daqui a 20 dias?',
        r: 'Até 31 de março passam 31 − 19 = 12 dias. Restam 20 − 12 = 8: será **8 de abril**.',
      },
      {
        p: 'Para saber o tempo das 12h45 às 14h20, Dedé fez 1 420 − 1 245 = 175 e disse: “São 175 minutos.” Ele está certo? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** A hora tem 60 minutos, e não 100. São 15 minutos até as 13h, 60 até as 14h e mais 20: **95 minutos**.',
      },
    ],
    jogo: ['basico', 'Segunda-feira mais 45 dias'],
  },
]
