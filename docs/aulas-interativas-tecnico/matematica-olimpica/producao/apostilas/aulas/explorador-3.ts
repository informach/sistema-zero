import type { AulaDoExplorador } from '../modelo'
import {
  barra,
  barra10,
  bola,
  cartao,
  cercado,
  certo,
  circ,
  desenho,
  errado,
  estrela,
  malha,
  morango,
  placa,
  pote,
  relogio,
  repetir,
  ret,
  reta,
  seta,
  traco,
  txt,
  unidade,
  vaso,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const

/** Fila de casas do calendário: `de` até `ate`, com os movimentos numerados a partir da segunda casa. */
const casas = (
  px: number,
  py: number,
  w: number,
  nomes: (string | number)[],
  cor: (i: number) => string | null,
  saltos: number,
) =>
  nomes
    .map(
      (n, i) =>
        ret(px + i * w, py, w - 6, 44, { c: cor(i) ?? 'papel', b: 'noite', e: 2, r: 7 }) +
        txt(px + i * w + (w - 6) / 2, py + 30, n, { t: 20 }),
    )
    .join('') +
  Array.from(
    { length: saltos },
    (_, i) =>
      seta(px + i * w + w / 2, py - 5, px + (i + 1) * w + w / 2 - 6, py - 5, { curva: 13, e: 3 }) +
      txt(px + (i + 1) * w - 3, py - 24, i + 1, { t: 17, c: 'azul' }),
  ).join('')
/** O quadro das casas do número, com o nome de cada casa em cima. */
const quadroDeCasas = (
  px: number,
  py: number,
  nomes: string[],
  alg: (string | number)[],
  cor: (i: number) => string | null = () => null,
  w = 74,
) =>
  nomes
    .map(
      (n, i) =>
        txt(px + i * w + w / 2, py - 8, n, { t: 15, c: 'cinza' }) +
        ret(px + i * w, py, w, 56, { c: cor(i) ?? 'papel', b: 'noite', e: 2 }) +
        txt(px + i * w + w / 2, py + 40, alg[i] ?? '', { t: 34 }),
    )
    .join('')
/** Conta armada: cada linha é uma lista de algarismos (dezena, unidade); a última é o resultado. */
const armada = (
  px: number,
  py: number,
  sinal: string,
  a: [string, string],
  b: [string, string],
  r: [string, string],
  topo: [string, string] = ['', ''],
  corta = false,
) => {
  const X = [px, px + 44],
    t = 34
  const l = (v: [string, string], y: number, c = 'noite') =>
    v.map((s, i) => txt(X[i]!, y, s, { t, c })).join('')
  return (
    topo.map((s, i) => txt(X[i]!, py - 34, s, { t: 20, c: 'coral' })).join('') +
    l(a, py) +
    (corta
      ? traco(
          [
            [X[0]! - 13, py + 3],
            [X[0]! + 13, py - 27],
          ],
          { b: 'coral', e: 3 },
        ) +
        traco(
          [
            [X[1]! - 13, py + 3],
            [X[1]! + 13, py - 27],
          ],
          { b: 'coral', e: 3 },
        )
      : '') +
    txt(px - 40, py + 42, sinal, { t }) +
    l(b, py + 42) +
    traco(
      [
        [px - 54, py + 54],
        [px + 66, py + 54],
      ],
      { e: 3 },
    ) +
    l(r, py + 90, 'azul')
  )
}
const soltos = (px: number, py: number, n: number, porLinha = 5, l = 15, c: string = 'amarelo') =>
  repetir(n, porLinha, l + 6, l + 6, (a, b) => unidade(a, b, l, c), px, py)
const prato = (px: number, py: number, n: number, r = 58, c = '#c98a4a') =>
  circ(px, py, r, { c: 'papel', b: 'noite', e: 2 }) +
  circ(px, py, r - 10, { b: 'linha', e: 2 }) +
  Array.from({ length: n }, (_, i) => {
    const g = (i * 2 * Math.PI) / n - Math.PI / 2
    const d = n > 1 ? r * 0.46 : 0
    return bola(px + d * Math.cos(g), py + d * Math.sin(g), r * 0.19, c)
  }).join('')

export const aulas: AulaDoExplorador[] = [
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Tempo',
    ideia: 'Para medir um tempo, conte quanto se anda. Onde você já está não conta.',
    partes: [
      {
        t: 'Até a hora cheia, e depois o resto',
        antes: [
          'O desenho animado começa às 2h45 e dura meia hora. **Quanto tempo do desenho passa depois das 3 horas?**',
        ],
        fig: desenho(
          640,
          150,
          'Linha do tempo das 2h45 até as 3h15, com a hora cheia no meio: 15 minutos antes e 15 minutos depois',
          relogio(90, 62, 52, 2, 45),
          relogio(320, 62, 52, 3, 0),
          relogio(550, 62, 52, 3, 15),
          ...['2h45', '3h', '3h15'].map((s, i) => txt(90 + i * 230, 144, s, { t: 21 })),
          seta(152, 62, 256, 62, { e: 4 }),
          txt(204, 48, '15 min', { t: 18, c: 'azul' }),
          seta(382, 62, 486, 62, { e: 4, b: 'coral' }),
          txt(434, 48, '15 min', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Ande primeiro até a hora cheia: das 2h45 até as 3h são 15 minutos. Meia hora são 30 minutos, e 15 já passaram. **Sobram 15 minutos depois das 3 horas.**',
        ],
      },
      {
        t: 'A volta da semana',
        antes: [
          'Hoje é terça. Dedé vai ao parque daqui a 8 dias. **Em que dia da semana vai cair?**',
        ],
        fig: desenho(
          640,
          110,
          'Nove casas de terça a quarta da outra semana, com oito saltos numerados; o sétimo cai na terça e o oitavo, na quarta',
          casas(
            6,
            50,
            70,
            ['ter', 'qua', 'qui', 'sex', 'sáb', 'dom', 'seg', 'ter', 'qua'],
            (i) => (i === 0 || i === 7 ? 'azulClaro' : i === 8 ? 'amarelo' : null),
            8,
          ),
          txt(38, 118, 'hoje', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Uma semana tem 7 dias. Daqui a 7 dias é terça de novo. Falta andar 1: **quarta**.',
          'Abril, junho, setembro e novembro têm 30 dias. Fevereiro tem 28 ou 29. Os outros têm 31.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a casa de hoje',
      quem: B,
      diz: 'Hoje é dia 5, e o meu aniversário é no dia 8. Cinco, seis, sete, oito: faltam 4 dias!',
      fig: desenho(
        640,
        100,
        'Casas dos dias 5, 6, 7 e 8, com três saltos numerados',
        casas(
          140,
          44,
          92,
          ['5', '6', '7', '8'],
          (i) => (i ? (i === 3 ? 'amarelo' : null) : 'linha'),
          3,
        ),
        txt(183, 110, 'hoje', { t: 17, c: 'cinza' }),
        txt(459, 110, 'aniversário', { t: 17 }),
      ),
      p: [
        'Debinha contou a casa de hoje, mas ela já está nessa casa. Conte só os movimentos: 6, 7, 8. **Faltam 3 dias.** É como no jogo de tabuleiro: a casa do pino não é um movimento.',
      ],
    },
    lembre: '1 semana tem 7 dias. 1 hora tem 60 minutos.',
    vez: [
      {
        p: 'Um evento começa às 9h45 e dura 90 minutos. Quantos minutos dele passam depois das 10 horas?',
        fig: desenho(
          640,
          58,
          'Linha do tempo com as marcas de 9h45 e 10h',
          traco(
            [
              [60, 22],
              [600, 22],
            ],
            { e: 3 },
          ),
          ...(
            [
              [60, '9h45'],
              [150, '10h'],
              [600, 'fim'],
            ] as const
          ).map(
            ([a, s]) =>
              traco(
                [
                  [a, 12],
                  [a, 32],
                ],
                { e: 3 },
              ) + txt(a, 54, s, { t: 18 }),
          ),
        ),
        onde: 'Passam',
        r: '75 minutos. Das 9h45 até as 10h são 15 minutos. 90 − 15 = 75.',
      },
      {
        p: 'Hoje é sexta. Que dia da semana vai ser daqui a 9 dias?',
        r: 'Domingo. Daqui a 7 dias é sexta de novo. Faltam 2: sábado, domingo.',
      },
      {
        p: 'Hoje é dia 12. A festa é no dia 18. Quantos dias faltam?',
        onde: 'Faltam',
        r: '6 dias: 13, 14, 15, 16, 17, 18.',
      },
    ],
  },
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Testar todas',
    ideia: 'Para dizer que uma escolha é a melhor, teste todas.',
    partes: [
      {
        t: 'Testar todas antes de escolher',
        antes: [
          'Debinha vai montar um cercadinho com 6 placas de grama. Ela quer usar o mínimo de cerca. **Qual formato gasta menos: 1 fila de 6 ou 2 filas de 3?**',
        ],
        fig: desenho(
          640,
          170,
          'Fila de seis placas, com contorno de 14, e duas filas de três, com contorno de 10',
          cercado(20, 44, 6, 1, 48),
          txt(164, 140, 'contorno: 14', { t: 21, c: 'coral' }),
          cercado(420, 14, 3, 2, 48),
          txt(492, 140, 'contorno: 10', { t: 21, c: 'verde' }),
          certo(596, 62, 16),
        ),
        depois: [
          'A volta inteira se chama **contorno**. Conte os pedaços de cerca em volta: 14 na fila de 6 e 10 nas 2 filas de 3. Não há outro retângulo com 6 placas. **2 filas de 3 gastam menos cerca.**',
        ],
      },
      {
        t: 'O maior número possível',
        antes: [
          'Você tem as cartas 4, 7 e 0. **Qual é o maior número de três algarismos que dá para formar?**',
        ],
        fig: desenho(
          640,
          150,
          'Os quatro números que dá para formar: 740, 704, 470 e 407; o 740 está em destaque',
          ...[
            [7, 4, 0],
            [7, 0, 4],
            [4, 7, 0],
            [4, 0, 7],
          ].map(
            (n, i) =>
              n
                .map((a, k) =>
                  cartao(10 + i * 160 + k * 46, 22, a, {
                    c: i === 0 ? 'amarelo' : 'papel',
                    w: 42,
                    h: 54,
                  }),
                )
                .join('') + txt(79 + i * 160, 112, n.join(''), { t: 22, c: i ? 'noite' : 'azul' }),
          ),
          certo(79, 138, 13),
        ),
        depois: [
          'Anote todos: 740, 704, 470 e 407. O 0 não pode ficar na frente. A casa das centenas vale mais, então o 7 vai para lá. Depois vem o 4. **O maior é 740.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a primeira escolha',
      quem: D,
      diz: 'Fiz uma fila com as minhas 8 placas. Usei 18 pedaços de cerca. Achei, esse é o meu cercadinho!',
      fig: desenho(
        640,
        120,
        'Uma fila de oito placas, com contorno 18, e duas filas de quatro, com contorno 12',
        cercado(20, 26, 8, 1, 38),
        txt(172, 104, '18', { t: 24, c: 'coral' }),
        cercado(440, 8, 4, 2, 38),
        txt(516, 118, '12', { t: 24, c: 'verde' }),
      ),
      p: [
        'Funcionou, mas ainda faltava testar: 2 filas de 4. O contorno dá 12, e 12 é menos que 18. **A primeira que funciona nem sempre é a melhor.**',
      ],
    },
    lembre: 'Guarde cada teste numa tabela. Só pare quando testar todos.',
    vez: [
      {
        p: 'Com 12 quadradinhos dá para montar três retângulos. Conte o contorno de cada um. Qual é o menor?',
        fig: desenho(
          640,
          132,
          'Uma fila de doze, duas filas de seis e três filas de quatro quadradinhos',
          cercado(8, 20, 12, 1, 22),
          cercado(320, 10, 6, 2, 22),
          cercado(500, 2, 4, 3, 22),
          ...[140, 386, 544].map(
            (a) =>
              txt(a - 34, 102, 'contorno:', { t: 15, c: 'cinza' }) +
              traco(
                [
                  [a + 8, 104],
                  [a + 48, 104],
                ],
                { e: 1.6, b: 'cinza' },
              ),
          ),
        ),
        onde: 'O menor contorno é',
        r: '14, nas 3 filas de 4. A fila de 12 tem 26, e as 2 filas de 6 têm 16.',
      },
      {
        p: 'Use as cartas 2, 9 e 5, uma vez cada uma. Qual é o maior número?',
        onde: 'O maior número é',
        r: '952: primeiro o 9 nas centenas, depois o 5 nas dezenas.',
      },
      {
        p: 'Dedé tem 4 placas. O que gasta menos cerca: 1 fila de 4 ou 2 filas de 2?',
        r: '2 filas de 2: o contorno é 8. Na fila de 4, o contorno é 10.',
      },
    ],
  },
  {
    titulo: 'Números até o milhar',
    assunto: 'Números',
    ideia: 'Cada casa vale dez vezes a casa da direita.',
    partes: [
      {
        t: 'Quanto vale cada casa',
        antes: [
          'Dedé juntou figurinhas: 1 caixa de 100, 3 pacotes de 10 e mais 2 soltas. **Quantas figurinhas ele tem?**',
        ],
        fig: desenho(
          640,
          200,
          'Uma caixa de cem, três pacotes de dez e duas soltas, em cima das casas do número 132',
          placa(40, 4, 110),
          ...[0, 1, 2].map((i) => barra10(270 + i * 26, 4, 110)),
          soltos(516, 48, 2, 2, 17),
          ...(
            [
              [95, 1, 100, 'azulClaro'],
              [302, 3, 30, 'verdeClaro'],
              [534, 2, 2, 'amareloClaro'],
            ] as const
          ).map(
            ([a, n, v, c]) =>
              cartao(a - 62, 138, n, { c, w: 48, h: 54 }) +
              txt(a - 4, 173, `vale ${v}`, { a: 'start', t: 18, c: 'cinza' }),
          ),
        ),
        depois: [
          'Comece pela caixa: 100. Mais 30 dos pacotes: 130. Mais 2 soltas: **132 figurinhas**. O 3 está na casa das dezenas, por isso vale 30, e não 3.',
        ],
      },
      {
        t: 'Qual número é maior',
        antes: [
          'Um álbum tem 318 figurinhas. O outro tem 381. **Qual álbum tem mais figurinhas?**',
        ],
        fig: desenho(
          640,
          160,
          'Os números 318 e 381 nas casas de centena, dezena e unidade, com as dezenas em destaque',
          quadroDeCasas(
            20,
            34,
            ['centena', 'dezena', 'unidade'],
            [3, 1, 8],
            (i) => (i === 1 ? 'coralClaro' : null),
            82,
          ),
          quadroDeCasas(
            374,
            34,
            ['centena', 'dezena', 'unidade'],
            [3, 8, 1],
            (i) => (i === 1 ? 'verde' : null) && 'verdeClaro',
            82,
          ),
          txt(320, 74, '<', { t: 38, c: 'azul' }),
          txt(61, 118, 'empate', { t: 16, c: 'cinza' }),
          txt(415, 118, 'empate', { t: 16, c: 'cinza' }),
          txt(143, 118, '1', { t: 20, c: 'coral' }),
          txt(497, 118, '8 é mais', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Comece pela casa que vale mais. Nas centenas, empate: 3 e 3. Nas dezenas, 8 é mais que 1. **O álbum de 381 tem mais.** Nem precisa olhar as unidades.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a casa vazia',
      quem: D,
      diz: 'Mil e quarenta: escrevo 1 e depois 40. Fica 140!',
      fig: desenho(
        640,
        110,
        'O número 1040 nas casas de milhar, centena, dezena e unidade; as casas vazias têm zero',
        quadroDeCasas(
          150,
          32,
          ['milhar', 'centena', 'dezena', 'unidade'],
          [1, 0, 4, 0],
          (i) => (i % 2 ? 'amareloClaro' : null),
          86,
        ),
        txt(279, 112, 'vazia', { t: 16, c: 'cinza' }),
        txt(451, 112, 'vazia', { t: 16, c: 'cinza' }),
      ),
      p: [
        '10 centenas formam 1000, que tem a casa do **milhar**. Em mil e quarenta há 1 milhar e 4 dezenas. As outras casas estão vazias, e o 0 guarda o lugar delas: **1040**. Já 140 é cento e quarenta.',
      ],
    },
    lembre: 'Para comparar, comece sempre pela casa da esquerda.',
    vez: [
      {
        p: 'Um pote tem 3 pacotes de 100 clipes, 5 pacotes de 10 e 6 clipes soltos. Quantos clipes tem o pote?',
        fig: desenho(
          640,
          78,
          'Quadro vazio com centena, dezena e unidade',
          quadroDeCasas(200, 20, ['centena', 'dezena', 'unidade'], [], () => null, 82),
        ),
        onde: 'O pote tem',
        r: '356 clipes: 300, mais 50, mais 6.',
      },
      {
        p: 'Que número vem logo depois de 299?',
        r: '300. Dez unidades viram uma dezena, e dez dezenas viram uma centena.',
      },
      {
        p: 'Qual número é maior: 472 ou 427? Em que casa você viu isso?',
        r: '472. As centenas empatam. Nas dezenas, 7 é mais que 2.',
      },
    ],
  },
  {
    titulo: 'A reta dos números e a conta de cabeça',
    assunto: 'Reta dos números',
    ideia: 'Primeiro os saltos grandes, depois os pequenos.',
    partes: [
      {
        t: 'Saltos na reta',
        antes: [
          'Debinha saiu do 0. Ela deu 2 saltos de 100 e 5 saltos de 10. **Em que número ela parou?**',
        ],
        fig: desenho(
          640,
          150,
          'Reta do 0 ao 300 com dois saltos de cem e cinco de dez, até o 250',
          reta(
            40,
            96,
            560,
            [
              [0, '0'],
              [1 / 3, '100'],
              [2 / 3, '200'],
              [1, '300'],
            ],
            [
              { de: 0, ate: 1 / 3, rotulo: '+100' },
              { de: 1 / 3, ate: 2 / 3, rotulo: '+100' },
            ],
            30,
          ),
          ...[0, 1, 2, 3, 4].map((i) =>
            seta(40 + 560 * (2 / 3 + i / 30) + 1, 85, 40 + 560 * (2 / 3 + (i + 1) / 30) - 1, 85, {
              b: 'coral',
              curva: 9,
              e: 2.4,
            }),
          ),
          txt(460, 58, '5 de +10', { t: 17, c: 'coral' }),
          traco(
            [
              [506.7, 88],
              [506.7, 104],
            ],
            { e: 3, b: 'coral' },
          ),
          txt(506.7, 126, '250', { t: 21, c: 'coral' }),
        ),
        depois: [
          'Conte com os saltos: 100, 200. Depois: 210, 220, 230, 240, 250. **Ela parou no 250.**',
          'Para a direita, o número aumenta: é somar. Para a esquerda, ele diminui: é tirar.',
        ],
      },
      {
        t: 'Perto de qual centena',
        antes: ['Dedé contou 280 botões. **Ele tem quase 200 ou quase 300 botões?**'],
        fig: desenho(
          640,
          130,
          'Reta do 200 ao 300 com o 280: distância de 80 até o 200 e de 20 até o 300',
          reta(
            60,
            92,
            520,
            [
              [0, '200'],
              [0.8, '280'],
              [1, '300'],
            ],
            [
              { de: 0.8, ate: 0, rotulo: '80', c: 'cinza' },
              { de: 0.8, ate: 1, rotulo: '20', c: 'verde' },
            ],
            26,
          ),
          circ(476, 92, 9, { c: 'coral' }),
        ),
        depois: [
          'Do 280 até o 300 faltam 20. Do 280 de volta até o 200 são 80. Vinte é mais perto. **São quase 300 botões.** Dizer isso é estimar.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: as marcas e os saltos',
      quem: D,
      diz: 'Fui do 100 até o 400, de 100 em 100. Contei 100, 200, 300, 400: dei 4 saltos!',
      fig: desenho(
        640,
        110,
        'Reta do 100 ao 400 com três saltos numerados',
        reta(
          70,
          78,
          500,
          [
            [0, '100'],
            [1 / 3, '200'],
            [2 / 3, '300'],
            [1, '400'],
          ],
          [0, 1, 2].map((i) => ({ de: i / 3, ate: (i + 1) / 3, rotulo: String(i + 1) })),
          22,
        ),
      ),
      p: [
        'Dedé contou as marcas, até a de onde ele saiu. Conte os saltos: do 100 ao 200, do 200 ao 300, do 300 ao 400. **São 3 saltos.**',
      ],
    },
    lembre: 'Para somar 19 de cabeça: ande 20 para a frente e volte 1. 45 + 19 = 64.',
    vez: [
      {
        p: 'Você sai do 400. Dá 3 saltos de 100 para a direita e 2 saltos de 10 para a esquerda. Em que número chega?',
        fig: desenho(
          640,
          52,
          'Reta do 400 ao 800 com marcas de cem em cem',
          reta(
            60,
            16,
            520,
            [400, 500, 600, 700, 800].map((n, i) => [i / 4, String(n)] as [number, string]),
          ),
        ),
        onde: 'Você chega ao',
        r: '680. Para a direita: 500, 600, 700. Para a esquerda: 690, 680.',
      },
      {
        p: 'O número 430 está mais perto de 400 ou de 500?',
        r: 'De 400: faltam 30 até o 400 e 70 até o 500.',
      },
      {
        p: 'Faça de cabeça: 36 + 29. Que saltos você deu?',
        r: '65. Um jeito: ande 30, chegue ao 66 e volte 1.',
      },
    ],
  },
  {
    titulo: 'Somar e tirar com troca',
    assunto: 'Contas',
    ideia: '10 unidades viram 1 dezena. E 1 dezena vira 10 unidades.',
    partes: [
      {
        t: 'Dez unidades viram uma dezena',
        antes: [
          'Debinha tinha 27 contas de colar e ganhou mais 15. **Com quantas contas ela ficou?**',
        ],
        fig: desenho(
          640,
          200,
          'As unidades 7 e 5 formam 12: dez viram uma dezena e sobram duas; ao lado, a conta armada 27 mais 15 igual a 42',
          txt(130, 22, '7 + 5 = 12 unidades', { t: 19 }),
          ret(36, 38, 190, 60, { c: 'papel', b: 'coral', e: 3, r: 10 }),
          repetir(10, 5, 36, 26, (a, b) => unidade(a, b, 17), 50, 46),
          soltos(250, 60, 2, 2, 17),
          seta(130, 106, 130, 134, { e: 4, b: 'coral' }),
          txt(130, 164, '1 dezena', { t: 21, c: 'coral' }),
          txt(268, 164, '2 unidades', { t: 19 }),
          armada(480, 72, '+', ['2', '7'], ['1', '5'], ['4', '2'], ['1', '']),
          txt(406, 40, 'a dezena nova', { t: 16, c: 'coral' }),
        ),
        depois: [
          'Unidades: 7 + 5 = 12. Dez delas viram 1 dezena, e ficam 2 unidades. Dezenas: 2 + 1 = 3, e mais a nova: 4. **Ela ficou com 42 contas.**',
        ],
      },
      {
        t: 'Abrir uma dezena para poder tirar',
        antes: ['Dedé tinha 43 bloquinhos e usou 18. Ele só tem 3 soltos. **Como tirar 8?**'],
        fig: desenho(
          640,
          200,
          'Uma das quatro dezenas é aberta e vira dez unidades: ficam três dezenas e treze unidades; ao lado, a conta armada 43 menos 18 igual a 25',
          ...[0, 1, 2].map((i) => barra10(36 + i * 22, 20, 110)),
          txt(74, 160, '3 dezenas', { t: 19 }),
          ret(136, 20, 11, 110, { b: 'coral', e: 2.5, tracejado: true }),
          seta(156, 74, 192, 74, { b: 'coral', e: 4 }),
          soltos(206, 24, 10, 5, 17),
          soltos(206, 88, 3, 5, 17, 'amareloClaro'),
          txt(256, 160, '10 + 3 = 13 unidades', { t: 18 }),
          armada(490, 72, '−', ['4', '3'], ['1', '8'], ['2', '5'], ['3', '13'], true),
        ),
        depois: [
          'Abra uma dezena: ela vira 10 unidades. Agora são 13 soltos: 13 − 8 = 5. Ficaram 3 dezenas: 3 − 1 = 2. **Sobraram 25.** Confira: 25 + 18 = 43.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o maior menos o menor',
      quem: D,
      diz: 'Em 52 − 27, não dá para tirar 7 de 2. Faço 7 − 2 = 5. Deu 35!',
      fig: desenho(
        640,
        170,
        'A conta 52 menos 27 com resposta 35, errada, e com a dezena aberta e resposta 25, certa',
        armada(170, 72, '−', ['5', '2'], ['2', '7'], ['3', '5']),
        errado(270, 152, 15),
        armada(440, 72, '−', ['5', '2'], ['2', '7'], ['2', '5'], ['4', '12'], true),
        certo(540, 152, 15),
      ),
      p: [
        'Os 7 saem dos 2 que estão em cima, e faltam unidades. Abra uma dezena: 12 − 7 = 5 e 4 − 2 = 2. **O certo é 25.** Confira: 25 + 27 = 52.',
      ],
    },
    lembre: 'A conta de mais confere a conta de menos.',
    vez: [
      {
        p: 'Um livro tem 82 páginas. Você já leu 47. Quantas páginas faltam?',
        onde: 'Faltam',
        r: '35 páginas. Abra uma dezena: 12 − 7 = 5 e 7 − 4 = 3. Confira: 35 + 47 = 82.',
      },
      {
        p: 'Quanto é 38 + 25?',
        r: '63. Unidades: 8 + 5 = 13, fica 3 e vai 1 dezena. Dezenas: 3 + 2 + 1 = 6.',
      },
      {
        p: 'Dedé tinha 60 figurinhas e deu 24. Com quantas ele ficou?',
        onde: 'Ele ficou com',
        r: '36 figurinhas. Abra uma dezena: 10 − 4 = 6 e 5 − 2 = 3.',
      },
    ],
  },
  {
    titulo: 'Vezes e a tabuada',
    assunto: 'Vezes',
    ideia: 'Vezes conta grupos iguais.',
    partes: [
      {
        t: 'Grupos iguais',
        antes: ['Dedé plantou 3 vasos, com 4 flores em cada um. **Quantas flores são ao todo?**'],
        fig: desenho(
          640,
          200,
          'Três vasos com quatro flores cada um, contados de quatro em quatro: 4, 8 e 12',
          ...[0, 1, 2].map(
            (i) =>
              vaso(120 + i * 200, 100, 4, ['coral', 'roxo', 'azul'][i]!) +
              txt(120 + i * 200, 172, (i + 1) * 4, { t: 24, c: 'azul' }),
          ),
          txt(320, 204, '4 + 4 + 4 = 12, ou 3 × 4 = 12', { t: 21, c: 'verde' }),
        ),
        depois: [
          'Os grupos são iguais, então conte de 4 em 4: 4, 8, 12. **São 12 flores.** Três grupos de 4 se escrevem 3 × 4: três vezes quatro.',
        ],
      },
      {
        t: 'Trocar a ordem não muda o total',
        antes: [
          'Debinha tem uma cartela com 2 fileiras de 6 adesivos. **Se ela virar a cartela, o total muda?**',
        ],
        fig: desenho(
          640,
          200,
          'Cartela com duas fileiras de seis e a mesma cartela virada, com seis fileiras de duas',
          ret(30, 52, 262, 92, { c: 'papel', b: 'noite', e: 2, r: 10 }),
          repetir(12, 6, 42, 42, (a, b) => estrela(a, b, 16), 56, 78),
          txt(161, 172, '2 × 6 = 12', { t: 21, c: 'azul' }),
          seta(316, 98, 380, 98, { e: 4 }),
          ret(434, 2, 74, 192, { c: 'papel', b: 'noite', e: 2, r: 10 }),
          repetir(12, 2, 34, 31, (a, b) => estrela(a, b, 13), 454, 21),
          txt(580, 106, '6 × 2 = 12', { t: 21, c: 'azul' }),
        ),
        depois: [
          'Antes, 2 grupos de 6: 6, 12. Virada, 6 grupos de 2: 2, 4, 6, 8, 10, 12. **O total é o mesmo: 12.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: vezes não é mais',
      quem: D,
      diz: 'São 3 caixas com 5 bolas em cada uma. 3 e 5: são 8 bolas!',
      fig: desenho(
        640,
        100,
        'Três caixas com cinco bolas cada uma, contadas de cinco em cinco: 5, 10 e 15',
        ...[0, 1, 2].map(
          (i) =>
            ret(34 + i * 200, 6, 170, 50, { c: 'papel', b: 'noite', e: 2, r: 10 }) +
            repetir(5, 5, 31, 0, (a, b) => bola(a, b, 12, 'coral'), 57 + i * 200, 31) +
            txt(119 + i * 200, 92, (i + 1) * 5, { t: 23, c: 'azul' }),
        ),
      ),
      p: [
        'O 3 conta caixas, e o 5 conta as bolas de **cada** caixa. Some os grupos: 5, 10, 15. **3 × 5 = 15 bolas.** Somar 3 + 5 mistura caixa com bola.',
      ],
    },
    lembre: 'Esqueceu a tabuada? Monte os grupos e conte aos saltos.',
    vez: [
      {
        p: 'São 5 mesas com 3 cadeiras em cada uma. Quantas cadeiras há ao todo?',
        onde: '5 × 3 =',
        r: '15 cadeiras: 3, 6, 9, 12, 15.',
      },
      {
        p: 'Que contas de vezes este desenho mostra? Quantos quadradinhos são?',
        fig: desenho(
          640,
          92,
          'Malha com três fileiras de quatro quadradinhos',
          malha(262, 2, 4, 3, 29, () => 'verdeClaro'),
        ),
        onde: 'A conta é',
        r: '3 × 4 = 12, ou 4 × 3 = 12. São 12 quadradinhos.',
      },
      {
        p: 'Complete a tabuada do 4, de 4 em 4: 4, 8, 12, ___, ___, 24',
        r: '16 e 20. São 4 × 4 = 16 e 5 × 4 = 20.',
      },
    ],
  },
  {
    titulo: 'Repartir, metade, dobro e triplo',
    assunto: 'Repartir',
    ideia: 'Repartir é dar o mesmo tanto para cada um.',
    partes: [
      {
        t: 'O mesmo tanto para cada um',
        antes: [
          'Debinha tem 15 biscoitos para pôr em 3 pratos, o mesmo tanto em cada um. **Quantos biscoitos vão em cada prato?**',
        ],
        fig: desenho(
          640,
          180,
          'Três pratos com cinco biscoitos em cada um',
          ...[0, 1, 2].map(
            (i) =>
              prato(120 + i * 200, 68, 5, 64) + txt(120 + i * 200, 162, '5', { t: 24, c: 'azul' }),
          ),
          txt(320, 194, '15 ÷ 3 = 5', { t: 23, c: 'verde' }),
        ),
        depois: [
          'Ponha um em cada prato, e de novo, até acabar. Cada volta gasta 3. **São 5 em cada prato.** O vezes confere: 3 × 5 = 15.',
          'Com 16 biscoitos sobraria 1. O que sobra se chama **resto**.',
        ],
      },
      {
        t: 'Metade, dobro e triplo',
        antes: ['Dedé tem 8 carrinhos e guarda a metade numa caixa. **Quantos vão para a caixa?**'],
        fig: desenho(
          640,
          200,
          'A metade de 8 é 4; o dobro de 8 é 16; o triplo de 8 é 24',
          ...(
            [
              ['metade', 4, 0.5, 'verdeClaro'],
              ['8 carrinhos', 8, 1, 'azulClaro'],
              ['dobro', 16, 2, 'amareloClaro'],
              ['triplo', 24, 3, 'coralClaro'],
            ] as const
          ).map(
            ([s, n, k, c], i) =>
              txt(120, 30 + i * 48, s, { a: 'end', t: 19 }) +
              Array.from(
                { length: Math.ceil(k) },
                (_, j) =>
                  ret(134 + j * 144, 6 + i * 48, k < 1 ? 72 : 144, 36, { c, b: 'noite', e: 2 }) +
                  txt(134 + j * 144 + (k < 1 ? 36 : 72), 31 + i * 48, k < 1 ? 4 : 8, { t: 20 }),
              ).join('') +
              (i < 2
                ? ''
                : txt(150 + Math.max(0.5, k) * 144, 32 + i * 48, `= ${n}`, {
                    a: 'start',
                    t: 22,
                    c: 'azul',
                  })),
          ),
        ),
        depois: [
          'A **metade** reparte em 2 partes iguais: 4 e 4. **Vão 4 carrinhos.** O **dobro** junta 2 iguais: 8 + 8 = 16. O **triplo** junta 3 iguais: 8 + 8 + 8 = 24.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: metade não é dobro',
      quem: D,
      diz: 'A metade de 10 é 20!',
      fig: desenho(
        640,
        90,
        'Dez bolas repartidas em dois grupos iguais de cinco',
        ...[0, 1].map(
          (i) =>
            ret(110 + i * 230, 4, 190, 50, { c: 'papel', b: 'noite', e: 2, r: 10 }) +
            repetir(5, 5, 34, 0, (a, b) => bola(a, b, 13, 'verdeClaro'), 137 + i * 230, 29) +
            txt(205 + i * 230, 88, '5', { t: 23, c: 'azul' }),
        ),
      ),
      p: [
        '20 é o **dobro** de 10: juntou 10 e 10. A **metade** reparte os 10 em 2 partes iguais: 5 e 5. A metade de 10 é **5**. A metade fica menor, e o dobro fica maior.',
      ],
    },
    lembre: 'Metade reparte em 2. Terça parte reparte em 3. Dobro junta 2. Triplo junta 3.',
    vez: [
      {
        p: 'Reparta 18 bolinhas em 3 potes, o mesmo tanto em cada um. Quantas ficam em cada pote? Desenhe.',
        fig: desenho(
          640,
          92,
          'Três potes vazios',
          ...[0, 1, 2].map((i) => pote(140 + i * 140, 14, 84, 72)),
        ),
        onde: 'Em cada pote ficam',
        r: '6 bolinhas. 3 × 6 = 18.',
      },
      {
        p: 'Qual é a metade de 12? E o dobro de 12?',
        onde: 'A metade é ____ e o dobro é',
        r: 'A metade é 6, porque 6 + 6 = 12. O dobro é 24, porque 12 + 12 = 24.',
      },
      {
        p: 'Dedé reparte 13 balas entre 4 crianças, o mesmo tanto para cada uma. Quantas cada criança ganha? Quantas sobram?',
        r: '3 para cada uma, e sobra 1. 4 × 3 = 12.',
      },
    ],
  },
  {
    titulo: 'Metade, terça, quarta, quinta e décima parte',
    assunto: 'Partes',
    ideia: 'O nome da parte diz em quantos pedaços iguais eu cortei.',
    partes: [
      {
        t: 'Pedaços iguais têm nome',
        antes: [
          'Dedé vai dividir um bolo com mais 2 pessoas. Todos vão ganhar o mesmo tanto. **Qual bolo foi cortado do jeito certo?**',
        ],
        fig: desenho(
          640,
          210,
          'Um bolo cortado em três partes iguais e outro em três partes diferentes; embaixo, o mesmo bolo cortado em 2, 3, 4, 5 e 10 partes, com o nome de cada parte',
          barra(30, 6, 60, [
            [70, '', 'amareloClaro'],
            [70, '', 'amareloClaro'],
            [70, '', 'amareloClaro'],
          ]),
          certo(266, 36, 15),
          barra(360, 6, 60, [
            [30, '', 'coralClaro'],
            [110, '', 'coralClaro'],
            [70, '', 'coralClaro'],
          ]),
          errado(596, 36, 15),
          ...(
            [
              [2, 'metade'],
              [3, 'terça'],
              [4, 'quarta'],
              [5, 'quinta'],
              [10, 'décima'],
            ] as const
          ).map(([n, s], i) => {
            const X = 6 + i * 128,
              w = 114
            return (
              Array.from({ length: n }, (_, k) =>
                ret(X + (k * w) / n, 108, w / n, 54, {
                  c: k ? 'papel' : 'amarelo',
                  b: 'noite',
                  e: 1.8,
                }),
              ).join('') +
              txt(X + w / 2, 186, s, { t: 19 }) +
              txt(X + w / 2, 206, `${n} pedaços`, { t: 15, c: 'cinza' })
            )
          }),
        ),
        depois: [
          'O dos 3 pedaços iguais: só assim cada pedaço é a **terça parte** do bolo. Quanto mais pedaços, menor é cada um.',
        ],
      },
      {
        t: 'A parte de uma coleção',
        antes: [
          'Debinha comprou 20 morangos e vai dar a quarta parte deles. **Quantos morangos são?**',
        ],
        fig: desenho(
          640,
          120,
          'Vinte morangos em quatro grupos de cinco; um grupo está em destaque',
          ...[0, 1, 2, 3].map(
            (i) =>
              ret(14 + i * 156, 14, 144, 60, {
                c: i ? 'papel' : 'amareloClaro',
                b: i ? 'linha' : 'amarelo',
                e: i ? 2 : 4,
                r: 12,
              }) +
              repetir(5, 5, 26, 0, (a, b) => morango(a, b, 10), 34 + i * 156, 44) +
              txt(86 + i * 156, 104, '5', { t: 22, c: i ? 'cinza' : 'azul' }),
          ),
        ),
        depois: [
          'Nem precisa cortar. Reparta os 20 em 4 grupos iguais: 5 em cada um. Um grupo é a quarta parte. **São 5 morangos.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: três pedaços diferentes',
      quem: D,
      diz: 'Cortei a pizza em 3 pedaços. Peguei um, então peguei a terça parte!',
      fig: desenho(
        640,
        130,
        'Pizza cortada em um pedaço grande e dois pequenos, errada; pizza cortada em três pedaços iguais, certa',
        ...(
          [
            [190, [0, 180, 270], 'errado'],
            [430, [0, 120, 240], 'certo'],
          ] as const
        ).map(
          ([X, gs, k]) =>
            circ(X, 62, 56, { c: 'amareloClaro', b: 'noite', e: 2.5 }) +
            gs
              .map((g) =>
                traco(
                  [
                    [X, 62],
                    [
                      X + 56 * Math.sin((g * Math.PI) / 180),
                      62 - 56 * Math.cos((g * Math.PI) / 180),
                    ],
                  ],
                  { e: 2.5 },
                ),
              )
              .join('') +
            (k === 'certo' ? certo(X + 80, 62, 15) : errado(X + 80, 62, 15)),
        ),
      ),
      p: [
        'Os pedaços de Dedé têm tamanhos diferentes. **Terça parte** é um pedaço de três **iguais**. Se não são iguais, o nome não vale.',
      ],
    },
    lembre: 'Antes de dar o nome da parte, veja se os pedaços são iguais.',
    vez: [
      {
        p: 'Quanto é a quinta parte de 15 figurinhas?',
        fig: desenho(
          640,
          58,
          'Quinze figurinhas em fila',
          repetir(
            15,
            15,
            40,
            0,
            (a, b) =>
              ret(a, b, 30, 40, { c: 'azulClaro', b: 'noite', e: 1.8, r: 4 }) +
              estrela(a + 15, b + 20, 9),
            22,
            8,
          ),
        ),
        onde: 'A quinta parte é',
        r: '3 figurinhas. Reparta as 15 em 5 grupos iguais: 3 em cada grupo.',
      },
      {
        p: 'Pinte a quarta parte desta barra.',
        fig: desenho(
          640,
          52,
          'Barra com quatro partes iguais',
          barra(80, 4, 42, [
            [120, '', 'papel'],
            [120, '', 'papel'],
            [120, '', 'papel'],
            [120, '', 'papel'],
          ]),
        ),
        onde: 'Pintei',
        r: 'Um pedaço dos quatro. Pode ser qualquer um, porque são iguais.',
      },
      {
        p: 'Quanto é a terça parte de 12 maçãs?',
        onde: 'A terça parte é',
        r: '4 maçãs, porque 12 em 3 grupos iguais dá 4 em cada um.',
      },
    ],
  },
]
