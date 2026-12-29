// O "Ver exemplo" dos jogos de finanças do Construtor e do Inventor (board.js do member-shell).
//
// Regra (revisão de 22/12/2026): o exemplo ensina o gesto e o procedimento, nunca a resposta da rodada.
// - Nenhum passo do exemplo pode deixar a mesa numa combinação aceita da rodada, nem de passagem
//   (tests/activity-games-exemplos-financas.test.ts confere todas as rodadas contra os gabaritos).
// - Quando a própria mesa não deixa mostrar o gesto sem passar pela resposta, o exemplo roda num caso
//   próprio, do mesmo tipo, com outros números ou outra situação (os casos abaixo).
// - Nos outros tipos, o exemplo mostra os primeiros passos e para antes da decisão, ou percorre as opções
//   por igual, e a última fala devolve a vez para a criança.
// Os casos próprios trocam só o que a mesa mostra (enunciado, fichas, números); a rodada da criança continua
// igual. As falas daqui entram nos lotes de voz pelos gerar-jogos.ts do Construtor e do Inventor.

export type PassoDoExemplo = readonly [acao: string, indice: number, valor?: number]

/** Bilhetes (kind `link`) do intermediário e do avançado do Construtor e dos três níveis do Inventor. */
export const CASO_DO_BILHETE = {
  q: 'Exemplo com um bilhete de treino. Ele não faz parte do caso.',
  facts: ['A conta de luz vence no dia 10.'],
  rows: [
    ['tag', 'Quanto', 'O valor da conta'],
    ['calendar', 'Quando', 'O dia da conta'],
  ],
  ids: [0, 1],
  init: [-1],
  example: [
    ['pick', 1],
    ['place', 0],
    ['place', 0],
  ],
  lines: [
    'Este bilhete é só de treino: a conta de luz vence no dia 10.',
    'O bilhete fala de quando. Escolhi a ficha Quando e vou tocar no bilhete.',
    'A ficha entrou no bilhete. Para retirar, toque nele de novo.',
    'A ficha voltou. Agora é sua vez, com os bilhetes do caso.',
  ],
} as const

/** Bases dos juros (kind `growth`), em todos os níveis: o exemplo testa as três bases noutros números. */
export const CASO_DA_BASE = {
  q: 'No exemplo, R$ 80 rendem 5% na primeira rodada e viram R$ 84.',
  visual: { a: 80, tax: 5, gain: 4, prev: 84, period: 2, opts: [80, 84, 4] },
  opts: [80, 84, 4],
  init: [-1, 0],
  example: [
    ['set', 0, 0],
    ['set', 0, 1],
    ['set', 0, 2],
  ],
} as const

/** Planos e prazo (kind `time`): o exemplo marca os planos diante de outro prazo e de outras datas. */
export const CASO_DO_PRAZO = {
  q: 'No exemplo, o pagamento vence no dia 6.',
  visual: { day: 6, start: [3, 8] },
} as const

/** Partes iguais (kind `fraction`) do básico do Construtor, que tem rodadas de duas partes. */
export const CASO_DAS_PARTES = {
  q: 'No exemplo, o todo é R$ 12, em quatro partes iguais.',
  visual: { a: 12, d: 4, t: 3, up: false },
  init: [0, 0, 0, 0],
} as const

/** Partes iguais (kind `fraction`) do intermediário do Construtor e do Inventor: há rodada de uma parte só. */
export const CASO_DA_COLECAO = {
  q: 'No exemplo, a coleção tem 20 figurinhas, em quatro partes iguais.',
  visual: { a: 20, d: 4, t: 5 },
} as const

/** Troco (kind `pay` com `note`) do básico do Construtor. */
export const CASO_DO_TROCO = {
  q: 'No exemplo, o pão custa R$ 4. O pagamento foi com uma nota de R$ 10.',
  visual: { p: 6, a: 'bread', item: 'pão', price: 4, note: 10 },
  lines: [
    'Toque na nota de dois reais.',
    'A nota entrou no troco. 4 mais 2 são 6. Agora ponha uma moeda.',
    '4 mais 3 são 7. Para tirar a moeda, toque nela no troco.',
    'A moeda saiu. O preço e o troco, juntos, têm de dar o valor da nota.',
  ],
} as const

/** Gráfico de linha (kind `chart`) do básico do Construtor. */
export const CASO_DO_GRAFICO = {
  q: 'No exemplo, a linha mostra o preço do pão em cinco dias.',
  visual: { prices: [6, 5, 7, 8, 6] },
  lines: [
    'Cada ponto é o preço de um dia.',
    'O ponto do dia 1 está na altura de R$ 6.',
    'O do dia 2 está mais baixo, em R$ 5. Compare a altura dos pontos.',
  ],
} as const

/** Recibos (kind `ledger`) do básico do Construtor, que tem rodadas de dois recibos. */
export const CASO_DOS_RECIBOS = {
  q: 'No exemplo, há uma venda de picolés e um gasto com palitos.',
  visual: {
    arr: [
      [10, 'Venda de picolés', 'ice'],
      [-3, 'Palitos', 'basket'],
    ],
  },
  init: [0, 0],
} as const

/** Menor saldo (kind `minimum`) do intermediário do Construtor. */
export const CASO_DO_MENOR_SALDO = {
  q: 'No exemplo, o saldo foi de R$ 70 para R$ 45 e depois para R$ 65.',
  visual: { balances: [70, 45, 65], top: 70 },
} as const

/** As falas e os enunciados dos casos próprios, para os lotes de voz. */
export const FALAS_DOS_CASOS_PROPRIOS: readonly string[] = [
  CASO_DO_BILHETE.q,
  ...CASO_DO_BILHETE.lines,
  CASO_DA_BASE.q,
  CASO_DO_PRAZO.q,
  CASO_DAS_PARTES.q,
  CASO_DA_COLECAO.q,
  CASO_DO_TROCO.q,
  ...CASO_DO_TROCO.lines,
  CASO_DO_GRAFICO.q,
  ...CASO_DO_GRAFICO.lines,
  CASO_DOS_RECIBOS.q,
  CASO_DO_MENOR_SALDO.q,
]

/**
 * Os estados da mesa depois de cada passo do exemplo, pela mesma regra do `change` do board.js
 * (`pick` só escolhe a ficha e não muda a mesa). `intermediario` vale para o intermediário e o avançado do
 * Construtor e para os três níveis do Inventor.
 */
export function estadosDoExemplo(
  kind: string,
  init: readonly number[],
  example: readonly PassoDoExemplo[],
  intermediario: boolean,
) {
  const S = init.slice()
  let chosen = -1
  const estados: number[][] = []
  for (const [a, i, j = 0] of example) {
    if (a === 'pick') chosen = chosen === i ? -1 : i
    if (a === 'place' && (chosen >= 0 || (S[i] ?? -1) >= 0)) {
      if (chosen >= 0 && S.includes(chosen)) S[S.indexOf(chosen)] = S[i] ?? -1
      S[i] = chosen
      chosen = -1
    }
    if (a === 'inc') {
      S[i] = (S[i] ?? 0) + j
      if (kind === 'window') S[1] = -1
    }
    if (a === 'toggle') {
      S[0] = (S[0] ?? 0) ^ (1 << i)
      S[1] = (S[1] ?? 0) | (1 << i)
    }
    if (a === 'flip') {
      S[i] = +!S[i]
      if (kind === 'prices') S[3] = -1
      if (kind === 'basket') S[4] = -1
    }
    if (a === 'set') {
      S[i] = j
      if (intermediario && kind === 'growth') S[1] = (S[1] ?? 0) | (1 << j)
    }
    if (a === 'see') S[0] = (S[0] ?? 0) | i
    estados.push(S.slice())
  }
  return estados
}
