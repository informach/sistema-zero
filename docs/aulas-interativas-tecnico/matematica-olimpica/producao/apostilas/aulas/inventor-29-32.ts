import type { AulaDoAluno } from '../modelo'
import {
  bandeira,
  barra,
  type Cor,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  linhas,
  malha,
  relogio,
  repetir,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, quadro, retaReal } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const P2 = { b: 'noite', e: 2 } as const

/** Van de 8 lugares: os cheios vêm pintados, os vazios ficam tracejados. */
const van = (x: number, y: number, cheios: number) =>
  circ(x + 28, y + 66, 11, { c: 'noite' }) +
  circ(x + 84, y + 66, 11, { c: 'noite' }) +
  ret(x, y, 112, 64, { c: cheios === 8 ? 'azulClaro' : 'amareloClaro', r: 12, ...P2 }) +
  circ(x + 28, y + 66, 5, { c: 'papel' }) +
  circ(x + 84, y + 66, 5, { c: 'papel' }) +
  repetir(
    8,
    4,
    25,
    26,
    (a, b) => {
      const n = Math.round((a - x - 18.5) / 25) + (b > y + 25 ? 4 : 0)
      return n < cheios
        ? circ(a, b, 9, { c: 'azul', ...P2 })
        : circ(a, b, 9, { c: 'papel', b: 'cinza', e: 2, tracejado: true })
    },
    x + 18.5,
    y + 18,
  )
/** Traço de marca, de cima para baixo. */
const marca = (x: number, y1: number, y2: number, b: Cor = 'noite', tracejado = false) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { b, e: 2.5, tracejado },
  )
/** Bandeirinha fincada na linha do tempo: a base do mastro fica em `y`. */
const marco = (x: number, y: number, rotulo: string) =>
  marca(x, y - 46, y) +
  bandeira(x, y - 46, 'coral', 26, 26) +
  txt(x + 34, y - 28, rotulo, { t: 18, a: 'start', c: 'coral' })
/** Retângulo de placas com o contorno em destaque. */
const placas = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  c: Cor,
  forte = true,
) =>
  malha(x, y, cols, lins, l, () => c) +
  (forte ? ret(x, y, cols * l, lins * l, { b: 'coral', e: 4 }) : '')
/** Os encontros de placas: o traço grosso em cada lado escondido. */
const encontros = (x: number, y: number, cols: number, lins: number, l: number) =>
  Array.from({ length: lins }, (_, r) =>
    Array.from(
      { length: cols },
      (_, c) =>
        (c
          ? traco(
              [
                [x + c * l, y + r * l + 5],
                [x + c * l, y + (r + 1) * l - 5],
              ],
              { b: 'azul', e: 5 },
            )
          : '') +
        (r
          ? traco(
              [
                [x + c * l + 5, y + r * l],
                [x + (c + 1) * l - 5, y + r * l],
              ],
              { b: 'azul', e: 5 },
            )
          : ''),
    ).join(''),
  ).join('')

const mesas = retaReal(36, 92, 560, 0, 54, { passo: 6, t: 18, setas: false })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Divisão e sobra',
    ideia:
      'A divisão conta os **grupos cheios** e mostra a **sobra**. Depois da conta, volte à pergunta: é ela que decide o que fazer com a sobra.',
    partes: [
      {
        t: 'A sobra também viaja',
        antes: [
          'O sexto ano vai fazer uma excursão com **38 pessoas**. Cada van leva **8**. **Quantas vans a escola precisa contratar?**',
        ],
        fig: desenho(
          640,
          226,
          'Quatro vans com os 8 lugares cheios e uma com 6 cheios e 2 vazios. Embaixo, 38 é igual a 4 vezes 8 mais 6',
          ...[8, 8, 8, 8, 6].map((n, i) => van(16 + i * 124, 6, n)),
          chave(16, 500, 92, '4 vans cheias: 32 pessoas', { t: 18, c: 'azul' }),
          chave(512, 624, 92, 'sobram 6', { t: 18, c: 'coral' }),
          txt(320, 176, '38 = 4 × 8 + 6', { t: 32 }),
          txt(320, 212, '4 grupos cheios de 8, mais a sobra de 6', { t: 18, c: 'cinza' }),
        ),
        depois: [
          'Quatro vans levam 4 × 8 = 32 pessoas, e uma quinta van cheia passaria de 38. Sobram 6 pessoas, e elas também vão à excursão: pedem mais uma van, mesmo com 2 lugares vazios. São **5 vans**.',
        ],
      },
      {
        t: 'De seis em seis ou pela tabuada',
        antes: [
          'No churrasco da turma, **53 pessoas** vão sentar em mesas de **6**. Debinha andou de 6 em 6 numa reta. Dedé foi pela tabuada. **Quantas mesas são necessárias?**',
        ],
        fig: desenho(
          640,
          218,
          'Reta de 0 a 54 com oito saltos de 6, até 48. O nono salto, para 54, passa de 53. Na tabuada, 6 vezes 8 é 48 e cabe; 6 vezes 9 é 54 e passa',
          mesas.svg,
          ...Array.from({ length: 9 }, (_, i) => {
            const [a, b] = [mesas.em(i * 6), mesas.em((i + 1) * 6)]
            return (
              seta(a + 3, 82, b - 3, 82, { b: i < 8 ? 'azul' : 'coral', curva: 22 }) +
              txt((a + b) / 2, 48, i + 1, { t: 18, c: i < 8 ? 'azul' : 'coral' })
            )
          }),
          txt(36, 20, 'mesas', { t: 18, a: 'start', c: 'azul' }),
          txt(604, 20, 'a 9ª não enche', { t: 18, a: 'end', c: 'coral' }),
          circ(mesas.em(53), 92, 6, { c: 'coral', ...P2 }),
          marca(mesas.em(53), 124, 138, 'coral'),
          txt(mesas.em(53) + 14, 158, '53 pessoas', { t: 18, a: 'end', c: 'coral' }),
          etiqueta(150, 190, '6 × 8 = 48: cabe', { t: 19, fundo: 'verdeClaro' }),
          etiqueta(372, 190, '6 × 9 = 54: passa', { t: 19, fundo: 'coralClaro' }),
        ),
        depois: [
          'Os dois chegam a 8 mesas cheias. Sobram 53 − 48 = 5. Cuidado: são 5 **pessoas**, e não 5 mesas. Elas cabem numa mesa a mais: **9 mesas**. A reta mostra cada mesa enchendo. A tabuada é mais rápida com números grandes.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: arredondar nem sempre serve',
      quem: 'zappy',
      diz: 'Sobrou gente? Então é só arredondar sempre para cima!',
      fig: desenho(
        600,
        134,
        'A mesma conta, 38 é igual a 4 vezes 8 mais 6, responde a duas perguntas: quantas vans contratar, 5, e quantas saem lotadas, 4',
        txt(300, 24, '38 = 4 × 8 + 6', { t: 24 }),
        seta(222, 34, 172, 54, { b: 'cinza' }),
        seta(378, 34, 428, 54, { b: 'cinza' }),
        quadro(20, 60, 264, ['Quantas vans contratar?', '5: todos precisam ir'], {
          t: 18,
          h: 68,
          fundo: 'verdeClaro',
        }),
        quadro(316, 60, 264, ['Quantas saem lotadas?', '4: a última tem 6'], {
          t: 18,
          h: 68,
          fundo: 'amareloClaro',
        }),
      ),
      p: [
        'A conta é a mesma, mas a **pergunta** muda a resposta.',
        'Para levar todos, a sobra pede mais uma van. Para contar só as vans lotadas, a última fica de fora, porque tem 2 lugares vazios.',
      ],
    },
    lembre: 'Faça a divisão e volte à pergunta: ela diz o que fazer com a sobra.',
    vez: [
      {
        p: 'São 75 canecas em caixas de 9. Quantas caixas ficam cheias, e quantas canecas sobram?',
        onde: 'Caixas e sobra:',
        r: '9 × 8 = 72 cabe, e 9 × 9 = 81 passa. São **8 caixas cheias**, e sobram **3 canecas**. Confira: 8 × 9 + 3 = 75.',
      },
      {
        p: 'Com R$ 60, quantos ingressos de R$ 8 dá para comprar? E quantos bancos de 8 lugares são necessários para 60 pessoas?',
        onde: 'Ingressos e bancos:',
        r: 'A conta é a mesma: 60 = 7 × 8 + 4. São **7 ingressos**, porque R$ 4 não compram outro, e **8 bancos**, porque as 4 pessoas também precisam sentar.',
      },
      {
        p: 'Para 45 ovos em caixas de 12, crie uma pergunta com resposta 3 e outra com resposta 4. Explique.',
        linhas: 3,
        r: '45 = 3 × 12 + 9. **Resposta 3:** quantas caixas ficam cheias? **Resposta 4:** quantas caixas são necessárias para guardar todos? Os 9 ovos da sobra não enchem uma caixa, mas precisam de lugar.',
      },
    ],
    jogo: ['basico', 'Lanches que cabem em 50 reais'],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Medidas',
    ideia:
      'Só dá para comparar, somar ou subtrair medidas que estão na **mesma unidade**. Um quilo são mil gramas: **1 kg = 1\u00a0000 g**.',
    partes: [
      {
        t: 'Quilos e gramas na mesma conta',
        antes: [
          'A mochila do acampamento pode ter até **5 kg**. A balança de Debinha já marca **4\u00a0200 g**. **Quanto ainda cabe?**',
        ],
        fig: desenho(
          640,
          208,
          'Barra de 5 quilos, cortada em cinco blocos de 1 000 gramas. 4 200 gramas estão cheios, e faltam 800',
          chave(25, 615, 44, 'limite: 5 kg = 5\u00a0000 g', { t: 20, acima: true, c: 'azul' }),
          barra(
            25,
            54,
            62,
            [
              [495.6, 'na mochila: 4\u00a0200 g', 'azulClaro'],
              [94.4, '800 g', 'amareloClaro'],
            ],
            { t: 21 },
          ),
          ...[1, 2, 3, 4].map((i) => marca(25 + i * 118, 54, 64) + marca(25 + i * 118, 106, 124)),
          marca(25, 116, 124),
          marca(615, 116, 124),
          ...[0, 1, 2, 3, 4, 5].map((i) =>
            txt(25 + i * 118, 144, i ? `${i}\u00a0000` : 0, { t: 18 }),
          ),
          txt(320, 192, '5\u00a0000 − 4\u00a0200 = 800', { t: 26 }),
        ),
        depois: [
          'O limite está em quilos, e a balança mostra gramas. Primeiro, passe tudo para gramas: 5 kg são 5 × 1\u00a0000 = 5\u00a0000 g. Agora, sim, dá para subtrair: ainda cabem **800 g**, menos que um quilo.',
        ],
      },
      {
        t: 'Tirar ou completar',
        antes: [
          'A mala de Dedé pode levar até **2 kg** de lembranças e já tem **1\u00a0360 g**. Debinha armou a conta. Dedé foi completando até o limite. **Quanto falta?**',
        ],
        fig: desenho(
          640,
          196,
          'Conta armada: 2 000 menos 1 360 é 640. Na reta, de 1 360 a 1 400 são 40, e de 1 400 a 2 000 são 600',
          txt(112, 24, 'Debinha: tirar', { t: 19 }),
          armada(152, 70, '−', ['2000', '1360', '640'], { t: 32 }),
          marca(228, 14, 184, 'cinza', true),
          txt(430, 24, 'Dedé: completar', { t: 19 }),
          traco(
            [
              [262, 120],
              [606, 120],
            ],
            { e: 3 },
          ),
          ...[280, 316, 590].map((x) => marca(x, 112, 128)),
          txt(292, 150, '1\u00a0360', { t: 18, a: 'end' }),
          txt(304, 150, '1\u00a0400', { t: 18, a: 'start' }),
          txt(590, 150, '2\u00a0000', { t: 18 }),
          seta(281, 108, 314, 108, { b: 'coral', curva: 14 }),
          seta(318, 108, 587, 108, { b: 'azul', curva: 22 }),
          txt(294, 78, '+40', { t: 20, c: 'coral' }),
          txt(453, 72, '+600', { t: 20, c: 'azul' }),
          txt(430, 184, '40 + 600 = 640', { t: 20 }),
        ),
        depois: [
          'Faltam **640 g** nos dois caminhos. De cabeça, completar é mais simples: evita as trocas em cima dos zeros. A conta armada serve para qualquer número. Confira somando: 1\u00a0360 + 640 = 2\u00a0000.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: 5 quilos contra 4\u00a0200 gramas',
      quem: D,
      diz: '4\u00a0200 já passou muito de 5. Não cabe mais nada!',
      fig: desenho(
        600,
        128,
        'À esquerda, 5 quilos e 4 200 gramas, em unidades diferentes. À direita, os dois em gramas: limite 5 000 e mochila 4 200',
        txt(120, 22, 'unidades diferentes', { t: 18, c: 'coral' }),
        quadro(20, 36, 88, ['5 kg'], { t: 22, h: 52 }),
        quadro(124, 36, 104, ['4\u00a0200 g'], { t: 22, h: 52, fundo: 'coralClaro' }),
        errado(116, 108, 13),
        txt(424, 22, 'tudo em gramas', { t: 18, c: 'verde' }),
        tabela(
          288,
          34,
          [140, 132],
          [
            ['limite', 'mochila'],
            ['5\u00a0000 g', '4\u00a0200 g'],
          ],
          { h: 36, t: 20 },
        ),
        certo(584, 70, 13),
      ),
      p: [
        'O 5 conta quilos, e o 4\u00a0200 conta gramas. É como comparar 5 notas com 4\u00a0200 moedas sem olhar quanto vale cada uma.',
        'Em gramas, o limite é 5\u00a0000. Como 4\u00a0200 é menor, ainda **cabe**.',
      ],
    },
    lembre: 'Antes da conta, ponha as medidas na mesma unidade: 1 kg = 1\u00a0000 g.',
    vez: [
      {
        p: 'Uma caixa aguenta 6 kg e já tem 3\u00a0750 g. Quantos gramas ainda cabem?',
        fig: desenho(
          600,
          92,
          'Reta com as marcas 3 750, 4 000 e 6 000 e dois saltos com o valor em branco',
          traco(
            [
              [70, 62],
              [530, 62],
            ],
            { e: 3 },
          ),
          ...[100, 200, 500].map((x) => marca(x, 54, 70)),
          txt(100, 88, '3\u00a0750', { t: 18 }),
          txt(200, 88, '4\u00a0000', { t: 18 }),
          txt(500, 88, '6\u00a0000', { t: 18 }),
          seta(102, 50, 197, 50, { b: 'coral', curva: 12 }),
          seta(203, 50, 497, 50, { b: 'azul', curva: 12 }),
          ...[150, 350].map((x) => ret(x - 34, 2, 68, 28, { c: 'papel', b: 'cinza', e: 2, r: 6 })),
        ),
        onde: 'Ainda cabem:',
        r: '6 kg = 6\u00a0000 g. De 3\u00a0750 a 4\u00a0000 são 250, e de 4\u00a0000 a 6\u00a0000 são 2\u00a0000. Ainda cabem **2\u00a0250 g**.',
      },
      {
        p: 'Um litro (L) tem 1\u00a0000 mililitros (mL). Com 2 L de suco, quantos copos de 300 mL ficam cheios, e quanto sobra?',
        onde: 'Copos e sobra:',
        r: '2 L = 2\u00a0000 mL, e 6 × 300 = 1\u00a0800. São **6 copos cheios**, e sobram **200 mL**.',
      },
      {
        p: 'Um metro tem 100 cm. De uma fita de 3 m, Dedé usou 120 cm e disse: “120 é maior que 3, faltou fita!” Explique o erro e diga quanto sobrou.',
        linhas: 2,
        r: 'O 3 conta metros, e o 120 conta centímetros. A fita tem 3 × 100 = 300 cm, e 120 é menor que 300. Sobraram 300 − 120\u00a0=\u00a0**180 cm**, ou 1 m e 80 cm.',
      },
    ],
    jogo: ['basico', 'Copos de uma garrafa'],
  },
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Tempo',
    ideia:
      'Escolha um **marco**: uma hora cheia ou a virada do mês. Ele corta o tempo em dois pedaços, o de antes e o de depois.',
    partes: [
      {
        t: 'O marco corta o intervalo',
        antes: [
          'A live de Dedé começa às **19h40** e dura **70 minutos**. Às **20h**, a família janta. **A live passa das 20h por mais ou por menos de meia hora?**',
        ],
        fig: desenho(
          640,
          206,
          'Linha do tempo da live, das 19h40 às 20h50. A bandeirinha nas 20h separa 20 minutos antes e 50 depois. A marca das 20h30 fica dentro do pedaço de depois',
          marco(200, 58, '20h: jantar'),
          barra(
            40,
            58,
            52,
            [
              [160, '20 min', 'azulClaro'],
              [400, '', 'amareloClaro'],
            ],
            { t: 22 },
          ),
          txt(320, 92, '50 min', { t: 22 }),
          marca(440, 58, 116, 'cinza', true),
          ...[40, 200, 600].map((x) => marca(x, 110, 118)),
          txt(40, 138, '19h40', { t: 19 }),
          txt(200, 138, '20h', { t: 19 }),
          txt(440, 138, '20h30', { t: 19, c: 'cinza' }),
          txt(600, 138, '20h50', { t: 19 }),
          chave(40, 600, 152, '70 min = 20 min + 50 min', { t: 20 }),
        ),
        depois: [
          'De 19h40 até as 20h são 20 minutos: o pedaço de antes. Os dois pedaços juntos dão a live inteira, então o de depois tem 70 − 20\u00a0=\u00a0**50 minutos**. É **mais** que meia hora: a live ainda continua depois das 20h30.',
        ],
      },
      {
        t: 'Pelo fim ou pelo total',
        antes: [
          'Uma prova começa às **13h35** e dura **80 minutos**. Às **14h** toca um sinal. **Quantos minutos de prova ficam depois do sinal?**',
        ],
        fig: desenho(
          640,
          216,
          'Linha do tempo da prova, das 13h35 às 14h55, com 25 minutos antes do sinal das 14h e 55 depois. Dedé faz 80 menos 25. Debinha mede das 14h às 14h55',
          marco(215, 50, '14h: sinal'),
          barra(
            40,
            50,
            48,
            [
              [175, '25 min', 'azulClaro'],
              [385, '55 min', 'amareloClaro'],
            ],
            { t: 22 },
          ),
          ...[40, 215, 600].map((x) => marca(x, 98, 106)),
          txt(40, 126, '13h35', { t: 19 }),
          txt(215, 126, '14h', { t: 19 }),
          txt(600, 126, '14h55', { t: 19 }),
          quadro(40, 146, 264, ['Dedé, pelo total:', '80 − 25 = 55'], { t: 19, h: 66 }),
          quadro(336, 146, 264, ['Debinha, pelo fim:', 'das 14h às 14h55: 55'], { t: 19, h: 66 }),
        ),
        depois: [
          'Ficam **55 minutos**. Dedé viu que faltavam 25 para as 14h e tirou do total. Debinha achou a hora do fim e mediu a partir do sinal. Os dois medem o **mesmo pedaço** da linha, por isso dá igual. Com dias também funciona: o marco pode ser a virada do mês.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o que o relógio marca e o que falta',
      quem: D,
      diz: 'São 13h35. Tiro 35 dos 80 minutos, e sobram 45!',
      fig: desenho(
        600,
        132,
        'Relógio marcando 13h35 e a hora das 13h às 14h, cortada em 35 minutos que já passaram e 25 que faltam',
        relogio(78, 66, 62, 13, 35),
        barra(
          186,
          36,
          50,
          [
            [221.7, 'já passaram: 35', 'coralClaro'],
            [158.3, 'faltam: 25', 'verdeClaro'],
          ],
          { t: 19 },
        ),
        txt(186, 110, '13h', { t: 18 }),
        txt(407.7, 110, '13h35', { t: 18 }),
        txt(566, 110, '14h', { t: 18 }),
        errado(297, 18, 12),
        certo(487, 18, 12),
      ),
      p: [
        'Os 35 minutos **já passaram** antes de a prova começar. Antes do sinal fica o que **falta** para as 14h: 60 − 35 = 25.',
        'Então, depois do sinal ficam 80 − 25\u00a0=\u00a0**55 minutos**.',
      ],
    },
    lembre: 'Quanto falta para o marco? Tire isso do total: é o que passa dele.',
    vez: [
      {
        p: 'Um filme começa às 14h50 e dura 95 minutos. Quantos minutos dele passam das 15h, e a que horas termina?',
        onde: 'Minutos e hora do fim:',
        r: 'Faltam 10 minutos para as 15h, e 95 − 10\u00a0=\u00a0**85 minutos**. Como 85 minutos são 1 hora e 25, ele termina às **16h25**.',
      },
      {
        p: 'Uma viagem dura 10 dias e começa em 28 de agosto, que já conta. Agosto tem 31 dias. Quantos dias da viagem caem em setembro?',
        fig: desenho(
          600,
          50,
          'Tira com 10 quadrinhos para os dias da viagem. Só o primeiro está preenchido, com 28',
          ...Array.from(
            { length: 10 },
            (_, i) =>
              ret(50 + i * 50, 4, 50, 42, { c: i ? 'papel' : 'azulClaro', ...P2 }) +
              (i ? '' : txt(75, 32, 28, { t: 20 })),
          ),
        ),
        onde: 'Em setembro:',
        r: 'O marco é a virada do mês. Em agosto ficam os dias 28, 29, 30 e 31: são 4. Para setembro, 10 − 4\u00a0=\u00a0**6 dias**, de 1 a 6.',
      },
      {
        p: 'Um jogo começa às 20h15 e dura 100 minutos. Dedé disse que 100 − 15 = 85 minutos passam das 21h. Ele acertou? Explique.',
        linhas: 2,
        r: '**Não.** Os 15 minutos já tinham passado quando o jogo começou. Para as 21h faltam 60 − 15 = 45. Passam das 21h 100 − 45\u00a0=\u00a0**55 minutos**.',
      },
    ],
    jogo: ['basico', 'Viagem de junho a julho'],
  },
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Menor e maior',
    ideia:
      'Para ter certeza da melhor escolha, faça a **lista completa**, em ordem. Quando os casos começam a se repetir virados, a lista acabou.',
    partes: [
      {
        t: 'Quando a lista está completa',
        antes: [
          'Debinha vai montar um palco retangular com **10 placas** quadradas e passar fita de luz em volta. Dedé apostou numa fila só. **Qual palco gasta menos fita?**',
        ],
        fig: desenho(
          640,
          204,
          'Palcos em ordem pelo número de linhas. Uma linha de 10: contorno 22. Duas linhas de 5: contorno 14. Com 3 linhas sobra 1 placa. Com 4, sobram 2. Cinco linhas de 2 é o 2 por 5 virado',
          ...(
            [
              ['1 linha', 112],
              ['2 linhas', 286],
              ['3 linhas', 410],
              ['4 linhas', 498],
              ['5 linhas', 592],
            ] as [string, number][]
          ).map(([s, x]) => txt(x, 20, s, { t: 18 })),
          placas(12, 38, 10, 1, 20, 'azulClaro'),
          placas(236, 38, 5, 2, 20, 'verdeClaro'),
          placas(370, 38, 3, 3, 20, 'papel', false),
          ret(436, 78, 20, 20, { c: 'coralClaro', ...P2 }),
          placas(468, 38, 2, 4, 20, 'papel', false),
          ret(514, 98, 20, 20, { c: 'coralClaro', ...P2 }),
          ret(514, 74, 20, 20, { c: 'coralClaro', ...P2 }),
          placas(572, 38, 2, 5, 20, 'verdeClaro'),
          txt(112, 88, '2 × (1 + 10) = 22', { t: 18 }),
          txt(286, 108, '2 × (2 + 5) = 14', { t: 18 }),
          txt(412, 162, 'sobra 1', { t: 18, c: 'coral' }),
          txt(500, 162, 'sobram 2', { t: 18, c: 'coral' }),
          linhas(592, 162, ['o 2 × 5', 'virado'], { t: 18, c: 'verde' }),
          etiqueta(112, 156, 'contorno: 22', { t: 19, fundo: 'azulClaro' }),
          etiqueta(286, 156, 'contorno: 14', { t: 19, fundo: 'verdeClaro' }),
        ),
        depois: [
          'O **2 × 5**, com contorno 14. A fila de Dedé gasta 22, o maior. Debinha listou em ordem, pelo número de linhas. Com 5 linhas, voltou o 2 × 5, virado, e dali em diante tudo se repete. A lista acabou: **não existe** palco com menos fita.',
        ],
      },
      {
        t: 'Dois testes ou a lista toda',
        antes: [
          'Dedé vai cercar um canteiro retangular de **30 quadradinhos**. Testou só dois formatos. Debinha fez a lista toda. Os dois escolheram o 5 × 6. **Quem pode ter certeza?**',
        ],
        fig: desenho(
          640,
          222,
          'Os retângulos de 30 quadradinhos: 1 por 30, contorno 62; 2 por 15, contorno 34; 3 por 10, contorno 26; 5 por 6, contorno 22. Dedé testou só o 2 por 15 e o 5 por 6',
          txt(14, 20, '1 × 30', { t: 18, a: 'start' }),
          placas(14, 30, 30, 1, 13, 'azulClaro', false),
          txt(14, 72, '2 × 15', { t: 18, a: 'start' }),
          placas(14, 82, 15, 2, 13, 'amareloClaro', false),
          txt(250, 72, '3 × 10', { t: 18, a: 'start' }),
          placas(250, 82, 10, 3, 13, 'azulClaro', false),
          txt(14, 142, '5 × 6', { t: 18, a: 'start' }),
          placas(14, 152, 6, 5, 13, 'amareloClaro', false),
          etiqueta(258, 186, 'amarelo: os testes de Dedé', { t: 17, fundo: 'amareloClaro' }),
          tabela(
            430,
            14,
            [90, 106],
            [
              ['lados', 'contorno'],
              ['1 × 30', 62],
              ['2 × 15', 34],
              ['3 × 10', 26],
              ['5 × 6', 22],
            ],
            { h: 38, t: 19, marca: (l) => (l === 2 || l === 4 ? 'amareloClaro' : null) },
          ),
        ),
        depois: [
          'Só Debinha. Dedé acertou, mas dois testes não bastam: um formato que ele não testou podia gastar menos. Nas duas listas, venceu o mais parecido com um quadrado. É um bom palpite, mas quem **prova** é a lista completa.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: fininho não quer dizer econômico',
      quem: D,
      diz: 'Uma fila só é bem fininha: deve gastar menos fita!',
      fig: desenho(
        600,
        136,
        'Na fila de 10 placas há 9 encontros, e o contorno é 40 menos 18, 22. No 2 por 5 há 13 encontros, e o contorno é 40 menos 26, 14',
        placas(16, 32, 10, 1, 30, 'coralClaro', false),
        encontros(16, 32, 10, 1, 30),
        placas(398, 10, 5, 2, 30, 'verdeClaro', false),
        encontros(398, 10, 5, 2, 30),
        txt(166, 98, '9 encontros', { t: 19, c: 'azul' }),
        txt(166, 126, '40 − 2 × 9 = 22', { t: 19 }),
        txt(473, 98, '13 encontros', { t: 19, c: 'azul' }),
        txt(473, 126, '40 − 2 × 13 = 14', { t: 19 }),
        errado(272, 118, 12),
        certo(580, 118, 12),
      ),
      p: [
        'Soltas, as 10 placas têm 10 × 4 = 40 lados. Cada **encontro** de duas placas esconde 2 lados, que não levam fita.',
        'Na fila, quase tudo fica para fora. Mais encontros, **menos contorno**.',
      ],
    },
    lembre: 'Só a lista completa prova que não existe escolha melhor.',
    vez: [
      {
        p: 'Liste em ordem os retângulos de 20 quadradinhos, com o contorno de cada um. Qual é o menor contorno? (Pode sobrar coluna.)',
        fig: desenho(
          600,
          64,
          'Tabela em branco, com uma linha para os lados e outra para o contorno',
          tabela(
            40,
            2,
            [110, 82, 82, 82, 82, 82],
            [
              ['lados', ' ', ' ', ' ', ' ', ' '],
              ['contorno', ' ', ' ', ' ', ' ', ' '],
            ],
            { h: 30, t: 18, marca: (_, c) => (c ? 'papel' : 'azulClaro') },
          ),
        ),
        onde: 'Menor contorno:',
        r: '1 × 20 tem contorno 42; 2 × 10, 24; 4 × 5, 18. Com 3 linhas sobram 2, e 5 × 4 já é o 4 × 5 virado. O menor é **18**, do 4 × 5.',
      },
      {
        p: 'Um canteiro retangular tem contorno 24 e lados inteiros. Liste os pares de lados: em qual deles cabem mais quadradinhos?',
        onde: 'Lados:',
        r: 'Os dois lados somam 12. 1 × 11 tem 11; 2 × 10, 20; 3 × 9, 27; 4 × 8, 32; 5 × 7, 35; e 6 × 6, 36. É o **6 × 6**: o quadrado também é um retângulo.',
      },
      {
        p: 'Com 48 quadradinhos, Debinha testou só o 3 × 16 e o 4 × 12. Achou contornos 38 e 32. O 4 × 12 é o melhor? Explique.',
        linhas: 2,
        r: '**Não.** Dois testes não bastam: faltou completar a lista. O 6 × 8 também tem 48 quadradinhos, e o contorno dele é 2 × (6 + 8) = 28, menor que 32.',
      },
    ],
    jogo: ['intermediario', 'Doze quadradinhos, menor volta'],
  },
]
