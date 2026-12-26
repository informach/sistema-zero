import type { AulaDoAluno } from '../modelo'
import {
  barra,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  linhas,
  poli,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { conjuntos, quadro, retaReal } from '../pecas-avancadas'
import { revisao } from './arquiteto-20-24'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/** Barras dos pontos, com o valor dentro. `forte` é a posição da barra que ganha destaque. */
const barrasDePontos = (x: number, base: number, ns: number[], k: number, forte = -1) =>
  ns
    .map((n, i) => {
      const bx = x + i * 66
      return (
        ret(bx, base - n * k, 46, n * k, {
          c: i === forte ? 'verdeClaro' : 'azulClaro',
          b: 'noite',
          e: 2,
        }) + txt(bx + 23, base - 9, n, { t: 20 })
      )
    })
    .join('') +
  traco(
    [
      [x - 12, base],
      [x + ns.length * 66 - 8, base],
    ],
    { e: 3 },
  )

/** Uma linha de tempos: cada colega é uma bolinha; a mediana fica verde, e a média é o apoio embaixo. */
function tempos(y: number, nome: string, ns: number[]) {
  const reta = retaReal(130, y, 470, 0, 50, { passo: 5, t: 15 })
  const ordem = [...ns].sort((a, b) => a - b)
  const meio = ordem[1]!
  const media = ns.reduce((a, b) => a + b, 0) / ns.length
  const m = reta.em(media)
  return (
    txt(96, y + 6, nome, { t: 18, a: 'end' }) +
    reta.svg +
    ns
      .map((n) =>
        circ(reta.em(n), y, 10, { c: n === meio ? 'verde' : 'amarelo', b: 'noite', e: 2 }),
      )
      .join('') +
    txt(reta.em(meio), y - 18, `mediana ${meio}`, { t: 17, c: 'verde' }) +
    poli(
      [
        [m, y + 36],
        [m + 9, y + 51],
        [m - 9, y + 51],
      ],
      { c: 'coral' },
    ) +
    txt(m + 16, y + 50, `média ${media}`, { t: 17, c: 'coral', a: 'start' })
  )
}

/** Uma conta com letras em linhas, com o traço antes do que sobra. */
const sistema = (x: number, y: number, ls: string[], fim: string[], p = 30) =>
  ls.map((l, i) => txt(x, y + i * p, l, { t: 20 })).join('') +
  traco(
    [
      [x - 74, y + (ls.length - 1) * p + 12],
      [x + 74, y + (ls.length - 1) * p + 12],
    ],
    { e: 2.4 },
  ) +
  fim.map((l, i) => txt(x, y + (ls.length + i) * p + 6, l, { t: 20, c: 'azul' })).join('')

const copo = (x: number, y: number) =>
  traco(
    [
      [x + 3, y + 4],
      [x + 9, y - 27],
      [x + 17, y - 29],
    ],
    { e: 3, b: 'coral' },
  ) +
  poli(
    [
      [x - 15, y - 17],
      [x + 15, y - 17],
      [x + 11, y + 21],
      [x - 11, y + 21],
    ],
    { c: 'papel', b: 'noite', e: 2 },
  ) +
  poli(
    [
      [x - 13, y - 7],
      [x + 13, y - 7],
      [x + 10, y + 19],
      [x - 10, y + 19],
    ],
    { c: 'amarelo' },
  )
const pao = (x: number, y: number) =>
  caminho(
    `M${x - 20} ${y + 14} Q${x - 24} ${y - 14} ${x} ${y - 17} Q${x + 24} ${y - 14} ${x + 20} ${y + 14} Q${x} ${y + 20} ${x - 20} ${y + 14} Z`,
    { c: 'madeiraClara', b: 'noite', e: 2 },
  ) +
  [
    [-8, -5],
    [6, -8],
    [10, 4],
    [-3, 6],
  ]
    .map(([a, b]) => circ(x + a!, y + b!, 2.4, { c: 'madeira' }))
    .join('')

/** A máquina em etapas: número, operação, número, operação, número. `volta` desenha da direita para a esquerda. */
const maquina = (y: number, etapas: string[], volta = false) =>
  etapas
    .map((s, i) => {
      const x = 58 + i * 131
      const conta = i % 2 === 1
      const forma = conta
        ? ret(x - 40, y - 23, 80, 46, {
            c: volta ? 'verdeClaro' : 'azulClaro',
            b: 'noite',
            e: 2,
            r: 9,
          })
        : ret(x - 36, y - 20, 72, 40, { c: 'amareloClaro', b: 'noite', e: 2, r: 20 })
      const passa = i
        ? volta
          ? seta(x - 43, y, x - 88, y, { b: 'verde' })
          : seta(x - 92, y, x - 43, y, { b: 'azul' })
        : ''
      return forma + txt(x, y + 7, s, { t: 20 }) + passa
    })
    .join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Média, mediana e conclusões sustentadas pelos dados',
    assunto: 'Média e mediana',
    ideia:
      'A **mediana** é o valor do meio da lista em ordem. A **média** é a soma repartida igualmente. Um valor muito alto puxa a média e pode não mexer na mediana.',
    partes: [
      {
        t: 'O jogo típico do time',
        antes: [
          'No interclasse de basquete, o time de Dedé fez 9, 30 e 12 pontos. O técnico quer um número só para um jogo típico, e Dedé diz 30, o do meio da lista. **Ele acertou?**',
        ],
        fig: desenho(
          640,
          172,
          'À esquerda, barras com 9, 30 e 12 pontos na ordem dos jogos. À direita, as barras em ordem, 9, 12 e 30, com o 12 no meio e uma linha tracejada na média, 17',
          barrasDePontos(34, 140, [9, 30, 12], 3.7),
          txt(123, 164, 'na ordem dos jogos', { t: 16, c: 'cinza' }),
          seta(240, 84, 290, 84, { b: 'noite' }),
          barrasDePontos(324, 140, [9, 12, 30], 3.7, 1),
          txt(413, 164, 'em ordem: a mediana é 12', { t: 16, c: 'verde' }),
          traco(
            [
              [312, 140 - 17 * 3.7],
              [524, 140 - 17 * 3.7],
            ],
            { e: 3, b: 'coral', tracejado: true },
          ),
          txt(532, 140 - 17 * 3.7 + 6, 'média: 17', { t: 18, a: 'start', c: 'coral' }),
        ),
        depois: [
          'Não: primeiro, ponha em **ordem**. Em 9, 12 e 30, a mediana é 12. A média é (9 + 30 + 12) ÷ 3 = 17, em qualquer ordem, porque a soma não muda. O 30 puxou a média. Para um jogo típico, a mediana; para o total, a média.',
        ],
      },
      {
        t: 'Uma ponta que muda',
        antes: [
          'Três colegas gastam 10, 15 e 20 minutos até a escola. Um deles mudou de bairro, e o 20 virou 50. **O que muda na média e na mediana?**',
        ],
        fig: desenho(
          640,
          184,
          'Duas retas de 0 a 50 minutos. Antes, 10, 15 e 20, com mediana 15 e média 15. Depois, 10, 15 e 50, com mediana 15 e média 25',
          tempos(34, 'antes', [10, 15, 20]),
          tempos(130, 'depois', [10, 15, 50]),
        ),
        depois: [
          '**Debinha** viu que a ordem ficou a mesma: o meio continua **15**. A soma cresceu 30, e, repartida por 3, a média sobe 10: de 15 para **25**. Isso só vale enquanto o valor que muda fica na ponta. Se o 20 virasse 5, a mediana cairia para 10.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o meio da fila',
      quem: D,
      diz: 'A ponta cresceu muito. A média subiu, e a mediana também.',
      fig: revisao(
        ['Os tempos eram 10, 15 e 20 minutos, e o 20 virou 50. O que mudou?'],
        ['Antes: 10, 15, 20.', 'O 20 virou 50.', 'A média subiu, e a mediana também.'],
        { errada: 3, nova: 'A média subiu para 25. A mediana continua 15.' },
      ),
      p: [
        'A média usa a soma e sente qualquer mudança. A mediana usa só a **posição**: em 10, 15 e 50, há um valor de cada lado do 15. Enquanto o 50 ficar depois do 15, tanto faz ser 50 ou 500.',
      ],
    },
    lembre: 'Mediana: ponha em ordem e olhe o meio. Média: some tudo e reparta igualmente.',
    vez: [
      {
        p: 'Em cinco dias, Debinha andou de bicicleta 8, 4, 13, 2 e 3 quilômetros. Ache a mediana e a média.',
        onde: 'Mediana e média:',
        r: 'Em ordem: 2, 3, 4, 8 e 13. A mediana é **4**. A média é 30 ÷ 5 = **6**.',
      },
      {
        p: 'Em 4 jogos, a média do time foi de 12 pontos. No quinto jogo, o time fez 27. Qual é a média dos cinco jogos?',
        linhas: 2,
        r: 'Os 4 jogos somam 4 × 12 = 48 pontos. Com o quinto, 48 + 27 = 75, e 75 ÷ 5 = **15**.',
      },
      {
        p: 'Uma lista tem 7 números diferentes. Só o maior muda: ele cresce 21. O que acontece com a mediana? E com a média? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: 'A mediana **não muda**: o maior continua na ponta, e o do meio é o mesmo. A média **sobe 3**: a soma cresce 21, repartidos por 7.',
      },
    ],
    jogo: ['basico', 'Os gols do time de Dedé'],
  },
  {
    titulo: 'Sinais, frações e operações com significado',
    assunto: 'Soma e diferença',
    ideia:
      'Quando há **duas condições**, a resposta precisa servir nas duas. Com a soma e a diferença de dois números, dá para achar cada um deles.',
    partes: [
      {
        t: 'Duas condições, duas equações',
        antes: [
          'Debinha e Dedé venderam juntos 40 rifas, e Debinha vendeu 8 a mais. Dedé tirou os 8, dividiu por 2 e achou 16. **Debinha vendeu 16?**',
        ],
        fig: desenho(
          640,
          176,
          'A barra de Debinha tem um pedaço de 16 e outro de 8; a de Dedé tem 16. Ao lado, as equações x mais y igual a 40 e x menos y igual a 8 somam 2x igual a 48',
          rosto(B, 32, 50, 26),
          txt(76, 57, 'x', { t: 22 }),
          barra(
            98,
            28,
            44,
            [
              [160, '16', 'azulClaro'],
              [80, '8', 'amareloClaro'],
            ],
            { t: 20 },
          ),
          rosto(D, 32, 112, 26),
          txt(76, 119, 'y', { t: 22 }),
          barra(98, 90, 44, [[160, '16', 'azulClaro']], { t: 20 }),
          chave(98, 258, 140, '40 − 8 = 32, duas vezes 16', { t: 16 }),
          traco(
            [
              [380, 8],
              [380, 168],
            ],
            { e: 2, b: 'linha' },
          ),
          sistema(510, 34, ['x + y = 40', 'x − y = 8'], ['2x = 48', 'x = 24 e y = 16'], 34),
        ),
        depois: [
          'Não: 16 é de quem vendeu **menos**. Sem o pedaço de 8, sobram duas barras iguais, e o pedaço volta à maior: 16 + 8 = 24. Com x e y, somar as equações faz o y sumir: 2x = 48, e x = 24. Confira nas duas: 24 + 16 = 40 e 24 − 16 = 8.',
        ],
      },
      {
        t: 'Tabela ou equações',
        antes: [
          'O braço do robô tem duas peças que somam 31 cm, e uma é 9 cm mais comprida que a outra. **Quanto mede cada peça?**',
        ],
        fig: desenho(
          640,
          180,
          'À esquerda, a tabela de pares que somam 31, com a diferença crescendo de 1 a 9. À direita, a soma das equações dá 2x igual a 40',
          tabela(
            12,
            6,
            [84, 84, 106],
            [
              ['maior', 'menor', 'diferença'],
              ...[16, 17, 18, 19, 20].map((n) => [n, 31 - n, n - (31 - n)]),
            ],
            { h: 28, t: 17, marca: (l) => (l === 5 ? 'verdeClaro' : null) },
          ),
          certo(304, 160, 12),
          traco(
            [
              [350, 8],
              [350, 172],
            ],
            { e: 2, b: 'linha' },
          ),
          sistema(496, 34, ['x + y = 31', 'x − y = 9'], ['2x = 40', 'x = 20 e y = 11'], 36),
        ),
        depois: [
          '**Debinha** manteve a soma 31 e foi aumentando a diferença, de 2 em 2, até chegar a 9. **Dedé** somou as equações: 2x = 40. Os dois acharam 20 cm e 11 cm. A tabela serve bem com números pequenos; as equações, com qualquer soma e qualquer diferença.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: uma condição não basta',
      quem: B,
      diz: '16 mais 15 dá 31. Serve: a peça maior tem 16 cm.',
      fig: revisao(
        ['As peças somam 31 cm, e uma é 9 cm mais comprida. Quanto mede a maior?'],
        ['Somam 31.', 'Testei 16 e 15: 16 + 15 = 31. Serve!', 'A maior tem 16.'],
        { errada: 2, nova: '20 + 11 = 31 e 20 − 11 = 9. Este par serve.' },
      ),
      p: [
        'A soma confere, mas a diferença é 16 − 15 = 1, e não 9. Muitos pares somam 31: 16 e 15, 18 e 13, 20 e 11. Só um deles também tem diferença 9. Antes de escrever “serve”, confira **cada condição**.',
      ],
    },
    lembre: 'Tire a diferença, reparta ao meio e confira **nas duas** condições.',
    vez: [
      {
        p: 'Dois números somam 54, e a diferença entre eles é 12. Quais são os números?',
        r: '54 − 12 = 42, e 42 ÷ 2 = 21. São **33 e 21**. Confira: 33 + 21 = 54 e 33 − 21 = 12.',
      },
      {
        p: 'Um caderno e uma agenda custam juntos R$ 37. A agenda custa R$ 8 a mais que o caderno. Quanto custa cada um?',
        linhas: 2,
        r: '37 − 8 = 29, e 29 ÷ 2 = 14,50. O caderno custa **R$ 14,50**, e a agenda, **R$ 22,50**. Confira: a soma é 37, e a diferença, 8.',
      },
      {
        p: 'Dedé procura dois números inteiros que somam 20 e têm diferença 7. Eles existem? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** Se x é o maior, somar as duas condições dá 2x = 27, e x = 13,5, que não é inteiro.',
      },
    ],
    jogo: ['intermediario', 'O maior tem dois a mais'],
  },
  {
    titulo: 'Conjuntos que se sobrepõem',
    assunto: 'Conjuntos',
    ideia:
      'Quando dois grupos se cruzam, quem está nos **dois** é contado duas vezes na soma dos grupos. Por isso, o meio sai uma vez da conta.',
    partes: [
      {
        t: 'Praia ou serra',
        antes: [
          'Para a viagem, 42 alunos aceitam praia, 30 aceitam serra, e 12 desses aceitam os dois. A soma dá 72, mas a turma tem 60. **De onde vieram 12 a mais?**',
        ],
        fig: desenho(
          640,
          188,
          'Dois aros que se cruzam: 30 só na praia, 12 nos dois e 18 só na serra. Ao lado, as contas de cada região e do total, 60',
          conjuntos(152, 104, 64, ['praia: 42', 'serra: 30'], [30, 12, 18]),
          txt(330, 34, 'só praia:', { t: 18, a: 'start', c: 'azul' }),
          txt(420, 34, '42 − 12 = 30', { t: 18, a: 'start' }),
          txt(330, 64, 'os dois:', { t: 18, a: 'start', c: 'verde' }),
          txt(420, 64, '12', { t: 18, a: 'start' }),
          txt(330, 94, 'só serra:', { t: 18, a: 'start', c: '#8a6500' }),
          txt(420, 94, '30 − 12 = 18', { t: 18, a: 'start' }),
          traco(
            [
              [330, 110],
              [626, 110],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(330, 138, '30 + 12 + 18 = 60', { t: 20, a: 'start' }),
          txt(626, 138, 'por regiões', { t: 15, a: 'end', c: 'cinza' }),
          txt(330, 170, '42 + 30 − 12 = 60', { t: 20, a: 'start' }),
          txt(626, 170, 'pelos grupos', { t: 15, a: 'end', c: 'cinza' }),
        ),
        depois: [
          'Os 12 do meio foram contados duas vezes: dentro dos 42 e dentro dos 30. Por regiões, cada aluno entra uma vez: 30 + 12 + 18 = 60. Em letras, **n(A ou B) = n(A) + n(B) − n(A e B)**, em que n conta quantos há em cada grupo.',
        ],
      },
      {
        t: 'O meio grande',
        antes: [
          'Na feira de ciências, 25 trabalhos usam sensor, 22 usam motor, e 15 usam os dois. **Quantos usam pelo menos uma das duas peças?**',
        ],
        fig: desenho(
          640,
          156,
          'Uma fila de 32 trabalhos. Os 25 primeiros usam sensor, os 22 últimos usam motor, e 15 ficam nos dois grupos',
          chave(48, 48 + 25 * 17, 44, 'sensor: 25', { acima: true, t: 18 }),
          ...Array.from({ length: 32 }, (_, i) =>
            ret(48 + i * 17, 50, 17, 20, {
              c: i < 10 ? 'azulClaro' : i < 25 ? 'verdeClaro' : 'amareloClaro',
              b: 'noite',
              e: 1.4,
            }),
          ),
          barra(
            48,
            74,
            32,
            [
              [170, 'só sensor: 10', 'azulClaro'],
              [255, 'os dois: 15', 'verdeClaro'],
              [119, 'só motor: 7', 'amareloClaro'],
            ],
            { t: 17 },
          ),
          chave(48 + 10 * 17, 48 + 32 * 17, 112, 'motor: 22', { c: '#8a6500', t: 18 }),
        ),
        depois: [
          '**Dedé** usou a fórmula: 25 + 22 − 15 = 32. **Debinha** somou as regiões: 10 + 15 + 7 = 32. A fórmula é rápida, mas só tira o meio se os dois grupos o contam. As regiões respondem a outras perguntas, como “quantos usam uma peça só?”: 10 + 7 = 17.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: onde o meio já saiu',
      quem: D,
      diz: 'Só sensor, 10. Só motor, 7. Tiro o meio: são 2 trabalhos.',
      fig: revisao(
        ['25 trabalhos usam sensor, 22 usam motor e 15 usam os dois. Quantos ao todo?'],
        ['Só sensor: 10.', 'Só motor: 7.', 'Tiro o meio: 10 + 7 − 15 = 2.'],
        {
          errada: 3,
          nova: 'Somo o meio: 10 + 7 + 15 = 32.',
          w: 424,
          ao: (y) =>
            conjuntos(540, y + 74, 35, ['', ''], [10, 15, 7], undefined, 17) +
            txt(498, y + 28, 'sensor', { t: 16, c: 'azul' }) +
            txt(582, y + 28, 'motor', { t: 16, c: '#8a6500' }),
        },
      ),
      p: [
        'Só sensor e só motor já estão **sem** o meio: não há o que tirar. Os 15 ainda não foram contados e entram somando, uma vez. Há um aviso no enunciado: 25 trabalhos usam sensor, então o total não pode ser 2.',
      ],
    },
    lembre: 'Nos grupos inteiros, tire o meio uma vez. Nas partes “só”, **some** o meio.',
    vez: [
      {
        p: 'Num clube, 28 pessoas jogam xadrez, 19 jogam damas, e 6 dessas jogam os dois. Quantas jogam pelo menos um dos dois jogos?',
        r: '28 + 19 − 6 = **41** pessoas.',
      },
      {
        p: 'Numa turma de 35 alunos, 20 leem mangá, 16 leem romance e 7 não leem nenhum dos dois. Quantos leem os dois?',
        linhas: 2,
        r: 'Pelo menos um: 35 − 7 = 28. A soma 20 + 16 = 36 passa 8 de 28. São **8** alunos, contados duas vezes.',
      },
      {
        p: 'Doze pessoas têm gato, e nove têm cachorro. Dedé diz: “São 21 pessoas.” Quando ele acerta? E qual é o menor número possível de pessoas? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: 'Ele acerta só se **ninguém tem os dois**. O menor número é **12**: acontece quando as 9 que têm cachorro também têm gato.',
      },
    ],
    jogo: ['basico', 'Violão, canto ou os dois'],
  },
  {
    titulo: 'Duas condições precisam valer ao mesmo tempo',
    assunto: 'Sistemas',
    ideia:
      'Um **sistema** são duas relações que valem juntas. Se elas têm uma parte igual, tire uma da outra: a parte igual some, e sobra uma letra só.',
    partes: [
      {
        t: 'Suco e pão de queijo',
        antes: [
          'Na cantina, Debinha pagou R$ 19 por dois sucos e um pão de queijo. Dedé pagou R$ 12 por um suco e um pão de queijo. **Quanto custa cada coisa?**',
        ],
        fig: desenho(
          640,
          190,
          'A compra de Debinha, dois sucos e um pão de queijo, vale 19. A de Dedé, um suco e um pão de queijo, vale 12. A parte igual está cercada, e sobra um suco, que vale 7',
          ret(146, 2, 124, 122, { c: 'papel', b: 'cinza', e: 2, r: 12, tracejado: true }),
          rosto(B, 36, 34, 26),
          copo(108, 36),
          copo(176, 36),
          pao(238, 38),
          txt(290, 42, '= 19', { t: 22, a: 'start' }),
          rosto(D, 36, 92, 26),
          copo(176, 94),
          pao(238, 96),
          txt(290, 100, '= 12', { t: 22, a: 'start' }),
          linhas(208, 156, ['a parte', 'igual some'], { t: 16, c: 'cinza' }),
          traco(
            [
              [14, 133],
              [346, 133],
            ],
            { e: 2.4 },
          ),
          txt(62, 170, 'sobra', { t: 17, a: 'end', c: 'cinza' }),
          copo(108, 168),
          txt(290, 172, '= 7', { t: 22, a: 'start', c: 'azul' }),
          traco(
            [
              [372, 8],
              [372, 182],
            ],
            { e: 2, b: 'linha' },
          ),
          sistema(508, 34, ['2s + p = 19', 's + p = 12'], ['s = 7', 'p = 12 − 7 = 5'], 38),
        ),
        depois: [
          'A compra de Debinha é a de Dedé **com mais um suco**. Com s para o suco e p para o pão de queijo, tirar uma da outra faz a parte igual sumir: s = 19 − 12 = 7 e p = 12 − 7 = 5. Confira nas duas: 7 + 7 + 5 = 19 e 7 + 5 = 12.',
        ],
      },
      {
        t: 'Uma relação só não decide',
        antes: [
          'Duas camisetas e um boné custam R$ 100. Uma camiseta e um boné custam R$ 65. **Por que uma relação sozinha não basta?**',
        ],
        fig: desenho(
          640,
          168,
          'À esquerda, três pares de preços que somam 100 na primeira relação; só 35 e 30 somam 65 na segunda. À direita, a subtração das relações dá a camiseta, 35',
          tabela(
            12,
            6,
            [84, 72, 84, 78],
            [
              ['c', 'b', '2c + b', 'c + b'],
              ...[40, 35, 30].map((c) => [c, 100 - 2 * c, 100, c + 100 - 2 * c]),
            ],
            {
              h: 32,
              t: 18,
              marca: (l, c) =>
                l === 2
                  ? 'verdeClaro'
                  : l && c === 3
                    ? 'coralClaro'
                    : l && c === 2
                      ? 'papel'
                      : null,
            },
          ),
          errado(348, 54, 11),
          certo(348, 86, 11),
          errado(348, 118, 11),
          txt(171, 160, 'c: preço da camiseta; b: preço do boné', { t: 15, c: 'cinza' }),
          traco(
            [
              [384, 8],
              [384, 160],
            ],
            { e: 2, b: 'linha' },
          ),
          sistema(514, 32, ['2c + b = 100', 'c + b = 65'], ['c = 35', 'b = 65 − 35 = 30'], 34),
        ),
        depois: [
          '**Debinha** listou pares: três servem na primeira relação, e só o par 35 e 30 serve na segunda. Uma relação tem muitos pares; a outra **escolhe** um. **Dedé** tirou uma da outra: 100 − 65 = 35, direto. Isso vale quando as compras têm uma parte igual para sumir.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: o mesmo par nas duas',
      quem: B,
      diz: 'Camiseta a R$ 40 e boné a R$ 20: deu 100. Achei os preços!',
      fig: revisao(
        [
          'Duas camisetas e um boné custam R$ 100. Uma camiseta e um boné custam R$ 65.',
          'Quanto custa cada peça?',
        ],
        [
          '2 camisetas + 1 boné = 100.',
          'Testei 40 e 20: 40 + 40 + 20 = 100.',
          'Então o par serve.',
        ],
        { errada: 3, nova: '35 e 30 servem: 35 + 35 + 30 = 100 e 35 + 30 = 65.' },
      ),
      p: [
        'Na segunda relação, 40 + 20 = 60, e não 65. O par passou em uma e falhou na outra. Os mesmos preços precisam valer nas **duas** compras. Por isso a conferência tem duas contas, uma para cada relação.',
      ],
    },
    lembre: 'Tire uma relação da outra para a parte igual sumir. Confira **nas duas**.',
    vez: [
      {
        p: 'Três canetas e um lápis custam R$ 17. Uma caneta e um lápis custam R$ 7. Quanto custa cada um?',
        onde: 'Caneta e lápis:',
        r: 'Tirando uma compra da outra, sobram 2 canetas: 17 − 7 = 10. A caneta custa **R$ 5**, e o lápis, **R$ 2**. Confira: 15 + 2 = 17 e 5 + 2 = 7.',
      },
      {
        p: 'Ache x e y, sabendo que x + 2y = 31 e x + y = 19. Confira nas duas igualdades.',
        linhas: 2,
        r: 'Tirando a segunda da primeira, **y = 12**. Então **x = 7**, porque 19 − 12 = 7. Confira: 7 + 24 = 31 e 7 + 12 = 19.',
      },
      {
        p: 'Dois sucos e dois bolos custam R$ 24. Um suco e um bolo custam R$ 12. Dá para descobrir os dois preços? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** A primeira compra é a segunda em dobro: as duas dizem a mesma coisa. Suco a 5 e bolo a 7 servem nas duas, e suco a 4 e bolo a 8 também.',
      },
    ],
    jogo: ['basico', 'Duas contas com o mesmo y'],
  },
  {
    titulo: 'Seguir, desfazer e explicar um procedimento',
    assunto: 'Procedimentos',
    ideia:
      'Para voltar à entrada, desfaça do **último passo para o primeiro**, com a operação inversa. Para conferir, rode a máquina para a frente, na ordem dela.',
    partes: [
      {
        t: 'Do fim para o começo',
        antes: [
          'Um poder do jogo multiplica os pontos por 4 e depois cobra 9 de taxa. Debinha saiu com 51 pontos. **Com quantos ela entrou?**',
        ],
        fig: desenho(
          640,
          176,
          'Em cima, a máquina para a frente: x, vezes 4, 4x, menos 9, 51. Embaixo, o caminho de volta: 51, mais 9, 60, dividido por 4, 15',
          txt(22, 16, 'para a frente', { t: 16, a: 'start', c: 'azul' }),
          maquina(48, ['x', '× 4', '4x', '− 9', '51']),
          txt(22, 108, 'de volta', { t: 16, a: 'start', c: 'verde' }),
          txt(451, 108, '1º: desfaz o − 9', { t: 16, c: 'verde' }),
          txt(189, 108, '2º: desfaz o × 4', { t: 16, c: 'verde' }),
          maquina(142, ['15', '÷ 4', '60', '+ 9', '51'], true),
        ),
        depois: [
          'O **último** passo foi tirar 9, então ele se desfaz primeiro: 51 + 9 = 60. Depois, 60 ÷ 4 = 15. É como um presente: o papel entra por último e sai primeiro. Em letras, **4x − 9 = 51**: desfazer a máquina é resolver a equação. Confira: 15 × 4 − 9 = 51.',
        ],
      },
      {
        t: 'Os parênteses guardam a ordem',
        antes: [
          'Outra máquina soma 6 e depois multiplica por 5. Saiu 70. **Que número entrou, e como escrever a máquina em uma linha?**',
        ],
        fig: desenho(
          640,
          172,
          'A máquina: x, mais 6, x mais 6, vezes 5, 70. Embaixo, desfazer na ordem escrita dá 12,8, que não confere; do fim para o começo dá 8, que confere',
          maquina(30, ['x', '+ 6', 'x + 6', '× 5', '70']),
          quadro(
            12,
            76,
            296,
            ['Na ordem escrita', '70 − 6 = 64 e 64 ÷ 5 = 12,8', '(12,8 + 6) × 5 = 94, e não 70'],
            { t: 17, fundo: 'coralClaro' },
          ),
          errado(304, 80),
          quadro(
            332,
            76,
            296,
            ['Do fim para o começo', '70 ÷ 5 = 14 e 14 − 6 = 8', '(8 + 6) × 5 = 70'],
            { t: 17, fundo: 'verdeClaro' },
          ),
          certo(624, 80),
        ),
        depois: [
          'Entrou **8**. A máquina é **(x + 6) × 5**: os parênteses avisam que a soma vem primeiro. Sem eles, a multiplicação passaria na frente: 8 + 6 × 5 = 38. **Dedé** desfez na ordem escrita, e a conferência reprovou. **Debinha** foi do fim para o começo e acertou.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a ordem da máquina',
      quem: D,
      diz: '8 vezes 5, mais 6, dá 46, e não 70. Então, 8 está errado.',
      fig: revisao(
        ['A máquina soma 6 e depois multiplica por 5. Saiu 70. A entrada 8 confere?'],
        [
          'A máquina: + 6, depois × 5.',
          'Entrada: 8.',
          '8 × 5 + 6 = 46, e não 70. O 8 está errado.',
        ],
        { errada: 3, nova: '(8 + 6) × 5 = 14 × 5 = 70. O 8 está certo.' },
      ),
      p: [
        'Dedé rodou outra máquina, que multiplica por 5 antes de somar 6. Os passos são os mesmos, mas a **ordem** mudou, e o resultado também: 46, e não 70. Para conferir, rode a máquina para a frente, na ordem dela.',
      ],
    },
    lembre: 'Desfaça do último passo para o primeiro. Confira **na ordem da máquina**.',
    vez: [
      {
        p: 'Uma máquina multiplica por 6 e depois soma 5. Saiu 47. Que número entrou?',
        r: '47 − 5 = 42, e 42 ÷ 6 = **7**. Confira: 7 × 6 + 5 = 47.',
      },
      {
        p: 'Uma máquina tira 3 e depois multiplica por 8. Escreva essa máquina com x e parênteses. Se saiu 72, que número entrou?',
        linhas: 2,
        r: '**(x − 3) × 8**. Do fim para o começo: 72 ÷ 8 = 9, e 9 + 3 = **12**. Confira: (12 − 3) × 8 = 72.',
      },
      {
        p: 'A máquina A dobra e depois soma 10. A máquina B soma 10 e depois dobra. Com a mesma entrada, as saídas podem ser iguais? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Nunca.** Com a entrada x, A dá 2x + 10, e B dá (x + 10) × 2 = 2x + 20. A saída de B é sempre 10 a mais.',
      },
    ],
    jogo: ['basico', 'Saiu 1, entrou o quê?'],
  },
]
