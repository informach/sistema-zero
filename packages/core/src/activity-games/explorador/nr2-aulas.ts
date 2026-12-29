import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { K2_AULAS } from './k2-aulas'
import { K3_AULAS } from './k3-aulas'
import { K4_AULAS } from './k4-aulas'
import { K5_AULAS } from './k5-aulas'

/**
 * Os dois momentos das aulas do Inventor que reaproveitam um brinquedo do Construtor
 * (`aula_con_*`), com o passo do Inventor (previsão e "Por quê?"): I14, I15, I19, I22–I26 e I29–I32.
 *
 * Os protótipos destas aulas (`I14-Tabela` … `I32-Retangulos`, canvas de 18/12/2026) são os do
 * Construtor com o mesmo brinquedo, as mesmas falas, dicas e o mesmo plano; mudam o tema (o do módulo
 * do Inventor), o passo do Inventor (`PREVER` e `RAZOES`) e o "No vídeo:", que cita os vídeos do Inventor
 * (`REVER_DO_INVENTOR_NR2`). Os dois momentos partem do momento do Construtor correspondente e
 * acrescentam o tema, a previsão, o porquê, o "No vídeo:" e um caso próprio do Inventor (revisão de
 * 22/12/2026): quem vem do Construtor não joga de novo o mesmo caso com os mesmos números. O caso
 * (`CasoProprio`) troca os números da config, a solução recalculada, a fala do começo e as dicas; o
 * brinquedo, a mecânica e a ideia da aula continuam os do Construtor. O Arquiteto e o Realizador, que
 * partem destes momentos, continuam com o caso de antes (`antes-do-inventor.ts`). A fala do cartão
 * certo é a da festa (`explanation`).
 */
/** O tema de cada módulo de 4 aulas do Inventor. */
const TEMA_D = '#b5470a' // aulas 13–16
const TEMA_E = '#a51957' // aulas 17–20
const TEMA_F = '#0b6e8a' // aulas 21–24
const TEMA_G = '#8a5a00' // aulas 25–28
const TEMA_H = '#3f3fb5' // aulas 29–32

/** Espaço que não quebra a linha (como no protótipo: "1 × 12"). */
const NB = '\u00a0'

/** `PREVER[r]` do protótipo: a pergunta, os botões e qual deles acontece de fato. */
export type Prever = Readonly<{ pergunta: string; opcoes: readonly string[]; certo: number }>
/** `RAZOES[r]` do protótipo: a pergunta, o cartão certo e os três cartões (texto e porquê). */
export type Razoes = Readonly<{
  pergunta: string
  certo: number
  cartoes: readonly (readonly [texto: string, porque: string])[]
}>
/**
 * O caso próprio do Inventor no momento 1: o que muda na config (os números do caso), a solução
 * recalculada (todos os campos da mecânica que dependem dos números), a fala do começo (`prompt`) e as
 * dicas, quando citam os números.
 */
export type CasoProprio = Readonly<{
  prompt?: string
  hints?: readonly string[]
  config: Readonly<Record<string, unknown>>
  solution: Readonly<Record<string, unknown>>
}>

/**
 * O "No vídeo:" destes momentos, pela aula do Inventor: cita frases ditas nos vídeos do Inventor (flat 2D,
 * revisão de 22/12/2026, `docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/`), sem a
 * resposta. O do Construtor cita os vídeos do Construtor, que o Inventor não tem. O texto é o da fonte dos
 * vídeos (`rever` de cada aula), copiado pelo `inventor_video/rever_no_core.py`; o Arquiteto e o Realizador,
 * que partem destes momentos, continuam com o texto de antes (`rever-antes-do-inventor.ts`).
 */
export const REVER_DO_INVENTOR_NR2: Readonly<Record<number, readonly [string, string]>> = {
  14: [
    'No vídeo: conte todos os pares numa tabela e depois tire o proibido.',
    'No vídeo: só um par é proibido, então só uma casa sai da tabela.',
  ],
  15: [
    'No vídeo: garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma.',
    'No vídeo: no pior caso, todos os montes ficam com uma a menos do que o pedido.',
  ],
  19: [
    'No vídeo: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou.',
    'No vídeo: comece pela pista que tem um símbolo só e confira os valores em todas as pistas.',
  ],
  22: [
    'No vídeo: quem está nos dois grupos fica no meio, dentro dos dois aros.',
    'No vídeo: a soma dos dois grupos conta o meio duas vezes, então tire o meio uma vez só.',
  ],
  23: [
    'No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez.',
    'No vídeo: some o resultado com o que foi tirado: tem de voltar ao número de cima.',
  ],
  24: [
    'No vídeo: corte cada lado em dezenas e unidades.',
    'No vídeo: os quatro pedaços cobrem o retângulo inteiro, sem sobrar nem repetir.',
  ],
  25: [
    'No vídeo: tire primeiro os grupos grandes e depois os menores.',
    'No vídeo: o resto é sempre menor que o tamanho do grupo.',
  ],
  26: [
    'No vídeo: de um canto, as diagonais cortam o polígono em triângulos, e cada triângulo soma cento e oitenta graus.',
    'No vídeo: os dois lados que encostam no canto não ganham triângulo próprio.',
  ],
  29: [
    'No vídeo: o quociente conta só os grupos cheios, e a sobra também precisa de lugar.',
    'No vídeo: encha os grupos até não caber mais nenhum cheio. Depois, olhe o que sobrou.',
  ],
  30: [
    'No vídeo: só dá para subtrair quando as duas medidas estão na mesma unidade.',
    'No vídeo: complete até o limite e confira somando.',
  ],
  31: [
    'No vídeo: o marco corta o intervalo em dois pedaços, o de antes e o de depois.',
    'No vídeo: primeiro, quanto falta para o marco. Depois, tire esse pedaço do total.',
  ],
  32: [
    'No vídeo: liste em ordem, linha por linha, até os retângulos começarem a se repetir virados.',
    'No vídeo: só a lista completa prova que não existe escolha melhor.',
  ],
}

function doConstrutor(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  if (!momento) throw new Error(`Momento do Construtor ausente: aula ${aula}, momento ${m}.`)
  return momento
}

/** As aulas com o "No vídeo:" do Inventor (`REVER_DO_INVENTOR_NR2`), pela aula do Inventor. */
function comReverDoInventor(aulas: AulasFaiscaDoGrupo): AulasFaiscaDoGrupo {
  return Object.fromEntries(
    Object.entries(aulas).map(([aula, [m1, m2]]) => {
      const rever = REVER_DO_INVENTOR_NR2[Number(aula)]
      if (!rever) throw new Error(`"No vídeo:" do Inventor ausente: aula ${aula}.`)
      return [
        aula,
        [
          { ...m1, rever: rever[0] },
          { ...m2, rever: rever[1] },
        ] as const,
      ]
    }),
  )
}

/** O momento do Construtor com o caso próprio do Inventor (se houver): a config, a solução, a fala e as dicas. */
function comCaso(base: AulaFaiscaMomento, caso?: CasoProprio): AulaFaiscaMomento {
  if (!caso) return base
  return {
    ...base,
    ...(caso.prompt ? { prompt: caso.prompt } : {}),
    ...(caso.hints ? { hints: caso.hints } : {}),
    config: { ...base.config, ...caso.config } as FaiscaGameConfig,
    solution: { ...base.solution, ...caso.solution } as FaiscaGameSolution,
  }
}

/**
 * O momento do Construtor com o tema do Inventor, a previsão e o porquê; com `caso`, o caso próprio do
 * Inventor no lugar dos números do Construtor.
 */
export function comPassoDoInventor(
  momento: AulaFaiscaMomento,
  tema: string,
  [prever, razoes, caso]: readonly [Prever, Razoes, CasoProprio?],
): AulaFaiscaMomento {
  const base = comCaso(momento, caso)
  const solucao = base.solution as FaiscaGameSolution & Readonly<{ explanation: string }>
  return {
    ...base,
    config: {
      ...base.config,
      tema,
      previsao: { pergunta: prever.pergunta, opcoes: prever.opcoes },
      porque: { pergunta: razoes.pergunta, itens: razoes.cartoes.map(([texto]) => texto) },
    } as FaiscaGameConfig,
    solution: {
      ...solucao,
      previsao: prever.certo,
      porque: {
        certo: razoes.certo,
        falas: razoes.cartoes.map(([, porque], i) =>
          i === razoes.certo ? solucao.explanation : porque,
        ),
      },
    } as FaiscaGameSolution,
  }
}

/** Os dois momentos, cada um com o caso próprio do Inventor no lugar dos números do Construtor. */
const par = (
  grupo: AulasFaiscaDoGrupo,
  aula: number,
  tema: string,
  m1: readonly [Prever, Razoes, CasoProprio],
  m2: readonly [Prever, Razoes, CasoProprio],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  comPassoDoInventor(doConstrutor(grupo, aula, 1), tema, m1),
  comPassoDoInventor(doConstrutor(grupo, aula, 2), tema, m2),
]

export const NR2_AULAS: AulasFaiscaDoGrupo = comReverDoInventor({
  // I14 · A tabela dos pares (base C09). Caso do Inventor: 5 × 4 − 1 = 19; momento 2: 3 × 5 − 1 = 14.
  14: par(
    K2_AULAS,
    9,
    TEMA_D,
    [
      {
        pergunta: 'Com 5 símbolos, 4 molduras e um par proibido, há mais de 9 pares possíveis?',
        opcoes: ['Mais de 9', 'Até 9'],
        certo: 0,
      },
      {
        pergunta: 'Por que 5 × 4 − 1?',
        certo: 0,
        cartoes: [
          ['Cada símbolo vai com 4 molduras; depois sai o par proibido.', ''],
          ['Porque 5 + 4 = 9 pares.', 'Somar conta as peças, não os pares.'],
          ['Tira 1 de cada símbolo.', 'Só um par é proibido, não um por símbolo.'],
        ],
      },
      {
        config: {
          simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
          molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
          proibido: [4, 1],
        },
        solution: {
          lacunas: [
            {
              certo: 20,
              erros: [
                {
                  valor: 9,
                  fala: '5 mais 4 conta as peças, não os pares. Cada linha tem 4 casas.',
                },
                {
                  valor: 19,
                  fala: '19 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
                },
              ],
              outro: 'Conte as casas: 5 linhas de 4.',
            },
            {
              certo: 19,
              erros: [
                { valor: 20, fala: '20 conta o proibido também. Tire ele.' },
                { valor: 15, fala: 'Só um par é proibido. Tire só ele.' },
              ],
              outro: 'Confira: 20 menos o par proibido.',
            },
          ],
          proximos: ['Isso, 20 pares ao todo. Agora tire o proibido: 20 − 1.'],
          explanation: 'Isso! 20 pares ao todo, menos 1 proibido: 19.',
        },
      },
    ],
    [
      {
        pergunta: '3 símbolos, 5 molduras, 1 proibido. Passa de 12?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      {
        pergunta: 'Por que 14?',
        certo: 2,
        cartoes: [
          ['Porque 3 × 5 − 3.', 'Só um par é proibido: tira 1.'],
          [
            'Porque 8 peças dão 14 pares.',
            '8 é o total de peças. Pares são símbolo com moldura: 3 × 5.',
          ],
          ['3 × 5 = 15 pares, e só um é proibido.', ''],
        ],
      },
      {
        prompt: 'Agora 3 símbolos e 5 molduras. Um par é proibido. Faça a tabela.',
        config: {
          simbolos: ['estrela', 'lua', 'coracao'],
          molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono'],
          proibido: [0, 3],
        },
        solution: {
          lacunas: [
            {
              certo: 14,
              erros: [
                { valor: 15, fala: '15 é a tabela toda. Um par é proibido.' },
                { valor: 8, fala: '3 mais 5 conta as peças, não os pares.' },
              ],
              outro: 'Conte os pares de cada linha e some.',
            },
          ],
          explanation: 'Isso! 15 pares na tabela, menos o proibido: 14.',
        },
      },
    ],
  ),
  // I15 · O pior caso (base C15). Caso do Inventor: 5 caixas, 3 numa → 11; momento 2: 5 caixas, 4 numa → 16.
  15: par(
    K3_AULAS,
    15,
    TEMA_D,
    [
      {
        pergunta: 'Para garantir 3 numa caixa, com 5 caixas, bastam 3 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 11?',
        certo: 1,
        cartoes: [
          ['Com sorte, 3 peças bastam.', 'Garantir é no pior caso, não com sorte.'],
          ['No pior caso ficam 2 em cada caixa; a 11ª peça faz 3.', ''],
          ['Porque 4 × 3 − 1.', 'Conta que bate por acaso. O pior caso é 5 × 2, mais 1.'],
        ],
      },
      {
        prompt: 'Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada.',
        hints: [
          'Espalhe: ponha nas caixas por igual, sem deixar 3 numa.',
          'Toque numa caixa para pôr a próxima peça.',
        ],
        config: {
          caixas: 5,
          limite: 2,
          pecas: 12,
          lacunas: [2, 2],
          plano: ['Pior caso: 2 em cada', 'Mais uma', 'Contar'],
        },
        solution: {
          espalhar: 'Com 3 numa caixa ficou fácil. Espalhe.',
          registro: [
            { certo: 10, outro: 'Conte as peças nas cinco caixas: 2 em cada.' },
            {
              certo: 11,
              erros: [{ valor: 10, fala: 'Com 10 dá para não ter 3. Conte a peça a mais.' }],
              outro: 'Some a peça que fez 3: 10 mais 1.',
            },
          ],
          falas: [
            'Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada.',
            '2 em cada: é o pior caso. Complete o registro: 5 × 2 é quanto?',
            '10 peças e ainda nenhuma caixa com 3. Ponha mais uma.',
            'Mais uma fez 3 numa caixa! Complete: 10 + 1 é quanto?',
          ],
          explanation: 'Isso! No pior caso, 2 em cada: 10. Mais uma garante 3: 11.',
        },
      },
    ],
    [
      {
        pergunta: 'Com 5 caixas e a meta de 4 numa, bastam 12 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 16, e não 15?',
        certo: 0,
        cartoes: [
          ['Com 15 dá para ter 3 em cada caixa; a 16ª força uma caixa com 4.', ''],
          ['Porque 16 é par.', 'Par não importa. Importa o pior caso: 3 em cada uma.'],
          ['Porque 4 × 4 = 16.', 'Conta que bate por acaso. O pior caso é 5 × 3, mais 1.'],
        ],
      },
      {
        prompt:
          'Agora 5 caixas e a meta é 4 numa. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
        config: { caixas: 5, limite: 3, pecas: 16 },
        solution: {
          registro: [
            {
              certo: 16,
              erros: [
                { valor: 15, fala: 'Com 15 todas ficam com 3.' },
                { valor: 20, fala: '20 é 4 em todas. Basta uma caixa com 4.' },
                { valor: 4, fala: '4 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
              ],
              outro: 'Conte as peças postas: o pior caso e mais uma.',
            },
          ],
          falas: [
            'Agora 5 caixas e a meta é 4 numa. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
            'Todas com 3: é o pior caso. E a próxima peça?',
            'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
          ],
          explanation: 'Isso! Com 15, todas podem ficar com 3. Com 16, alguma fica com 4.',
        },
      },
    ],
  ),
  // I19 · O código dos símbolos (base C17). Caso do Inventor: duas peças + 9 = 17 → 4; momento 2: estrela 11, lua 4, pista 3 → 19.
  19: par(
    K4_AULAS,
    17,
    TEMA_E,
    [
      {
        pergunta: 'Duas peças e mais 9 somam 17. Cada peça vale mais que 9?',
        opcoes: ['Mais que 9', 'Menos que 9'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar o 9 primeiro?',
        certo: 1,
        cartoes: [
          ['Porque 17 ÷ 2 dá cada peça.', '17 ÷ 2 reparte também o 9. Tire o 9: 8 ÷ 2.'],
          ['Sem as unidades soltas, sobram só as duas peças iguais para repartir.', ''],
          ['Porque 9 é o valor da peça.', '9 são as unidades soltas, não a peça.'],
        ],
      },
      {
        prompt: 'As duas peças são iguais. Tire 9 cubinhos dos dois lados, um de cada vez.',
        config: { soltas: 9, total: 17, plano: ['Tirar o 9', 'Repartir', 'Conferir'] },
        solution: {
          registro: [
            {
              certo: 8,
              erros: [
                {
                  valor: 26,
                  fala: '26 é 17 mais 9. Tirar é menos: conte o que ficou do lado do 17.',
                },
                {
                  valor: 17,
                  fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.',
                },
                {
                  valor: 9,
                  fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.',
                },
              ],
              outro: 'Confira: conte os cubinhos que ficaram do lado do 17.',
            },
            {
              certo: 4,
              erros: [
                { valor: 8, fala: '8 é para as duas peças. Reparta o 8 nas duas.' },
                { valor: 16, fala: '16 é 8 vezes 2. Repartir é dividir: 8 em 2 partes iguais.' },
                { valor: 3, fala: 'Duas peças de 3 dão 6, não 8.' },
                { valor: 5, fala: 'Duas peças de 5 dão 10, não 8.' },
              ],
              outro: 'Confira: duas peças iguais que juntas dão 8.',
            },
            {
              certo: 17,
              erros: [
                { valor: 8, fala: '8 são só as duas peças. Some também o 9.' },
                { valor: 13, fala: 'São duas peças de 4, e mais 9.' },
              ],
              outro: 'Confira: 4 mais 4 mais 9.',
            },
          ],
          explanation: 'Isso! Cada peça vale 4: 4 + 4 + 9 = 17.',
        },
      },
    ],
    [
      {
        pergunta: 'Estrela + estrela = 22 e estrela + lua = 15. A lua vale menos que a estrela?',
        opcoes: ['Menos', 'Mais'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que estrela 11 e lua 4 estão certos?',
        certo: 0,
        cartoes: [
          ['Os valores conferem em todas as pistas, até na terceira.', ''],
          ['11 + 4 = 15 numa pista basta.', 'Uma pista só não basta: confira todas.'],
          ['A estrela é maior no desenho.', 'Tamanho do desenho não é valor.'],
        ],
      },
      {
        hints: ['Na pista 1 só há estrelas: duas iguais que dão 22.'],
        config: { pistas: [22, 15] },
        solution: {
          registro: [
            { certo: 11 },
            { certo: 4 },
            {
              certo: 19,
              erros: [{ valor: 15, fala: 'São três símbolos: duas luas e uma estrela.' }],
              outro: 'Use os mesmos valores das outras pistas.',
            },
          ],
          explanation: 'Estrela 11 e lua 4 em todas as pistas. A pista 3 dá 19.',
        },
      },
    ],
  ),
  // I22 · Os dois aros (base C16). Caso do Inventor: 26, 18, 6 → 38; momento 2: 21, 16, 9 → 28.
  22: par(
    K4_AULAS,
    16,
    TEMA_F,
    [
      {
        pergunta: '26 usam A, 18 usam B e 6 usam ambos. Há 44 pessoas diferentes?',
        opcoes: ['Dá 44', 'Dá menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar 6?',
        certo: 1,
        cartoes: [
          ['Porque 6 não usam nenhum.', 'Os 6 usam os dois: estão no meio dos aros.'],
          ['Os 6 que usam os dois foram contados em A e em B.', ''],
          ['Porque sempre se tira 6.', 'Tira-se o meio, que muda de caso para caso.'],
        ],
      },
      {
        prompt: '26 usam A, 18 usam B e 6 usam os dois. Onde ficam os 6? Toque na região.',
        config: { a: 26, b: 18, ab: 6, lacunas: [2, 2, 2] },
        solution: {
          registro: [
            {
              certo: 20,
              erros: [{ valor: 26, fala: '26 conta também os 6 do meio. Só A é sem eles.' }],
              outro: 'Confira: 26 usam A; tire os 6 que estão no meio.',
            },
            {
              certo: 12,
              erros: [{ valor: 18, fala: '18 conta também os 6 do meio. Só B é sem eles.' }],
              outro: 'Confira: 18 usam B; tire os 6 que estão no meio.',
            },
            {
              certo: 38,
              erros: [
                { valor: 44, fala: 'Os 6 do meio foram contados duas vezes.' },
                { valor: 32, fala: 'Faltou o meio: os 6 que usam os dois.' },
              ],
              outro: 'Some as três regiões: 20, 6 e 12.',
            },
          ],
          explanation: 'Isso! 20 + 6 + 12 = 38. Os 6 do meio contam uma vez só.',
        },
      },
    ],
    [
      {
        pergunta: 'Agora 21, 16 e 9 nos dois. O total passa de 37?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      {
        pergunta: 'Por que 28?',
        certo: 0,
        cartoes: [
          ['21 + 16 conta os 9 do meio duas vezes: 37 − 9 = 28.', ''],
          ['21 + 16 − 9 − 9.', 'Tirou o meio duas vezes: ele conta uma vez.'],
          ['16 + 9 + 9.', 'Faltou quem usa só A: 21 − 9 = 12.'],
        ],
      },
      {
        prompt: 'Agora: 21 usam A, 16 usam B e 9 usam os dois. Quantos usam pelo menos um?',
        hints: ['Ponha o 9 no meio. Depois pense em só A e só B.'],
        config: { a: 21, b: 16, ab: 9 },
        solution: {
          registro: [
            {
              certo: 28,
              erros: [
                { valor: 37, fala: 'Os 9 do meio foram contados duas vezes.' },
                { valor: 19, fala: 'Tirou o meio duas vezes.' },
              ],
              outro: 'Conte cada região uma vez: só A, o meio e só B.',
            },
          ],
          explanation: 'Isso! 12 + 9 + 7 = 28. O meio conta uma vez só.',
        },
      },
    ],
  ),
  // I23 · O quadro das trocas (base C19). Caso do Inventor: 5007 − 1382 = 3625; momento 2: 7003 − 2468 = 4535.
  23: par(
    K4_AULAS,
    19,
    TEMA_F,
    [
      {
        pergunta: '5007 − 1382 dá mais ou menos que 4000?',
        opcoes: ['Mais', 'Menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que trocar um milhar?',
        certo: 0,
        cartoes: [
          ['Nas centenas e dezenas havia 0: sem trocar, não dá para tirar.', ''],
          ['Porque 0 − 8 = 8.', 'De 0 não se tiram 8. A troca traz 10 da ordem de cima.'],
          [
            'Em cada ordem, tira o menor do maior.',
            'Isso daria 4385. Tira-se o de baixo do de cima, trocando quando falta.',
          ],
        ],
      },
      {
        prompt: 'Comece pelas unidades: 7 − 2. Escreva o resultado embaixo da conta.',
        config: { a: 5007, b: 1382 },
        solution: {
          registro: [
            { certo: 5 },
            { certo: 2 },
            { certo: 6 },
            { certo: 3 },
            {
              certo: 5007,
              erros: [{ valor: 2243, fala: 'Para conferir, some: 3625 mais 1382.' }],
              outro:
                'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
            },
          ],
          explanation: 'Isso! 5007 − 1382 = 3625, e 3625 + 1382 volta a 5007.',
        },
      },
    ],
    [
      {
        pergunta: '7003 − 2468 vai precisar de troca?',
        opcoes: ['Vai', 'Não vai'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que 4535 está certo?',
        certo: 1,
        cartoes: [
          ['Parece perto de 4500.', 'Parecer não confere. A soma inversa confere.'],
          ['4535 + 2468 reconstrói 7003.', ''],
          ['Nos milhares, 7 − 2 = 5.', 'Depois da troca, nos milhares ficou 6 − 2 = 4.'],
        ],
      },
      {
        prompt: 'Agora 7003 − 2468, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
        hints: ['Nas unidades, 3 − 8 não dá. Dezenas e centenas estão vazias: comece pelo milhar.'],
        config: { a: 7003, b: 2468 },
        solution: {
          registro: [
            {
              certo: 4535,
              erros: [
                {
                  valor: 5465,
                  fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
                },
                { valor: 4545, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
                { valor: 4635, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              ],
              outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
            },
            {
              certo: 7003,
              erros: [{ valor: 2067, fala: 'Para conferir, some: 4535 mais 2468.' }],
              outro:
                'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
            },
          ],
          explanation: 'Isso! 7003 − 2468 = 4535, e 4535 + 2468 volta a 7003.',
        },
      },
    ],
  ),
  // I24 · O retângulo dos produtos (base C20). Caso do Inventor: 43 × 16 = 688; momento 2: 27 × 13 = 351.
  24: par(
    K4_AULAS,
    20,
    TEMA_F,
    [
      { pergunta: '43 × 16 passa de 600?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que somar 4 áreas?',
        certo: 2,
        cartoes: [
          ['40 × 10 + 3 × 6 basta.', 'Faltam dois retângulos: 3 × 10 e 40 × 6.'],
          ['43 + 16 = 59, vezes 10.', 'Somar os lados não dá a área.'],
          ['Cortar os lados divide o retângulo em 4 partes que formam o todo.', ''],
        ],
      },
      {
        prompt: 'O retângulo mede 43 por 16. Corte cada lado em dezenas e unidades.',
        config: {
          largura: 43,
          altura: 16,
          cortesLargura: [
            [21, 22],
            [40, 3],
            [42, 1],
          ],
          cortesAltura: [
            [8, 8],
            [15, 1],
            [10, 6],
          ],
        },
        solution: {
          registro: [
            { certo: 400 },
            { certo: 30 },
            { certo: 240 },
            { certo: 18 },
            {
              certo: 688,
              erros: [
                { valor: 418, fala: 'Faltaram dois retângulos.' },
                { valor: 288, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 658, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 448, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 670, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              ],
              outro: 'Some as quatro áreas, uma por uma.',
            },
          ],
          explanation: 'Isso! 400 + 240 + 30 + 18 = 688. Então 43 × 16 = 688.',
        },
      },
    ],
    [
      { pergunta: '27 × 13 passa de 300?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que 351?',
        certo: 0,
        cartoes: [
          ['200 + 70 + 60 + 21: as 4 partes do retângulo.', ''],
          ['20 × 10 + 7 × 3 = 221.', 'Faltaram 20 × 3 e 7 × 10.'],
          ['27 × 10 + 3.', 'O 3 multiplica o 27 todo: 27 × 3 = 81.'],
        ],
      },
      {
        prompt: 'Agora 27 por 13, sem nenhuma área pronta. Corte os lados.',
        config: {
          largura: 27,
          altura: 13,
          cortesLargura: [
            [14, 13],
            [20, 7],
            [17, 10],
          ],
          cortesAltura: [
            [10, 3],
            [7, 6],
            [12, 1],
          ],
        },
        solution: {
          registro: [
            { certo: 200 },
            { certo: 70 },
            { certo: 60 },
            { certo: 21 },
            {
              certo: 351,
              erros: [
                { valor: 221, fala: 'Faltaram dois retângulos: 20 × 3 e 7 × 10.' },
                { valor: 151, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 281, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 291, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 330, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              ],
              outro: 'Some as quatro áreas, uma por uma.',
            },
          ],
          explanation: 'Isso! 200 + 70 + 60 + 21 = 351. Então 27 × 13 = 351.',
        },
      },
    ],
  ),
  // I25 · Dividir em etapas (base C21). Caso do Inventor: 1647 ÷ 8 = 205, resto 7; momento 2: 860 ÷ 7, resto 6.
  25: par(
    K5_AULAS,
    21,
    TEMA_G,
    [
      {
        pergunta: '1647 ÷ 8: dá mais de 200 grupos?',
        opcoes: ['Mais de 200', 'Menos de 200'],
        certo: 0,
      },
      {
        pergunta: 'Por que o resto é 7?',
        certo: 0,
        cartoes: [
          ['Depois de 205 grupos sobram 7, e 7 é menos que 8.', ''],
          ['Porque 1647 termina em 7.', '1657 também termina em 7 e sobra 1.'],
          ['Porque são 205 grupos.', '205 são os grupos. O resto é o que não forma grupo.'],
        ],
      },
      {
        prompt: 'Qual é o resto de 1647 dividido por 8? Tire grupos de 8 do estoque.',
        config: { dividendo: 1647, divisor: 8 },
        solution: {
          registro: [
            {
              certo: 205,
              erros: [
                {
                  valor: 1640,
                  fala: '1640 é o que os grupos usaram. Aqui vai quantos grupos.',
                },
                {
                  valor: 25,
                  fala: 'Os 2 toques de 100 grupos valem 200. Veja o contador de grupos.',
                },
                { valor: 8, fala: '8 é o tamanho do grupo. Aqui vai quantos grupos.' },
                { valor: 7, fala: '7 é o que sobrou. Aqui vai quantos grupos.' },
              ],
              outro: 'Confira: some os grupos de cada etapa.',
            },
            { certo: 7, outro: 'Confira: o resto é o que fica no estoque no fim.' },
          ],
          explanation: 'Isso! 1647 = 8 × 205 + 7. Sobram 7: o resto é 7.',
        },
      },
    ],
    [
      { pergunta: '860 ÷ 7: o resto pode ser 7?', opcoes: ['Pode', 'Não pode'], certo: 1 },
      {
        pergunta: 'Por que o resto é 6?',
        certo: 1,
        cartoes: [
          ['O resto é o último algarismo.', 'O último é 0, e o resto é 6.'],
          ['860 = 7 × 122 + 6, e 6 é menor que 7.', ''],
          ['Porque 8 + 6 + 0 = 14.', 'Somar os algarismos não dá o resto por 7. Os grupos dão.'],
        ],
      },
      {
        prompt: 'Agora 860 dividido por 7. Tire os grupos e digite só o resto.',
        hints: ['Tire 100 grupos de 7, depois grupos de 10, depois de 1. O que sobra?'],
        config: { dividendo: 860, divisor: 7 },
        solution: {
          registro: [
            {
              certo: 6,
              erros: [{ valor: 122, fala: '122 são os grupos. A pergunta é o resto.' }],
              outro: 'Confira: o resto é o que fica no estoque no fim.',
            },
          ],
          explanation: 'Isso! 860 = 7 × 122 + 6. O resto é 6.',
        },
      },
    ],
  ),
  // I26 · Triângulos no polígono (base C25). Caso do Inventor: 8 lados → 1080; momento 2: 12 lados → 1800.
  26: par(
    K5_AULAS,
    25,
    TEMA_G,
    [
      {
        pergunta: 'De um canto do polígono de 8 lados saem quantos triângulos?',
        opcoes: ['8', '6', '5'],
        certo: 1,
      },
      {
        pergunta: 'Por que 6 triângulos?',
        certo: 0,
        cartoes: [
          ['De um canto, 5 diagonais separam a figura em 5 + 1 triângulos.', ''],
          [
            'Cada lado faz um triângulo.',
            'Cada diagonal cria mais uma região. Comece com uma e conte os cinco cortes.',
          ],
          [
            'Porque cada uma das 5 diagonais forma um único triângulo.',
            'Antes do primeiro corte já há uma região. Cada corte acrescenta mais uma.',
          ],
        ],
      },
      {
        prompt:
          'Qual é a soma dos ângulos de um polígono de 8 lados? Do canto amarelo, trace as diagonais.',
        config: { lados: 8 },
        solution: {
          registro: [
            {
              certo: 6,
              erros: [{ valor: 5, fala: '5 são as diagonais. Conte os triângulos pintados.' }],
              outro: 'Conte os triângulos pintados.',
            },
            {
              certo: 1080,
              erros: [{ valor: 1440, fala: '1440 usa os 8 lados. Use os 6 triângulos: 6 × 180.' }],
              outro: 'Confira a conta: 6 × 100 + 6 × 80.',
            },
          ],
          explanation: 'Isso! 6 triângulos de 180°: 6 × 180 = 1080°.',
        },
      },
    ],
    [
      {
        pergunta: 'Com 12 lados, a soma fica menor, igual ou maior que 1080?',
        opcoes: ['Menor', 'Igual', 'Maior'],
        certo: 2,
      },
      {
        pergunta: 'Por que 1800?',
        certo: 2,
        cartoes: [
          ['Cada ângulo vale 180°.', '180° é a soma de um triângulo, não um ângulo do polígono.'],
          ['4 lados a mais: 1080 + 4.', 'Cada lado a mais põe um triângulo: 180°, não 1.'],
          ['12 lados dão 10 triângulos: 10 × 180 = 1800.', ''],
        ],
      },
      {
        prompt:
          'Agora um polígono de 12 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
        config: { lados: 12 },
        solution: {
          registro: [
            {
              certo: 1800,
              erros: [
                {
                  valor: 2160,
                  fala: '12 × 180 conta um por lado. De um canto saem 10 triângulos.',
                },
                { valor: 1440, fala: '1440 é para 10 lados.' },
                { valor: 1620, fala: '9 são as diagonais. Conte os triângulos pintados.' },
              ],
              outro: 'Conte os triângulos pintados. Cada um tem 180°.',
            },
          ],
          explanation: 'Isso! 10 triângulos de 180°: 1800°.',
        },
      },
    ],
  ),
  // I29 · Guardar em caixas (base C18). Caso do Inventor: 26 em caixas de 5 → 6; momento 2: 38 em caixas de 6 → 7.
  29: par(
    K4_AULAS,
    18,
    TEMA_H,
    [
      {
        pergunta: '26 peças em caixas de 5: bastam 5 caixas?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 6 caixas?',
        certo: 1,
        cartoes: [
          ['26 ÷ 5 dá 5, então 5 caixas.', '5 caixas deixam 1 peça fora.'],
          ['5 caixas guardam 25; a peça que sobra também precisa de caixa.', ''],
          ['Porque 26 termina em 6.', 'O 6 do 26 não conta caixas. Veja a peça que sobrou.'],
        ],
      },
      {
        prompt: 'Guarde as 26 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
        config: { pecas: 26, cabe: 5, caixas: 8 },
        solution: {
          registro: [
            {
              certo: 1,
              erros: [
                { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
                { valor: 25, fala: '25 já estão nas caixas. Quantas ficaram fora?' },
                { valor: 5, fala: '5 são as caixas cheias. Quantas peças ficaram fora?' },
              ],
              outro: 'Conte as peças que ficaram no montinho.',
            },
            {
              certo: 6,
              erros: [
                { valor: 5, fala: 'A peça que sobrou também precisa de caixa.' },
                { valor: 8, fala: 'A 7ª e a 8ª ficaram vazias.' },
                { valor: 26, fala: '26 são as peças, não as caixas.' },
              ],
              outro: 'Conte as caixas que têm peças.',
            },
          ],
          explanation: 'Isso! 5 caixas guardam 25. A peça que sobrou precisa da caixa 6.',
        },
      },
    ],
    [
      {
        pergunta: '38 em caixas de 6: vai sobrar peça depois das caixas cheias?',
        opcoes: ['Sobra', 'Fica certinho'],
        certo: 0,
      },
      {
        pergunta: 'Por que 7, e não 6?',
        certo: 0,
        cartoes: [
          ['6 caixas guardam 36; as 2 peças que sobram pedem a 7ª.', ''],
          ['Porque sobram 2 caixas.', '2 são as peças que sobram, não as caixas.'],
          ['Porque 38 termina em 8.', 'O 8 do 38 não conta caixas: veja as peças fora.'],
        ],
      },
      {
        prompt: 'Agora são 38 peças e cabem 6 em cada caixa. Guarde todas.',
        config: { pecas: 38, cabe: 6, caixas: 9 },
        solution: {
          registro: [
            {
              certo: 7,
              erros: [
                { valor: 6, fala: 'Sobraram 2 peças fora. Elas também precisam de caixa.' },
                { valor: 2, fala: '2 são as peças que sobram, não as caixas.' },
                { valor: 9, fala: 'A 8ª e a 9ª ficariam vazias.' },
                { valor: 38, fala: '38 são as peças, não as caixas.' },
              ],
              outro: 'Conte as caixas cheias. E as peças que sobram?',
            },
          ],
          explanation: 'Isso! 6 caixas guardam 36. As 2 que sobram precisam da caixa 7.',
        },
      },
    ],
  ),
  // I30 · A unidade importa (base C22). Caso do Inventor: 8 kg, 7350 g → 650 g; momento 2: 9 kg, 8375 g → 625 g.
  30: par(
    K5_AULAS,
    22,
    TEMA_H,
    [
      {
        pergunta: 'A caixa aguenta 8 kg e já tem 7350 g. Ainda cabe mais de meio quilo?',
        opcoes: ['Mais de meio quilo', 'Menos de meio quilo'],
        certo: 0,
      },
      {
        pergunta: 'Por que passar 8 kg para gramas?',
        certo: 0,
        cartoes: [
          ['Só dá para subtrair na mesma unidade: 8 kg = 8000 g.', ''],
          ['Porque 7350 − 8 = 7342.', 'O 8 está em quilos: essa conta mistura unidades.'],
          ['Porque 1 kg = 100 g.', '1 kg são 1000 g.'],
        ],
      },
      {
        prompt:
          'A caixa aguenta 8 kg e já tem 7350 g. Primeiro, tudo em gramas: 8 kg são quantos gramas?',
        config: { kg: 8, ja: 7350, escala: 7000 },
        solution: {
          registro: [
            {
              certo: 8000,
              erros: [
                { valor: 80, fala: '1 kg são 1000 g. 80 g não chega nem a 1 kg.' },
                { valor: 800, fala: '1 kg são 1000 g. 800 g não chega nem a 1 kg.' },
                { valor: 8, fala: '8 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
              ],
              outro: 'Lembre: 1 kg são 1000 g.',
            },
            {
              certo: 650,
              erros: [
                { valor: 7992, fala: '8 está em quilos e 7350 em gramas.' },
                { valor: 7342, fala: '8 está em quilos e 7350 em gramas.' },
              ],
              outro: 'Some os pesos que você pôs na caixa.',
            },
          ],
          explanation: 'Isso! 8000 − 7350 = 650. A caixa ainda recebe 650 g.',
        },
      },
    ],
    [
      {
        pergunta: 'Agora aguenta 9 kg e já tem 8375 g. Cabe mais de 1 kg?',
        opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
        certo: 1,
      },
      {
        pergunta: 'Por que 625?',
        certo: 1,
        cartoes: [
          ['Porque 8375 − 9 = 8366.', 'Unidades diferentes: passe 9 kg para gramas.'],
          ['9 kg = 9000 g; 9000 − 8375 = 625.', ''],
          ['Porque 9000 − 8375 = 725.', 'Confira: 8375 + 725 passa de 9000.'],
        ],
      },
      {
        prompt: 'Agora aguenta 9 kg e já tem 8375 g. Quantos gramas ainda cabem?',
        config: { kg: 9, ja: 8375, escala: 8000 },
        solution: {
          registro: [
            {
              certo: 9000,
              erros: [
                { valor: 90, fala: '1 kg são 1000 g. 90 g não chega nem a 1 kg.' },
                { valor: 900, fala: '1 kg são 1000 g. 900 g não chega nem a 1 kg.' },
                { valor: 9, fala: '9 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
              ],
              outro: 'Lembre: 1 kg são 1000 g.',
            },
            {
              certo: 625,
              erros: [
                { valor: 8991, fala: '9 está em quilos e 8375 em gramas.' },
                { valor: 8366, fala: '9 está em quilos e 8375 em gramas.' },
              ],
              outro: 'Some os pesos que você pôs na caixa.',
            },
          ],
          explanation: 'Isso! 9 kg são 9000 g. Cabem mais 625 g.',
        },
      },
    ],
  ),
  // I31 · A linha do tempo (base C23). Caso do Inventor: 8h30 + 150 min → 120 depois das 9h; momento 2: 14h45 + 120 → 105.
  31: par(
    K5_AULAS,
    23,
    TEMA_H,
    [
      {
        pergunta: 'O ensaio passa das 9h por mais ou menos de 1 hora?',
        opcoes: ['Mais de 1 hora', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que passam 120 minutos das 9h?',
        certo: 0,
        cartoes: [
          ['Dos 150 minutos, 30 ficam antes das 9h: 150 − 30.', ''],
          [
            'Porque o ensaio começa às 9h e dura 2 horas.',
            'O ensaio começa às 8h30. Que parte dos 150 minutos já passou às 9h?',
          ],
          ['Porque 150 − 60 = 90.', 'Antes das 9h faltam 30, não 60.'],
        ],
      },
      {
        prompt:
          'O ensaio começa às 8h30 e dura 150 minutos. Em quantos minutos passa das 9h? Ande até as 9h.',
        hints: ['Ande até a linha das 9h.', 'Quanto andou até ela?'],
        config: {
          inicio: 510,
          passo: 30,
          blocos: 5,
          marco: 540,
          nome: 'ensaio',
          lacunas: [
            { caixas: 2, max: 2 },
            { caixas: 3, max: 3 },
          ],
          plano: ['Até as 9h', 'O que passa das 9h'],
        },
        solution: {
          registro: [
            {
              certo: 30,
              erros: [{ valor: 60, fala: '60 é uma hora inteira. Conte de 8h30 até 9h.' }],
              outro: 'Conte os minutos do pedaço amarelo, até a linha das 9h.',
            },
            {
              certo: 120,
              erros: [
                { valor: 150, fala: '150 é o ensaio todo.' },
                { valor: 30, fala: '30 é antes das 9h.' },
              ],
              outro: 'Conte só os pedaços depois da linha das 9h.',
            },
          ],
          explanation: 'Isso! 30 minutos até as 9h. Depois das 9h: 150 − 30 = 120 minutos.',
        },
      },
    ],
    [
      {
        pergunta: 'O filme passa das 15h por mais de 1 hora?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 105?',
        certo: 1,
        cartoes: [
          [
            'Porque 120 − 45 = 75.',
            '45 são os minutos do relógio às 14h45. Antes das 15h faltam 15.',
          ],
          ['15 minutos ficam antes das 15h: 120 − 15.', ''],
          ['Porque o filme dura 120.', '120 é o filme todo; a pergunta é o que passa das 15h.'],
        ],
      },
      {
        prompt: 'O filme começa às 14h45 e dura 120 minutos. Em quantos minutos passa das 15h?',
        config: {
          inicio: 885,
          passo: 15,
          blocos: 8,
          marco: 900,
          lacunas: [{ caixas: 3, max: 3 }],
        },
        solution: {
          registro: [
            {
              certo: 105,
              erros: [
                { valor: 120, fala: '120 é o filme todo.' },
                { valor: 15, fala: '15 é antes das 15h.' },
              ],
              outro: 'Conte só os pedaços depois da linha das 15h.',
            },
          ],
          explanation: 'Isso! 15 minutos até as 15h. Depois: 120 − 15 = 105 minutos.',
        },
      },
    ],
  ),
  // I32 · O menor contorno (base C24). Caso do Inventor: 16 quadradinhos → 16; momento 2: 20 quadradinhos → 18.
  32: par(
    K5_AULAS,
    24,
    TEMA_H,
    [
      {
        pergunta: `O retângulo mais comprido, 1${NB}×${NB}16, tem o menor contorno?`,
        opcoes: ['Tem', 'Não tem'],
        certo: 1,
      },
      {
        pergunta: 'Como saber que 16 é o menor?',
        certo: 1,
        cartoes: [
          [
            `Porque 4${NB}×${NB}4 é um quadrado.`,
            'Ser quadrado ajuda a prever, mas a lista completa prova.',
          ],
          ['A lista tem todos os retângulos de 16, e 16 é o menor contorno dela.', ''],
          ['Testei dois e o 16 ganhou.', 'Dois testes não bastam: confira todos os retângulos.'],
        ],
      },
      {
        prompt:
          'Com 16 quadradinhos, que retângulos dá para fazer? 1 × 16 já está na lista. Mude as linhas e guarde.',
        config: { quadradinhos: 16, linhasMax: 8, prontos: [[1, 16]] },
        solution: {
          registro: [
            {
              certo: 20,
              erros: [
                {
                  valor: 16,
                  fala: '16 são os quadradinhos de dentro. Some os 4 lados: 2 + 8 + 2 + 8.',
                },
                { valor: 10, fala: 'Isso é só a metade. Some os 4 lados: 2 + 8 + 2 + 8.' },
              ],
              outro: 'Some os 4 lados: 2 + 8 + 2 + 8.',
            },
            {
              certo: 16,
              erros: [
                { valor: 8, fala: 'Isso é só a metade. Some os 4 lados: 4 + 4 + 4 + 4.' },
                { valor: 4, fala: '4 é só um lado. Some os 4 lados: 4 + 4 + 4 + 4.' },
              ],
              outro: 'Some os 4 lados: 4 + 4 + 4 + 4.',
            },
          ],
          explanation: 'Isso! 4 × 4 tem o menor contorno: 16. Conferimos todas as escolhas.',
        },
      },
    ],
    [
      {
        pergunta:
          'Com 20 quadradinhos, o retângulo mais parecido com um quadrado tem o menor contorno?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      {
        pergunta: `Por que 4${NB}×${NB}5?`,
        certo: 0,
        cartoes: [
          [`Na lista completa (1${NB}×${NB}20, 2${NB}×${NB}10, 4${NB}×${NB}5), 18 é o menor.`, ''],
          ['O mais comprido sempre ganha.', 'O mais comprido tem o maior contorno: 42.'],
          ['Porque 4 + 5 = 9.', 'O contorno soma os 4 lados: 4 + 5 + 4 + 5 = 18.'],
        ],
      },
      {
        prompt:
          'Agora são 20 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
        config: { quadradinhos: 20, linhasMax: 8, prontos: [] },
        solution: {
          registro: [
            {
              certo: 42,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 1 + 20 + 1 + 20.',
                },
                { valor: 21, fala: 'Isso é só a metade. Some os 4 lados: 1 + 20 + 1 + 20.' },
              ],
              outro: 'Some os 4 lados: 1 + 20 + 1 + 20.',
            },
            {
              certo: 24,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 2 + 10 + 2 + 10.',
                },
                { valor: 12, fala: 'Isso é só a metade. Some os 4 lados: 2 + 10 + 2 + 10.' },
              ],
              outro: 'Some os 4 lados: 2 + 10 + 2 + 10.',
            },
            {
              certo: 18,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 4 + 5 + 4 + 5.',
                },
                { valor: 9, fala: 'Isso é só a metade. Some os 4 lados: 4 + 5 + 4 + 5.' },
              ],
              outro: 'Some os 4 lados: 4 + 5 + 4 + 5.',
            },
          ],
          explanation: 'Isso! 4 × 5 tem o menor contorno: 18. Nenhum é melhor.',
        },
      },
    ],
  ),
})
