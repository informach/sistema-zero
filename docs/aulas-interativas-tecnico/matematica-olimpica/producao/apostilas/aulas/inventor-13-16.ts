import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bermuda,
  bola,
  type Cor,
  cadeado,
  caminho,
  camiseta,
  cartao,
  chave,
  circ,
  desenho,
  estrela,
  grupo,
  linhas,
  meia,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { fracao, type Ponto, solucao } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const
const P = { b: 'noite', e: 2 } as const

/**
 * Uma caixa de cubinhos em perspectiva: `w` de frente, `d` de fundo e `h` de altura, com `l` pontos por
 * cubinho e o canto da frente, embaixo e à esquerda, em (x, y).
 */
const caixa3d = (x: number, y: number, w: number, d: number, h: number, l: number) => {
  const em = (a: number, b: number, c: number): Ponto => [
    x + a * l + b * l * 0.5,
    y - c * l - b * l * 0.35,
  ]
  const face = (c: Cor, ...v: [number, number, number][]) =>
    poli(
      v.map((p) => em(...p)),
      { c, ...P },
    )
  const risco = (a: [number, number, number], b: [number, number, number], tracejado = false) =>
    traco(
      [em(...a), em(...b)],
      tracejado ? { b: 'cinza', e: 1.8, tracejado } : { b: 'noite', e: 1 },
    )
  const de = (n: number) => Array.from({ length: n - 1 }, (_, i) => i + 1)
  return {
    em,
    /** A caixa cheia de cubinhos, com a camada de baixo em destaque. */
    cheia: (base?: Cor) =>
      face('azulClaro', [0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]) +
      face('azulClaro', [w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]) +
      face('papel', [0, 0, h], [w, 0, h], [w, d, h], [0, d, h]) +
      (base
        ? face(base, [0, 0, 0], [w, 0, 0], [w, 0, 1], [0, 0, 1]) +
          face(base, [w, 0, 0], [w, d, 0], [w, d, 1], [w, 0, 1])
        : '') +
      de(w)
        .map((i) => risco([i, 0, 0], [i, 0, h]) + risco([i, 0, h], [i, d, h]))
        .join('') +
      de(d)
        .map((i) => risco([w, i, 0], [w, i, h]) + risco([0, i, h], [w, i, h]))
        .join('') +
      de(h)
        .map((i) => risco([0, 0, i], [w, 0, i]) + risco([w, 0, i], [w, d, i]))
        .join(''),
    /** Só as arestas da caixa, tracejadas. */
    vazia: () =>
      [
        [
          [0, 0, 0],
          [0, 0, h],
        ],
        [
          [0, 0, h],
          [w, 0, h],
        ],
        [
          [w, 0, h],
          [w, 0, 0],
        ],
        [
          [0, 0, h],
          [0, d, h],
        ],
        [
          [0, d, h],
          [w, d, h],
        ],
        [
          [w, d, h],
          [w, 0, h],
        ],
        [
          [w, d, h],
          [w, d, 0],
        ],
        [
          [w, d, 0],
          [w, 0, 0],
        ],
        [
          [0, 0, 0],
          [w, 0, 0],
        ],
      ]
        .map(([a, b]) => risco(a as [number, number, number], b as [number, number, number], true))
        .join(''),
    /** A rampa: metade da caixa, cortada na diagonal, mais alta à esquerda. */
    rampa: (frente: Cor = 'amarelo', cima: Cor = 'amareloClaro') =>
      face(cima, [w, 0, 0], [w, d, 0], [0, d, h], [0, 0, h]) +
      face(frente, [0, 0, 0], [w, 0, 0], [0, 0, h]),
    /** A segunda rampa, que completa a caixa. */
    resto: (c: Cor) =>
      face(c, [w, 0, 0], [w, 0, h], [0, 0, h]) +
      face(c, [w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]) +
      face('papel', [0, 0, h], [w, 0, h], [w, d, h], [0, d, h]),
    piramide: () =>
      face('amareloClaro', [w, 0, 0], [w, d, 0], [w / 2, d / 2, h]) +
      face('amarelo', [0, 0, 0], [w, 0, 0], [w / 2, d / 2, h]),
  }
}

/** Um boné visto de lado. */
const bone = (x: number, y: number, c: Cor) =>
  caminho(
    `M${x - 18} ${y + 8} Q${x - 18} ${y - 16} ${x} ${y - 16} Q${x + 18} ${y - 16} ${x + 18} ${y + 8} Z`,
    {
      c,
      ...P,
    },
  ) + caminho(`M${x + 6} ${y + 8} H${x + 32} Q${x + 34} ${y + 1} ${x + 18} ${y} `, { c, ...P })
const jaqueta = (x: number, y: number, c: Cor) =>
  camiseta(x, y, c, 0.75) +
  traco(
    [
      [x, y - 8],
      [x, y + 17],
    ],
    { e: 2 },
  )

/** Os quatro naipes, desenhados para não depender da letra. */
const naipe = (x: number, y: number, n: number) => {
  const pe = caminho(`M${x} ${y + 1} L${x - 6} ${y + 14} H${x + 6} Z`, { c: 'noite' })
  if (n === 0)
    return poli(
      [
        [x, y - 14],
        [x + 11, y],
        [x, y + 14],
        [x - 11, y],
      ],
      { c: 'coral' },
    )
  if (n === 1)
    return caminho(
      `M${x} ${y + 13} C${x - 26} ${y - 5} ${x - 9} ${y - 22} ${x} ${y - 6} C${x + 9} ${y - 22} ${x + 26} ${y - 5} ${x} ${y + 13} Z`,
      { c: 'coral' },
    )
  if (n === 2)
    return (
      caminho(
        `M${x} ${y - 14} C${x - 26} ${y + 4} ${x - 9} ${y + 17} ${x} ${y + 4} C${x + 9} ${y + 17} ${x + 26} ${y + 4} ${x} ${y - 14} Z`,
        { c: 'noite' },
      ) + pe
    )
  return (
    circ(x, y - 7, 6.5, { c: 'noite' }) +
    circ(x - 7, y + 3, 6.5, { c: 'noite' }) +
    circ(x + 7, y + 3, 6.5, { c: 'noite' }) +
    pe
  )
}
const carta = (x: number, y: number, n: number) =>
  ret(x, y, 38, 52, { c: 'papel', r: 6, ...P }) + naipe(x + 19, y + 26, n)

const LARANJA: Cor = '#f5891f'
/** Um papel do sorteio: com a estrela, é o premiado. */
const papel = (x: number, y: number, premiado: boolean) =>
  ret(x, y, 32, 42, { c: premiado ? 'amareloClaro' : 'papel', r: 5, ...P }) +
  (premiado ? estrela(x + 16, y + 21, 12) : '')
const papeis = (x: number, y: number, premiados: number, n: number) =>
  Array.from({ length: n }, (_, i) => papel(x + (i - n / 2) * 38 + 3, y, i < premiados)).join('')

const SHORTS: Cor[] = ['azul', 'amarelo', 'verde', 'roxo']
const CAMISETAS: Cor[] = ['#f7a8c4', 'papel', 'azul']

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Construções, vistas, planificações e volume',
    assunto: 'Volume',
    ideia:
      'O **volume** diz quanto espaço um sólido ocupa. Num bloco, conte os cubinhos de uma camada e multiplique pelo número de camadas: **área da base × altura**.',
    partes: [
      {
        t: 'Camadas e uma rampa de areia',
        antes: [
          'O fundo da caixa tem 4 por 3 cubinhos, e cabem 3 camadas. A rampa tem o mesmo fundo e a mesma altura, mas é cortada na diagonal. **Quantas rampas de areia enchem a caixa?**',
        ],
        fig: (() => {
          const l = 30
          const [a, b, c] = [40, 254, 462].map((x) => caixa3d(x, 142, 4, 3, 3, l))
          return desenho(
            640,
            200,
            'Uma caixa de 4 por 3 por 3 cubinhos com a camada de baixo pintada. Uma rampa de areia dentro da caixa. Duas rampas juntas enchendo a caixa',
            a!.cheia('amarelo'),
            txt(100, 162, '4', { t: 18 }),
            txt(199, 143, '3', { t: 18 }),
            txt(26, 104, '3', { t: 18 }),
            txt(118, 186, '3 × 12 = 36 cubinhos', { t: 18 }),
            b!.vazia(),
            b!.rampa(),
            txt(332, 186, '1ª rampa: 18', { t: 18 }),
            seta(222, 92, 246, 92),
            c!.rampa(),
            c!.resto('verdeClaro'),
            seta(430, 92, 454, 92),
            txt(540, 186, '2ª rampa: encheu', { t: 18 }),
          )
        })(),
        depois: [
          'Uma camada tem 4 × 3 = 12 cubinhos. Três camadas: 3 × 12 = **36**. Na segunda rampa, a caixa encheu. Então cada rampa ocupa a **metade** dela: 36 ÷ 2 = **18 cubinhos**.',
        ],
      },
      {
        t: 'Medir ou calcular',
        antes: [
          'Debinha vai imprimir uma rampa maciça dentro de um bloco de 7 por 2 no fundo e 4 de altura. Dedé encheu um molde de areia e mediu quase 28 cubinhos. **Quanto é, exatamente?**',
        ],
        fig: (() => {
          const a = caixa3d(44, 134, 7, 2, 4, 28)
          const b = caixa3d(404, 134, 5, 3, 4, 28)
          return desenho(
            640,
            210,
            'Uma rampa dentro de um bloco de 7 por 2 por 4: metade de 56 é 28. Uma pirâmide dentro de um bloco: cabe três vezes nele',
            a.vazia(),
            a.rampa(),
            txt(142, 156, '7', { t: 18 }),
            txt(268, 142, '2', { t: 18 }),
            txt(30, 84, '4', { t: 18 }),
            txt(154, 180, 'bloco: 7 × 2 × 4 = 56', { t: 18 }),
            txt(154, 204, 'rampa: 56 ÷ 2 = 28', { t: 18, c: 'coral' }),
            b.vazia(),
            b.piramide(),
            txt(494, 180, 'pirâmide: enche o bloco', { t: 18 }),
            txt(494, 204, 'em 3 vezes', { t: 18, c: 'coral' }),
          )
        })(),
        depois: [
          'Toda medida é aproximada; a conta não perde nada: **28 cubinhos**. A fração depende da forma. Uma **pirâmide** de mesma base e mesma altura ocupa só {{1|3}} do bloco.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: faltou a altura',
      quem: B,
      diz: 'A base tem 9 cm^{2}. Um terço: 9 ÷ 3 = 3 cm^{3} de parafina!',
      fig: (() => {
        const a = caixa3d(120, 142, 3, 3, 6, 19)
        return desenho(
          640,
          150,
          'Uma vela em forma de pirâmide dentro de um bloco de base 9 centímetros quadrados e altura 6 centímetros, com as contas 9 vezes 6 e 54 dividido por 3',
          a.vazia(),
          a.piramide(),
          txt(108, 90, '6 cm', { t: 17, a: 'end' }),
          txt(212, 140, 'base: 9 cm²', { t: 17, a: 'start' }),
          solucao(330, 24, 290, ['bloco: 9 × 6 = 54 cm³', 'pirâmide: 54 ÷ 3 = 18 cm³'], {
            t: 18,
          }),
        )
      })(),
      p: [
        'A vela é uma pirâmide de 6 cm de altura. Debinha tirou um terço só da **base**. O bloco inteiro tem 6 camadas de 9: 54 cm^{3}. Um terço dele é **18 cm^{3}**.',
        'Primeiro a base vezes a altura. A fração vem **depois**.',
      ],
    },
    lembre: 'Primeiro, área da base × altura. Depois, a fração: metade, um terço…',
    vez: [
      {
        p: 'Quantos cubinhos cabem na caixa? E na rampa de mesmo fundo e mesma altura?',
        fig: desenho(
          600,
          100,
          'Caixa cheia de cubinhos, com 6 de frente, 5 de fundo e 4 de altura',
          caixa3d(220, 96, 6, 5, 4, 16.5).cheia(),
        ),
        onde: 'Caixa e rampa:',
        r: 'Uma camada tem 6 × 5 = 30 cubinhos. São 4 camadas: 4 × 30 = **120**. A rampa ocupa metade: 120 ÷ 2 = **60**.',
      },
      {
        p: 'Uma pirâmide tem 12 cm^{2} de base e 10 cm de altura. Qual é o volume dela?',
        onde: 'Volume:',
        r: 'O bloco de mesma base e mesma altura tem 12 × 10 = 120 cm^{3}. A pirâmide é um terço: 120 ÷ 3 = **40 cm^{3}**.',
      },
      {
        p: 'Uma caixa com o fundo de 4 por 3 leva 48 cubinhos. Quantas camadas ela tem? Se a altura dobrar, o volume também dobra? Explique.',
        linhas: 2,
        r: 'Cada camada tem 12 cubinhos: **48 ÷ 12 = 4 camadas**. **Sim, dobra**: com 8 camadas de 12, são 96 cubinhos, porque o fundo é o mesmo.',
      },
    ],
    jogo: ['basico', 'O espaço dentro da caixa'],
  },
  {
    titulo: 'Contagem em etapas e por casos',
    assunto: 'Contagem',
    ideia:
      'Para contar pares, faça uma tabela: cada par tem **uma casa só**. Multiplique as linhas pelas colunas e depois tire as casas proibidas.',
    partes: [
      {
        t: 'Uniformes numa tabela',
        antes: [
          'O time de Debinha tem 3 camisetas e 4 shorts de cores diferentes. Só é proibido usar camiseta azul com short azul, o uniforme do outro time. **Quantos uniformes o time pode usar?**',
        ],
        fig: desenho(
          640,
          204,
          'Tabela com três camisetas nas linhas e quatro shorts nas colunas. A casa da camiseta azul com o short azul tem um cadeado',
          ...Array.from({ length: 20 }, (_, i) => {
            const [c, l] = [i % 5, Math.floor(i / 5)]
            const [x, y] = [16 + c * 80, 4 + l * 48]
            const proibida = l === 3 && c === 1
            return (
              ret(x, y, 80, 48, {
                c: !c || !l ? 'azulClaro' : proibida ? 'coralClaro' : 'papel',
                b: 'cinza',
                e: 1.5,
              }) +
              (l && !c ? camiseta(x + 40, y + 22, CAMISETAS[l - 1]!, 0.8) : '') +
              (c && !l ? bermuda(x + 40, y + 23, SHORTS[c - 1]!, 0.9) : '') +
              (c && l && !proibida
                ? camiseta(x + 25, y + 22, CAMISETAS[l - 1]!, 0.6) +
                  bermuda(x + 58, y + 24, SHORTS[c - 1]!, 0.6)
                : '') +
              (proibida ? cadeado(x + 40, y + 26) : '')
            )
          }),
          ...linhas(440, 76, ['3 linhas de 4:', '3 × 4 = 12 casas'], {
            t: 19,
            a: 'start',
            p: 700,
          }),
          ...linhas(440, 146, ['sem a do cadeado:', '12 − 1 = 11'], {
            t: 19,
            a: 'start',
            p: 700,
            c: 'coral',
          }),
        ),
        depois: [
          'Cada casa é um uniforme. São 12 casas menos a proibida: **11 uniformes**. A tabela também **prova** a conta: cada uniforme tem uma casa só, então nenhum se repete e nenhum fica de fora.',
        ],
      },
      {
        t: 'A lista e a tabela',
        antes: [
          'O combo da lanchonete é 1 sanduíche com 1 suco. São 6 sanduíches e 3 sucos, mas saiu do cardápio o cachorro-quente com suco de uva. **Quantos combos sobraram?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela com seis sanduíches nas linhas e três sucos nas colunas, com os combos numerados de 1 a 17 e um cadeado na casa do cachorro-quente com uva',
          tabela(
            16,
            2,
            [150, 76, 76, 76],
            [
              ['', 'uva', 'suco 2', 'suco 3'],
              ['cachorro-quente', '', 1, 2],
              ...[2, 3, 4, 5, 6].map((s) => [`sanduíche ${s}`, s * 3 - 3, s * 3 - 2, s * 3 - 1]),
            ],
            {
              h: 28,
              t: 17,
              marca: (l, c) => (!c ? 'azulClaro' : l === 1 && c === 1 ? 'coralClaro' : null),
            },
          ),
          grupo(204, 46, cadeado(0, 0), 0.6),
          ...linhas(420, 60, ['6 linhas de 3:', '6 × 3 = 18 casas'], {
            t: 19,
            a: 'start',
            p: 700,
          }),
          ...linhas(420, 130, ['um par proibido,', 'uma casa a menos:', '18 − 1 = 17'], {
            t: 19,
            a: 'start',
            p: 700,
            c: 'coral',
          }),
        ),
        depois: [
          'Sobraram **17 combos**. Uma lista também funciona, se tiver **ordem**: um sanduíche de cada vez, com todos os sucos dele. Fora de ordem, é fácil esquecer ou repetir um combo.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: somar não faz pares',
      quem: D,
      diz: '3 bonés mais 4 jaquetas: 7 visuais diferentes para o avatar!',
      fig: (() => {
        const cores: Cor[] = ['coral', 'azul', 'verde']
        return desenho(
          640,
          168,
          'Três bonés, cada um ligado às mesmas quatro jaquetas: doze ligações',
          ...cores.flatMap((c, i) =>
            [0, 1, 2, 3].map((j) =>
              traco(
                [
                  [112, 30 + i * 54],
                  [258, 22 + j * 42],
                ],
                { b: c, e: 3 },
              ),
            ),
          ),
          ...cores.map((c, i) => bone(70, 32 + i * 54, c)),
          ...['amarelo', 'papel', 'roxoClaro', 'azulClaro'].map((c, j) =>
            jaqueta(288, 20 + j * 42, c),
          ),
          txt(370, 62, 'peças: 3 + 4 = 7', { t: 19, a: 'start', c: 'cinza' }),
          txt(370, 112, 'visuais: 3 × 4 = 12', { t: 19, a: 'start' }),
        )
      })(),
      p: [
        '3 + 4 conta as **peças**. Um visual é um **par**: um boné com uma jaqueta. Cada boné vai com as 4 jaquetas: 4 + 4 + 4, ou 3 × 4 = **12 visuais**.',
      ],
    },
    lembre: 'Um de cada: multiplique. Depois, tire só os pares proibidos.',
    vez: [
      {
        p: 'A sorveteria tem 5 sabores e 4 coberturas. Só maracujá com chocolate é proibido. Quantos sorvetes de 1 sabor com 1 cobertura dá para montar?',
        onde: 'Sorvetes:',
        r: 'São 5 × 4 = 20 pares. Só um é proibido: 20 − 1 = **19 sorvetes**.',
      },
      {
        p: 'Você tem 4 blusas e 6 saias. A blusa listrada não combina com as 2 saias xadrez. Quantos pares de blusa e saia combinam?',
        onde: 'Pares:',
        r: 'São 4 × 6 = 24 pares. A blusa listrada com cada saia xadrez dá 2 pares proibidos: **24 − 2 = 22 pares**.',
      },
      {
        p: 'Uma senha tem duas letras diferentes, de A até E, e a ordem importa. Dedé contou 5 × 5 = 25 senhas. O que falta tirar? Quantas ficam? Explique.',
        fig: desenho(
          600,
          116,
          'Tabela vazia com as letras A, B, C, D e E nas linhas e nas colunas',
          tabela(
            210,
            2,
            [36, 36, 36, 36, 36, 36],
            [['', ...'ABCDE'], ...[...'ABCDE'].map((l) => [l, '', '', '', '', ''])],
            { h: 18.5, t: 16, marca: (_, c) => (c ? null : 'azulClaro') },
          ),
        ),
        linhas: 2,
        r: 'Faltam sair as senhas de letra repetida: AA, BB, CC, DD e EE. São as 5 casas da diagonal da tabela: 25 − 5 = **20 senhas**.',
      },
    ],
    jogo: ['basico', 'Pão doce não combina com limão'],
  },
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Pior caso',
    ideia:
      '**Garantir** é ter certeza, mesmo com azar. Monte o **pior caso**, em que você tira o máximo sem conseguir. Depois ponha mais um.',
    partes: [
      {
        t: 'Meias no escuro',
        antes: [
          'A lanterna apagou, e Dedé pega meias na sacola sem ver. Há muitas meias pretas e brancas, misturadas. **Quantas ele precisa tirar para ter certeza de duas da mesma cor?**',
        ],
        fig: desenho(
          640,
          216,
          'Para duas iguais, o pior caso tem uma meia preta e uma branca, e a terceira garante. Para três iguais, o pior caso tem duas de cada cor, e a quinta garante',
          ...(
            [
              ['2 iguais', ['noite', 'papel'], 3],
              ['3 iguais', ['noite', 'papel', 'noite', 'papel'], 5],
            ] as [string, Cor[], number][]
          ).flatMap(([nome, cores, n], f) => {
            const y = 30 + f * 114
            const fim = 170 + (cores.length - 1) * 48
            return [
              txt(16, y + 8, nome, { t: 20, a: 'start' }),
              ...cores.map((c, i) => meia(170 + i * 48, y, c)),
              chave(142, fim + 14, y + 34, `pior caso: ${cores.length}`, { t: 17 }),
              txt(392, y + 10, '+', { t: 26 }),
              meia(446, y, 'amarelo'),
              txt(447, y + 4, '?', { t: 18 }),
              txt(500, y + 8, `${n} garantem`, { t: 20, a: 'start', c: 'coral' }),
            ]
          }),
        ),
        depois: [
          'Com 2 meias, pode vir uma de cada cor: esse é o **pior caso**. A 3ª repete uma das cores. Então **3 meias garantem** duas iguais. Para três iguais, o pior caso tem 2 de cada cor, e a **5ª** garante.',
        ],
      },
      {
        t: 'Testar ou montar o pior caso',
        antes: [
          'O baralho tem 4 naipes. Dedé testou muitas vezes, e 6 ou 7 cartas sempre bastaram para vir três do mesmo naipe. Debinha montou o pior caso. **Quantas cartas garantem?**',
        ],
        fig: desenho(
          640,
          184,
          'Quatro montes com duas cartas de cada naipe: oito cartas, e nenhum naipe tem três. A nona carta, com uma interrogação, cai num dos montes',
          ...[0, 1, 2, 3].map(
            (n) =>
              ret(16 + n * 106, 34, 96, 72, {
                c: 'fundo',
                b: 'cinza',
                e: 1.8,
                r: 8,
                tracejado: true,
              }) +
              carta(23 + n * 106, 44, n) +
              carta(67 + n * 106, 44, n),
          ),
          txt(223, 22, '2 cartas de cada naipe', { t: 18 }),
          chave(16, 430, 114, '4 × 2 = 8 cartas, e nenhum naipe tem três', { t: 18 }),
          seta(520, 70, 446, 70, { b: 'coral' }),
          cartao(532, 40, '?', { c: 'amarelo', w: 44, h: 58, t: 28 }),
          txt(554, 24, 'a 9ª', { t: 18, c: 'coral' }),
          ...linhas(554, 124, ['completa três', 'num naipe'], { t: 17, p: 700, c: 'coral' }),
        ),
        depois: [
          'Os testes de Dedé mostram que é **possível** com 6 ou 7, e não que sempre acontece. Com 8 cartas ainda pode falhar. A 9ª força um naipe a ter três. **Nove cartas garantem.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: uma regra que bateu por acaso',
      quem: B,
      diz: 'A regra é cores mais um: 3 bolinhas garantem 3 da mesma cor!',
      fig: desenho(
        640,
        132,
        'Três bolinhas, laranja, branca e laranja: só duas iguais. O pior caso, duas laranjas e duas brancas, e a quinta bolinha com uma interrogação',
        ...[LARANJA, 'papel', LARANJA].map((c, i) => bola(48 + i * 46, 40, 18, c)),
        txt(200, 46, 'só duas iguais', { t: 18, a: 'start', c: 'coral' }),
        ...[LARANJA, 'papel', LARANJA, 'papel'].map((c, i) => bola(48 + i * 46, 100, 18, c)),
        txt(236, 108, '+', { t: 26 }),
        bola(286, 100, 18, 'amarelo'),
        txt(286, 107, '?', { t: 20 }),
        txt(324, 106, 'pior caso: 4. A 5ª garante.', { t: 18, a: 'start' }),
      ),
      p: [
        'Com 2 cores, 3 bolinhas garantem **duas** iguais, e a regra bateu. Ela não serve para três: pode vir laranja, branca, laranja. O pior caso são 2 de cada cor, 4 bolinhas. A **5ª** garante.',
        'Uma conta que deu certo num caso ainda é uma hipótese.',
      ],
    },
    lembre: 'Pior caso: em cada grupo, 1 a menos que o pedido. Depois, mais 1.',
    vez: [
      {
        p: 'O pote tem muitas balas de 5 sabores. Quantas você tira, sem olhar, para garantir duas do mesmo sabor? Desenhe o pior caso nas caixas.',
        fig: desenho(
          600,
          70,
          'Cinco caixas vazias, uma para cada sabor',
          ...[1, 2, 3, 4, 5].map(
            (s) =>
              ret(20 + (s - 1) * 114, 4, 100, 40, { c: 'papel', r: 8, ...P }) +
              txt(70 + (s - 1) * 114, 64, `sabor ${s}`, { t: 17 }),
          ),
        ),
        onde: 'Balas:',
        r: 'No pior caso, vem 1 bala de cada sabor: 5 balas, todas diferentes. A próxima repete um sabor: **6 balas**.',
      },
      {
        p: 'No mesmo pote, quantas balas garantem quatro do mesmo sabor?',
        onde: 'Balas:',
        r: 'No pior caso, vêm 3 balas de cada sabor: 5 × 3 = 15, e nenhum sabor tem 4. Mais uma garante: **16 balas**.',
      },
      {
        p: 'Numa sala há 13 pessoas. É certeza que duas fazem aniversário no mesmo mês? E que três fazem? Explique.',
        linhas: 2,
        r: '**Duas, sim**: no pior caso, há 1 pessoa em cada um dos 12 meses, e a 13ª repete um mês. **Três, não**: 13 pessoas cabem com no máximo 2 em cada mês.',
      },
    ],
    jogo: ['basico', 'Garantia de três numa caixa'],
  },
  {
    titulo: 'Contar chances sem supor igualdade indevida',
    assunto: 'Chance',
    ideia:
      'A **chance** é uma fração: em cima, os casos que servem; embaixo, todos os casos possíveis. Tirou e não devolveu? Os números mudam.',
    partes: [
      {
        t: 'A urna muda',
        antes: [
          'No saco há 5 papéis: 2 premiados e 3 em branco. Debinha tira um premiado e fica com ele. Depois é a vez de Dedé. **A chance dele é igual à que ela teve?**',
        ],
        fig: desenho(
          640,
          194,
          'Para Debinha, dois papéis premiados em cinco. Para Dedé, sem devolver, um premiado em quatro. Se ela devolver, dois em cinco de novo',
          ...(
            [
              [110, 'Debinha', 2, 5, 'antes de tirar'],
              [320, 'Dedé', 1, 4, 'se ela não devolver'],
              [530, 'Dedé', 2, 5, 'se ela devolver'],
            ] as [number, string, number, number, string][]
          ).flatMap(([x, quem, p, n, como], i) => [
            ret(x - 100, 2, 200, 190, {
              c: i === 1 ? 'amareloClaro' : 'papel',
              b: 'linha',
              e: 2,
              r: 12,
            }),
            txt(x, 28, quem, { t: 19 }),
            txt(x, 50, como, { t: 16, c: 'cinza' }),
            papeis(x, 66, p, n),
            fracao(x, 146, p, n, { t: 28 }),
          ]),
        ),
        depois: [
          'Debinha tinha 2 papéis que servem em 5: {{2|5}}. Sem o papel dela, Dedé tem 1 em 4: {{1|4}}, que é **menos**. Se ela devolvesse, a urna voltaria a ser a mesma, e a chance também.',
        ],
      },
      {
        t: 'Todos os casos ou uma fração da fração',
        antes: [
          'Num saquinho há 2 fichas douradas e 2 cinzas. Você tira duas, uma depois da outra, sem devolver. **Qual é a chance de as duas serem douradas?**',
        ],
        fig: desenho(
          640,
          208,
          'À esquerda, a tabela com doze casos, dois deles com as duas douradas. À direita, uma barra partida ao meio, e a primeira metade partida em três',
          txt(173, 16, '2ª ficha', { t: 16, c: 'cinza' }),
          ...linhas(34, 114, ['1ª', 'ficha'], { t: 16, p: 700, c: 'cinza' }),
          ...Array.from({ length: 25 }, (_, i) => {
            const [c, l] = [i % 5, Math.floor(i / 5)]
            const [x, y] = [60 + c * 42, 24 + l * 32]
            const ficha = (n: number, a: number, b: number, r: number) =>
              bola(a, b, r, n < 3 ? 'amarelo' : '#b9c2d2')
            const mesma = c === l
            const serve = c && l && c < 3 && l < 3 && !mesma
            return (
              ret(x, y, 42, 32, {
                c: !c || !l ? 'azulClaro' : mesma ? 'linha' : serve ? 'verdeClaro' : 'papel',
                b: 'cinza',
                e: 1.4,
              }) +
              (!c !== !l ? ficha(c || l, x + 21, y + 16, 11) : '') +
              (c && l && !mesma
                ? ficha(l, x + 12, y + 16, 7.5) + ficha(c, x + 30, y + 16, 7.5)
                : '')
            )
          }),
          txt(165, 204, '2 casos em 12', { t: 18 }),
          barra(
            296,
            42,
            40,
            [
              [166, '1ª dourada', 'amarelo'],
              [166, '1ª cinza', 'papel'],
            ],
            { t: 18 },
          ),
          barra(
            296,
            110,
            40,
            [
              [166 / 3, '', 'verdeClaro'],
              [166 / 3, '', 'amareloClaro'],
              [166 / 3, '', 'amareloClaro'],
              [166, '', 'papel'],
            ],
            { t: 18 },
          ),
          txt(296, 104, '2ª dourada', { t: 17, a: 'start', c: 'verde' }),
          txt(379, 32, 'metade das vezes', { t: 17, c: 'cinza' }),
          txt(462, 176, 'um terço da metade: 1 pedaço em 6', { t: 17 }),
        ),
        depois: [
          'Debinha listou tudo: 2 casos em 12. Dedé foi por etapas: a 1ª é dourada em {{1|2}} das vezes. Sobram 3 fichas, e só 1 é dourada: {{1|3}}. Um terço da metade é **{{1|6}}**, o mesmo que {{2|12}}.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: metade vezes metade',
      quem: D,
      diz: 'Metade é rara. Tirar duas raras: metade de metade, {{1|4}}!',
      fig: desenho(
        640,
        132,
        'Seis figurinhas, três raras. Depois que uma rara sai, sobram cinco, e duas são raras. Uma barra de dez pedaços, com dois pintados',
        txt(16, 36, '1ª', { t: 19, a: 'start' }),
        papeis(166, 8, 3, 6),
        txt(16, 104, '2ª', { t: 19, a: 'start' }),
        papeis(147, 76, 2, 5),
        ...linhas(296, 24, ['3 raras em 6:', 'metade'], { t: 17, a: 'start', p: 700 }),
        ...linhas(296, 92, ['2 raras em 5:', 'menos que metade'], {
          t: 16,
          a: 'start',
          p: 700,
          c: 'coral',
        }),
        txt(542, 40, 'as duas raras', { t: 17, c: 'verde' }),
        barra(
          460,
          50,
          34,
          Array.from({ length: 10 }, (_, i): [number, string, Cor] => [
            16.4,
            '',
            i < 2 ? 'verdeClaro' : i < 5 ? 'amareloClaro' : 'papel',
          ]),
        ),
        txt(542, 108, '2 em 10 = 1 em 5', { t: 17 }),
      ),
      p: [
        'A 1ª rara sai em metade das vezes. Mas depois sobram 5 figurinhas, e só 2 são raras: {{2|5}}. As duas juntas são {{2|5}} da metade: **{{1|5}}**, menos que {{1|4}}.',
        'Metade de metade só valeria se Dedé devolvesse a primeira.',
      ],
    },
    lembre: 'Tirou e não devolveu? Conte a urna de novo.',
    vez: [
      {
        p: 'Uma caixa tem 4 bolas azuis e 6 verdes. Qual é a chance de tirar uma azul? Se ela sair e não voltar, qual é a chance de a próxima ser azul?',
        onde: 'Chances:',
        r: 'Primeiro, 4 azuis em 10 bolas: **{{4|10}} = {{2|5}}**. Depois, 3 azuis em 9 bolas: **{{3|9}} = {{1|3}}**.',
      },
      {
        p: 'Há 2 fichas A e 3 fichas B. Você tira duas, sem devolver. Complete a tabela: qual é a chance de as duas serem B?',
        fig: desenho(
          600,
          116,
          'Tabela com as fichas A, A, B, B e B nas linhas e nas colunas. As casas da diagonal estão bloqueadas',
          tabela(
            210,
            2,
            [36, 36, 36, 36, 36, 36],
            [['', ...'AABBB'], ...[...'AABBB'].map((l) => [l, '', '', '', '', ''])],
            {
              h: 18.5,
              t: 16,
              marca: (l, c) => (!c ? 'azulClaro' : c === l ? 'cinza' : null),
            },
          ),
        ),
        onde: 'Chance:',
        r: 'São 5 × 5 − 5 = 20 casos. Com B nas duas retiradas, são 3 × 2 = 6. A chance é **{{6|20}} = {{3|10}}**.',
      },
      {
        p: 'Uma roleta tem 4 partes iguais: 3 azuis e 1 amarela. Dedé diz que, com 2 cores, cada cor tem chance {{1|2}}. O que está errado? Explique.',
        linhas: 2,
        r: 'Conte as **partes**, que são iguais, e não as cores. São 3 partes azuis em 4 e 1 amarela em 4: a chance do azul é **{{3|4}}**, e a do amarelo é **{{1|4}}**.',
      },
    ],
    jogo: ['intermediario', 'Duas azuis sem devolver'],
  },
]
