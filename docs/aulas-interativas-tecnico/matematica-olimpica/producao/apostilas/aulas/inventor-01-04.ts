import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  cartao,
  chave,
  circ,
  desenho,
  etiqueta,
  regua,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { retaReal } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const

/** Uma coluna para cada décimo da barra; a última pode ganhar outra cor. */
const colunas = (n: number, l: number, rotulo: string, c: Cor): [number, string, Cor][] =>
  Array.from({ length: n }, () => [l, rotulo, c])

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'Algarismos',
    ideia:
      'O valor de um algarismo depende da casa em que ele está. Por isso, para montar ou comparar números, comece pela casa da esquerda: ela é a que vale mais.',
    partes: [
      {
        t: 'Uma regra para o adversário',
        antes: [
          'Dedé programa um jogo de cartas. Com **6**, **1** e **8**, o computador precisa montar o maior número. A hipótese de Dedé: o maior algarismo vai na casa que vale mais. **A regra serve para quaisquer cartas?**',
        ],
        fig: desenho(
          640,
          200,
          'O número 861 e, embaixo, o número 681, com o 8 e o 6 trocados de lugar. A centena perde 200 e a dezena ganha 20',
          ...['centena', 'dezena', 'unidade'].map((s, i) =>
            txt(63 + i * 108, 16, s, { t: 16, c: 'cinza' }),
          ),
          ...(
            [
              [28, [8, 6, 1], '800 + 60 + 1 = 861'],
              [142, [6, 8, 1], '600 + 80 + 1 = 681'],
            ] as const
          ).map(
            ([y, cartas, conta]) =>
              cartas
                .map((n, i) =>
                  cartao(40 + i * 108, y, n, {
                    c: n === 8 ? 'azulClaro' : n === 6 ? 'amareloClaro' : 'papel',
                  }),
                )
                .join('') + txt(360, y + 35, conta, { t: 20, a: 'start' }),
          ),
          seta(63, 90, 63, 134, { b: 'coral' }),
          txt(74, 118, '−200', { t: 19, c: 'coral', a: 'start' }),
          seta(171, 90, 171, 134, { b: 'verde' }),
          txt(182, 118, '+20', { t: 19, c: 'verde', a: 'start' }),
          txt(360, 118, 'troca o 8 com o 6', { t: 17, c: 'cinza', a: 'start' }),
        ),
        depois: [
          'Trocar o 8 com o 6 tira 200 e devolve só 20. Isso vale para quaisquer cartas: **uma centena a mais vale mais que tudo o que cabe nas duas casas de trás**, no máximo 99.',
        ],
      },
      {
        t: 'A tabela e a regra',
        antes: [
          'Com as cartas **2**, **9** e **6**, Dedé escreveu todas as ordens possíveis. Debinha usou a regra, casa por casa. **O que cada jeito mostra?**',
        ],
        fig: desenho(
          640,
          190,
          'Em cima, os seis números de Dedé em ordem: 269, 296, 629, 692, 926 e 962. Embaixo, as três escolhas de Debinha: 9 na centena, 6 na dezena e 2 na unidade',
          txt(20, 18, 'Dedé: todas as ordens, do menor número para o maior', { t: 17, a: 'start' }),
          ...[269, 296, 629, 692, 926, 962].map((n, i) =>
            cartao(20 + i * 102, 28, n, {
              w: 90,
              h: 40,
              t: 22,
              c: i === 5 ? 'amarelo' : 'papel',
            }),
          ),
          txt(20, 106, 'Debinha: uma casa de cada vez', { t: 17, a: 'start' }),
          ...(
            [
              ['9', 'a maior carta,', 'na centena'],
              ['6', 'a segunda maior,', 'na dezena'],
              ['2', 'a que sobrou,', 'na unidade'],
            ] as const
          ).map(
            ([n, a, b], i) =>
              cartao(20 + i * 208, 118, n, { c: 'amarelo' }) +
              txt(74 + i * 208, 142, a, { t: 16, a: 'start', p: 700 }) +
              txt(74 + i * 208, 163, b, { t: 16, a: 'start' }),
          ),
        ),
        depois: [
          'A tabela mostra que nenhum número ficou de fora. A regra explica **por que** 962 vence e continua rápida com mais cartas: com 5, a tabela de Dedé teria 120 números.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: setenta e cinco contra oito',
      quem: D,
      diz: 'Perdi a corrida: 75 é maior que 8, então 9,75 s é mais que 9,8 s.',
      fig: desenho(
        640,
        120,
        'Tabela com as casas de 9,8 e de 9,75. Nos décimos, 8 e 7. Ao lado, a reta mostra 9,75 antes de 9,8',
        tabela(
          16,
          8,
          [84, 82, 82, 96],
          [
            ['', 'unidade', 'décimos', 'centésimos'],
            ['Debinha', 9, 8, ''],
            ['Dedé', 9, 7, 5],
          ],
          { h: 36, t: 16, marca: (l, c) => (l && c === 2 ? 'amarelo' : null) },
        ),
        (() => {
          const r = retaReal(410, 74, 200, 9.7, 9.9, { passo: 0.05, t: 15 })
          return (
            r.svg +
            circ(r.em(9.75), 74, 8, { c: 'azul' }) +
            circ(r.em(9.8), 74, 8, { c: 'coral' }) +
            txt(r.em(9.75) + 8, 52, 'Dedé', { t: 16, a: 'end', c: 'azul' }) +
            txt(r.em(9.8) - 10, 52, 'Debinha', { t: 16, a: 'start', c: 'coral' })
          )
        })(),
      ),
      p: [
        'Os dois têm 9 unidades. Nos décimos, Dedé tem 7 e Debinha tem 8. Então **9,75 é menor que 9,8**: a casa da esquerda decide, e as de trás só desempatam.',
        'Numa corrida, vence o menor tempo. Dedé foi o mais rápido.',
      ],
    },
    lembre: 'Compare da esquerda para a direita. A primeira casa diferente decide.',
    vez: [
      {
        p: 'Use as quatro cartas uma vez em cada número. Qual é o maior número? E o menor? Um número não pode começar com 0.',
        fig: desenho(
          600,
          70,
          'As cartas 3, 0, 7 e 5 e oito lugares vazios: quatro para o maior número e quatro para o menor',
          ...[3, 0, 7, 5].map((n, i) =>
            cartao(6 + i * 42, 24, n, { w: 36, h: 42, t: 24, c: 'azulClaro' }),
          ),
          ...['maior', 'menor'].map(
            (s, g) =>
              txt(292 + g * 210, 15, s, { t: 16, c: 'cinza' }) +
              Array.from({ length: 4 }, (_, i) =>
                ret(210 + g * 210 + i * 42, 24, 36, 42, {
                  c: 'papel',
                  b: 'cinza',
                  e: 2,
                  r: 8,
                  tracejado: true,
                }),
              ).join(''),
          ),
        ),
        onde: 'Maior e menor:',
        r: 'Maior: **7 530**. No menor, o 0 não pode abrir o número. O 3 vai no milhar, e o 0, na centena: **3 057**.',
      },
      {
        p: 'Ponha em ordem, do menor para o maior: 4,6; 4,59; 4,508; 4,06.',
        onde: 'Ordem:',
        r: 'Nos décimos, 4,06 tem 0, dois números têm 5, e 4,6 tem 6. Entre 4,508 e 4,59, os centésimos desempatam: 0 contra 9. Fica **4,06; 4,508; 4,59; 4,6**.',
      },
      {
        p: 'No número 743, o 4 e o 3 trocam de lugar. Quanto o número perde? Explique pelo valor das casas.',
        linhas: 2,
        r: 'Vira 734. A dezena passa de 4 para 3: perde 10. A unidade passa de 3 para 4: ganha 1. O número perde **9**.',
      },
    ],
    jogo: ['basico', 'Quem ganha, 0,8 ou 0,75?'],
  },
  {
    titulo: 'Frações com um inteiro de referência',
    assunto: 'Frações',
    ideia:
      'Toda fração é fração **de alguma coisa**. Quando o problema passa a falar do que sobrou, o que sobrou vira o novo inteiro.',
    partes: [
      {
        t: 'O que sobrou vira o novo inteiro',
        antes: [
          'No sábado, Debinha pode usar o celular por 2 horas, ou 120 minutos. Ela usou {{1|4}} desse tempo num jogo e, depois, metade **do que sobrou** numa série. **Quantos minutos ainda tem?**',
        ],
        fig: desenho(
          640,
          240,
          'Barra de 120 minutos em quatro partes de 30, com uma para o jogo. A barra dos 90 que sobraram, em duas partes de 45. Embaixo, a barra toda em oito partes de 15: duas do jogo, três da série e três que sobram',
          chave(20, 620, 38, 'o primeiro inteiro: 120 minutos', { acima: true, t: 17 }),
          barra(20, 44, 42, [
            [150, 'jogo: 30', 'amarelo'],
            [150, '30'],
            [150, '30'],
            [150, '30'],
          ]),
          chave(170, 620, 92, 'o novo inteiro: 90 minutos', { t: 17 }),
          barra(170, 138, 42, [
            [225, 'série: 45', 'coralClaro'],
            [225, 'ainda tem: 45', 'verdeClaro'],
          ]),
          barra(
            20,
            196,
            24,
            Array.from({ length: 8 }, (_, i) => [
              75,
              '15',
              i < 2 ? 'amarelo' : i < 5 ? 'coralClaro' : 'verdeClaro',
            ]),
            { t: 15 },
          ),
        ),
        depois: [
          'O jogo usou 30 minutos, e sobraram 90. A série levou metade **desses 90**: 45 minutos. Restam **45 minutos**. Na barra em 8 partes iguais, são 3 partes: {{3|8}} do tempo todo.',
        ],
      },
      {
        t: 'Se o começo dobra',
        antes: [
          'Dedé tinha 40 figurinhas repetidas. Trocou {{1|4}} com Debinha e, depois, metade do que sobrou com o primo. Ficou com 15. **E se ele tivesse 80, o dobro?**',
        ],
        fig: desenho(
          640,
          190,
          'Barra de 40 figurinhas em partes de 10, 15 e 15. Embaixo, a barra de 80, com o dobro do comprimento, em partes de 20, 30 e 30',
          ...(
            [
              [40, 28],
              [80, 126],
            ] as const
          ).map(([n, y]) => {
            const p = 6
            const partes = [n / 4, (n * 3) / 8, (n * 3) / 8]
            const nomes = ['Debinha', 'primo', 'sobra']
            let x = 110
            return (
              txt(60, y + 32, n, { t: 28 }) +
              barra(
                110,
                y,
                46,
                partes.map((v, i) => [
                  v * p,
                  String(v),
                  ['amarelo', 'coralClaro', 'verdeClaro'][i],
                ]),
                { t: 20 },
              ) +
              partes
                .map((v, i) => {
                  const s = txt(x + (v * p) / 2, y - 9, nomes[i]!, { t: 15, c: 'cinza' })
                  x += v * p
                  return s
                })
                .join('')
            )
          }),
          seta(60, 72, 60, 122, { b: 'azul' }),
          txt(72, 103, '× 2', { t: 18, a: 'start', c: 'azul' }),
          etiqueta(486, 51, 'cada pedaço dobra junto', { t: 17, w: 226 }),
        ),
        depois: [
          'Cada passo tira uma **fração** do que existe. Se o começo dobra, cada pedaço dobra, e a sobra também: **30**. Se um passo fosse “dar 5 figurinhas”, isso não valeria.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o terço de quê?',
      quem: D,
      diz: '{{1|3}} de 30 é 10, e metade de 30 é 15. Sobraram só 5 bombons!',
      fig: desenho(
        640,
        150,
        'Barra de 30 bombons: 10 para o time e 20 que sobraram. Embaixo, os 20 viram o novo inteiro, em duas partes de 10',
        barra(20, 8, 42, [
          [200, 'time: 10', 'amarelo'],
          [400, 'sobraram: 20'],
        ]),
        chave(220, 620, 56, 'o novo inteiro: 20 bombons', { t: 17 }),
        barra(220, 102, 42, [
          [200, 'família: 10', 'coralClaro'],
          [200, 'sobram: 10', 'verdeClaro'],
        ]),
      ),
      p: [
        'Dos 30 bombons, Debinha deu {{1|3}} ao time e, depois, metade **do que sobrou** à família. Metade de 20, e não de 30: 10 bombons. Sobram **10**.',
        'Para conferir, some as partes: 10 + 10 + 10 = 30, a caixa toda.',
      ],
    },
    lembre: 'Antes de calcular a fração, pergunte: é fração de quê?',
    vez: [
      {
        p: 'Um livro tem 160 páginas. Júlio leu {{1|4}} do livro na segunda e {{1|3}} do que faltava na terça. Quantas páginas ainda faltam?',
        onde: 'Páginas:',
        r: 'Na segunda, 160 ÷ 4 = 40, e faltam 120. Na terça, 120 ÷ 3 = 40. Faltam **80 páginas**.',
      },
      {
        p: 'Numa caixa, metade das bolas é azul. Das outras, {{1|3}} é verde, e as 12 restantes são brancas. Quantas bolas há na caixa?',
        fig: desenho(
          600,
          84,
          'Barra com metade azul e a outra metade em três partes iguais: uma verde e duas brancas. As duas partes brancas valem 12',
          barra(10, 6, 38, [
            [288, 'azuis'],
            [96, 'verdes', 'verdeClaro'],
            [96, '', 'papel'],
            [96, '', 'papel'],
          ]),
          chave(394, 586, 50, '12 brancas', { t: 17 }),
        ),
        onde: 'Bolas:',
        r: 'As 12 brancas são 2 das 3 partes da segunda metade: cada parte tem 6, e essa metade tem 18. Na caixa, 18 × 2 = **36 bolas**.',
      },
      {
        p: 'Dedé gastou metade da mesada e, depois, metade do que sobrou. “Duas metades: gastei tudo!” Que fração da mesada ele ainda tem? Explique o engano.',
        linhas: 2,
        r: 'Ele ainda tem **{{1|4}}**. As metades são de inteiros diferentes: a segunda é metade do que sobrou. Metade da metade é um quarto, e o outro quarto ficou com ele.',
      },
    ],
    jogo: ['basico', 'Dois cortes na mesma fita'],
  },
  {
    titulo: 'A porcentagem precisa de uma base',
    assunto: 'Porcentagem',
    ideia:
      '10% quer dizer 10 em cada 100, ou seja, um décimo. Um décimo de quê? Do valor daquele momento, que se chama **base**. Quando o valor muda, a base muda junto.',
    partes: [
      {
        t: 'Dez por cento de quê?',
        antes: [
          'O canal de jogos de Dedé tinha 500 inscritos. Num mês, ganhou 10%. No mês seguinte, perdeu 10%. Dedé pensou: “Ganhei 10, perdi 10, voltei a 500”. **Voltou mesmo?**',
        ],
        fig: desenho(
          640,
          232,
          'Barra de 500 em dez colunas de 50, mais uma coluna. Barra de 550 em dez colunas de 55, com a última riscada. Embaixo, 495 fica um pouco menor que 500',
          txt(16, 16, 'Primeiro mês: 10 colunas de 50, e ganha uma', { t: 17, a: 'start' }),
          barra(16, 26, 38, [...colunas(10, 44, '50', 'azulClaro'), [44, '+50', 'amarelo']], {
            t: 16,
          }),
          txt(512, 52, '500 + 50 = 550', { t: 17, a: 'start' }),
          txt(16, 96, 'Segundo mês: 10 colunas de 55, e perde uma', { t: 17, a: 'start' }),
          barra(
            16,
            106,
            38,
            [...colunas(9, 48.4, '55', 'azulClaro'), [48.4, '−55', 'coralClaro']],
            {
              t: 16,
            },
          ),
          txt(512, 132, '550 − 55 = 495', { t: 17, a: 'start' }),
          ...(
            [
              [500, 'no começo', 'papel'],
              [495, 'no fim', 'verdeClaro'],
            ] as const
          ).map(
            ([n, s, c], i) =>
              ret(16, 168 + i * 30, n * 0.88, 24, { c, b: 'noite', e: 2 }) +
              txt(512, 186 + i * 30, `${n} ${s}`, { t: 17, a: 'start' }),
          ),
        ),
        depois: [
          'O aumento foi um décimo de 500: **50**. Depois dele, a base passou a ser 550, e um décimo de 550 é **55**. O canal ficou com **495**. As duas porcentagens são iguais; as bases, não.',
        ],
      },
      {
        t: 'Passo a passo, com a base certa',
        antes: [
          'No jogo de Debinha, a força do herói é 50. Um poder aumenta a força em 10%. Depois, um veneno tira 20%. **Com quanta força ele fica? E se ela começasse em 100?**',
        ],
        fig: desenho(
          640,
          190,
          'Em cima, 50 aumenta 10% e vira 55, que perde 20% e vira 44. Embaixo, 100 vira 110 e depois 88: cada número é o dobro do de cima',
          ...(
            [
              [8, [50, 55, 44], 5, 11],
              [132, [100, 110, 88], 10, 22],
            ] as const
          ).map(
            ([y, v, mais, menos]) =>
              v
                .map((n, i) =>
                  cartao(24 + i * 248, y, n, {
                    w: 84,
                    h: 50,
                    t: 26,
                    c: (['papel', 'amareloClaro', 'verdeClaro'] as const)[i],
                  }),
                )
                .join('') +
              seta(118, y + 25, 262, y + 25, { b: '#b98900' }) +
              txt(190, y + 15, `10% de ${v[0]}`, { t: 17 }) +
              txt(190, y + 46, `+${mais}`, { t: 19, c: '#8a6500' }) +
              seta(366, y + 25, 510, y + 25, { b: 'coral' }) +
              txt(438, y + 15, `20% de ${v[1]}`, { t: 17 }) +
              txt(438, y + 46, `−${menos}`, { t: 19, c: 'coral' }),
          ),
          ...[66, 314, 562].map(
            (x) =>
              seta(x, 66, x, 124, { b: 'azul' }) +
              txt(x + 10, 100, '× 2', { t: 17, a: 'start', c: 'azul' }),
          ),
        ),
        depois: [
          'Cada porcentagem usa o valor daquele momento. Um décimo de 55 é 5,5, então 20%, dois décimos, são 11. O fim é **44**. Se o começo dobra, cada base dobra, e o fim também: **88**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: desconto em cima de desconto',
      quem: B,
      diz: '10% na etiqueta e mais 10% no caixa: são 20%, R$ 20 a menos!',
      fig: desenho(
        640,
        140,
        'O preço de 100 reais perde 10 e vai para 90. Depois perde 9 e vai para 81',
        ...(
          [
            ['preço', 100, 0, ''],
            ['etiqueta', 90, 10, '10% de 100 = 10'],
            ['caixa', 81, 9, '10% de 90 = 9'],
          ] as const
        ).map(
          ([s, fica, sai, conta], i) =>
            txt(88, 28 + i * 46, s, { t: 17, a: 'end' }) +
            barra(100, 4 + i * 46, 36, [
              [fica * 3.8, `R$ ${fica}`],
              ...(sai ? ([[sai * 3.8, `−${sai}`, 'coralClaro']] as [number, string, Cor][]) : []),
            ]) +
            (conta ? txt(494, 28 + i * 46, conta, { t: 17, a: 'start', c: 'coral' }) : ''),
        ),
      ),
      p: [
        'O tênis custa R$ 100. O primeiro desconto é 10% de R$ 100. O segundo já é 10% de **R$ 90**: só R$ 9. O tênis sai por **R$ 81**, com R$ 19 de desconto.',
        'Porcentagens seguidas não se somam, porque cada uma tem a sua base.',
      ],
    },
    lembre: 'Antes de calcular a porcentagem, pergunte: de qual valor?',
    vez: [
      {
        p: 'Uma bicicleta de R$ 400 teve 20% de desconto. Depois, o preço novo subiu 10%. Quanto ela custa agora?',
        onde: 'Preço:',
        r: '10% de 400 é 40, então 20% é 80: o preço cai para R$ 320. Depois, 10% de 320 é 32. A bicicleta custa **R$ 352**.',
      },
      {
        p: 'Um canal ganhou 10% de inscritos e ficou com 880. Quantos eram antes?',
        fig: desenho(
          600,
          112,
          'Barra com dez colunas azuis e uma amarela. As dez azuis são o começo, com um ponto de interrogação. As onze juntas valem 880',
          chave(25, 525, 34, 'antes: ?', { acima: true, t: 17 }),
          barra(25, 38, 30, [...colunas(10, 50, '', 'azulClaro'), [50, '+10%', 'amarelo']], {
            t: 15,
          }),
          chave(25, 575, 72, 'depois: 880', { t: 17 }),
        ),
        onde: 'Inscritos:',
        r: 'São 11 colunas iguais em 880: cada uma vale 880 ÷ 11 = 80. Antes havia 10 colunas: **800 inscritos**.',
      },
      {
        p: 'Um preço subiu 50% e, depois, caiu 50%. Ele voltou ao começo? Teste com R$ 200 e explique o que aconteceu.',
        linhas: 2,
        r: '**Não voltou.** Metade de 200 é 100: subiu para R$ 300. Metade de 300 é 150: caiu para R$ 150, menos que no começo. A queda foi maior que o aumento porque a base dela era maior.',
      },
    ],
    jogo: ['intermediario', 'Quando a base muda'],
  },
  {
    titulo: 'Razões, proporcionalidade e situações que não são proporcionais',
    assunto: 'Escala',
    ideia:
      'A escala diz quanto vale cada centímetro do mapa. Duas medidas são **proporcionais** quando, se uma dobra, a outra dobra também. Nem toda situação é assim.',
    partes: [
      {
        t: 'Um centímetro no mapa',
        antes: [
          'No mapa de Debinha, há 4 cm entre a largada e o primeiro ponto. A escala é **1\u00a0:\u00a05\u00a0000**, que se lê “um para cinco mil”. **Quantos metros ela vai correr até lá?**',
        ],
        fig: desenho(
          640,
          206,
          'Mapa com a largada e o ponto 1. A régua mede 4 centímetros entre eles, e cada centímetro vale 5 000 centímetros de verdade',
          ret(20, 4, 600, 150, { c: 'verdeClaro', b: 'noite', e: 2, r: 8 }),
          txt(94, 30, 'largada', { t: 17 }),
          txt(546, 30, 'ponto 1', { t: 17 }),
          traco(
            [
              [94, 66],
              [546, 66],
            ],
            { e: 4, b: 'coral', tracejado: true },
          ),
          circ(94, 66, 9, { c: 'coral', b: 'noite', e: 2 }),
          circ(546, 66, 9, { c: 'coral', b: 'noite', e: 2 }),
          ...[0, 1, 2, 3].map((i) => txt(94 + (i + 0.5) * 113, 57, '5 000 cm', { t: 16 })),
          regua(94, 90, 0, 4, 113),
          etiqueta(320, 186, '4 × 5 000 cm = 20 000 cm = 200 m', {
            t: 20,
            w: 390,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'Cada centímetro do mapa vale 5 000 cm de verdade: em 4 cm, são 20 000 cm. Como 100 cm fazem 1 metro, **20 000 ÷ 100 = 200 metros**. É um tamanho que faz sentido num parque.',
        ],
      },
      {
        t: 'Quando a escala muda',
        antes: [
          'No mapa da fase de Dedé, cada centímetro valia 10 metros, e um corredor de 5 cm tinha 50 metros. Dedé aumentou o mundo sem redesenhar o mapa: cada centímetro passou a valer 40 metros. **E o corredor?**',
        ],
        fig: desenho(
          640,
          170,
          'O mesmo corredor de 5 centímetros duas vezes: com 10 metros em cada centímetro, tem 50 metros; com 40 metros, tem 200',
          ...(
            [
              [26, 'antes: 1 cm vale 10 m', 10, 'papel'],
              [122, 'agora: 1 cm vale 40 m', 40, 'amareloClaro'],
            ] as const
          ).map(
            ([y, s, m, c]) =>
              txt(20, y - 9, s, { t: 17, a: 'start' }) +
              barra(
                20,
                y,
                42,
                Array.from({ length: 5 }, () => [76, `${m} m`, c]),
              ) +
              txt(420, y + 28, `5 × ${m} = ${5 * m} m`, { t: 21, a: 'start' }),
          ),
          seta(480, 66, 480, 126, { b: 'azul' }),
          txt(494, 100, '4 vezes maior', { t: 17, a: 'start', c: 'azul' }),
        ),
        depois: [
          'Cada centímetro vale 4 vezes mais, e o corredor cresce junto: **4 × 50 = 200 metros**. Isso é proporcional. Idade e altura não são: com o dobro da idade, ninguém dobra de altura.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: um quarto do tamanho de uma piscina',
      quem: B,
      diz: '8 × 50 = 400. Tirei um zero: meu quarto tem 40 metros!',
      fig: desenho(
        640,
        150,
        'Barra de 400 centímetros em quatro partes de 100 centímetros; cada parte é 1 metro, e juntas fazem 4 metros',
        chave(40, 600, 40, '8 cm da planta × 50 = 400 cm', { acima: true, t: 18 }),
        barra(
          40,
          46,
          44,
          Array.from({ length: 4 }, () => [140, '100 cm']),
        ),
        ...[0, 1, 2, 3].map((i) => txt(110 + i * 140, 112, '1 m', { t: 19, c: 'coral' })),
        txt(320, 142, '400 ÷ 100 = 4 metros', { t: 20 }),
      ),
      p: [
        'Na planta de escala 1\u00a0:\u00a050, o quarto mede 8 cm. A conta 8 × 50 = 400 está certa, mas são 400 **centímetros**. Tirar um zero divide por 10, e um metro tem 100 cm.',
        'O quarto tem **4 metros**. Quarenta é quase uma piscina olímpica: o tamanho estranho avisa do erro.',
      ],
    },
    lembre: 'De centímetros para metros, divida por 100. O tamanho faz sentido?',
    vez: [
      {
        p: 'Num mapa de escala 1\u00a0:\u00a02\u00a0500, a praça fica a 6 cm da escola. Quantos metros são?',
        onde: 'Metros:',
        r: '6 × 2 500 = 15 000 cm. Dividindo por 100, são **150 metros**.',
      },
      {
        p: 'Uma quadra de 28 metros de comprimento vai aparecer numa planta de escala 1\u00a0:\u00a0200. Quantos centímetros ela terá na planta?',
        onde: 'Centímetros:',
        r: '28 m são 2 800 cm. Cada centímetro da planta vale 200 cm: 2 800 ÷ 200 = **14 cm**.',
      },
      {
        p: 'Uma pessoa canta uma música em 4 minutos. Quanto tempo levam 2 pessoas cantando juntas? E a música cantada 2 vezes seguidas? Explique a diferença.',
        linhas: 3,
        r: 'Juntas, levam os mesmos **4 minutos**: o número de pessoas não muda o tempo. Cantar 2 vezes leva 2 × 4 = **8 minutos**. Só o segundo caso é proporcional: dobram as vezes, dobra o tempo.',
      },
    ],
    jogo: ['basico', 'Nove centímetros de estrada'],
  },
]
