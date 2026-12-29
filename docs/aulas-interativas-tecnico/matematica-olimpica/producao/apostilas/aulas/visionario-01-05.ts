import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  cartao,
  chave,
  circ,
  desenho,
  etiqueta,
  linhas,
  regua,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, quadro, solucao } from '../pecas-avancadas'

const D = 'dede-visionario' as const
const B = 'debinha-visionario' as const

/** A solução em linhas do engano, na largura da caixa. `n` conta também a linha corrigida. */
const passos = (alt: string, ls: string[], errada: number, nova?: string) =>
  desenho(
    640,
    alturaDaSolucao(ls.length + (nova ? 1 : 0), 16) + 6,
    alt,
    solucao(10, 2, 620, ls, { t: 16, errada, nova }),
  )

/** Três cartões na ordem dada; `cores` pinta cada um. */
const trio = (x: number, y: number, cs: (string | number)[], cores: Cor[] = [], passo = 46) =>
  cs.map((c, i) => cartao(x + i * passo, y, c, { w: 40, h: 46, t: 26, c: cores[i] })).join('')
const casas = (x: number, y: number, nomes: string[], passo = 46) =>
  nomes.map((s, i) => txt(x + i * passo + 20, y, s, { t: 15, c: 'cinza' })).join('')
/** Dois cartões que trocam de casa entre a fila de cima e a de baixo. */
const cruza = (x: number, y: number, passo = 46) =>
  seta(x + 20, y, x + 2 * passo + 14, y + 30, { b: 'azul', e: 2.6 }) +
  seta(x + 2 * passo + 20, y, x + 26, y + 30, { b: 'coral', e: 2.6 })

/** Uma rifa em barra, a 0,7 ponto por real: prêmios, festa e sobra. */
const rifa = (x: number, y: number, [premios, festa, sobra]: [number, number, number]) =>
  barra(
    x,
    y,
    34,
    [
      [premios * 0.7, String(premios), 'amareloClaro'],
      [festa * 0.7, String(festa), 'azulClaro'],
      [sobra * 0.7, String(sobra), 'verdeClaro'],
    ],
    { t: 16 },
  )

const quadros = ['A', 'B', 'C', 'D']
const tons: Cor[] = ['azulClaro', 'amareloClaro', 'verdeClaro', 'coralClaro']
/** Um bloco de quatro quadros da animação, com o número do passo embaixo. */
const blocoABCD = (x: number, y: number, primeiro: number) =>
  quadros
    .map(
      (q, i) =>
        ret(x + i * 38, y, 38, 38, { c: tons[i], b: 'noite', e: 2 }) +
        txt(x + i * 38 + 19, y + 26, q, { t: 20 }) +
        txt(x + i * 38 + 19, y + 58, primeiro + i, { t: 16 }) +
        txt(x + i * 38 + 19, y + 80, (primeiro + i) % 4, { t: 16, c: 'azul' }),
    )
    .join('')

/** As piscadas de um LED de 0 a 140 segundos, a 4 pontos por segundo. */
const piscadas = (x: number, y: number, cada: number, c: Cor, dy: number) =>
  traco(
    [
      [x, y],
      [x + 560, y],
    ],
    { e: 2, b: 'linha' },
  ) +
  Array.from({ length: 140 / cada + 1 }, (_, i) => {
    const t = i * cada
    return (
      circ(x + t * 4, y, t % 70 ? 6 : 9, { c, b: 'noite', e: 1.6 }) +
      (t % 70 ? txt(x + t * 4, y + dy, t, { t: 13, c: 'cinza' }) : '')
    )
  }).join('')

/** Os múltiplos em caixinhas; o último, o do encontro, fica pintado. */
const multiplos = (x: number, y: number, n: number, ate: number, c: Cor) =>
  Array.from({ length: ate / n }, (_, i) => {
    const m = (i + 1) * n
    return (
      ret(x + i * 40, y, 36, 34, { c: m === ate ? c : 'papel', b: 'noite', e: 1.8, r: 5 }) +
      txt(x + i * 40 + 18, y + 23, m, { t: 17 })
    )
  }).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'Algarismos',
    ideia:
      'Cada algarismo vale conforme a casa: 752 é 7 × 100 + 5 × 10 + 2. Com letras no lugar dos algarismos, dá para provar o que vale **sempre**, e não só nos casos testados.',
    partes: [
      {
        t: 'Uma regra para quaisquer cartas',
        antes: [
          'O jogo de Dedé sorteia três algarismos, e vale o maior número que der para montar. Nos testes, a ordem decrescente ganhou. **Isso prova que ela ganha sempre?**',
        ],
        fig: desenho(
          640,
          200,
          'À esquerda, o 7 e o 2 de 752 trocam de casa e o número vira 257. À direita, a mesma troca com as letras x e y',
          casas(40, 18, ['× 100', '× 10', '× 1'], 56),
          trio(40, 26, [7, 5, 2], ['azulClaro', 'papel', 'coralClaro'], 56),
          cruza(40, 76, 56),
          trio(40, 110, [2, 5, 7], ['coralClaro', 'papel', 'azulClaro'], 56),
          txt(240, 57, '752', { t: 20 }),
          txt(240, 141, '257', { t: 20 }),
          txt(150, 188, 'diferença: 495 = (7 − 2) × (100 − 1)', { t: 17 }),
          traco(
            [
              [318, 20],
              [318, 190],
            ],
            { e: 1.5, b: 'linha' },
          ),
          casas(400, 18, ['vale A', '', 'vale B'], 56),
          trio(400, 26, ['x', '…', 'y'], ['azulClaro', 'papel', 'coralClaro'], 56),
          cruza(400, 76, 56),
          trio(400, 110, ['y', '…', 'x'], ['coralClaro', 'papel', 'azulClaro'], 56),
          txt(480, 188, 'diferença: (x − y) × (A − B)', { t: 17 }),
        ),
        depois: [
          'Teste não prova; a conta com letras, sim. A troca muda o número em (x − y) × (A − B), e A − B é sempre positivo. Se um algarismo menor vem antes de um maior, trocar os dois **aumenta** o número. O maior de todos é o que não tem troca que aumente: a ordem decrescente.',
        ],
      },
      {
        t: 'A carta que aumenta um',
        antes: [
          'A rodada tinha 2, 5 e 7, e o maior número era 752. Uma carta especial aumenta um algarismo: o 7 vira 8. **Quanto cresce o maior número?**',
        ],
        fig: desenho(
          640,
          166,
          'Na primeira linha, 752 vira 852 e a ordem continua. Na segunda, o 2 vira 9, a ordem quebra e o número precisa ser remontado: 975',
          casas(20, 14, ['100', '10', '1']),
          trio(20, 22, [7, 5, 2], ['amareloClaro']),
          seta(170, 45, 236, 45),
          txt(202, 34, '7 → 8', { t: 16, c: 'azul' }),
          trio(250, 22, [8, 5, 2], ['amareloClaro']),
          linhas(510, 41, ['852 = 752 + 100', 'a ordem não mudou'], { t: 17 }),
          trio(20, 104, [7, 5, 2], ['papel', 'papel', 'coralClaro']),
          seta(170, 127, 236, 127, { b: 'coral' }),
          txt(202, 116, '2 → 9', { t: 16, c: 'coral' }),
          trio(250, 104, [7, 5, 9], ['papel', 'papel', 'coralClaro']),
          seta(400, 127, 466, 127, { b: 'coral' }),
          txt(432, 116, 'remonta', { t: 16, c: 'coral' }),
          trio(480, 104, [9, 7, 5], ['coralClaro']),
        ),
        depois: [
          'O 7 está na centena, e cada unidade a mais ali vale 100: o maior número sobe para 852. E se a carta trocar o 2 por 9? O 9 passa a ser o maior, as cartas mudam de casa e o maior número é 975. Prever sem remontar só vale enquanto **a ordem das cartas não muda**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o maior número par',
      quem: D,
      diz: 'Quero a cédula com o maior número par: vou de ordem decrescente.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'A ordem decrescente dá o maior número.',
          'Com 2, 5 e 8, sai 852, que é par.',
          'Com 2, 4 e 6, sai 642, que é par.',
          'Então a ordem decrescente sempre dá o maior número par.',
        ],
        4,
      ),
      p: [
        'Com 3, 5 e 8, a ordem decrescente dá 853, que é ímpar. Os testes de Dedé tinham algo em comum: o **menor** cartão era par, e é ele que fica na unidade.',
        'Se o menor é ímpar e há algum par, o menor cartão par vai para a unidade, e os outros ficam em ordem decrescente: 538.',
      ],
    },
    lembre: 'Teste não prova. Para valer sempre, mostre o motivo e diga a **condição**.',
    vez: [
      {
        p: 'Monte números com os três cartões 1, 4 e 9. Qual é o maior? E o maior número par?',
        onde: 'Maior e maior par:',
        r: 'O maior é **941**. Para ser par, a unidade tem de ser o 4, o único par. Os outros ficam em ordem decrescente: **914**.',
      },
      {
        p: 'Num número de três algarismos, a centena aumenta 2 e a unidade diminui 5. A dezena não muda. Quanto o número aumenta? Explique.',
        linhas: 2,
        r: 'A centena acrescenta 2 × 100 = 200, e a unidade tira 5. O número aumenta 200 − 5 = **195**.',
      },
      {
        p: 'Um número tem centena a, dezena b e unidade c, com a maior que c. Prove que, trocando a e c de lugar, ele diminui um múltiplo de 99.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Antes: 100a + 10b + c. Depois: 100c + 10b + a. A diferença é 99a − 99c = **99 × (a − c)**. Como a − c é inteiro e positivo, o número diminui um múltiplo de 99.',
      },
    ],
    jogo: ['basico', 'O maior ímpar possível'],
  },
  {
    titulo: 'Frações com um inteiro de referência',
    assunto: 'Frações',
    ideia:
      'Toda fração é fração **de alguma coisa**: o inteiro. Quando a segunda fração é do que restou, o inteiro mudou. Aí as partes que sobram se multiplicam.',
    partes: [
      {
        t: 'O inteiro muda a cada passo',
        antes: [
          'Debinha recebeu R$ 800 do estágio. Metade vai para a poupança, e {{1|4}} **do que restar**, para o transporte. Ela somou {{1|2}} + {{1|4}} = {{3|4}} e concluiu que sobram R$ 200. **Confere?**',
        ],
        fig: desenho(
          640,
          186,
          'Uma barra de 800 reais; embaixo, a metade da poupança e os 400 que restam; embaixo dos 400, quatro partes de 100, uma do transporte e três que sobram',
          barra(20, 4, 36, [[600, 'pagamento: R$ 800', 'papel']], { t: 18 }),
          barra(
            20,
            52,
            36,
            [
              [300, 'poupança: 400', 'azulClaro'],
              [300, 'restam 400', 'papel'],
            ],
            { t: 18 },
          ),
          barra(
            320,
            100,
            36,
            [
              [75, '100', 'amareloClaro'],
              [75, '100', 'verdeClaro'],
              [75, '100', 'verdeClaro'],
              [75, '100', 'verdeClaro'],
            ],
            { t: 18 },
          ),
          txt(308, 124, 'novo inteiro: 400', { t: 17, a: 'end' }),
          chave(322, 393, 142, 'transporte', { t: 16, c: '#8a6500' }),
          chave(397, 618, 142, 'sobram R$ 300', { t: 16, c: 'verde' }),
        ),
        depois: [
          'Sobram R$ 300: o transporte leva {{1|4}} de 400, e não de 800. Em letras, se sai a fração p e depois a fração q do resto, sobra **(1 − p) × (1 − q)** do total. Aqui, {{1|2}} × {{3|4}} = {{3|8}}. Somar as frações que saem só vale quando as duas são do mesmo inteiro.',
        ],
      },
      {
        t: 'Duas rifas, uma proporção',
        antes: [
          'Numa rifa, {{1|4}} da renda vai para os prêmios, e {{2|3}} do que restar, para a festa. A primeira rendeu R$ 400, e a segunda, R$ 200. **Quanto sobra em cada uma?**',
        ],
        fig: desenho(
          640,
          172,
          'Barras das duas rifas. Com a festa em fração, sobram 100 e 50. Com a festa de valor fixo, sobram 200 e 50',
          txt(160, 16, 'festa: 2/3 do que restar', { t: 17 }),
          rifa(20, 28, [100, 200, 100]),
          rifa(20, 78, [50, 100, 50]),
          txt(480, 16, 'festa: R$ 100 fixos', { t: 17 }),
          rifa(340, 28, [100, 100, 200]),
          rifa(340, 78, [50, 100, 50]),
          ...(
            [
              ['prêmios', 'amareloClaro'],
              ['festa', 'azulClaro'],
              ['sobra', 'verdeClaro'],
            ] as const
          ).map(
            ([s, c], i) =>
              ret(180 + i * 110, 138, 20, 20, { c, b: 'noite', e: 1.6, r: 3 }) +
              txt(208 + i * 110, 154, s, { t: 16, a: 'start' }),
          ),
        ),
        depois: [
          'Sobra {{1|3}} × {{3|4}} = {{1|4}} do total: R$ 100 e R$ 50. Com metade da renda, sobra a metade. Se a festa custasse R$ 100 fixos, sobrariam R$ 200 e R$ 50, e a proporção quebraria. A sobra é proporcional ao total quando **todo passo tira uma fração do que restou**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o desconto que volta',
      quem: B,
      diz: 'Perde e ganha a mesma porcentagem: aposto que fica elas por elas.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada',
        [
          '20% é um quinto.',
          'Hoje, o tênis de R$ 200 perde um quinto do preço.',
          'Amanhã, o preço ganha um quinto.',
          'Perde e ganha a mesma fração: volta ao preço de antes.',
        ],
        4,
      ),
      p: [
        'Hoje, {{1|5}} de 200 são 40, e o tênis vai a R$ 160. Amanhã, {{1|5}} de 160 são 32, e ele vai a **R$ 192**. As duas frações têm inteiros diferentes.',
        'Com uma fração p qualquer, o preço é multiplicado por (1 − p) × (1 + p) = 1 − p^{2}. Isso é menor que 1 para todo p entre 0 e 1: o preço nunca volta.',
      ],
    },
    lembre: 'Só some frações do **mesmo inteiro**. Se a segunda é do resto, multiplique as sobras.',
    vez: [
      {
        p: 'Num celular novo, os jogos ocupam {{1|3}} da memória. As fotos ocupam {{1|4}} do que restou. Que fração da memória continua livre?',
        r: 'Depois dos jogos, restam {{2|3}}. Ficam {{3|4}} disso: {{3|4}} × {{2|3}} = {{1|2}}. Continua livre **metade** da memória.',
      },
      {
        p: 'Uma mochila de R$ 150 sobe 30% e, depois, tem 30% de desconto. Qual é o preço final?',
        linhas: 2,
        r: 'Sobe 45 e vai a R$ 195. O desconto é 30% de 195, que são 58,50. O preço final é **R$ 136,50**, menor que o do começo.',
      },
      {
        p: 'Um preço P caiu {{1|4}}. Que fração do preço novo ele precisa subir para voltar a P? Prove que a resposta não depende de P.',
        linhas: 4,
        r: 'O preço novo é {{3P|4}}, e falta {{P|4}} para voltar. Em relação ao preço novo, {{P|4}} ÷ {{3P|4}} = **{{1|3}}**. O P cancela, e por isso a resposta vale para qualquer preço.',
      },
    ],
    jogo: ['basico', 'Ação que sobe e cai 10%'],
  },
  {
    titulo: 'Do desenho à generalização',
    assunto: 'Padrões',
    ideia:
      'Num padrão que se repete, blocos inteiros não mudam nada. Quem decide é o **resto** da divisão da posição pelo tamanho do bloco.',
    partes: [
      {
        t: 'O cronograma que se repete',
        antes: [
          'Debinha estuda uma matéria por dia, sempre na mesma ordem: matemática, física, química e redação. O dia 1 é matemática. **O que cai no dia 23?**',
        ],
        fig: desenho(
          640,
          206,
          'Os dias de 1 a 24 em linhas de quatro. Na coluna da química, os dias 3, 7, 11, 15, 19 e 23. O dia 13 está na coluna da matemática',
          tabela(
            10,
            4,
            [94, 82, 82, 82],
            [
              ['matemática', 'física', 'química', 'redação'],
              ...Array.from({ length: 6 }, (_, l) =>
                Array.from({ length: 4 }, (_, c) => l * 4 + c + 1),
              ),
              ['resto 1', 'resto 2', 'resto 3', 'resto 0'],
            ],
            {
              h: 25,
              t: 15,
              marca: (l, c) =>
                l === 7
                  ? 'fundo'
                  : l === 6 && c === 2
                    ? 'amarelo'
                    : l === 4 && c === 0
                      ? 'coralClaro'
                      : l && c === 2
                        ? 'amareloClaro'
                        : null,
            },
          ),
          quadro(
            376,
            18,
            250,
            ['23 = 4 × 5 + 3', '5 blocos inteiros, resto 3', 'mesma coluna do dia 3'],
            { t: 17, fundo: 'amareloClaro' },
          ),
          quadro(376, 120, 250, ['13 = 4 × 3 + 1', 'resto 1: matemática'], {
            t: 17,
            fundo: 'coralClaro',
          }),
        ),
        depois: [
          'Resto 3, como o dia 3: **química**. Em letras, o dia é n = 4q + r. Somar um bloco troca q por q + 1 e não mexe no resto r. Por isso, dois dias têm a mesma matéria quando **a diferença entre eles é múltipla de 4**. Terminar no mesmo algarismo não basta: compare o 13 e o 23.',
        ],
      },
      {
        t: 'O passo quarenta e quatro',
        antes: [
          'No jogo de Dedé, o personagem anda com quatro quadros de animação, A, B, C e D, que se repetem. **Que quadro aparece no passo 41? E no passo 44?**',
        ],
        fig: desenho(
          640,
          160,
          'Os quadros A, B, C e D nos passos 1 a 4, 37 a 40 e 41 a 44, com o resto da divisão por 4 embaixo de cada passo',
          blocoABCD(76, 46, 1),
          txt(251, 72, '…', { t: 26 }),
          blocoABCD(274, 46, 37),
          blocoABCD(464, 46, 41),
          chave(78, 424, 38, '10 blocos inteiros: 40 passos', { t: 17, acima: true }),
          chave(466, 614, 38, 'bloco 11', { t: 17, acima: true }),
          txt(64, 104, 'passo', { t: 16, a: 'end' }),
          txt(64, 126, 'resto', { t: 16, a: 'end', c: 'azul' }),
        ),
        depois: [
          '41 = 4 × 10 + 1: resto 1, quadro **A**. Já 44 = 4 × 11 tem resto 0, e não existe quadro zero. Resto 0 quer dizer que o passo **fecha** um bloco: é o último quadro, **D**. Com o resto, dá para prever o passo 1 000 sem listar, desde que o primeiro bloco comece no passo 1.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o aniversário que anda um dia',
      quem: D,
      diz: 'Quero prever o dia dos próximos aniversários sem abrir o calendário.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a primeira marcada como errada',
        [
          'Um ano tem 365 dias.',
          '365 = 7 × 52 + 1.',
          'Blocos de 7 dias não mudam o dia da semana. Sobra 1.',
          'Então, todo ano, o aniversário anda exatamente um dia da semana.',
        ],
        1,
      ),
      p: [
        'A conclusão falha quando há um **29 de fevereiro** entre um aniversário e o seguinte. Aí são 366 = 7 × 52 + 2 dias, e o aniversário anda dois dias da semana.',
        'O raciocínio com o resto está certo. A falha vem da linha 1, que esqueceu essa condição: um ano tem 365 dias, ou 366 quando passa por um 29 de fevereiro.',
      ],
    },
    lembre:
      'Divida a posição pelo tamanho do bloco. O resto diz o lugar, e **resto zero é o último** do bloco.',
    vez: [
      {
        p: 'Um painel de luzes repete cinco cores, nesta ordem: verde, azul, roxo, branco e rosa. Qual é a cor da 48ª luz? E da 60ª?',
        onde: '48ª e 60ª:',
        r: '48 = 5 × 9 + 3, resto 3: **roxo**. 60 = 5 × 12, resto 0, a última do bloco: **rosa**.',
      },
      {
        p: 'Hoje é terça-feira. Que dia da semana será daqui a 75 dias? Mostre a conta.',
        linhas: 2,
        r: '75 = 7 × 10 + 5. Dez semanas inteiras não mudam o dia. Cinco dias depois de terça-feira é **domingo**.',
      },
      {
        p: 'Um padrão repete um bloco de k figuras desde a posição 1. Prove que as posições n e n + 3k têm sempre a mesma figura.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Escreva n = kq + r, em que r é o resto da divisão por k. Então n + 3k = k(q + 3) + r. O resto continua r. Quem decide a figura é o resto, e por isso ela é a **mesma**, para quaisquer n e k.',
      },
    ],
    jogo: ['basico', 'Segunda-feira mais 45 dias'],
  },
  {
    titulo: 'Razões, proporcionalidade e situações que não são proporcionais',
    assunto: 'Proporção',
    ideia:
      'Duas medidas são proporcionais quando a **razão** entre elas não muda: y = k × x. Crescer junto não basta. E, se os comprimentos crescem k vezes, a área cresce k^{2} vezes.',
    partes: [
      {
        t: 'A escala como razão',
        antes: [
          'O mapa da trilha está na escala 1 : 5 000. Cada centímetro do papel vale 5 000 cm de verdade, que são 50 m. **Quanto valem 3 cm? E um quadrado de 1 cm de lado?**',
        ],
        fig: desenho(
          640,
          176,
          'Uma régua de 0 a 3 centímetros com a distância real embaixo: 50, 100 e 150 metros. Ao lado, um quadrado de 1 centímetro que vale 50 metros por 50 metros',
          traco(
            [
              [40, 30],
              [310, 30],
            ],
            { b: 'coral', e: 6 },
          ),
          circ(40, 30, 7, { c: 'coral' }),
          circ(310, 30, 7, { c: 'coral' }),
          txt(175, 18, 'trecho da trilha', { t: 16, c: 'coral' }),
          regua(40, 46, 0, 3, 90),
          txt(175, 122, 'centímetros no papel', { t: 16, c: 'cinza' }),
          ...[0, 50, 100, 150].map((m, i) => txt(40 + i * 90, 154, `${m} m`, { t: 18, c: 'azul' })),
          txt(175, 176, 'de verdade', { t: 16, c: 'azul' }),
          ret(450, 46, 90, 90, { c: 'azulClaro', b: 'noite', e: 2.4 }),
          txt(495, 98, '1 cm^{2}', { t: 20 }),
          txt(495, 36, '50 m', { t: 17, c: 'azul' }),
          txt(548, 98, '50 m', { t: 17, a: 'start', c: 'azul' }),
          txt(495, 166, '50 × 50 = 2 500 m^{2}', { t: 18 }),
        ),
        depois: [
          'O trecho tem 3 × 5 000 = 15 000 cm, ou **150 m**. O contorno de uma figura também cresce 5 000 vezes. A área, não: os dois lados crescem, e cada cm^{2} do papel vale 5 000 × 5 000 = 25 000 000 cm^{2}. Se o comprimento cresce k vezes, a área cresce **k^{2} vezes**.',
        ],
      },
      {
        t: 'Dois mapas, o mesmo segmento',
        antes: [
          'Dedé compara dois mapas da cidade: um em 1 : 5 000 e outro em 1 : 2 000. O mesmo segmento de 3 cm vale 150 m no primeiro. **Quanto vale no segundo?**',
        ],
        fig: desenho(
          640,
          156,
          'O segmento de 3 centímetros nos dois mapas e as distâncias reais: uma barra de 150 metros e outra de 60 metros',
          ...(
            [
              [150, '1 : 5 000', 'azulClaro', 8],
              [60, '1 : 2 000', 'verdeClaro', 88],
            ] as const
          ).map(
            ([m, s, c, y]) =>
              etiqueta(66, y + 24, s, { t: 18, w: 112, fundo: c }) +
              traco(
                [
                  [140, y + 38],
                  [212, y + 38],
                ],
                { b: 'coral', e: 6 },
              ) +
              txt(176, y + 24, '3 cm', { t: 17, c: 'coral' }) +
              seta(228, y + 24, 262, y + 24, { b: 'noite' }) +
              ret(276, y + 4, m * 2.3, 40, { c, b: 'noite', e: 2 }) +
              txt(276 + m * 1.15, y + 31, `${m} m`, { t: 18 }),
          ),
          txt(450, 74, '2 000 é 2/5 de 5 000', { t: 17 }),
        ),
        depois: [
          '**Debinha** converte: 3 × 2 000 = 6 000 cm, ou 60 m. **Dedé** compara as escalas: 2 000 é {{2|5}} de 5 000, e {{2|5}} de 150 m são 60 m. A conversão serve para qualquer medida. O atalho só vale porque **o segmento é o mesmo**: a distância depende da medida no papel e da escala.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a corrida que dobra',
      quem: B,
      diz: 'Isso é óbvio: o dobro de quilômetros, o dobro do preço.',
      fig: passos(
        'A solução de Debinha em três linhas, com a segunda marcada como errada, e a linha corrigida embaixo',
        [
          'O preço da corrida cresce com a distância.',
          'Então o preço é proporcional à distância.',
          '4 km custaram R$ 20. Logo, 8 km custam o dobro: R$ 40.',
        ],
        2,
        'O preço é R$ 6 fixos mais R$ 3,50 por quilômetro.',
      ),
      p: [
        'O aplicativo cobra uma parte fixa. Com 4 km, são 6 + 14 = 20 reais. Com 8 km, 6 + 28 = **34**.',
        'Crescer junto não é ser proporcional: a razão preço ÷ distância cai de 5 para 4,25. Sem a parte fixa, ela seria sempre a mesma, e o dobro da distância custaria o dobro.',
      ],
    },
    lembre: 'Proporcional é ter **razão constante**. Com uma parte fixa, dobrar x não dobra y.',
    vez: [
      {
        p: 'Numa planta em 1 : 200, uma sala quadrada tem 3 cm de lado. Qual é o lado de verdade, em metros? E a área, em m^{2}?',
        onde: 'Lado e área:',
        r: '3 × 200 = 600 cm, ou **6 m** de lado. A área é 6 × 6 = **36 m^{2}**.',
      },
      {
        p: 'Em qual das tabelas y é proporcional a x? Mostre as razões.',
        fig: desenho(
          600,
          78,
          'Tabela 1: para x igual a 2, 4 e 6, y vale 7, 11 e 15. Tabela 2: para x igual a 2, 4 e 6, y vale 9, 18 e 27',
          ...(
            [
              ['1', 10, [7, 11, 15]],
              ['2', 340, [9, 18, 27]],
            ] as const
          ).map(
            ([n, x, ys]) =>
              txt(x + 22, 46, n, { t: 24, c: 'azul', f: 'titulo' }) +
              tabela(
                x + 48,
                6,
                [44, 50, 50, 50],
                [
                  ['x', 2, 4, 6],
                  ['y', ...ys],
                ],
                { h: 32, t: 17 },
              ),
          ),
        ),
        r: 'Na **tabela 2**: 9 ÷ 2, 18 ÷ 4 e 27 ÷ 6 dão sempre 4,5. Na tabela 1, 7 ÷ 2 = 3,5 e 11 ÷ 4 = 2,75: a razão muda.',
      },
      {
        p: 'Uma corrida de d quilômetros custa a + k × d reais, com a parte fixa a maior que zero. Prove que dobrar d nunca dobra o preço.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Com 2d quilômetros, o preço é a + 2kd. O dobro do preço de antes é 2a + 2kd. A diferença entre os dois é **a**, que é maior que zero. Logo, o preço novo é sempre menor que o dobro.',
      },
    ],
    jogo: ['basico', '7 cm no mapa, quantos quilômetros?'],
  },
  {
    titulo: 'Fatores, primos, representações e relações',
    assunto: 'MMC e MDC',
    ideia:
      'Dois ciclos se encontram nos múltiplos comuns. O primeiro encontro é o **MMC**, o mínimo múltiplo comum, e a decomposição em primos chega direto a ele.',
    partes: [
      {
        t: 'Os LEDs que piscam juntos',
        antes: [
          'Dedé ligou dois LEDs: o verde pisca a cada 10 segundos, e o azul, a cada 14. Agora piscaram juntos. **Quando isso se repete?**',
        ],
        fig: desenho(
          640,
          184,
          'As piscadas dos dois LEDs de 0 a 140 segundos: eles coincidem em 0, 70 e 140. Embaixo, 10, 14 e 70 decompostos em primos',
          ...[0, 70, 140].map(
            (t) =>
              ret(34 + t * 4 - 17, 26, 34, 72, { c: 'amareloClaro', r: 10 }) +
              txt(34 + t * 4, 18, t ? `${t} s` : 'agora', { t: 17 }),
          ),
          piscadas(34, 42, 10, 'verdeClaro', -13),
          piscadas(34, 82, 14, 'azulClaro', 25),
          quadro(30, 128, 160, ['10 = 2 × 5'], { t: 19, fundo: 'verdeClaro' }),
          quadro(210, 128, 160, ['14 = 2 × 7'], { t: 19, fundo: 'azulClaro' }),
          quadro(390, 128, 210, ['70 = 2 × 5 × 7'], { t: 19, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Todo encontro é múltiplo de 10 e de 14. Por isso tem os fatores 2, 5 e 7, e é múltiplo de 2 × 5 × 7 = **70**. O produto 10 × 14 = 140 conta duas vezes o 2, que é o **MDC**, o máximo divisor comum. Daí vem MDC × MMC = 2 × 70 = 10 × 14, para quaisquer dois inteiros positivos.',
        ],
      },
      {
        t: 'Listar ou decompor',
        antes: [
          'Debinha tem aula de violão a cada 8 dias e plantão a cada 14. Hoje os dois caíram juntos. **Daqui a quantos dias caem juntos de novo?**',
        ],
        fig: desenho(
          640,
          152,
          'À esquerda, os múltiplos de 8 e de 14 até 56. À direita, a tabela dos fatores primos: 8 é 2 ao cubo, 14 é 2 vezes 7, e o MMC é 2 ao cubo vezes 7',
          txt(10, 24, 'violão, de 8 em 8', { t: 16, a: 'start' }),
          multiplos(10, 32, 8, 56, 'amarelo'),
          txt(10, 104, 'plantão, de 14 em 14', { t: 16, a: 'start' }),
          multiplos(10, 112, 14, 56, 'amarelo'),
          tabela(
            350,
            10,
            [70, 90, 110],
            [
              ['', 'fator 2', 'fator 7'],
              ['8', '2^{3}', 'não tem'],
              ['14', '2^{1}', '7^{1}'],
              ['MMC', '2^{3}', '7^{1}'],
            ],
            { h: 34, t: 17, marca: (l) => (l === 3 ? 'amareloClaro' : null) },
          ),
        ),
        depois: [
          '**Dedé** lista até coincidir: 56 dias. **Debinha** decompõe e leva cada primo com o maior expoente: 2^{3} × 7 = 56. A lista não erra, mas com 84 e 100 dias iria até 2 100. E o encontro só cai no período maior quando ele é **múltiplo do menor**, como 12 e 6.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: produto, MDC e MMC com três números',
      quem: D,
      diz: 'Se vale para dois números, tenho certeza que vale para três.',
      fig: passos(
        'A solução de Dedé em três linhas, com a terceira marcada como errada',
        [
          'Para dois números, a × b = MDC × MMC.',
          'Testei 2, 3 e 5: o produto é 30, o MDC é 1 e o MMC é 30.',
          'Então, para três números, o produto também é MDC × MMC.',
        ],
        3,
      ),
      p: [
        'Com 2, 4 e 6, o produto é 48, mas MDC × MMC = 2 × 12 = **24**. Com dois números, o MDC leva o menor expoente de cada primo, e o MMC, o maior: não sobra nenhum. Com três, o expoente do meio fica de fora.',
        'O teste deu certo porque 2, 3 e 5 são primos entre si, dois a dois: nenhum par tem primo em comum. Essa é a condição que faltou.',
      ],
    },
    lembre: 'MMC: cada primo com o **maior** expoente. MDC: os primos comuns, com o **menor**.',
    vez: [
      {
        p: 'Um ônibus sai a cada 12 minutos, e outro, a cada 20. Às 7 h, saíram juntos. A que horas saem juntos de novo pela primeira vez?',
        r: '12 = 2^{2} × 3 e 20 = 2^{2} × 5. O MMC é 2^{2} × 3 × 5 = 60 minutos. Saem juntos de novo às **8 h**.',
      },
      {
        p: 'Dois números têm MDC 6 e MMC 90. Um deles é 18. Qual é o outro?',
        linhas: 2,
        r: 'O produto dos dois é 6 × 90 = 540. O outro é 540 ÷ 18 = **30**.',
      },
      {
        p: 'Os números a e b são inteiros positivos, e b é múltiplo de a. Prove que o MMC de a e b é b.',
        linhas: 4,
        onde: 'Prova:',
        r: 'O b é múltiplo de a, pelo enunciado, e é múltiplo dele mesmo. Então b é um múltiplo comum. Nenhum múltiplo positivo de b é menor que b. Logo, **b é o menor** múltiplo comum positivo.',
      },
    ],
    jogo: ['basico', 'Achar o mmc pelo mdc'],
  },
]
