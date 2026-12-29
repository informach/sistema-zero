import { describe, expect, test } from 'bun:test'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import { RR3_AULAS } from '../src/activity-games/explorador/rr3-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

type Patch = Record<string, unknown>
const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

type Cfg = Readonly<{
  mechanic: string
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const sem = (obj: object, chaves: readonly string[]) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !chaves.includes(k)))

const I = '#3f3fb5' // aulas 33–36
const J = '#a3271f' // aulas 37–40
const K = '#1f6f5c' // aulas 41–44
const L = '#6b4fa0' // aulas 45–48
const M = '#2d6a1f' // aulas 49–52

/** Aula do Realizador → a aula do Visionário de onde vem o brinquedo, a mecânica e o tema. */
const AULAS: Readonly<Record<number, Readonly<{ base: number; mechanic: string; tema: string }>>> =
  {
    36: { base: 15, mechanic: 'aula_arq_semelhanca', tema: I },
    37: { base: 16, mechanic: 'aula_arq_pitagoras', tema: J },
    38: { base: 11, mechanic: 'aula_arq_separadores', tema: J },
    40: { base: 8, mechanic: 'aula_vis_polinomio', tema: J },
    41: { base: 9, mechanic: 'aula_vis_recorrencia', tema: K },
    42: { base: 10, mechanic: 'aula_vis_inducao', tema: K },
    43: { base: 17, mechanic: 'aula_inv_malha', tema: K },
    44: { base: 19, mechanic: 'aula_vis_trigonometria', tema: K },
    45: { base: 20, mechanic: 'aula_vis_tabela_casos', tema: L },
    47: { base: 23, mechanic: 'aula_inv_invariante', tema: L },
    48: { base: 27, mechanic: 'aula_con_codigo', tema: L },
    49: { base: 35, mechanic: 'aula_con_guardar', tema: M },
    50: { base: 36, mechanic: 'aula_con_unidade', tema: M },
    51: { base: 37, mechanic: 'aula_con_tempo', tema: M },
    52: { base: 38, mechanic: 'aula_con_retangulos', tema: M },
  }
const baseDe = (aula: number, m: 1 | 2) => {
  const base = AULAS_VISIONARIO_BASE[AULAS[aula]?.base ?? 0]?.[m - 1]
  if (!base) throw new Error(`Sem base: ${aula}-${m}`)
  return base
}

/** O que o protótipo do Realizador trocou no momento de base (fora tema, previsão e situação). */
const REVER_NOVO: Readonly<Record<string, string>> = {
  '43-2': 'No vídeo: da origem até (2, 3, 6), √(4 + 9 + 36) = √49 = 7.',
  '45-2':
    'No vídeo: os resultados de dois lançamentos são pares, e as somas não têm a mesma chance.',
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Visionário: o brinquedo não muda).
const todos4 = [true, true, true, true]
const lista6 = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
]
const fila15 = { seps: [1, 4], montou: true }
const camadas7 = [1, 3, 0, 5, 6, 2, 4]
const moedas = [0, 1, 3, 2]
const TODAS_36 = Array.from({ length: 36 }, (_, k) => k)
/** As 6 casas da soma 7: (1, 6), (2, 5), … (6, 1). */
const SETE = [5, 10, 15, 20, 25, 30]
const lista12 = [
  [2, 6],
  [3, 4],
]
const lista24 = [
  [1, 24],
  [2, 12],
  [3, 8],
  [4, 6],
]
const VENCE: Readonly<Record<string, Patch>> = {
  '36-1': { pares: [0, 1, 2], cobertos: todos4, registro: [4, 24] },
  '36-2': { pares: [0, 2, 1], registro: [48] },
  '37-1': { hipotenusa: true, registro: [576, 24] },
  '37-2': { hipotenusa: true, registro: [48] },
  '38-1': { lista: lista6, registro: [6] },
  '38-2': { ...fila15, registro: [15] },
  '40-1': { testados: [0, 3, 5, 4], registro: [8, 4, 17] },
  '40-2': { testados: [0, 4], registro: [20] },
  '41-1': {
    maquina: [
      [1, 0],
      [2, 1],
      [3, 2],
    ],
    registro: [4, 7, 11],
  },
  '41-2': { registro: [5, 9, 14] },
  '42-1': { camadas: camadas7, registro: [49] },
  '42-2': { camada: true, fechou: true, registro: [25] },
  '43-1': { caminho: 'xxxyyyy', registro: [400, 20] },
  '43-2': { caminho: 'xxxyyyy', registro: [40] },
  '44-1': { num: 0, den: 2, registro: [25, 3, 5] },
  '44-2': { registro: [4, 16] },
  '45-1': { casas: moedas, registro: [4, 3] },
  '45-2': { casas: TODAS_36, marcadas: SETE, registro: [6] },
  '47-1': { jogadas: [1, 1, 1], registro: [12, 13] },
  '47-2': { jogadas: [1, 1, -1, 1], registro: [1] },
  '48-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '48-2': { registro: [8, 5, 18] },
  '49-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '49-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '50-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '50-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '51-1': { andou: 6, registro: [15, 75] },
  '51-2': { andou: 10, registro: [90] },
  '52-1': { lista: lista12, registro: [16, 14], escolha: 2 },
  '52-2': { lista: lista24, registro: [50, 28, 22, 20], escolha: 3 },
}

/** Erros do brinquedo de cada momento (os do Visionário, que o protótipo mantém): a jogada e o porquê. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '36-1': [
    [
      { pares: [0, 1, 2], cobertos: todos4, registro: [2] },
      'O lado é que dobrou. Conte as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: todos4, registro: [4, 12] },
      '12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.',
    ],
  ],
  '36-2': [
    [
      { pares: [0, 2, 1], registro: [24] },
      '24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
    ],
    [{ pares: [0, 2, 1], registro: [36] }, '36 = 12 × 3: três cópias ainda não cobrem o maior.'],
  ],
  '37-1': [
    [{ hipotenusa: true, registro: [16] }, 'Isso tira os lados. Aqui são os quadrados: 676 − 100.'],
    [{ hipotenusa: true, registro: [576, 36] }, 'Um cateto é menor que a hipotenusa 26.'],
  ],
  '37-2': [
    [
      { hipotenusa: true, registro: [32] },
      '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
    ],
  ],
  '38-1': [
    [
      { lista: lista6, registro: [12] },
      '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [
      { lista: lista6, registro: [9] },
      '3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.',
    ],
  ],
  '38-2': [
    [
      { ...fila15, registro: [30] },
      '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { ...fila15, registro: [3] },
      'Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.',
    ],
  ],
  '40-1': [
    [{ testados: [0] }, 'Em x = −2, x − 2 vale −4: a parcela com Q não some. O sinal engana.'],
    [{ testados: [4], registro: [6] }, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
    [{ testados: [4], registro: [8, 4, 12] }, 'Faltou o 5: o termo constante também entra.'],
  ],
  '40-2': [
    [{ testados: [4], registro: [9] }, '9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.'],
    [{ testados: [4], registro: [17] }, '17 era o resto de x³ + 2x + 5. Aqui as parcelas mudaram.'],
  ],
  '41-1': [
    [{ maquina: [[1, 0]], registro: [2] }, 'A máquina soma, não subtrai.'],
    [{ maquina: [[1, 0]], registro: [31] }, '31 junta os algarismos. A máquina soma os dois.'],
  ],
  '41-2': [
    [
      { registro: [8] },
      '8 = 4 + 4: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [5, 9, 13] }, '13 = 9 + 4: pulou o a₃. Use os dois termos logo antes do a₅.'],
  ],
  '42-1': [
    [
      { camadas: camadas7, registro: [14] },
      '14 = 7 + 7 só conta dois lados. O quadrado tem 7 linhas de 7.',
    ],
    [{ camadas: camadas7, registro: [36] }, '36 é o quadrado 6 × 6: falta a camada 13.'],
  ],
  '42-2': [
    [{ camada: true, fechou: true, registro: [24] }, '16 + 8 esquece o canto: a camada tem 9.'],
    [
      { camada: true, fechou: true, registro: [81] },
      '81 é (2k + 1)² = 9 × 9, não o quadrado novo.',
    ],
  ],
  '43-1': [
    [
      { caminho: 'xxxyyyy', registro: [28] },
      '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
    ],
    [{ caminho: 'xxxyyyy', registro: [400, 28] }, 'Pela malha são 28. AB é a reta, mais curta.'],
  ],
  '43-2': [
    [{ caminho: 'xxxyyyy', registro: [56] }, 'Pela malha são 56. AB é a reta.'],
    [{ caminho: 'xxxyyyy', registro: [1600] }, '1600 é AB vezes AB.'],
  ],
  '44-1': [
    [{ registro: [35] }, '15 + 20 soma os lados: 35 × 35 = 1225, não 625.'],
    [
      { num: 0, den: 2, registro: [25, 3, 4] },
      '4 = 20 ÷ 5 viria do adjacente. Embaixo fica a hipotenusa 25.',
    ],
  ],
  '44-2': [
    [
      { registro: [8] },
      '8 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
    ],
    [{ registro: [4, 32] }, '8 × 4 = 32 é o retângulo. O triângulo é metade dele.'],
  ],
  '45-1': [
    [
      { casas: moedas, registro: [3] },
      '3 conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
    ],
    [
      { casas: moedas, registro: [4, 4] },
      '4 conta também coroa-coroa, que não tem cara. Tire esse caso.',
    ],
  ],
  '45-2': [
    [
      { casas: TODAS_36, marcadas: SETE, registro: [11] },
      'Há 11 somas, de 2 a 12, mas não valem igual: a 7 tem 6 casas; a 2, só 1.',
    ],
    [
      { casas: TODAS_36, marcadas: SETE, registro: [36] },
      '36 são todos os pares. A soma 7 tem 6 deles: 6 em 36 é 1 em quantas?',
    ],
  ],
  '47-1': [
    [{ jogadas: [1, 1, 1], registro: [27, null] }, 'Aqui é somar, não multiplicar: 3 mais 9.'],
    [{ jogadas: [1, 1, 1], registro: [12, 40] }, 'Aqui é somar, não multiplicar: 5 mais 8.'],
  ],
  '47-2': [
    [
      { jogadas: [1, 1, -1, 1], registro: [0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [3] },
      'Os 2 que entram formam um par novo: a sobra não muda.',
    ],
  ],
  '48-1': [
    [
      { tirados: [6, 6], registro: [22] },
      '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
    ],
  ],
  '48-2': [[{ registro: [6] }, '6 mais 6 dá 12, não 16.']],
  '49-1': [
    [
      { caixas: [5, 5, 5, 5, 5, 5, 0, 0], registro: [30, null] },
      '30 já estão nas caixas. Quantas ficaram fora?',
    ],
    [
      { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 6] },
      'A peça que sobrou também precisa de caixa.',
    ],
  ],
  '49-2': [
    [
      { caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [7] },
      'Sobraram 5 peças fora. Elas também precisam de caixa.',
    ],
    [{ caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [47] }, '47 são as peças, não as caixas.'],
  ],
  '50-1': [
    [{ registro: [600, null] }, '1 kg são 1000 g. 600 g não chega nem a 1 kg.'],
    [{ registro: [6000, 5644], pesos: [100, 100, 100, 50] }, '6 está em quilos e 5650 em gramas.'],
  ],
  '50-2': [
    [
      { registro: [3000, 2997], pesos: [100, 100, 100, 100, 100, 25] },
      '3 está em quilos e 2475 em gramas.',
    ],
  ],
  '51-1': [
    [{ andou: 1, registro: [45, null] }, '45 é o minuto do começo. Conte de 9h45 até 10h.'],
    [{ andou: 6, registro: [15, 90] }, '90 é o evento todo.'],
  ],
  '51-2': [
    [{ andou: 10, registro: [100] }, '100 é o filme todo.'],
    [{ andou: 10, registro: [10] }, '10 é antes das 15h.'],
  ],
  '52-1': [
    [
      { lista: lista12, registro: [12, null] },
      '12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.',
    ],
  ],
  '52-2': [
    [
      { lista: lista24, registro: [24, null, null, null] },
      '24 são os quadradinhos de dentro. Some os 4 lados: 1 + 24 + 1 + 24.',
    ],
  ],
}

type Proto = Readonly<{
  prever: string
  opcoes: readonly string[]
  previsao: number
  contexto: string
  metodos: readonly string[]
  metodo: number
  falasMetodos: readonly string[]
  pergunta: string
  razoes: readonly string[]
  certa: number
  porques: Readonly<Record<number, string>>
  festa: string
  dica: string
  rever: string
  plano: readonly string[]
}>

/**
 * Cada momento como no protótipo (`gen-aulas-rea/rNN.py`): a previsão (`PREVER`: pergunta,
 * opções e a que acontece); a situação nova (`SITUACAO`: o caso, os 3 caminhos com a fala exata de
 * cada um, o caminho certo, a pergunta, as 3 razões, a certa e o porquê exato de cada errada); a
 * festa (`MSG.ok`/`MSG.fim`, ou a do `festa(…)`), a dica, o "No vídeo:" e o plano.
 */
const PROTO: Readonly<Record<string, Proto>> = {
  '36-1': {
    prever: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
    opcoes: ['2 cópias', '4 cópias', '8 cópias'],
    previsao: 1,
    contexto:
      'Uma foto de 10 cm × 15 cm vai ser ampliada com os dois lados multiplicados por 2. Quantas vezes a área aumenta?',
    metodos: [
      'Dobrar: a área aumenta 2 vezes',
      'Pedir o orçamento na gráfica',
      'Usar o fator ao quadrado: 2 × 2',
    ],
    metodo: 2,
    falasMetodos: [
      '× 2 vale para cada lado. A área usa os dois lados, e os dois dobram juntos.',
      'Faz sentido na vida, mas não responde: a pergunta é quanto a área cresce.',
      'É a mesma matemática da aula: lados × 2, área × 4. 150 cm² viram 600 cm².',
    ],
    pergunta: 'Por que a área multiplica por 4?',
    razoes: [
      'Porque a foto tem 4 cantos.',
      'Os dois lados dobram: 20 × 30 = 600, e 600 ÷ 150 = 4.',
      'Porque ampliar sempre multiplica a área por 4.',
    ],
    certa: 1,
    porques: {
      0: 'Um triângulo tem 3 cantos e, com os lados × 2, a área também vira × 4.',
      2: 'Depende do fator: com os lados × 3, a área vira × 9, não × 4.',
    },
    festa: 'Isso! Área 24: o lado dobrou e a área ficou 4 vezes maior.',
    dica: 'Ligue cada lado do menor ao lado do maior que é o dobro dele.',
    rever: 'No vídeo: razão 2, área do menor 6. A razão das áreas é 2 × 2 = 4: área 24.',
    plano: ['Ligar os lados', 'Cobrir com cópias', 'Área do maior'],
  },
  '36-2': {
    prever: 'Agora o menor tem área 12. O número de cópias muda?',
    opcoes: ['Continua 4', 'Vira 8'],
    previsao: 0,
    contexto:
      'Uma parede de 12 m² gasta 2 litros de tinta. Outra, com a mesma forma, tem as medidas dobradas. Quantos litros ela gasta?',
    metodos: [
      'Área × 4: 48 m², então 8 litros',
      'Dobrar a tinta: 4 litros',
      'Comprar uma lata a mais por garantia',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: medidas × 2, área × 4. São 48 m² e 8 litros.',
      'Dobrar vale para as medidas. A tinta segue a área, que cresce mais que o dobro.',
      'Faz sentido na vida, mas não responde: a pergunta é quantos litros a parede pede.',
    ],
    pergunta: 'O que garante os 8 litros?',
    razoes: [
      'Porque a tinta sempre dobra quando a parede cresce.',
      'Porque 12 × 2 = 24 m².',
      'A tinta segue a área: 12 × 4 = 48 m², e 48 m² gastam 4 × 2 = 8 litros.',
    ],
    certa: 2,
    porques: {
      0: 'Não há essa regra: com as medidas × 3, a área vira × 9, e a tinta também.',
      1: '24 m² seria dobrar uma medida só. Com as duas dobradas, 12 vira 48.',
    },
    festa: 'Área 48: o lado dobrou e cabem 4 cópias de área 12.',
    dica: 'O lado dobrou. Quantas cópias do menor cobrem o maior?',
    rever: 'No vídeo: razão 2 e área 9 → 36. A área multiplica por 4, não por 2.',
    plano: ['Ligar os lados', 'Área do maior'],
  },
  '37-1': {
    prever: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
    opcoes: ['Mais que 16', 'Exatamente 16', 'Menos que 16'],
    previsao: 0,
    contexto:
      'Uma escada de 5 m está apoiada num muro, com o pé a 3 m da parede. Até que altura do muro ela chega?',
    metodos: [
      'Fazer 5 − 3 = 2 m',
      'Fazer 5² − 3² = 16 e tirar a raiz',
      'Encostar a escada e conferir no olho',
    ],
    metodo: 1,
    falasMetodos: [
      'Tirar os comprimentos não vale: 2² + 3² = 13, não 25. A conta usa os quadrados.',
      'É a mesma matemática da aula: 25 − 9 = 16, e a raiz é 4. A escada chega a 4 m.',
      'Faz sentido na vida, mas não responde: a pergunta pede a altura antes de subir.',
    ],
    pergunta: 'Por que usar os quadrados aqui?',
    razoes: [
      'Muro e chão formam ângulo reto, e a escada é a hipotenusa: 3² + 4² = 5².',
      'Porque toda escada forma um triângulo.',
      'Porque 3, 4 e 5 são números seguidos.',
    ],
    certa: 0,
    porques: {
      1: 'Formar triângulo não basta: sem ângulo reto, a² + b² = c² não vale.',
      2: 'Ser seguido não garante: 4, 5 e 6 são seguidos, e 16 + 25 = 41, não 36.',
    },
    festa: 'Isso! O outro lado é 24: 24 × 24 = 576 = 676 − 100.',
    dica: 'A hipotenusa fica de frente para o ângulo reto: é a diagonal.',
    rever: 'No vídeo: lado 10 e diagonal 26. 676 − 100 = 576; o outro lado é 24.',
    plano: ['Achar a hipotenusa', 'Tirar os quadrados', 'O outro lado'],
  },
  '37-2': {
    prever: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
    opcoes: ['Dobra', 'Não dobra'],
    previsao: 0,
    contexto:
      'A tela de uma TV tem 100 cm de diagonal e 60 cm de altura. Qual é a largura da tela?',
    metodos: [
      'Fazer 100² + 60² e tirar a raiz',
      'Medir com uma fita na loja',
      'Fazer 100² − 60² e tirar a raiz',
    ],
    metodo: 2,
    falasMetodos: [
      'Aqui a diagonal é a hipotenusa. Somar os quadrados dá um lado maior que a diagonal.',
      'Faz sentido na vida, mas não responde: a diagonal e a altura já dão a largura.',
      'É a mesma matemática da aula: 10.000 − 3.600 = 6.400, e a raiz é 80. São 80 cm.',
    ],
    pergunta: 'O que garante os 80 cm?',
    razoes: [
      'Porque 100 − 60 = 40, e o dobro dá 80.',
      'Conferindo: 60² + 80² = 3.600 + 6.400 = 10.000 = 100².',
      'Porque a largura é maior que a altura.',
    ],
    certa: 1,
    porques: {
      0: 'Bate por acaso: com diagonal 13 e altura 5, daria 16, mas a largura é 12.',
      2: 'Isso só diz que passa de 60: com 70, 60² + 70² = 8.500, não 10.000.',
    },
    festa: 'O outro lado é 48: 2704 − 400 = 2304 = 48 × 48.',
    dica: 'Tire os quadrados, não os lados: 2704 − 400.',
    rever: 'No vídeo: lado 15 e diagonal 39. 1521 − 225 = 1296; o outro lado é 36.',
    plano: ['Achar a hipotenusa', 'O outro lado'],
  },
  '38-1': {
    prever: '2 objetos iguais em 3 caixas. Quantas distribuições?',
    opcoes: ['Menos de 9', '9', 'Mais de 9'],
    previsao: 0,
    contexto:
      'Você vai marcar 2 folgas iguais em 3 semanas, e pode pôr as 2 na mesma semana. De quantos jeitos dá para marcar?',
    metodos: [
      '3 × 3 = 9: cada folga escolhe a semana',
      'Folgas e 2 separadores: 2 lugares em 4',
      'Marcar quando a chefia liberar',
    ],
    metodo: 1,
    falasMetodos: [
      'As folgas são iguais: folga 1 na semana A e 2 na B é o mesmo que o contrário.',
      'É a mesma matemática da aula: 4 × 3 ÷ 2 = 6 jeitos de marcar as folgas.',
      'Faz sentido na vida, mas não responde: a pergunta é quantos jeitos existem.',
    ],
    pergunta: 'Por que os separadores contam certo?',
    razoes: [
      'Porque são 2 folgas e 3 semanas: 2 × 3 = 6.',
      'Porque nenhuma semana pode ficar sem folga.',
      'Cada fila de folgas e separadores é um jeito, e cada jeito vira uma só fila.',
    ],
    certa: 2,
    porques: {
      0: 'Bate por acaso: com 3 folgas e 3 semanas, 3 × 3 = 9, mas são 10 jeitos.',
      1: 'Pode: as 2 folgas na mesma semana deixam outras vazias, e isso conta.',
    },
    festa: 'Isso! 2 separadores em 4 posições: 4 × 3 ÷ 2 = 6 filas.',
    dica: 'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
    rever: 'No vídeo: 2 objetos e 2 separadores. Escolher 2 posições em 4: total 6.',
    plano: ['Pôr os separadores', 'Listar todas', 'Contar sem listar'],
  },
  '38-2': {
    prever: 'De 2 para 4 objetos. As distribuições...',
    opcoes: ['Dobram', 'Mais que dobram', 'Menos que dobram'],
    previsao: 1,
    contexto:
      '4 caixas iguais de água vão para 3 setores de uma obra, e algum setor pode ficar sem. Quantas distribuições existem?',
    metodos: [
      '4 caixas e 2 separadores: 2 lugares em 6',
      'Mandar mais para o setor que pedir',
      '3 × 3 × 3 × 3 = 81',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: 6 × 5 ÷ 2 = 15 jeitos de distribuir.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas distribuições existem.',
      'Isso trata as caixas como diferentes. Iguais, trocar duas de setor não muda nada.',
    ],
    pergunta: 'O que garante as 15 distribuições?',
    razoes: [
      'Porque a ordem dos setores não importa.',
      'Caixas iguais e setores com nome: cada fila de 6 lugares é uma distribuição.',
      'Porque nenhum setor fica vazio.',
    ],
    certa: 1,
    porques: {
      0: 'Importa: 3 caixas no setor A e 1 no B é diferente de 1 no A e 3 no B.',
      2: 'Setor vazio entra: 4, 0, 0 é uma distribuição. Sem vazio seriam só 3.',
    },
    festa: '15 filas: 2 separadores em 6 posições, 6 × 5 ÷ 2 = 15.',
    dica: 'Cada fila é uma escolha de 2 posições em 6 para os separadores.',
    rever: 'No vídeo: 3 objetos, 2 separadores, 2 posições em 5: total 10.',
    plano: ['Pôr os separadores', 'Contar as filas'],
  },
  '40-1': {
    prever: 'Para achar o resto de x³ + 2x + 5 por x − 2, é preciso fazer a divisão toda?',
    opcoes: ['É preciso', 'Não é preciso'],
    previsao: 1,
    contexto:
      'Um técnico cobra (h − 2) × R$ 40 + R$ 90 por h horas de serviço, com h ≥ 2. Quanto custa um serviço de 2 horas?',
    metodos: [
      'Trocar h por 2: o fator h − 2 zera',
      'Fazer 2 × 40 + 90 = R$ 170',
      'Pedir orçamento a outro técnico',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: em h = 2, h − 2 = 0 e a parcela some. Custa R$ 90.',
      'Isso troca h − 2 por 2. Em h = 2, h − 2 vale 0: a conta é 0 × 40 + 90.',
      'Faz sentido na vida, mas não responde: a pergunta é quanto esta regra cobra.',
    ],
    pergunta: 'O que garante os R$ 90?',
    razoes: [
      'R$ 90 é a taxa de visita de todo técnico.',
      'Em h = 2, h − 2 = 0: a parcela de R$ 40 por hora vira 0.',
      'Basta riscar os dois 2 da conta.',
    ],
    certa: 1,
    porques: {
      0: 'Isso não está nos dados: o 90 sobra porque (2 − 2) × 40 = 0.',
      2: 'Riscar parcelas não vale: a parcela some porque 0 × 40 = 0, pela conta.',
    },
    festa: 'Isso! O resto é P(2) = 8 + 4 + 5 = 17.',
    dica: 'Procure na tabela o x em que x − 2 vale zero.',
    rever: 'No vídeo: pelo teorema do resto, P(2) = 8 + 4 + 5 = 17.',
    plano: ['Zerar o divisor', 'Somar as parcelas', 'Ler o resto'],
  },
  '40-2': {
    prever: 'Só os números mudaram: 4x e 4. O atalho de trocar x por 2 ainda serve?',
    opcoes: ['Serve', 'Não: tem de dividir'],
    previsao: 0,
    contexto:
      'Plano A: R$ 20 + R$ 5 por GB. Plano B: R$ 10 por GB. Com 4 GB, os dois dão R$ 40. Eles custam sempre igual?',
    metodos: [
      'Sim: deram igual com 4 GB',
      'Escolher o plano que os amigos usam',
      'Testar outro valor, como 10 GB',
    ],
    metodo: 2,
    falasMetodos: [
      'Igual em 4 GB não é igual sempre: com 10 GB, A dá R$ 70 e B dá R$ 100.',
      'Faz sentido na vida, mas não responde: a pergunta é se as contas batem sempre.',
      'É a mesma matemática da aula: com 10 GB, A = 70 e B = 100. Não custam sempre igual.',
    ],
    pergunta: 'Por que 1 teste a mais já decide?',
    razoes: [
      '"Sempre igual" exige bater em todo GB: 1 valor diferente já derruba.',
      '10 GB é o uso mais comum.',
      'Se as contas batem em 1 valor, batem em todos.',
    ],
    certa: 0,
    porques: {
      1: 'O uso não importa: com 5 GB, A dá R$ 45 e B dá R$ 50, também diferentes.',
      2: 'Não: batem em 4 GB, mas em 10 GB dão R$ 70 e R$ 100.',
    },
    festa: 'O resto é P(2) = 8 + 8 + 4 = 20, sem fazer a divisão.',
    dica: 'O resto por x − 2 é o valor de P onde x − 2 zera.',
    rever: 'No vídeo: dividir por x − a deixa resto igual a P(a).',
    plano: ['Zerar o divisor', 'Calcular P(2)', 'Ler o resto'],
  },
  '41-1': {
    prever: 'Você tem a₁ e a₂. Quantas somas faltam para chegar ao a₅?',
    opcoes: ['2', '3', '5'],
    previsao: 1,
    contexto:
      'Uma conta tem R$ 300 no mês 1. Todo mês entram R$ 150 e saem R$ 50 de tarifa. Qual é o saldo no mês 6?',
    metodos: [
      'Olhar o extrato do ano passado',
      'Fazer 300 + 6 × 100 = R$ 900',
      'Somar 100 por mês: do mês 1 ao 6, 5 passos',
    ],
    metodo: 2,
    falasMetodos: [
      'Faz sentido na vida, mas não responde: o saldo de agora vem da regra, mês a mês.',
      'Do mês 1 ao mês 6 são 5 passos, não 6: R$ 900 conta um mês a mais.',
      'É a mesma ideia da aula: cada mês vem do anterior + 100. São 5 passos: R$ 800.',
    ],
    pergunta: 'O que garante os R$ 800?',
    razoes: [
      'Toda conta que cresce soma sempre o mesmo por mês.',
      'Cada mês vem do anterior + 100, e do mês 1 ao 6 há 5 passos.',
      'São R$ 100 somados 6 vezes, uma por mês.',
    ],
    certa: 1,
    porques: {
      0: 'Nem toda: com juros, cada mês soma mais que o anterior. Aqui a regra fixa é + 100.',
      2: '6 vezes dá R$ 900: o mês 1 já começa com R$ 300, sem passo antes dele.',
    },
    festa: 'Isso! a₃ = 4, a₄ = 7 e a₅ = 11.',
    dica: 'Leve à máquina os dois termos logo antes do próximo.',
    rever: 'No vídeo: a₁ = 1, a₂ = 3; depois a₃ = 4, a₄ = 7 e a₅ = 11.',
    plano: ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
  },
  '41-2': {
    prever: 'O a₂ passou de 3 para 4. O a₅ também sobe só 1?',
    opcoes: ['Sobe só 1', 'Sobe mais que 1'],
    previsao: 1,
    contexto:
      'Um vídeo teve 200 visualizações no dia 1. A cada dia, as visualizações do dia dobram. Quantas no dia 5?',
    metodos: [
      'Seguir a regra: 400, 800, 1.600, 3.200',
      'Somar 200 por dia: 200 + 4 × 200',
      'Ver quanto vídeos parecidos tiveram',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma ideia da aula: cada dia vem do anterior pela regra. Do dia 1 ao 5, 4 dobras: 3.200.',
      'Isso trata como PA. A regra dobra: o aumento cresce a cada dia, não é sempre 200.',
      'Faz sentido na vida, mas não responde: a resposta sai da regra, dia a dia.',
    ],
    pergunta: 'O que garante as 3.200?',
    razoes: [
      'Cada dia é o dobro do anterior, e do dia 1 ao 5 há 4 dobras.',
      'Todo número que cresce aumenta sempre do mesmo tanto.',
      'São 5 dias, então são 5 dobras.',
    ],
    certa: 0,
    porques: {
      1: 'Não aqui: de 200 para 400 sobe 200; de 1.600 para 3.200 sobe 1.600.',
      2: '5 dobras dariam 6.400: o dia 1 já tem 200, sem dobra antes dele.',
    },
    festa: 'a₅ = 14: a sequência é 1, 4, 5, 9, 14.',
    dica: 'Some os dois termos logo antes do próximo.',
    rever: 'No vídeo: cada termo é a soma dos dois anteriores.',
    plano: ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
  },
  '42-1': {
    prever: 'Cada ímpar vira uma camada em L. Depois de 7 camadas, a figura é um quadrado?',
    opcoes: ['É um quadrado', 'Fica torta'],
    previsao: 0,
    contexto:
      'Numa obra, quem está num degrau da escada sempre consegue subir ao próximo. O pedreiro está no 1º degrau. Ele chega ao 30º?',
    metodos: [
      'Base e passo: está no 1º e sempre sobe 1',
      'Subir até o 5º e concluir',
      'Ver se ele parece cansado',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma ideia da aula: a base (1º degrau) e o passo (ao próximo) levam a todos. Chega.',
      'Até o 5º são só 5 exemplos. O que garante o 30º é o passo valer em todo degrau.',
      'Faz sentido na vida, mas não responde: a pergunta é o que as duas condições garantem.',
    ],
    pergunta: 'O que garante que ele chega ao 30º?',
    razoes: [
      'Ele já subiu 5 degraus sem problema.',
      'Começa no 1º e, de qualquer degrau, sobe ao próximo: a cadeia não para.',
      'Escadas de obra têm no máximo 30 degraus.',
    ],
    certa: 1,
    porques: {
      0: '5 exemplos não bastam: o que leva ao 30º é subir de qualquer degrau ao próximo.',
      2: 'Isso nem está nos dados: com 50 degraus, a cadeia também chegaria ao fim.',
    },
    festa: 'Isso! 1 + 3 + 5 + 7 + 9 + 11 + 13 = 49 = 7².',
    dica: 'A camada nova abraça o quadrado: um braço de cada lado e o canto.',
    rever: 'No vídeo: a soma dos 7 primeiros ímpares é 7² = 49.',
    plano: ['Camada nova em L', 'Até o lado 7', 'Somar tudo'],
  },
  '42-2': {
    prever: 'Antes, 7 camadas uma a uma. Para valer em todo k, é preciso montar todas?',
    opcoes: ['É preciso', 'Não: basta o passo'],
    previsao: 1,
    contexto:
      'Num grupo de 20 pessoas, quem recebe um aviso repassa a quem ainda não recebeu. Ninguém recebeu ainda. Todos vão saber?',
    metodos: [
      'Sim: cada um repassa ao próximo',
      'Conferir se alguém recebeu o 1º aviso',
      'Esperar para ver o que acontece',
    ],
    metodo: 1,
    falasMetodos: [
      'O passo existe, mas ninguém recebeu: sem o 1º caso, a cadeia nem começa.',
      'É a mesma ideia da aula: sem a base, o passo não leva a ninguém. Assim, ninguém fica sabendo.',
      'Faz sentido na vida, mas não responde: a pergunta é o que a regra garante.',
    ],
    pergunta: 'Por que a resposta é não?',
    razoes: [
      'O passo só leva adiante se a cadeia começar: falta a base, o 1º aviso.',
      '20 pessoas é gente demais para um aviso.',
      'Se todos vão saber, então alguém já recebeu antes.',
    ],
    certa: 0,
    porques: {
      1: 'O número não importa: com um 1º aviso, o repasse chegaria aos 20.',
      2: 'Isso usa a conclusão como premissa: parte do que se quer provar.',
    },
    festa: 'k² + 2k + 1 = (k + 1)². Com k = 4: 16 + 9 = 25 = 5².',
    dica: 'Conte a camada nova: dois braços de k e o canto.',
    rever: 'No vídeo: o termo novo é 2k + 1, e k² + 2k + 1 = (k + 1)².',
    plano: ['Camada nova', 'Fechar o quadrado', 'Conferir com k = 4'],
  },
  '43-1': {
    prever: 'A em (0, 0) e B em (12, 16). A reta AB fica mais perto de 20 ou de 28?',
    opcoes: ['De 20', 'De 28'],
    previsao: 0,
    contexto:
      'No mapa do bairro, em quadras, a farmácia está em (3, 1) e o mercado em (9, 9). Qual é a distância em linha reta entre eles?',
    metodos: [
      'Usar só o mercado: √(9 × 9 + 9 × 9)',
      'Pôr a farmácia na origem: lados 6 e 8',
      'Andar e contar as quadras',
    ],
    metodo: 1,
    falasMetodos: [
      'Isso mede de (0, 0) até o mercado. A farmácia não está na origem: use as diferenças 6 e 8.',
      'É a mesma matemática da aula: com a farmácia em (0, 0), o mercado vira (6, 8). Dá 10 quadras.',
      'Faz sentido na vida, mas não responde: pelas ruas, o caminho não é a linha reta.',
    ],
    pergunta: 'Por que dá para confiar nas 10 quadras?',
    razoes: [
      'Mudar a origem não muda distâncias: só as diferenças 6 e 8 contam.',
      'A distância é a soma das diferenças: 6 + 8.',
      'O mercado tem coordenadas maiores, então está longe.',
    ],
    certa: 0,
    porques: {
      1: '6 + 8 = 14 é o caminho em L. A reta é menor: 10 × 10 = 100 = 36 + 64.',
      2: 'Maior não diz quanto: de (8, 9) até (9, 9), coordenadas grandes, a distância é 1.',
    },
    festa: 'Isso! AB = 20. A reta é mais curta que os 28 pela malha.',
    dica: 'Primeiro x: para a direita até 12. Depois y: para cima até 16.',
    rever: 'No vídeo: A = (0, 0) e B = (12, 16). 144 + 256 = 400, e 20 × 20 = 400: AB = 20.',
    plano: ['Andar até B', 'Os dois lados', 'A reta AB'],
  },
  '43-2': {
    prever: 'Agora B = (24, 32): o dobro de cada coordenada. É preciso refazer tudo do zero?',
    opcoes: ['É preciso', 'Não: AB dobra'],
    previsao: 1,
    contexto:
      'Num galpão, a câmera fica no canto (0, 0). Uma prateleira está em (24, 32) e outra em (32, 24), em metros. Qual fica mais longe?',
    metodos: [
      'Calcular as duas distâncias por Pitágoras',
      'A de (32, 24): está mais à direita',
      'Ver qual parece longe na imagem',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: 576 + 1024 = 1600 nas duas. Ficam a 40 m, empatadas.',
      'A direita não decide: 32 × 32 + 24 × 24 = 1600, igual a 24 × 24 + 32 × 32.',
      'Faz sentido na vida, mas não responde: a imagem engana, a conta dá a distância.',
    ],
    pergunta: 'O que garante que ficam à mesma distância?',
    razoes: [
      'As duas estão no mesmo lado do galpão.',
      'Nas duas, os catetos são 24 e 32, só em outra ordem: a soma dá 1600.',
      'Todo ponto com x + y = 56 fica a 40 m.',
    ],
    certa: 1,
    porques: {
      0: 'Mesmo lado não basta: (10, 10) também está ali e fica a só uns 14 m.',
      2: 'Não: (56, 0) tem x + y = 56 e fica a 56 m da câmera.',
    },
    festa: 'AB = 40: o triângulo dobrou, e a distância também dobrou.',
    dica: 'Cada quadrado vale 8. O triângulo é o de antes, ampliado.',
    rever: 'No vídeo: da origem até (2, 3, 6), √(4 + 9 + 36) = √49 = 7.',
    plano: ['Andar até B', 'A reta AB'],
  },
  '44-1': {
    prever: 'Catetos 15 e 20. A hipotenusa vai passar de 30?',
    opcoes: ['Passa de 30', 'Fica abaixo de 30'],
    previsao: 1,
    contexto:
      'Uma rampa de 13 m sobe 5 m de altura e avança 12 m no chão. Qual é o seno do ângulo entre a rampa e o chão?',
    metodos: [
      'Altura (oposta ao ângulo) ÷ rampa',
      'Usar o avanço no chão: 12/13',
      'Ver se a rampa parece íngreme',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: o oposto é a altura, 5; a hipotenusa é a rampa, 13. Seno = 5/13.',
      'Os 12 m no chão encostam no ângulo: são o adjacente. O oposto é a altura, 5 m.',
      'Faz sentido na vida, mas não responde: a pergunta pede a razão entre os lados.',
    ],
    pergunta: 'Por que o seno é 5/13?',
    razoes: [
      '5 é o menor lado.',
      'A altura de 5 m fica de frente para o ângulo do chão, e 13 é a hipotenusa.',
      'Seno é sempre o lado em pé sobre o deitado.',
    ],
    certa: 1,
    porques: {
      0: 'O tamanho não decide: para o ângulo do alto, o oposto é o 12, e o seno é 12/13.',
      2: 'Em pé sobre deitado dá 5/12, que é a tangente. O seno divide pela hipotenusa, 13.',
    },
    festa: 'Isso! sen θ = 15/25 = 3/5.',
    dica: 'Ache o ângulo θ primeiro: o oposto fica de frente para ele.',
    rever: 'No vídeo: catetos 15 e 20, hipotenusa 25. Seno = oposto/hipotenusa = 3/5.',
    plano: ['A hipotenusa', 'Oposto e hipotenusa', 'Simplificar'],
  },
  '44-2': {
    prever: 'Lados 8 e 8 com 30° entre eles. A altura vai ser a metade do lado?',
    opcoes: ['É a metade', 'É o lado todo'],
    previsao: 0,
    contexto:
      'Um terreno triangular tem dois lados de 20 m e 30 m, com ângulo de 30° entre eles. Qual é a área do terreno?',
    metodos: [
      'Fazer 20 × 30 ÷ 2 = 300 m²',
      'Comparar com o terreno do vizinho',
      'Altura com sen 30°, depois base × altura ÷ 2',
    ],
    metodo: 2,
    falasMetodos: [
      'Isso vale com ângulo reto. Com 30°, a altura é só 30 × sen 30°, bem menos que 30.',
      'Faz sentido na vida, mas não responde: a área sai dos lados e do ângulo.',
      'É a mesma matemática da aula: altura 30 × 1/2 = 15 m; área 20 × 15 ÷ 2 = 150 m².',
    ],
    pergunta: 'O que garante os 150 m²?',
    razoes: [
      'A altura é 30 × sen 30° = 15, e a área é base × altura ÷ 2.',
      'Área de triângulo é sempre lado × lado ÷ 2.',
      'A calculadora dá sen 30 ≈ −0,99: é só usar.',
    ],
    certa: 0,
    porques: {
      1: 'Só com ângulo reto entre os lados. Com 30°, 300 m² passa do real.',
      2: 'Esse é o 30 em radianos, não em graus. Em graus, sen 30° = 1/2.',
    },
    festa: 'Área 16: a altura é 8 · sen 30° = 4, e 8 × 4 ÷ 2 = 16.',
    dica: 'No triângulo pequeno, a altura fica de frente para o 30°, e a hipotenusa é 8.',
    rever: 'No vídeo: lados 6 e 12 com 30°. Área = 6 × 12 × 1/2 ÷ 2 = 18.',
    plano: ['A altura', 'A área'],
  },
  '45-1': {
    prever: 'Com 2 moedas, sair 0, 1 ou 2 caras: os três têm a mesma chance?',
    opcoes: ['Mesma chance', 'Não têm'],
    previsao: 1,
    contexto:
      'Você mandou 2 currículos. Cada empresa responde com chance 1/2, uma sem influenciar a outra. Qual a chance de ao menos 1 resposta?',
    metodos: [
      'Pelo contrário: nenhuma resposta é 1/4',
      'Somar: 1/2 + 1/2 = 1, certeza',
      'Mandar mais currículos por garantia',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: nenhuma resposta é 1 caso em 4. Ao menos 1: 1 − 1/4 = 3/4.',
      'Somar conta 2 vezes o caso em que as duas respondem. E as duas podem não responder.',
      'Faz sentido na vida, mas não responde: a pergunta é a chance com estes 2.',
    ],
    pergunta: 'Por que dá para confiar nos 3/4?',
    razoes: [
      'Ou responde ou não: são só 2 casos, 1/2 cada.',
      'Respostas independentes: os 4 casos (sim-sim, sim-não…) têm a mesma chance.',
      'Com 2 tentativas, a chance sempre dobra.',
    ],
    certa: 1,
    porques: {
      0: 'São 4 casos, não 2: sim-sim, sim-não, não-sim e não-não.',
      2: 'Dobrar daria 1/2 × 2 = 1, certeza. Mas não-não ainda pode acontecer.',
    },
    festa: 'Isso! 4 casos com a mesma chance; só coroa-coroa fica sem cara: 3/4.',
    dica: 'Toque numa face da 1ª moeda: ela testa as duas faces da 2ª.',
    rever: 'No vídeo: o contrário é nenhuma cara, com chance 1/4. Logo, 1 − 1/4 = 3/4.',
    plano: ['Todos os casos', 'Tirar sem cara', 'A chance'],
  },
  '45-2': {
    prever: 'Agora 2 dados. Soma 7 e soma 12: qual sai mais?',
    opcoes: ['A 7', 'Mesma chance', 'A 12'],
    previsao: 0,
    contexto:
      'De 30 clientes, 12 pagaram no cartão e 4 desses pediram nota. Sorteando 1 que pagou no cartão, qual a chance de ter pedido nota?',
    metodos: [
      'Pensar que pouca gente pede nota',
      '4 em 30: quem pediu nota entre todos',
      'Contar só quem pagou no cartão: 4 em 12',
    ],
    metodo: 2,
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a chance sai da contagem dos casos.',
      '4/30 olha todos os clientes. A pergunta já diz que pagou no cartão: o universo é 12.',
      'É a mesma matemática da aula: a condição restringe o universo. 4 em 12 = 1/3.',
    ],
    pergunta: 'O que garante o 1/3?',
    razoes: [
      'O sorteio é entre os 12 do cartão, cada um com a mesma chance; 4 pediram.',
      'Nota fiscal sai em 1 de cada 3 compras.',
      'Quanto mais clientes, menor a chance.',
    ],
    certa: 0,
    porques: {
      1: 'Isso não está nos dados: entre todos, 4 de 30 pediram, bem menos que 1/3.',
      2: 'O total não entra: com 300 clientes e os mesmos 12 no cartão, ainda é 4/12.',
    },
    festa: 'Isso! A soma 7 ocupa 6 das 36 casas: 6/36 = 1/6.',
    dica: 'Preencha a tabela e procure as casas com soma 7.',
    rever:
      'No vídeo: os resultados de dois lançamentos são pares, e as somas não têm a mesma chance.',
    plano: ['Todos os pares', 'Marcar soma 7', 'A chance'],
  },
  '47-1': {
    prever: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    contexto:
      'Uma cozinha de restaurante tem 12 pessoas em 2 turnos: 5 de manhã e 7 à tarde. Remanejar só muda gente de turno. Dá para ficar 6 e 8?',
    metodos: [
      'Comparar o total antes e depois',
      'Testar 3 remanejamentos e ver se dá',
      'Perguntar à gerência se cabe',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: remanejar mantém 12 pessoas, e 6 + 8 = 14. Não dá.',
      '3 testes sem achar 6 e 8 não provam nada: falta dizer o que nunca muda.',
      'Faz sentido na vida, mas não responde: a pergunta é se a conta fecha.',
    ],
    pergunta: 'O que garante que não dá?',
    razoes: [
      'Porque 6 e 8 são números pares.',
      'Mudar de turno não muda o total: sempre 12. E 6 + 8 = 14.',
      'Porque a tarde não pode passar de 7 pessoas.',
    ],
    certa: 1,
    porques: {
      0: '4 e 8 também são pares, e (4, 8) sai de (5, 7) com 1 troca. O que decide é o total.',
      2: 'Pode: passando 1 da manhã, fica (4, 8). O que barra o (6, 8) é o total 12.',
    },
    festa: 'Isso! A soma fica sempre 12, e (5, 8) soma 13. Não dá para chegar.',
    dica: 'Some cada dupla do histórico. Essa soma muda quando você passa 1?',
    rever: 'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13. (5, 7) dá.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
  },
  '47-2': {
    prever: 'Agora um monte de 5 e jogadas de +2 ou −2. Dá para chegar a 12?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    contexto:
      'Numa loja, tudo custa R$ 4, R$ 6 ou R$ 10. Somando só esses preços, uma compra pode dar exatamente R$ 51?',
    metodos: [
      'Ver se 51 divide por 4, por 6 ou por 10',
      'Pedir para o caixa somar de novo',
      'Ver se cada preço é par ou ímpar',
    ],
    metodo: 2,
    falasMetodos: [
      '46 também não divide por nenhum e sai: 6 + 10 + 10 + 10 + 10. Dividir não decide.',
      'Faz sentido na vida, mas não responde: a pergunta é se 51 pode sair dessas somas.',
      'É a mesma matemática da aula: somar pares sempre dá par, e 51 é ímpar. Não dá.',
    ],
    pergunta: 'Por que dá para confiar no "não dá"?',
    razoes: [
      'Cada preço par mantém a soma par, e 51 é ímpar.',
      'Porque R$ 51 é caro demais para essa loja.',
      'Porque nenhum preço termina em 1.',
    ],
    certa: 0,
    porques: {
      1: 'Não é o valor: R$ 50 sai com 5 itens de R$ 10. O que barra é 51 ser ímpar.',
      2: 'Nenhum termina em 2, e 12 = 6 + 6 sai. O final não decide; ser par, sim.',
    },
    festa: 'Isso! Todo número do jogo é ímpar, e 12 é par: não dá.',
    dica: 'Jogue e olhe o histórico: o que todos os números têm em comum?',
    rever: 'No vídeo: começa com 5 e cada jogada põe ou tira 2. Todos ficam ímpares; 12 é par.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
  },
  '48-1': {
    prever: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
    opcoes: ['Mais que 6', 'Menos que 6'],
    previsao: 1,
    contexto:
      'Duas camisetas iguais e um boné de R$ 6 custaram R$ 56 no total. Quanto custou cada camiseta?',
    metodos: [
      'Tirar o boné e repartir o resto por 2',
      'Dividir 56 por 2 e tirar 6',
      'Perguntar o preço na loja',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: 56 − 6 = 50; 50 ÷ 2 = 25. Cada camiseta custou R$ 25.',
      '56 ÷ 2 reparte o boné também. Primeiro tire o boné do total, depois reparta.',
      'Faz sentido na vida, mas não responde: a pergunta é o que a nota já diz.',
    ],
    pergunta: 'O que garante os R$ 25?',
    razoes: [
      'Porque camiseta costuma custar uns R$ 25.',
      'Porque 25 + 25 = 50.',
      'Conferindo: 25 + 25 + 6 = 56, o total da nota.',
    ],
    certa: 2,
    porques: {
      0: 'Costume não prova: com um total de R$ 66, cada uma sairia R$ 30.',
      1: 'Isso confere só as camisetas. A nota tem o boné: é preciso ver se dá 56.',
    },
    festa: 'Isso! Cada peça vale 5: 5 + 5 + 6 = 16.',
    dica: 'Tire um cubinho de um lado e depois um do outro. A balança fica reta.',
    rever: 'No vídeo: duas peças e mais 6 dão 16. Retire 6: sobram 10. Divida por duas peças: 5.',
    plano: ['Tirar o 6', 'Repartir', 'Conferir'],
  },
  '48-2': {
    prever: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
    opcoes: ['Menos', 'Mais'],
    previsao: 0,
    contexto:
      'Num café, 2 cafés custam R$ 12, e 1 café com 1 pão de queijo, R$ 10. Quanto custam 2 pães de queijo e 1 café?',
    metodos: [
      'Pedir e ver quanto dá no caixa',
      'Somar as contas: 12 + 10 = 22',
      'Achar o café, depois o pão de queijo',
    ],
    metodo: 2,
    falasMetodos: [
      'Faz sentido na vida, mas não responde: dá para saber antes, pelas contas que você já tem.',
      '22 junta 3 cafés e 1 pão de queijo, não o pedido. Ache primeiro o valor de cada item.',
      'É a mesma matemática da aula: café 12 ÷ 2 = 6; pão 10 − 6 = 4. 4 + 4 + 6 = R$ 14.',
    ],
    pergunta: 'Por que dá para confiar nos valores?',
    razoes: [
      'Porque o pão de queijo é mais barato que o café.',
      'Café 6 e pão 4 conferem as duas contas: 6 + 6 = 12 e 6 + 4 = 10.',
      'Porque 6 + 4 = 10 confere a segunda conta.',
    ],
    certa: 1,
    porques: {
      0: 'Mais barato não dá o valor: R$ 3 ou R$ 5 também seriam, e não fecham os R$ 10.',
      2: 'Uma conta só não basta: 5 e 5 também dão 10, mas 2 cafés de 5 não dão 12.',
    },
    festa: 'Estrela 8 e lua 5 em todas as pistas. A pista 3 dá 18.',
    dica: 'Na pista 1 só há estrelas: duas iguais que dão 16.',
    rever:
      'No vídeo: estrela mais estrela vale 14, cada estrela 7. Estrela mais lua vale 11: a lua vale 4.',
    plano: ['Achar a estrela', 'Achar a lua', 'Conferir a pista 3'],
  },
  '49-1': {
    prever: '31 peças em caixas de 5: bastam 6 caixas?',
    opcoes: ['Bastam', 'Precisa mais'],
    previsao: 1,
    contexto:
      'Uma obra precisa de 50 sacos de cimento, e a picape leva no máximo 8 sacos por viagem. Quantas viagens são precisas?',
    metodos: [
      '50 ÷ 8 dá 6: fazer 6 viagens',
      'Encher a picape o quanto der e ver',
      'Dividir e dar uma viagem para a sobra',
    ],
    metodo: 2,
    falasMetodos: [
      '6 viagens levam 48 sacos. Ficam 2 no depósito: o resto também precisa ir.',
      'Faz sentido na vida, mas não responde: dá para saber antes quantas viagens marcar.',
      'É a mesma matemática da aula: 6 × 8 = 48, sobram 2. Mais 1 viagem: são 7.',
    ],
    pergunta: 'Por que são 7, e não 6?',
    razoes: [
      'Porque a divisão sempre se arredonda para cima.',
      'Os 2 sacos que sobram também precisam ir: o resto pede mais uma viagem.',
      'Porque 7 é o mais perto de 50 ÷ 8.',
    ],
    certa: 1,
    porques: {
      0: 'Nem sempre: com 48 sacos, 48 ÷ 8 = 6 exato, e 6 viagens bastam.',
      2: '50 ÷ 8 = 6,25: o mais perto é 6, e 6 viagens deixam 2 sacos para trás.',
    },
    festa: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
    dica: 'Toque numa caixa vazia: ela enche com 5. A sobra também precisa de caixa.',
    rever:
      'No vídeo: 31 peças, caixas de 5. 6 caixas guardam 30, mas sobra uma: é preciso a caixa 7.',
    plano: ['Encher caixas', 'Ver a sobra', 'Contar caixas'],
  },
  '49-2': {
    prever: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
    opcoes: ['Sobra', 'Fica certinho'],
    previsao: 0,
    contexto:
      'Um cartão de transporte tem R$ 47 de crédito, e cada passagem custa R$ 6. Quantas passagens inteiras dá para pagar?',
    metodos: [
      'Dividir e ver o que o resto significa',
      'Dar mais uma para o resto: 8',
      'Passar o cartão até ser recusado',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: 7 × 6 = 42, sobram R$ 5. O resto não paga outra: 7 passagens.',
      'Nas caixas, a sobra pedia mais uma. Aqui, R$ 5 não pagam uma passagem de R$ 6.',
      'Faz sentido na vida, mas não responde: dá para saber antes, sem ficar na catraca.',
    ],
    pergunta: 'O que garante as 7 passagens?',
    razoes: [
      'Na aula a resposta subiu, então aqui desce.',
      'Porque 47 ÷ 6 dá quase 8.',
      '7 × 6 = 42 cabe no crédito; a sobra de R$ 5 é menor que uma passagem.',
    ],
    certa: 2,
    porques: {
      0: 'Não é regra de subir ou descer: decide o que o resto significa em cada caso.',
      1: 'Quase 8 não paga 8: 8 passagens custam R$ 48, e o cartão tem R$ 47.',
    },
    festa: 'Isso! 7 caixas guardam 42. As 5 que sobram precisam da caixa 8.',
    dica: 'Encha caixas até não caber mais uma cheia. E as peças que sobram?',
    rever: 'No vídeo: 6 caixas guardavam 30 e sobrava uma peça. A sobra também precisou de caixa.',
    plano: ['Encher caixas', 'Ver a sobra', 'Contar caixas'],
  },
  '50-1': {
    prever: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
    opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
    previsao: 1,
    contexto:
      'A bagagem de um voo pode ter até 23 kg. A mala já pesa 21800 g. Quantos gramas ainda dá para colocar?',
    metodos: [
      'Subtrair direto: 21800 − 23',
      'Ir colocando até a balança acusar',
      'Passar 23 kg para gramas e subtrair',
    ],
    metodo: 2,
    falasMetodos: [
      'Isso mistura kg com g, e o resultado não tem sentido. Primeiro, 23 kg = 23000 g.',
      'Faz sentido na vida, mas não responde: a pergunta é quantos gramas ainda cabem.',
      'É a mesma matemática da aula: 23000 − 21800 = 1200. Ainda cabem 1200 g.',
    ],
    pergunta: 'Por que dá para confiar nos 1200 g?',
    razoes: [
      'Porque 1200 g parece razoável para uma mala.',
      'As duas medidas estão em gramas antes da conta: 23 kg = 23000 g.',
      'Porque é só tirar o número menor do maior.',
    ],
    certa: 1,
    porques: {
      0: 'Parecer não garante: com 22500 g na mala, caberiam só 500 g.',
      2: '21800 − 23 também tira o menor do maior e dá 21777: unidades misturadas.',
    },
    festa: 'Isso! 6000 − 5650 = 350. A caixa ainda recebe 350 g.',
    dica: '1 kg são 1000 g. Ponha pesos até o ponteiro chegar na linha vermelha.',
    rever: 'No vídeo: a caixa aguenta 6 kg e já tem 5650 g. O limite é 6000 g: sobram 350 g.',
    plano: ['Tudo em gramas', 'Completar até o limite', 'Quanto falta'],
  },
  '50-2': {
    prever: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
    opcoes: ['Mais que antes', 'Menos que antes'],
    previsao: 0,
    contexto:
      'Uma receita para vender na feira pede 2 L de leite. Você tem 3 caixas de 500 mL. Quantos mL faltam?',
    metodos: [
      'Passar 2 L para 2000 mL e comparar',
      'Ver que 3 caixas passam de 2 litros',
      'Comprar mais uma caixa por garantia',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: 3 × 500 = 1500 mL, e 2000 − 1500 = 500 mL faltam.',
      '3 é mais que 2, mas são caixas de 500 mL: 1500 mL ainda é menos que 2000 mL.',
      'Faz sentido na vida, mas não responde: a pergunta é quantos mL faltam.',
    ],
    pergunta: 'O que garante que faltam 500 mL?',
    razoes: [
      'Porque uma caixa a mais sempre resolve.',
      'Porque litro e mililitro valem o mesmo.',
      'Tudo em mL: 2 L = 2000 mL e 3 × 500 = 1500 mL; a diferença é 500.',
    ],
    certa: 2,
    porques: {
      0: 'Comprar não é a conta: se a receita pedisse 3 L, faltariam 1500 mL.',
      1: 'Não valem: 1 L tem 1000 mL. Sem converter, 2 e 1500 não se comparam.',
    },
    festa: 'Isso! 3 kg são 3000 g. Cabem mais 525 g.',
    dica: 'Primeiro passe os quilos para gramas. Depois complete até a linha.',
    rever: 'No vídeo: 6 kg viraram 6000 g. Depois, 6000 menos o que já estava na caixa.',
    plano: ['Tudo em gramas', 'Completar até o limite', 'Quanto falta'],
  },
  '51-1': {
    prever: 'O evento passa das 10h por mais ou menos de 1 hora?',
    opcoes: ['Mais de 1 hora', 'Menos'],
    previsao: 0,
    contexto: 'O último ônibus sai às 22h35 e a viagem dura 50 minutos. A que horas ele chega?',
    metodos: [
      'Somar como número: 22h85',
      '25 min até as 23h, depois mais 25',
      'Pedir para avisarem quando chegar',
    ],
    metodo: 1,
    falasMetodos: [
      '85 minutos não cabem num horário: 60 minutos viram 1 hora. Chega às 23h25.',
      'É a mesma matemática da aula: 25 até as 23h e sobram 25. Chega às 23h25.',
      'Faz sentido na vida, mas não responde: a pergunta é a hora da chegada.',
    ],
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Parar na hora cheia faz a troca de 60 minutos por 1 hora.',
      'Porque viagem de noite termina antes da meia-noite.',
      'Porque minutos se somam como centavos.',
    ],
    certa: 0,
    porques: {
      1: 'Não há essa regra: com 90 minutos de viagem, chegaria à 0h05.',
      2: 'Não: 100 centavos fazem 1 real, mas 60 minutos fazem 1 hora.',
    },
    festa: 'Isso! 15 minutos até as 10h. Depois das 10h: 90 − 15 = 75 minutos.',
    dica: 'Ande até a linha das 10h. Quanto andou até ela?',
    rever: 'No vídeo: começa às 9h45 e dura 90 minutos. Faltam 15 para as dez. 90 menos 15: 75.',
    plano: ['Até as 10h', 'O que passa das 10h'],
  },
  '51-2': {
    prever: 'O filme passa das 15h por mais de 1 hora?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    contexto:
      'O prazo de 10 dias para entregar documentos começa a contar em 26 de abril. Em que dia ele termina?',
    metodos: [
      'Contar como se abril tivesse 31 dias',
      'Esperar a empresa avisar o vencimento',
      '4 dias até 30 de abril, depois mais 6',
    ],
    metodo: 2,
    falasMetodos: [
      'Abril tem 30 dias. Com 31, daria 5 de maio, um dia antes do certo.',
      'Faz sentido na vida, mas não responde: a pergunta é em que dia o prazo termina.',
      'É a mesma matemática da aula: 4 dias fecham abril e sobram 6. Termina em 6 de maio.',
    ],
    pergunta: 'O que garante o dia 6 de maio?',
    razoes: [
      'Prazos sempre terminam no começo do mês.',
      'Abril tem 30 dias: 4 fecham o mês, e os 6 que restam caem em maio.',
      'Porque 26 + 10 = 36, e basta tirar 30.',
    ],
    certa: 1,
    porques: {
      0: 'Não há essa regra: 10 dias a partir de 5 de abril terminam em 15 de abril.',
      2: 'Tirar 30 só vale em mês de 30 dias: de 26 de março, que tem 31, cai em 5 de abril.',
    },
    festa: 'Isso! 10 minutos até as 15h. Depois: 100 − 10 = 90 minutos.',
    dica: 'Primeiro até as 15h. Depois conte o que passa das 15h.',
    rever: 'No vídeo: faltam 15 minutos para as dez. Depois, 90 menos 15.',
    plano: ['Até as 15h', 'O que passa das 15h'],
  },
  '52-1': {
    prever: 'O retângulo mais comprido, 1 × 12, tem o menor contorno?',
    opcoes: ['Tem', 'Não tem'],
    previsao: 1,
    contexto:
      'Um celular de R$ 1.200 pode ser pago à vista com 10% de desconto, em 3 × R$ 400 ou em 12 × R$ 105. Qual sai mais barato?',
    metodos: [
      'Calcular o total de cada opção e comparar',
      'Escolher a parcela que cabe no mês',
      'Escolher a menor parcela: 12 × R$ 105',
    ],
    metodo: 0,
    falasMetodos: [
      'É a mesma matemática da aula: R$ 1.080, R$ 1.200 e R$ 1.260. À vista é o menor.',
      'Faz sentido na vida, mas não responde: a pergunta é qual sai mais barato no total.',
      '105 é a menor parcela, mas 12 × 105 = R$ 1.260, o total mais caro.',
    ],
    pergunta: 'O que garante que não há opção melhor?',
    razoes: [
      'Desconto à vista é sempre a melhor escolha.',
      'A menor parcela pesa menos no bolso.',
      'As 3 opções foram calculadas e comparadas; o menor total é R$ 1.080.',
    ],
    certa: 2,
    porques: {
      0: 'Nem sempre: 1% à vista dá R$ 1.188, mais caro que 10 × R$ 115 = R$ 1.150.',
      1: 'Pesa menos por mês, mas 12 × 105 = R$ 1.260 no total, a opção mais cara.',
    },
    festa: 'Isso! 3 × 4 tem o menor contorno: 14. Conferimos todas as escolhas.',
    dica: 'Mude as linhas uma de cada vez. Guarde cada retângulo novo.',
    rever: 'No vídeo: com 12 quadradinhos, 1 × 12, 2 × 6 e 3 × 4. Contornos 26, 16 e 14.',
    plano: ['Listar todos', 'Medir o contorno', 'Escolher o menor'],
  },
  '52-2': {
    prever: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    contexto:
      'Uma obra precisa de 7 sacos de cimento. O saco custa R$ 40, e o pacote com 3 sacos, R$ 105. Qual é o menor gasto?',
    metodos: [
      'Levar 3 pacotes: o pacote é mais barato',
      'Testar 0, 1, 2 e 3 pacotes e somar',
      'Comprar o que o pedreiro costuma pedir',
    ],
    metodo: 1,
    falasMetodos: [
      '3 pacotes dão 9 sacos por R$ 315 e sobram 2. Com 2 pacotes e 1 saco, sai R$ 250.',
      'É a mesma matemática da aula: R$ 280, 265, 250 e 315. 2 pacotes e 1 saco: R$ 250.',
      'Faz sentido na vida, mas não responde: a pergunta é o menor gasto para 7 sacos.',
    ],
    pergunta: 'Por que R$ 250 é o menor?',
    razoes: [
      'Todas as escolhas, de 0 a 3 pacotes, foram testadas.',
      'Porque usar mais pacotes sempre economiza.',
      'Porque R$ 250 é um número redondo.',
    ],
    certa: 0,
    porques: {
      1: '3 pacotes custam R$ 315, mais que 2 pacotes e 1 saco: sobra cimento pago.',
      2: 'Ser redondo não prova nada: 280 também é, e é o gasto com 7 sacos avulsos.',
    },
    festa: 'Isso! 4 × 6 tem o menor contorno: 20. Nenhum é melhor.',
    dica: 'Teste todas as linhas. Só guarde os que fecham retângulo.',
    rever: 'No vídeo: liste todos os pares de lados. Como todos foram vistos, 14 é o menor.',
    plano: ['Listar todos', 'Medir o contorno', 'Escolher o menor'],
  },
}

const CHAVES = Object.keys(PROTO)
const todos = () =>
  Object.entries(RR3_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => {
      const chave = `${aula}-${index + 1}`
      const proto = PROTO[chave]
      if (!proto) throw new Error(`Sem protótipo: ${chave}`)
      return { chave, aula: Number(aula), m: (index + 1) as 1 | 2, item, proto }
    }),
  )
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}
const outraPrevisao = (proto: Proto) => proto.opcoes.findIndex((_, i) => i !== proto.previsao)

describe('aulas do Realizador que reaproveitam o Visionário (rr3)', () => {
  test('as quinze aulas, com os dois momentos, no catálogo, com a mecânica e o tema do módulo', () => {
    expect(Object.keys(RR3_AULAS).map(Number)).toEqual([
      36, 37, 38, 40, 41, 42, 43, 44, 45, 47, 48, 49, 50, 51, 52,
    ])
    expect(CHAVES).toHaveLength(30)
    for (const [aula, pair] of Object.entries(RR3_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_REALIZADOR_BASE[Number(aula)]).toBe(pair as never)
      expect(temaRealizador(Number(aula))).toBe(esperado?.tema as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(esperado?.tema as never)
        for (const chave of ['porque', 'revisao', 'fronteira']) {
          expect(chave in item.config).toBe(false)
          expect(chave in item.solution).toBe(false)
        }
        expect(config.situacao).toBeDefined()
        expect(sol(item).situacao).toBeDefined()
      }
    }
  })

  test('as falas, a dica, o "No vídeo:", o plano e a festa são os do protótipo', () => {
    for (const { chave, item, proto } of todos()) {
      expect(item.hints.join(' '), chave).toBe(proto.dica)
      expect(item.rever, chave).toBe(proto.rever)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(cfg(item).plano, chave).toEqual(proto.plano)
      expect(sol(item).explanation, chave).toBe(proto.festa)
    }
  })

  test('o brinquedo, os números e as falas são os do Visionário; mudam o tema, a previsão e o passo', () => {
    for (const { chave, aula, m, item } of todos()) {
      const base = baseDe(aula, m)
      expect(cfg(base).tema).toMatch(/^#[0-9a-f]{6}$/)
      expect((base.config as Record<string, unknown>).fronteira).toBeDefined()
      const fora = ['tema', 'previsao', 'fronteira', 'situacao']
      expect(sem(item.config, fora), chave).toEqual(sem(base.config, fora))
      expect(sem(item.solution, fora), chave).toEqual(sem(base.solution, fora))
      expect(item.prompt, chave).toBe(base.prompt)
      expect(item.hints, chave).toEqual(base.hints)
      // Só o "No vídeo:" do momento 2 de R43 e R45 muda (o vídeo do Realizador é outro).
      expect(item.rever, chave).toBe(REVER_NOVO[chave] ?? base.rever)
      if (REVER_NOVO[chave]) expect(item.rever).not.toBe(base.rever)
    }
  })

  test('R45: a verificação (2 moedas, 3/4) é o momento 1; dois dados com soma 7, o momento 2', () => {
    const [m1, m2] = RR3_AULAS[45] ?? []
    if (!m1 || !m2) throw new Error('Sem a R45')
    expect(m1.config).toMatchObject({ objeto: 'moedas' })
    expect(m2.config).toMatchObject({ objeto: 'dados', soma: 7 })
    expect(sol(m1).explanation).toContain('3/4')
    expect(sol(m2).explanation).toContain('6/36')
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution), chave).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chave of ['porque', 'revisaoLinha', 'fronteiraCaso'])
        expect(chave in start.play).toBe(false)
      const learner = JSON.stringify(
        toLearnerActivityInteraction(
          ActivityInteractionDefinitionSchema.parse({
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: item.prompt,
            hints: item.hints,
            config: item.config,
            solution: item.solution,
          }),
        ),
      )
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('"falas"')
      expect(learner).not.toContain('"falasMetodos"')
      expect(learner).not.toContain('"metodo"')
      expect(learner).not.toContain('"certa"')
      expect(learner).not.toContain('"certo"')
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('a previsão e a situação nova são as do protótipo, com as falas exatas', () => {
    for (const { chave, item, proto } of todos()) {
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao, chave).toEqual({ pergunta: proto.prever, opcoes: proto.opcoes })
      expect(solution.previsao, chave).toBe(proto.previsao)
      // Nenhum protótipo destas aulas tem `perg1`: a situação abre com o pedido do kit.
      expect(config.situacao, chave).toEqual({
        contexto: proto.contexto,
        metodos: proto.metodos,
        pergunta: proto.pergunta,
        razoes: proto.razoes,
      })
      expect(solution.situacao.metodo, chave).toBe(proto.metodo)
      expect(solution.situacao.falasMetodos, chave).toEqual(proto.falasMetodos)
      expect(solution.situacao.certa, chave).toBe(proto.certa)
      for (const [i, porque] of Object.entries(proto.porques))
        expect(solution.situacao.falas[Number(i)], chave).toBe(porque)
      // A fala da razão certa é a festa do momento.
      expect(solution.situacao.falas[proto.certa], chave).toBe(proto.festa)
      expect(proto.falasMetodos[proto.metodo]).toMatch(/^É a mesma (matemática|ideia) da aula/)
    }
    // O caminho certo e a razão certa mudam de lugar entre os momentos de cada aula.
    for (const [aula, [m1, m2]] of Object.entries(RR3_AULAS)) {
      expect(sol(m1).situacao.metodo, aula).not.toBe(sol(m2).situacao.metodo)
      expect(sol(m1).situacao.certa, aula).not.toBe(sol(m2).situacao.certa)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caminho', () => {
    for (const { chave, item, proto } of todos()) {
      const jogada = vence(chave)
      expect(check(item, {}), chave).toMatchObject({
        result: 'not_yet',
        feedback: proto.prever,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, jogada), chave).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, { ...jogada, previsao: proto.previsao }), chave).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outraPrevisao(proto) }), chave).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-diferente'],
      })
    }
  })

  test('o caminho errado devolve a fala dele; o certo pede a razão; a errada, o porquê; a certa passa', () => {
    for (const { chave, item, proto } of todos()) {
      const jogada = { ...vence(chave), previsao: proto.previsao }
      for (const i of [0, 1, 2]) {
        if (i === proto.metodo) continue
        const metodo = { ...jogada, situacaoMetodo: i }
        expect(check(item, metodo), chave).toEqual({
          result: 'not_yet',
          feedback: proto.falasMetodos[i] ?? '',
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
        // Tocar num caminho decide na hora.
        expect(decides(item, jogada, metodo)).toBe(true)
      }
      const achou = { ...jogada, situacaoMetodo: proto.metodo }
      expect(check(item, achou), chave).toEqual({
        result: 'not_yet',
        feedback: proto.falasMetodos[proto.metodo] ?? '',
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      expect(decides(item, jogada, achou)).toBe(true)
      for (const [i, porque] of Object.entries(proto.porques)) {
        const razao = { ...achou, situacaoRazao: Number(i) }
        expect(check(item, razao), chave).toEqual({
          result: 'not_yet',
          feedback: porque,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, razao)).toBe(true)
      }
      const certa = { ...achou, situacaoRazao: proto.certa }
      expect(check(item, certa), chave).toMatchObject({ result: 'passed', feedback: proto.festa })
      expect(decides(item, achou, certa)).toBe(true)
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // Com a outra previsão, a comparação muda e o resto é igual.
      expect(check(item, { ...achou, previsao: outraPrevisao(proto) }).marks).toEqual([
        'situacao',
        'situacao-razao',
        'previsao-diferente',
      ])
    }
  })

  test('os erros do brinquedo continuam com os porquês do Visionário (depois da previsão)', () => {
    for (const { chave, item, proto } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        // Antes da previsão, o que falta é a previsão.
        expect(check(item, jogada), chave).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: proto.previsao })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks ?? [], chave).not.toContain('situacao')
        // Com o brinquedo errado, tocar no caminho certo não adianta.
        expect(
          check(item, { ...jogada, previsao: proto.previsao, situacaoMetodo: proto.metodo })
            .feedback,
          chave,
        ).toBe(fala)
      }
    }
  })

  test('a previsão, o caminho e a razão fora das opções não entram; porquê, revisão e fronteira também não', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      const invalida = (patch: Patch) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: opcoes })
      invalida({ situacaoMetodo: 3 })
      invalida({ situacaoRazao: 3 })
      invalida({ porque: 0 })
      invalida({ revisaoLinha: 0 })
      invalida({ fronteiraCaso: 0 })
    }
  })
})
