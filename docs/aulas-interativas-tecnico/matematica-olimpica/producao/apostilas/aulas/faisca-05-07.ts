import type { AulaDoAluno } from '../modelo'
import { type Cor, certo, circ, desenho, errado, poli, ret, seta, txt } from '../pecas'
import { regular } from '../pecas-avancadas'
import { arte, cenario, emPe, pulo, selo, topoDoPulo } from '../pecas-faisca'

type Ponto = [number, number]
const CORAL = '#e2513f'
/** Um número do lado de fora, no meio de cada lado da figura. `meio` é o centro dela. */
const contaLados = (pontos: Ponto[], fora = 26, r = 17) => {
  const cx = pontos.reduce((s, p) => s + p[0], 0) / pontos.length
  const cy = pontos.reduce((s, p) => s + p[1], 0) / pontos.length
  return pontos
    .map(([x, y], i) => {
      const [a, b] = pontos[(i + 1) % pontos.length]!
      const mx = (x + a) / 2
      const my = (y + b) / 2
      const d = Math.hypot(mx - cx, my - cy)
      return selo(mx + ((mx - cx) / d) * fora, my + ((my - cy) / d) * fora, i + 1, 'azul', r)
    })
    .join('')
}
const cantos = (pontos: Ponto[], r = 9) =>
  pontos.map(([x, y]) => circ(x, y, r, { c: 'coral', b: 'papel', e: 3 })).join('')
/** Os cantos de um quadrado de lado `l`, girado, a partir do canto de cima. */
const quadrado = (x: number, y: number, l: number, giro = 0): Ponto[] =>
  [-135, -45, 45, 135].map((g) => {
    const a = ((g + giro) * Math.PI) / 180
    return [x + l * Math.SQRT1_2 * Math.cos(a), y + l * Math.SQRT1_2 * Math.sin(a)]
  })
const forma = (pontos: Ponto[], c: Cor) => poli(pontos, { c, b: 'noite', e: 4 })

/** O tabuleiro da videoaula: onde fica o meio de cada casa, da bandeira em diante. */
const CASAS: Ponto[] = [
  [292, 652],
  [500, 490],
  [748, 428],
  [998, 474],
  [1204, 624],
  [1452, 668],
  [1650, 512],
]
const noQuadro = (de: Ponto, e: number, i: number): Ponto => [
  (CASAS[i]![0] - de[0]) * e,
  (CASAS[i]![1] - de[1]) * e,
]
/** Os pulos do pino, com o número no alto de cada um. */
const pulos = (pontos: Ponto[], sobe: number, c: Cor = CORAL, r = 17) =>
  pontos
    .slice(1)
    .map(([x, y], i) => {
      const [a, b] = pontos[i]!
      const [mx, my] = topoDoPulo(a + 20, b, x - 6, y, sobe)
      return pulo(a + 20, b, x - 6, y, sobe, c) + selo(mx, my, i + 1, 'coral', r)
    })
    .join('')

/** As casas de uma trilha reta, cada uma com um desenho dentro (ou vazia). */
const CASA: Cor[] = ['#ffe3a3', '#ffd0dc', '#cfe6ff', '#dcd2ff', '#ffdcbd', '#cdefd8', '#ffe3a3']
const trilha = (x: number, y: number, passo: number, r: number, dentro: (string | null)[]) =>
  ret(x, y - r * 0.32, passo * (dentro.length - 1), r * 0.64, { c: '#f3d9a4' }) +
  dentro
    .map(
      (n, i) =>
        circ(x + i * passo, y, r, { c: CASA[i % CASA.length]!, b: '#b98549', e: 3 }) +
        (n ? arte(n, x + i * passo, y, r * 1.35) : ''),
    )
    .join('')

/** O chão que o tapete precisa cobrir: a linha tracejada. */
const chao = (x: number, y: number, w: number, h: number) =>
  ret(x, y, w, h, { c: '#ffe2b4', b: '#d8502f', e: 4, tracejado: true })
/** Uma peça de encaixe lisa, com contorno. */
const peca = (x: number, y: number, w: number, h: number, c: Cor) =>
  ret(x, y, w, h, { c, b: 'noite', e: 3, r: 4 })
const LUA = 'faisca-mat-tapete-lua'
const FOGUETE = 'faisca-mat-tapete-foguete'
const ESTRELAS = 'faisca-mat-tapete-estrelas'

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'A forma continua quando gira',
    assunto: 'Formas',
    ideia: 'Girar não muda os lados nem os cantos.',
    partes: [
      {
        t: 'Contar os lados com o dedo',
        antes: ['Passe o dedo em volta do papel de Dedé. **Quantos lados ele tem?**'],
        fig: desenho(
          640,
          260,
          'Um quadrado de papel azul com uma estrela perto do canto; os lados numerados de 1 a 4 e os cantos marcados',
          arte('faisca-mat-pipa-papel', 320, 130, 176),
          contaLados(quadrado(320, 130, 176)),
          cantos(quadrado(320, 130, 176)),
          txt(112, 74, 'lado', { t: 28, f: 'titulo', c: 'azul' }),
          seta(150, 67, 222, 74, { b: 'azul', e: 5 }),
          txt(530, 34, 'canto', { t: 28, f: 'titulo', c: 'coral' }),
          seta(488, 28, 424, 38, { b: 'coral', e: 5 }),
        ),
        depois: ['São 4 lados iguais e 4 cantos. É um quadrado.'],
      },
      {
        t: 'Girou e continua quadrado',
        antes: ['Dedé girou o papel para fazer a pipa. **Ainda é um quadrado?**'],
        fig: desenho(
          640,
          250,
          'O quadrado, depois o mesmo quadrado girado com os lados numerados de 1 a 4, e a pipa pronta voando com a estrela na ponta de baixo',
          arte('faisca-mat-pipa-papel', 75, 130, 126),
          seta(150, 92, 206, 92, { b: 'roxo', e: 6, curva: 14 }),
          arte('faisca-mat-pipa-virada', 300, 130, 126 * Math.SQRT2),
          contaLados(quadrado(300, 130, 126, 45), 24),
          seta(400, 92, 456, 92, { b: 'roxo', e: 6, curva: 14 }),
          arte('faisca-mat-pipa-voando', 540, 125, 200),
        ),
        depois: ['Conte de novo: 4 lados iguais. Continua um quadrado!'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'zappy',
      diz: 'Este triângulo girou. Virou outra forma!',
      fig: desenho(
        640,
        185,
        'O mesmo triângulo de ponta para cima e de ponta para baixo, com os lados numerados de 1 a 3 nos dois',
        ...(
          [
            [165, 116, 0],
            [475, 72, 180],
          ] as const
        ).map(([x, y, g]) => {
          const p = regular(x, y, 84, 3, g) as Ponto[]
          return forma(p, 'verdeClaro') + contaLados(p, 24)
        }),
        seta(280, 80, 350, 80, { b: 'roxo', e: 6, curva: 16 }),
      ),
      p: ['Conte os lados dos dois: 1, 2, 3. Os dois são triângulos.'],
    },
    lembre: 'Girou? Conte os lados. A forma é a mesma.',
    vez: [
      {
        p: 'Passe o dedo em volta. Quantos lados tem esta figura?',
        fig: desenho(
          600,
          150,
          'Uma figura amarela de cinco lados, como uma casinha',
          forma(
            [
              [300, 5],
              [380, 62],
              [380, 145],
              [220, 145],
              [220, 62],
            ],
            'amarelo',
          ),
        ),
        linhas: 0,
        r: '**5 lados**. Comece em um canto e pare quando voltar a ele.',
      },
      {
        p: 'Aponte para todos os quadrados. Quantos são?',
        fig: desenho(
          600,
          125,
          'Um quadrado reto, um triângulo, um quadrado de ponta para baixo, um círculo e um quadrado inclinado',
          forma(quadrado(55, 62, 80), 'azul'),
          forma(regular(178, 74, 56, 3) as Ponto[], 'coral'),
          forma(quadrado(305, 62, 80, 45), 'amarelo'),
          circ(430, 62, 44, { c: 'verde', b: 'noite', e: 4 }),
          forma(quadrado(545, 62, 80, 20), 'roxo'),
        ),
        linhas: 0,
        r: '**3 quadrados**: o azul, o amarelo e o roxo. Dois deles giraram.',
      },
    ],
    jogo: ['basico', 'Gira e encaixa'],
  },
  {
    titulo: 'Do começo até o destino',
    assunto: 'Caminhos',
    ideia: 'Conte os pulos. A casa do começo não conta.',
    partes: [
      {
        t: 'A casa do começo não é passo',
        antes: ['O dado mostrou 3. O pino vai dar 3 pulos. **Onde ele para?**'],
        fig: (() => {
          const de: Ponto = [140, 160]
          const e = 640 / 1640
          const p = [0, 1, 2, 3].map((i) => noQuadro(de, e, i))
          return desenho(
            640,
            262,
            'O tabuleiro com o pino na casa da bandeira e três pulos numerados: flor, folha e cogumelo',
            cenario('faisca-mat-trilha-quadro', de, e, 640, 262),
            arte('faisca-mat-trilha-dado-3', 262, 212, 78, { gira: -8 }),
            emPe('faisca-mat-trilha-bandeira', p[0]![0] - 34, p[0]![1] + 8, 48),
            emPe('faisca-mat-trilha-pino', p[0]![0] + 4, p[0]![1] + 14, 44),
            pulos(
              p.map(([x, y], i) => [x + (i ? 0 : 4), y - (i ? 4 : 34)]),
              64,
            ),
          )
        })(),
        depois: ['Conte os pulos: 1, 2, 3. O pino para no cogumelo.'],
      },
      {
        t: 'Pedra por pedra',
        antes: ['Debinha vai dar 2 pulos no rio. **Em que pedra ela para?**'],
        fig: (() => {
          const x = [92, 246, 400, 554]
          const y = 214
          return desenho(
            640,
            262,
            'Debinha na pedra do começo, ao lado da bandeira, e dois pulos numerados até a pedra amarela',
            cenario('faisca-mat-rio', [210, 270], 640 / 1500, 640, 262),
            emPe('faisca-mat-rio-placa-2', 560, 150, 122),
            arte('faisca-mat-rio-bandeira', 26, 176, 40),
            ...x.map((a, i) =>
              arte(`faisca-mat-rio-pedra${['-comeco', '', '-chegada', ''][i]}`, a, y, 122),
            ),
            emPe('faisca-mat-rio-debinha', x[0]!, y - 2, 112),
            pulos(
              [
                [x[0]! + 26, y - 44],
                [x[1]!, y - 34],
                [x[2]!, y - 34],
              ],
              56,
            ),
          )
        })(),
        depois: ['Conte cada pulo: 1, 2. Ela para na pedra amarela.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'zappy',
      diz: 'Posso contar a casa do começo?',
      fig: (() => {
        const de: Ponto = [150, 325]
        const e = 640 / 1500
        const p = [0, 1, 2, 3].map((i) => noQuadro(de, e, i))
        return desenho(
          640,
          190,
          'A contagem errada: 1 na casa da bandeira, 2 na flor e 3 na folha, antes do cogumelo',
          cenario('faisca-mat-trilha-quadro', de, e, 640, 190),
          arte('faisca-mat-trilha-dado-3', 532, 50, 74, { gira: 8 }),
          emPe('faisca-mat-trilha-pino', p[0]![0], p[0]![1] + 16, 46),
          selo(p[0]![0] + 40, p[0]![1] + 20, 1, 'coral', 21),
          selo(p[1]![0], p[1]![1] - 4, 2, 'coral', 21),
          selo(p[2]![0], p[2]![1] - 4, 3, 'coral', 21),
          errado(p[2]![0] + 40, p[2]![1] - 28, 17),
        )
      })(),
      p: ['Assim ele para antes, na folha. No começo, ainda não pulou!'],
    },
    lembre: 'Só conta quando pula.',
    vez: [
      {
        p: 'O sapinho vai dar 4 pulos. Em que figura ele para?',
        fig: desenho(
          600,
          120,
          'Um sapinho no começo da trilha e casas com bola, flor, estrela, presente e peixe',
          trilha(55, 60, 98, 44, [
            null,
            'faisca-mat-sacola-bola',
            'faisca-ordem-flor',
            'faisca-guarde-estrela',
            'faisca-fin-presente',
            'faisca-peixe',
          ]),
          arte('clube-sapo', 55, 50, 78),
        ),
        linhas: 0,
        r: '**No presente**: bola, flor, estrela, presente.',
      },
      {
        p: 'Quantos pulos o coelho dá até a flor?',
        fig: desenho(
          600,
          120,
          'Um coelho no começo da trilha, cinco casas vazias e a flor na última casa',
          trilha(48, 66, 84, 38, [null, null, null, null, null, null, 'faisca-guarde-flor']),
          arte('clube-pes-coelho', 48, 52, 76, { vira: true }),
        ),
        linhas: 0,
        r: '**6 pulos**. A casa onde o coelho está não conta.',
      },
    ],
    jogo: ['basico', 'Zappy volta pra casa'],
  },
  {
    titulo: 'Peças que formam outra figura',
    assunto: 'Montar',
    ideia: 'Peças encostadas podem formar outra figura.',
    partes: [
      {
        t: 'Sem buraco e sem peça em cima',
        antes: ['Dedé quer cobrir o chão com duas peças. **Onde ficou o buraco?**'],
        fig: desenho(
          640,
          225,
          'À esquerda, a lua e o foguete com um buraco no meio; à direita, as duas peças encostadas cobrem todo o espaço',
          chao(12, 12, 260, 130),
          arte(LUA, 77, 77, 130),
          arte(FOGUETE, 243, 77, 130),
          seta(330, 77, 362, 77, { b: 'roxo', e: 6 }),
          chao(376, 12, 260, 130),
          arte(LUA, 441, 77, 130),
          arte(FOGUETE, 571, 77, 130),
          seta(160, 178, 160, 118, { b: 'coral', e: 6 }),
          errado(105, 200, 18),
          txt(180, 209, 'buraco', { t: 28, f: 'titulo', c: 'coral' }),
          certo(430, 200, 18),
          txt(530, 209, 'sem buraco', { t: 28, f: 'titulo', c: 'verde' }),
        ),
        depois: ['O buraco está no meio. Encoste as peças e ele some!'],
      },
      {
        t: 'Girar para caber',
        antes: ['O espaço novo é alto. A peça está deitada. **Ela cabe?**'],
        fig: desenho(
          640,
          205,
          'À esquerda, a peça das estrelas deitada passa do espaço e deixa um buraco embaixo; à direita, girada e em pé, ela cobre o espaço',
          arte(LUA, 62, 67, 110),
          arte(FOGUETE, 172, 67, 110),
          chao(227, 12, 55, 110),
          arte(ESTRELAS, 282, 39.5, 110),
          seta(300, 96, 348, 96, { b: 'roxo', e: 6 }),
          arte(LUA, 417, 67, 110),
          arte(FOGUETE, 527, 67, 110),
          arte(ESTRELAS, 609.5, 67, 110, { gira: 90 }),
          errado(100, 172, 18),
          txt(182, 181, 'deitada', { t: 28, f: 'titulo', c: 'coral' }),
          certo(455, 172, 18),
          txt(523, 181, 'em pé', { t: 28, f: 'titulo', c: 'verde' }),
        ),
        depois: ['Deitada, não cabe. Dedé girou a peça: em pé, encaixou!'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'zappy',
      diz: 'E se uma peça ficar em cima da outra?',
      fig: desenho(
        640,
        165,
        'O foguete por cima da lua; do lado direito, um pedaço do chão aparece',
        chao(170, 10, 290, 145),
        arte(LUA, 242.5, 82.5, 145),
        arte(FOGUETE, 337.5, 82.5, 145),
        seta(512, 82, 446, 82, { b: 'coral', e: 6 }),
        txt(560, 90, 'chão', { t: 28, f: 'titulo', c: 'coral' }),
      ),
      p: ['O foguete tampa a lua, e o chão aparece do outro lado!'],
    },
    lembre: 'Encoste as peças: sem buraco e sem peça em cima.',
    vez: [
      {
        p: 'Qual espaço ficou todo coberto? Aponte para ele.',
        fig: desenho(
          600,
          125,
          'Três espaços cobertos com duas peças: o primeiro com um buraco no meio, o segundo sem buraco, o terceiro com uma peça em cima da outra e o chão aparecendo',
          chao(12, 12, 160, 100),
          peca(12, 12, 80, 100, 'azul'),
          peca(116, 12, 80, 100, 'amarelo'),
          chao(232, 12, 160, 100),
          peca(232, 12, 80, 100, 'azul'),
          peca(312, 12, 80, 100, 'amarelo'),
          chao(428, 12, 160, 100),
          peca(428, 12, 80, 100, 'azul'),
          peca(478, 12, 80, 100, 'amarelo'),
        ),
        linhas: 0,
        r: '**O do meio**. No primeiro tem um buraco. No último, uma peça ficou em cima da outra.',
      },
      {
        p: 'Quais duas peças cobrem o quadrado?',
        fig: desenho(
          600,
          125,
          'Um quadrado tracejado e quatro peças: um triângulo, um círculo pequeno, outro triângulo e uma tira fina',
          chao(12, 10, 105, 105),
          seta(172, 62, 134, 62, { b: 'roxo', e: 6 }),
          forma(
            [
              [200, 10],
              [200, 115],
              [305, 115],
            ],
            'azul',
          ),
          circ(358, 62, 27, { c: 'verde', b: 'noite', e: 4 }),
          forma(
            [
              [412, 10],
              [517, 10],
              [517, 115],
            ],
            'amarelo',
          ),
          ret(558, 10, 26, 105, { c: 'coral', b: 'noite', e: 4 }),
        ),
        linhas: 0,
        r: '**Os dois triângulos**. Encostados, eles formam o quadrado.',
      },
    ],
    jogo: ['basico', 'Duas peças, um quadrado'],
  },
]
