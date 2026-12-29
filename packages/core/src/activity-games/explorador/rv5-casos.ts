import { PLANO_BARRAS_DIFERENTES } from './plano-barras'
import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 5 da revisão de 22/12/2026 (aulas 25 a 30). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os protótipos (`rr1-aulas.ts`, `rr2-aulas.ts`) repetiam os números do Inventor (aulas 8, 10, 11,
 * 13), do Construtor 9 e dos protótipos do Arquiteto e do Visionário. Aqui cada momento que repetia
 * ganha um caso que nenhuma outra faixa nem outra aula do Realizador usa, com tudo o que depende dos
 * números recalculado pela mecânica (`n1.ts`, `k1.ts`, `n2.ts`, `k5.ts`, `k2.ts`). As situações
 * novas que diziam, no caminho certo, números que os vídeos precisam usar (180 e 360 na soma dos
 * ângulos, 30 no ciclo, 12 e 24 na tabela) dizem a conta sem eles; a do momento 2 da aula 25 é nova,
 * porque o brinquedo deixou de ter diferença zero.
 */

/** As peças do caminho de uma situação nova (o `t` é o cartão; a `fala`, o retorno). */
const caminho = (t: string, fala: string) => ({ t, fala })
const razao = (t: string, porque: string) => ({ t, porque })

export const CASOS_RV5: CasosDoRealizador = {
  // ── Aula 25 · Transformar relações em equações (`aula_inv_barras`)
  // Antes: soma 7 e diferença 3 (4, 2 e 5) e soma 8 e diferença 0 (4), os do Inventor 8 e dos
  // protótipos do Arquiteto 9. Agora: soma 31 e diferença 17 (31 − 17 = 14, 14 ÷ 2 = 7, maior
  // 7 + 17 = 24); soma 38 e diferença 12 (o maior 25 = 19 + 6, metade da soma mais metade da
  // diferença; o menor, 13, passa da diferença). A situação do momento 2 é nova: o aluguel com a
  // suíte (1.600 − 200 = 1.400, 700 e 900), porque a de antes dependia da diferença zero.
  25: [
    {
      prompt: 'Tire o pedaço da diferença: arraste, toque nele ou use o botão.',
      hints: ['Sem o pedaço da diferença, sobram duas barras iguais. Comece tirando o pedaço.'],
      config: { soma: 31, diferenca: 17 },
      solution: {
        maior: 24,
        registro: [
          {
            certo: 14,
            erros: [{ valor: 48, fala: 'O pedaço sai da soma: tire, não some.' }],
            outro: 'Tire a diferença da soma: o que sobra são as duas barras iguais.',
          },
          {
            certo: 7,
            outro: 'As duas barras iguais dividem o que sobrou: quanto fica em cada uma?',
          },
          {
            certo: 24,
            erros: [
              { valor: 7, fala: '7 é o menor. Falta devolver o pedaço ao maior.' },
              { valor: 17, fala: '17 é só o pedaço. Junte o menor e o pedaço.' },
              { valor: 31, fala: '31 é a soma dos dois.' },
            ],
            outro: 'Junte o menor e o pedaço que voltou.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 48, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 7, marca: 'pedaco' },
          { lacuna: 2, valor: 17, marca: 'iguais' },
        ],
        explanation: 'Isso! O maior é 24: 24 + 7 = 31 e 24 − 7 = 17.',
      },
      prever: {
        pergunta: 'Soma 31 e diferença 17. O maior passa da metade de 31?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
    },
    {
      prompt: 'Agora soma 38 e diferença 12. Comece tirando o pedaço.',
      hints: [
        'Tire o pedaço, reparta o que sobra entre as duas barras e devolva o pedaço ao maior.',
      ],
      config: { soma: 38, diferenca: 12, plano: PLANO_BARRAS_DIFERENTES },
      solution: {
        maior: 25,
        registro: [
          {
            certo: 25,
            erros: [
              {
                valor: 19,
                fala: '19 é a metade da soma: assim os dois seriam iguais, e a diferença é 12.',
              },
              {
                valor: 26,
                fala: '26 são as duas barras iguais juntas. Reparta e devolva o pedaço.',
              },
              { valor: 13, fala: '13 é o menor. O maior tem o pedaço a mais.' },
              { valor: 12, fala: '12 é só o pedaço da diferença.' },
              { valor: 50, fala: '38 + 12 junta o pedaço à soma. O pedaço sai antes de repartir.' },
              {
                valor: 31,
                fala: '19 + 12 conta o pedaço demais: a metade da soma já tem metade do pedaço.',
              },
            ],
            outro: 'Tire o pedaço, reparta o que sobra e devolva o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 19, marca: 'pedaco' },
          { lacuna: 0, valor: 26, marca: 'iguais' },
          { lacuna: 0, valor: 13, marca: 'pedaco' },
          { lacuna: 0, valor: 12, marca: 'pedaco' },
          { lacuna: 0, valor: 50, marca: 'pedaco' },
          { lacuna: 0, valor: 31, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: 'O maior é 25: 25 + 13 = 38 e 25 − 13 = 12.',
      },
      prever: {
        pergunta: 'Soma 38 e diferença 12. O menor dos dois passa da diferença?',
        opcoes: ['Passa de 12', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Duas pessoas dividem um aluguel de R$ 1.600. Quem fica com a suíte paga R$ 200 a mais. Quanto paga cada uma?',
        metodos: [
          caminho(
            'Metade para cada: 1.600 ÷ 2',
            'Metade para cada dá diferença 0, e a suíte paga R$ 200 a mais.',
          ),
          caminho(
            'Tirar os R$ 200, repartir e devolver',
            'É a mesma matemática da aula: tira os R$ 200, reparte o resto e devolve à suíte: R$ 900 e R$ 700.',
          ),
          caminho(
            'Quem ganha mais paga mais',
            'Faz sentido na vida, mas não responde: o combinado aqui é a diferença de R$ 200.',
          ),
        ],
        metodoCerto: 1,
        pergunta: 'Por que dá para confiar em R$ 900 e R$ 700?',
        razoes: [
          razao(
            'Porque 900 fica perto da metade.',
            'Perto da metade não basta: 850 e 750 somam 1.600, mas a diferença é só 100.',
          ),
          razao('900 + 700 = 1.600 e 900 − 700 = 200: as duas condições valem.', ''),
          razao(
            'Porque a suíte é o quarto maior.',
            'O tamanho do quarto não entra na conta: quem decide são a soma e a diferença combinadas.',
          ),
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 26 · Do desenho à generalização (`aula_con_ciclo`)
  // Momento 1 já era próprio (a posição 25 e o passo “Mesmo símbolo” de 26 a 30, o 28); a previsão
  // dizia a figura do 25 (“O 25 tem estrela. De 26 a 30, quantas posições também têm?”) e agora não
  // diz; o “outro” (“De 24 até 25 faltam quantas?”), o retorno da sobra zero e os porquês das
  // figuras erradas (“Sobra 1: é o 1º do bloco, não o 2º.”) apontam o que conferir, sem a resposta. Momento 2, antes a posição 30 (Construtor 3, Realizador 2 e 12); agora a posição 39 com o
  // mesmo bloco: 39 = 3 × 13 + 0, o quadrado, o último do bloco. A situação do momento 2 troca o
  // 30º exercício pelo 45º (45 = 3 × 15 + 0), para o caminho certo não dizer o 30 que o vídeo usa.
  26: [
    {
      prompt: 'Qual símbolo fica na posição 25? Comece tocando no bloco que se repete.',
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 27.' },
              {
                valor: 0,
                fala: 'Com sobra zero, o 25 fecharia um bloco. Confira onde param os blocos inteiros.',
              },
            ],
            outro:
              'Veja onde param os blocos inteiros e conte as posições entre esse ponto e o 25.',
          },
        ],
        porques: [
          {
            figura: 'circulo',
            text: 'O círculo é o 2º do bloco: seria sobra 2. Confira a sobra do registro.',
            marca: 'sobra',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
            marca: 'sobra',
          },
        ],
      },
      prever: {
        pergunta: 'De 26 a 30, quantas posições têm o mesmo símbolo do 25?',
        opcoes: ['Nenhuma', 'Uma', 'Duas'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora a posição 39, com o bloco já marcado. Qual símbolo fica nela?',
      hints: ['Pule blocos até o 39. Se não sobrar posição, olhe qual símbolo fecha cada bloco.'],
      config: { posicao: 39 },
      solution: {
        figura: 'quadrado',
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre cada bloco. Confira se depois dos blocos inteiros sobra alguma posição.',
            marca: 'ultimo',
          },
          {
            figura: 'circulo',
            text: 'O círculo fica no meio do bloco. Onde termina o último bloco inteiro?',
            marca: 'meio',
          },
        ],
        explanation:
          'Quadrado! 39 = 3 × 13 + 0: o 39 fecha o 13º bloco, e o bloco termina no quadrado.',
      },
      prever: {
        pergunta: 'O 25 tem estrela. O 39 também tem?',
        opcoes: ['Tem estrela', 'Não tem'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um aplicativo de treino repete 3 exercícios: flexão, agachamento, prancha. Qual é o 45º exercício do mês?',
        metodos: [
          caminho(
            'Fazer o que tiver vontade no dia',
            'Faz sentido na vida, mas não responde: a pergunta é o que a sequência marca no 45º.',
          ),
          caminho(
            '45 é ímpar: cai no 1º, a flexão',
            'Par ou ímpar não decide: o bloco tem 3. 45 ÷ 3 = 15, sem sobra.',
          ),
          caminho(
            'Dividir 45 por 3 e olhar o resto',
            'É a mesma matemática da aula: 45 = 15 blocos de 3, resto 0. É o 3º: prancha.',
          ),
        ],
        metodoCerto: 2,
        pergunta: 'Por que o resto 0 leva à prancha?',
        razoes: [
          razao('Resto 0 quer dizer que o 45º fecha um bloco: é o último, a prancha.', ''),
          razao(
            'Porque o resto 0 indica o primeiro do bloco.',
            'Resto 1 é o primeiro: 1º, 4º, 7º. Os que fecham bloco, como 3º, 6º e 45º, têm resto 0.',
          ),
          razao(
            'Porque 45 termina em 5.',
            'O final não decide: 35 = 11 blocos de 3 + 2, e o 35º é o agachamento.',
          ),
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 27 · Pontos e movimentos no plano (`aula_inv_malha`)
  // Momento 1 já era próprio (cada quadrado vale 6, B = (18, 24): 324 + 576 = 900, AB = 30).
  // Momento 2, antes cada quadrado valendo 8 e B = (24, 32), AB = 40 (Inventor 10, protótipos do
  // Arquiteto e do Visionário, Realizador 43). Agora cada quadrado vale 13 e B = (52, 39), 4 para a
  // direita e 3 para cima: 2704 + 1521 = 4225 = 65 × 65, AB = 65 (5 quadrados de 13, a mesma forma
  // com outra unidade: passa do dobro dos 30 de antes).
  27: [
    {
      // Os retornos do 42 e o “outro” diziam a conta pronta da lacuna (324 + 576).
      solution: {
        registro: [
          {
            certo: 900,
            erros: [
              {
                valor: 42,
                fala: 'Somar os lados não dá AB. Some os números dos dois quadrados.',
              },
              { valor: 324, fala: 'Esse é um quadrado só. Some os dois.' },
              { valor: 576, fala: 'Esse é um quadrado só. Some os dois.' },
            ],
            outro: 'Some os números dos quadrados dos dois lados.',
          },
          {
            certo: 30,
            erros: [
              { valor: 42, fala: 'Pela malha são 42. AB é a reta, mais curta.' },
              { valor: 900, fala: '900 é AB vezes AB.' },
            ],
          },
        ],
      },
    },
    {
      prompt: 'Agora cada quadrado vale 13. Leve o ponto até B = (52, 39).',
      hints: [
        'Cada quadrado vale 13. Chegue a B; depois, que número vezes ele mesmo dá a soma dos quadrados dos lados?',
      ],
      config: { unidade: 13, alvo: [4, 3], lacunas: [{ caixas: 2, max: 4 }] },
      solution: {
        registro: [
          {
            certo: 65,
            erros: [
              {
                valor: 91,
                fala: 'Pela malha são 91: os dois lados somados. AB é a reta, mais curta.',
              },
              {
                valor: 4225,
                fala: '4225 é AB vezes AB. Falta o número que, vezes ele mesmo, dá isso.',
              },
            ],
          },
        ],
        realce: [
          { lacuna: 0, valor: 91, marca: 'malha' },
          { lacuna: 0, marca: 'quad' },
        ],
        explanation: 'AB = 65: 52 × 52 + 39 × 39 = 4225 = 65 × 65.',
      },
      prever: {
        pergunta:
          'Cada quadrado agora vale 13, mais que o dobro de 6. AB passa de 60, o dobro de 30?',
        opcoes: ['Passa de 60', 'Não passa'],
        certo: 0,
      },
    },
  ],

  // ── Aula 28 · Relações geométricas que explicam a figura (`aula_con_diagonais`)
  // Antes: o pentágono (3 triângulos, 540) e o hexágono (720), os do Inventor 11 e dos protótipos do
  // Arquiteto 17 e do Visionário 14. Agora: o heptágono com o registro (4 diagonais, 5 triângulos,
  // 5 × 180 = 900) e o decágono só com a soma (7 diagonais, 8 triângulos, 1440). As situações dizem
  // a conta do caminho certo sem o 180 e o 360, que o vídeo usa para explicar a ideia.
  28: [
    {
      prompt: 'Quanto somam os ângulos do heptágono? Trace as diagonais do canto amarelo.',
      config: { lados: 7 },
      solution: {
        registro: [
          {
            certo: 5,
            erros: [
              { valor: 4, fala: '4 são as diagonais. Conte os triângulos pintados.' },
              { valor: 7, fala: '7 são os lados. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 900,
            erros: [
              {
                valor: 1260,
                fala: '7 × 180 conta um triângulo por lado; de um canto saem menos.',
              },
              { valor: 720, fala: '720 conta 4 triângulos: use os que você contou.' },
            ],
            outro: 'Multiplique os triângulos que você contou por 180.',
          },
        ],
        explanation: 'Isso! 5 triângulos de 180°: 5 × 180 = 900°.',
      },
      prever: {
        pergunta: 'Quantos triângulos saem de um canto do heptágono?',
        opcoes: ['7, um por lado', 'Menos de 7'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na planta, um terreno de 4 lados tem cantos de 90°, 90° e 110°. Quanto deve medir o quarto canto?',
        metodos: [
          caminho(
            'Contar um triângulo por lado: 4 × 180°',
            '4 × 180 = 720 conta um triângulo por lado. De um canto, o terreno vira só 2 triângulos.',
          ),
          caminho(
            'Supor que o canto é reto, como os outros',
            'Faz sentido na vida, mas não responde: 90 + 90 + 110 + 90 = 380, passa da soma do quadrilátero.',
          ),
          caminho(
            'Uma diagonal: 2 triângulos, 360° − 290°',
            'É a mesma matemática da aula: uma diagonal faz 2 triângulos, e o quarto canto completa a soma deles: 70°.',
          ),
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que os 4 cantos somam 360°?',
        razoes: [
          razao('Uma diagonal corta o terreno em 2 triângulos, e cada um soma 180°.', ''),
          razao(
            'Todo canto de terreno mede 90°.',
            'O canto de 110° já mostra que não: só no retângulo os 4 cantos são retos.',
          ),
          razao(
            'O tamanho do terreno decide a soma dos cantos.',
            'Ampliar a planta não muda os ângulos: a soma depende só do número de lados.',
          ),
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora o decágono. Trace as diagonais do canto amarelo.',
      hints: ['Trace todas as diagonais do canto amarelo e conte os triângulos: cada um tem 180°.'],
      config: { lados: 10, lacunas: [{ caixas: 4, max: 4 }] },
      solution: {
        registro: [
          {
            certo: 1440,
            erros: [
              {
                valor: 1800,
                fala: '10 × 180 conta um triângulo por lado. De um canto saem menos.',
              },
              { valor: 1260, fala: '7 × 180 usa as diagonais. Conte os triângulos pintados.' },
              { valor: 900, fala: '900 é a soma do heptágono, com 3 lados a menos.' },
              { valor: 1620, fala: 'Confira a contagem: conte de novo os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 8 triângulos de 180°: 8 × 180 = 1440°.',
      },
      prever: {
        pergunta: 'Do heptágono ao decágono: cada lado a mais muda a soma em quanto?',
        opcoes: ['Mais 180°', 'Mais 360°', 'Nada'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma calçada usa piso de 6 lados com todos os cantos iguais. Quanto mede cada canto, para ajustar o corte?',
        metodos: [
          caminho(
            '4 triângulos: 720°, dividido pelos 6 cantos',
            'É a mesma matemática da aula: 4 triângulos de um canto, e a soma repartida pelos 6 cantos iguais dá 120° em cada.',
          ),
          caminho(
            'Copiar o ângulo de um piso já assentado',
            'Faz sentido na obra, mas não responde: para cortar o primeiro piso, é preciso saber a medida.',
          ),
          caminho(
            'Um triângulo por lado: 6 × 180 ÷ 6',
            '6 × 180 ÷ 6 = 180° seria uma linha reta. De um canto saem 4 triângulos, não 6.',
          ),
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 120°?',
        razoes: [
          razao(
            'Todo hexágono tem cantos de 120°.',
            'Um hexágono em L soma 720° e tem cantos de 90° e de 270°. Só com cantos iguais dá 120°.',
          ),
          razao('A soma é 4 × 180 = 720°, e os 6 cantos iguais repartem: 120° cada.', ''),
          razao(
            'Porque 6 × 20 = 120.',
            'Bate por acaso: com 8 lados, 8 × 20 = 160, mas cada canto mede 1080 ÷ 8 = 135°.',
          ),
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 29 · Construções, vistas, planificações e volume (`aula_inv_piramide`)
  // Antes: base 6 × 5 = 30, altura 2 (prisma 60, pirâmide 20) e base 8 × 6 = 48, altura 2 (32), os
  // do Inventor 13 e dos protótipos do Arquiteto 18 e do Visionário 18 e 26. Agora: base 7 × 3 = 21,
  // altura 2 (prisma 42, pirâmide 14) e base 10 × 6 = 60, altura 2 (prisma 120, pirâmide 40: com a
  // mesma altura, a base passa do dobro de 21, e o volume passa do dobro de 14; a lacuna aceita 3
  // algarismos para o erro do prisma inteiro). A situação do momento 2 diz a conta do caminho certo
  // sem o volume.
  29: [
    {
      prompt: 'Monte o prisma de base 21 e altura 2, uma camada por vez.',
      config: { largura: 7, profundidade: 3, altura: 2 },
      solution: {
        registro: [
          {
            certo: 42,
            erros: [
              {
                valor: 23,
                fala: 'Somar base e altura não conta cubinhos. Conte as camadas do prisma.',
              },
              { valor: 21, fala: '21 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte os cubinhos de uma camada e quantas camadas há.',
          },
          {
            certo: 14,
            erros: [
              { valor: 21, fala: '21 é a área da base, não o volume da pirâmide.' },
              { valor: 42, fala: '42 é o prisma todo. A pirâmide enche só uma parte dele.' },
              {
                valor: 39,
                fala: 'Tirar 3 não é tirar um terço. A pirâmide é um terço do prisma inteiro.',
              },
              { valor: 7, fala: '7 é um terço da base. A pirâmide é um terço do prisma inteiro.' },
            ],
            outro: 'Três pirâmides enchem o prisma. Divida o prisma em 3 partes iguais.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'prisma' },
          { lacuna: 1, valor: 21, marca: 'base' },
          { lacuna: 1, valor: 7, marca: 'base' },
          { lacuna: 1, marca: 'prisma' },
        ],
        explanation: 'Isso! O prisma tem 42, e a pirâmide enche um terço dele: 14.',
      },
      // Antes: “A pirâmide cabe quantas vezes no prisma de mesma base e altura?”, que o vídeo 1
      // mostra (três despejos enchem a caixa). Agora a aposta é sobre o tamanho do volume.
      prever: {
        pergunta: 'Base 21 e altura 2. O volume da pirâmide passa de 10?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
    },
    {
      prompt: 'Agora a base é 10 × 6 = 60, e a altura é 2. Monte o prisma.',
      config: { largura: 10, profundidade: 6, altura: 2, lacunas: [{ caixas: 2, max: 3 }] },
      solution: {
        registro: [
          {
            certo: 40,
            erros: [
              { valor: 120, fala: '120 é o prisma inteiro. A pirâmide enche uma parte dele.' },
              { valor: 60, fala: '60 é a área da base, uma camada só.' },
              {
                valor: 20,
                fala: '20 é um terço da base. A pirâmide é um terço do prisma inteiro.',
              },
              { valor: 62, fala: '60 + 2 soma base e altura. Primeiro o prisma: camadas de 60.' },
            ],
            outro: 'Primeiro o prisma inteiro, camada por camada. A pirâmide enche um terço dele.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 120, marca: 'prisma' },
          { lacuna: 0, valor: 60, marca: 'base' },
          { lacuna: 0, valor: 20, marca: 'base' },
          { lacuna: 0, marca: 'prisma' },
        ],
        explanation: 'A pirâmide tem 40: um terço do prisma de 120.',
      },
      prever: {
        pergunta:
          'A base agora é 60, mais que o dobro de 21, e a altura não muda. O volume passa do dobro de 14?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma vela artesanal tem forma de pirâmide, com base de 36 cm² e altura 10 cm. Quantos cm³ de parafina gasta cada vela?',
        metodos: [
          caminho(
            'Base × altura ÷ 3: 36 × 10 ÷ 3',
            'É a mesma matemática da aula: a vela é um terço da caixa de mesma base e mesma altura.',
          ),
          caminho(
            'Base ÷ 3, sem a altura: 36 ÷ 3',
            '36 ÷ 3 = 12 esquece a altura: o volume pede base vezes altura, e só então ÷ 3.',
          ),
          caminho(
            'Comprar pelo que costuma sobrar',
            'Faz sentido na vida, mas não responde: a sobra muda; a conta diz quanto cada vela gasta.',
          ),
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 120 cm³?',
        razoes: [
          razao('A caixa de mesma base e altura tem 360 cm³; a pirâmide é um terço: 120.', ''),
          razao(
            'Toda pirâmide de base 36 tem 120 cm³.',
            'Depende da altura: base 36 e altura 5 dá 36 × 5 ÷ 3 = 60 cm³.',
          ),
          razao(
            'A base da vela é quadrada.',
            'O formato da base não muda a regra: base retangular de 36 cm², mesma altura, também dá 120.',
          ),
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 30 · Contagem em etapas e por casos (`aula_con_tabela`)
  // Momento 1 já era próprio (5 símbolos, com o raio, e 3 molduras, sem proibido: 15); a previsão
  // perguntava “5 + 3 ou 5 × 3”, o passo 2 do próprio plano, e agora pergunta se passa de 10.
  // Momento 2, antes a tabela 4 × 4 com um proibido (15), a do Construtor 9 e dos protótipos do
  // Arquiteto 4 e do Visionário 12 (e do Realizador 7 e 18). Agora 5 símbolos e 4 molduras, o
  // proibido é o raio no quadrado: 20 − 1 = 19. As duas situações dizem a conta do caminho certo
  // sem o total.
  30: [
    {
      // O passo 2 do plano era a conta pronta (“5 × 3”), e os retornos diziam as linhas e as casas.
      config: { plano: ['Todos os pares', 'Linhas e colunas', 'Contar'] },
      solution: {
        lacunas: [
          {
            certo: 15,
            erros: [
              {
                valor: 8,
                fala: 'Somar símbolos e molduras conta as peças, não os pares. Cada linha tem uma casa por moldura.',
              },
              { valor: 3, fala: '3 é uma linha só. Conte as linhas também.' },
              { valor: 5, fala: '5 são os símbolos. Cada um faz um par com cada moldura.' },
            ],
            outro: 'Conte as casas: uma linha por símbolo, uma casa por moldura.',
          },
        ],
      },
      prever: {
        pergunta: 'Antes de tocar: o total de pares passa de 10?',
        opcoes: ['Passa de 10', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma lanchonete monta lanches com 1 de 4 pães e 1 de 6 recheios. Quantos lanches diferentes ela pode anunciar?',
        metodos: [
          caminho(
            'Somar as opções: 4 + 6',
            '4 + 6 = 10 conta as opções, não os lanches. Cada pão vai com cada um dos 6 recheios.',
          ),
          caminho(
            'Contar os lanches que mais saem',
            'Faz sentido no balcão, mas não responde: a pergunta é quantos lanches diferentes existem.',
          ),
          caminho(
            'Cada pão com cada recheio: 4 × 6',
            'É a mesma matemática da aula: cada pão com cada recheio, 4 linhas de 6.',
          ),
        ],
        metodoCerto: 2,
        pergunta: 'Por que multiplicar dá todos os lanches?',
        razoes: [
          razao('Cada um dos 4 pães combina com os 6 recheios: 4 linhas de 6, sem repetir.', ''),
          razao(
            'Multiplicar sempre dá mais que somar.',
            'Nem sempre: 1 × 6 = 6 é menos que 1 + 6 = 7. Multiplica porque cada pão vai com cada recheio.',
          ),
          razao(
            'São duas escolhas, então o total dobra.',
            'Dobrar daria 2 × 10 = 20. Cada um dos 4 pães abre 6 recheios: 4 × 6.',
          ),
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora 5 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
      hints: [
        'Cada símbolo vai com cada moldura. Conte a tabela toda e tire só a casa do cadeado.',
      ],
      config: {
        simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
        proibido: [4, 1],
      },
      solution: {
        lacunas: [
          {
            certo: 19,
            erros: [
              {
                valor: 20,
                fala: 'Essa conta inclui a casa do cadeado, e esse par não pode ser feito.',
              },
              { valor: 9, fala: '5 mais 4 soma símbolos e molduras, não conta os pares.' },
              { valor: 18, fala: 'Tirou um par a mais: só a casa do cadeado sai.' },
              { valor: 16, fala: 'Tirou uma linha inteira: só a casa do cadeado sai.' },
              { valor: 15, fala: 'Tirou uma coluna inteira: só a casa do cadeado sai.' },
            ],
            outro: 'Conte os pares que cada linha pode e some.',
          },
        ],
        explanation: 'Isso! 20 pares na tabela, menos o proibido: 19.',
      },
      situacao: {
        contexto:
          'Para chegar ao trabalho, você pega 1 de 3 ônibus e depois 1 de 4 trens. Um ônibus não conecta com um trem. Quantos trajetos servem?',
        metodos: [
          caminho(
            'Tirar um ônibus inteiro: 3 × 4 − 4',
            'Só aquele par não conecta. 12 − 4 joga fora 3 trajetos que servem.',
          ),
          caminho(
            'Todos menos o que não serve: 3 × 4 − 1',
            'É a mesma matemática da aula: a tabela 3 × 4 inteira, menos o único par que não conecta.',
          ),
          caminho(
            'Ir sempre pelo trajeto de costume',
            'Faz sentido no dia a dia, mas não responde: a pergunta é quantos trajetos servem.',
          ),
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que são 11 trajetos?',
        razoes: [
          razao(
            'Um par que não conecta tira o ônibus inteiro.',
            'Esse ônibus ainda conecta com os outros 3 trens: só aquele par sai.',
          ),
          razao(
            'Porque 3 + 4 + 4 = 11.',
            'Bate por acaso: com 2 pares que não conectam, 3 + 4 + 4 ainda daria 11, mas são 10.',
          ),
          razao('A tabela 3 × 4 tem 12 trajetos, cada um uma vez; só 1 par sai: 11.', ''),
        ],
        certa: 2,
      },
    },
  ],
}
