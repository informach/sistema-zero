import { describe, expect, test } from 'bun:test'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { conCicloMesmo, conCicloRegua } from '../src/activity-games/explorador/k1'
import { tabelaContas } from '../src/activity-games/explorador/k2'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

type Patch = Record<string, unknown>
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
  Object.fromEntries(Object.entries(obj).filter(([chave]) => !chaves.includes(chave)))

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

/** Cada aula do grupo: a aula do Visionário de onde vem o brinquedo e a mecânica. */
const AULAS: Readonly<Record<number, Readonly<{ visionario: number; mecanica: string }>>> = {
  1: { visionario: 1, mecanica: 'aula_con_casas' },
  2: { visionario: 3, mecanica: 'aula_con_ciclo' },
  7: { visionario: 12, mecanica: 'aula_con_tabela' },
  12: { visionario: 3, mecanica: 'aula_con_ciclo' },
  13: { visionario: 13, mecanica: 'aula_con_caixas' },
  15: { visionario: 2, mecanica: 'aula_con_fracoes' },
  18: { visionario: 12, mecanica: 'aula_con_tabela' },
  19: { visionario: 21, mecanica: 'aula_con_pistas' },
  21: { visionario: 4, mecanica: 'aula_con_escala' },
  24: { visionario: 5, mecanica: 'aula_inv_sinais' },
  26: { visionario: 3, mecanica: 'aula_con_ciclo' },
  30: { visionario: 12, mecanica: 'aula_con_tabela' },
  39: { visionario: 21, mecanica: 'aula_con_pistas' },
  46: { visionario: 21, mecanica: 'aula_con_pistas' },
}
/** O tema de cada aula, como no protótipo (`tema(n)`: um por módulo de 4 aulas). */
const TEMA: Readonly<Record<number, string>> = {
  1: '#2b3d6e',
  2: '#2b3d6e',
  7: '#1b5cf3',
  12: '#0b7a3e',
  13: '#7036a7',
  15: '#7036a7',
  18: '#b5470a',
  19: '#b5470a',
  21: '#0b6e8a',
  24: '#0b6e8a',
  26: '#a51957',
  30: '#8a5a00',
  39: '#a3271f',
  46: '#6b4fa0',
}
/**
 * O que o protótipo do Realizador mudou no momento de base (além do tema, da previsão e da
 * situação): os textos (1ª fala, dica, “No vídeo:” e festa) e as chaves da config e da solução.
 */
const MUDOU: Readonly<
  Record<string, Readonly<{ textos: boolean; config: string[]; solution: string[] }>>
> = {
  '12-1': {
    textos: true,
    config: ['posicao', 'sobraZero'],
    solution: ['figura', 'registro', 'realce', 'porques'],
  },
  '18-1': { textos: true, config: ['simbolos', 'molduras'], solution: ['lacunas', 'proximos'] },
  '26-1': {
    textos: true,
    config: ['posicao', 'mesmo', 'plano'],
    solution: ['figura', 'registro', 'realce', 'porques', 'mesmo'],
  },
  '30-1': {
    textos: true,
    config: ['simbolos', 'molduras', 'proibido', 'contas', 'registro', 'plano'],
    solution: ['lacunas', 'proximos'],
  },
}

// As jogadas do brinquedo que chegam ao fim.
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const fracoes1 = { corte: 6, metade: 'direita', cortes: [2, 4], terco: 2 }
const fracoes2 = { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4 }
const ciclo7 = { marcados: [0, 1, 2], blocos: 7, parou: true }
const ciclo8 = { marcados: [0, 1, 2], blocos: 8, parou: true }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const escala2 = { regua: true, medida: 3, tocados: [0, 1, 2] }
const cheiaTabela1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
const cheiaTabela2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)
/** R18: 3 × 6 sem o proibido (linha 1, coluna 2: a casa 8). */
const cheiaTabela18 = Array.from({ length: 18 }, (_, k) => k).filter((k) => k !== 8)
/** R30: 5 × 3, todo par vale. */
const cheiaTabela30 = Array.from({ length: 15 }, (_, k) => k)
const seteCaixas = em(0, 1, 0, 1, 0, 1, 1)
const trezeCaixas = em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2)
const pistas1 = { leu: true, olhou: true, conclusao: 'listrado', desenho: 'listrado' }
const pistas2 = {
  cartoes: [
    cartao('triangulo', 'liso'),
    cartao('triangulo', 'listrado'),
    cartao('circulo', 'liso'),
    cartao('quadrado', 'listrado'),
  ],
}

const VENCE: Readonly<Record<string, Patch>> = {
  '1-1': { casas: [2, 0, 1], registro: [430] },
  '1-2': { casas: [2, 0, 1] },
  '2-1': { ...ciclo7, registro: [2], figura: 'circulo' },
  '2-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '7-1': { casas: cheiaTabela1, registro: [10, 9] },
  '7-2': { casas: cheiaTabela2, registro: [15] },
  '12-1': { ...ciclo8, registro: [0], figura: 'quadrado' },
  '12-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '13-1': { postas: seteCaixas, registro: [6, 7] },
  '13-2': { postas: trezeCaixas, registro: [13] },
  '15-1': { ...fracoes1, registro: [6, 2, 4] },
  '15-2': { ...fracoes2, registro: [8] },
  '18-1': { casas: cheiaTabela18, registro: [18, 17] },
  '18-2': { casas: cheiaTabela2, registro: [15] },
  '19-1': pistas1,
  '19-2': pistas2,
  '21-1': { ...escala1, registro: [6000, 60] },
  '21-2': { ...escala2, registro: [120] },
  '24-1': { A: 2, B: 2, registro: [36, 36] },
  '24-2': { A: 3, B: 2, registro: [48] },
  '26-1': { ...ciclo8, registro: [1], figura: 'estrela', mesmo: 28 },
  '26-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '30-1': { casas: cheiaTabela30, registro: [15] },
  '30-2': { casas: cheiaTabela2, registro: [15] },
  '39-1': pistas1,
  '39-2': pistas2,
  '46-1': pistas1,
  '46-2': pistas2,
}

/** Os erros dos brinquedos que não mudaram (os da base, iguais nos protótipos rNN.py e vNN.py). */
const ERROS_BASE = {
  casas1: [
    [{ casas: [0, null, null] }, 'Para o maior número, a centena recebe o maior cartão.'],
    [
      { casas: [2, 0, 1], registro: [7] },
      '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
    ],
    [{ casas: [2, 0, 1], registro: [403] }, 'Leia na ordem das casas: centena, dezena, unidade.'],
  ],
  casas2: [
    [
      { casas: [2, 1, 0] },
      '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
    ],
  ],
  ciclo1: [
    [{ ...ciclo7, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 24.'],
    [{ ...ciclo7, registro: [2], figura: 'estrela' }, 'Sobra 2: é o 2º do bloco.'],
  ],
  ciclo2: [
    [{ blocos: 10, parou: true, figura: 'estrela' }, 'Sobra zero: a posição 30 fecha o 10º bloco.'],
    [{ blocos: 10, parou: true, figura: 'circulo' }, 'Círculo fica no meio do bloco.'],
  ],
  tabela1: [
    [
      { casas: cheiaTabela1, registro: [7] },
      '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
    ],
  ],
  tabela2: [[{ casas: cheiaTabela2, registro: [16] }, '16 é a tabela toda. Um par é proibido.']],
  caixas1: [
    [{ postas: seteCaixas, registro: [6, 6] }, 'Com 6 dá para não ter 4. Conte a peça a mais.'],
  ],
  caixas2: [[{ postas: trezeCaixas, registro: [12] }, 'Com 12 todas ficam com 3.']],
  fracoes1: [
    [{ ...fracoes1, registro: [6, 4] }, '4 é o terço de 12. O inteiro agora é o resto: 6.'],
    [{ ...fracoes1, registro: [6, 2, 6] }, 'Falta tirar o terço que você usou.'],
  ],
  fracoes2: [
    [{ ...fracoes2, registro: [4] }, 'O terço é do resto, 12 peças, não das 24.'],
    [{ ...fracoes2, registro: [12] }, 'Essa é a metade. Falta usar um terço do resto.'],
  ],
  pistas1: [
    [
      { leu: true, olhou: true, conclusao: 'liso' },
      'Liso não pode: a regra vale para todo triângulo.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'nao' },
      'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
    ],
  ],
  pistas2: [
    [{ cartoes: [cartao('triangulo', 'liso')] }, 'Quebra a regra: todo triângulo é listrado.'],
  ],
  escala1: [
    [{ regua: true, medida: 2 }, 'O segmento passa do 2. Olhe na régua onde ele termina.'],
    [{ ...escala1, registro: [6000, 600] }, '1 m tem 100 cm, não 10.'],
  ],
  escala2: [
    [{ ...escala2, registro: [12000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala2, registro: [1200] }, '1 m tem 100 cm, não 10.'],
  ],
  sinais1: [
    [{ A: 2, registro: [30] }, 'A toca a cada 12 s: some 12 ao 24.'],
    [{ A: 2, B: 2, registro: [36, 216] }, '12 × 18 também é um encontro, mas não o primeiro.'],
  ],
  sinais2: [
    [{ A: 2, B: 2, registro: [384] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [40] }, 'Somar não dá o encontro: A não toca aos 40.'],
  ],
} satisfies Record<string, readonly (readonly [Patch, string])[]>

/** Erros do brinquedo de cada momento: a jogada e o porquê exato (os do protótipo rNN.py). */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '1-1': ERROS_BASE.casas1,
  '1-2': ERROS_BASE.casas2,
  '2-1': ERROS_BASE.ciclo1,
  '2-2': ERROS_BASE.ciclo2,
  '7-1': [
    ...ERROS_BASE.tabela1,
    [
      { casas: cheiaTabela1, registro: [9] },
      '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [{ casas: cheiaTabela1, registro: [10, 10] }, '10 conta o proibido também. Tire ele.'],
  ],
  '7-2': ERROS_BASE.tabela2,
  '12-1': [
    [
      { ...ciclo8, registro: [3] },
      'Com mais 3 seria outro bloco, até o 27. O 8º bloco já chega ao 24.',
    ],
    [{ ...ciclo8, registro: [1] }, 'Veja onde termina o 8º bloco. Passa alguma posição até o 24?'],
    [
      { ...ciclo8, registro: [0], figura: 'estrela' },
      'Sobra 0 não é o começo: o 24 fecha o 8º bloco. A estrela volta no 25.',
    ],
    [
      { ...ciclo8, registro: [0], figura: 'circulo' },
      'Círculo fica no meio do bloco. Sobra 0: o 24 fecha o bloco.',
    ],
  ],
  '12-2': ERROS_BASE.ciclo2,
  '13-1': ERROS_BASE.caixas1,
  '13-2': ERROS_BASE.caixas2,
  '15-1': ERROS_BASE.fracoes1,
  '15-2': ERROS_BASE.fracoes2,
  '18-1': [
    [
      { casas: cheiaTabela18, registro: [9] },
      '3 mais 6 conta as peças, não os pares. Cada linha tem 6 casas.',
    ],
    [
      { casas: cheiaTabela18, registro: [17] },
      '17 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [{ casas: cheiaTabela18, registro: [20] }, 'Conte as casas: 3 linhas de 6.'],
    [{ casas: cheiaTabela18, registro: [18, 18] }, '18 conta o proibido também. Tire só ele.'],
    [{ casas: cheiaTabela18, registro: [18, 16] }, 'Só um par é proibido. Tire só ele, não dois.'],
    [{ casas: cheiaTabela18, registro: [18, 12] }, 'Confira: 18 menos o par proibido.'],
  ],
  '18-2': ERROS_BASE.tabela2,
  '19-1': ERROS_BASE.pistas1,
  '19-2': ERROS_BASE.pistas2,
  '21-1': ERROS_BASE.escala1,
  '21-2': ERROS_BASE.escala2,
  '24-1': ERROS_BASE.sinais1,
  '24-2': ERROS_BASE.sinais2,
  '26-1': [
    [{ ...ciclo8, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 27.'],
    [
      { ...ciclo8, registro: [0] },
      'Os blocos param no 24, e o 25 vem depois: sobra alguma posição.',
    ],
    [{ ...ciclo8, registro: [2] }, 'De 24 até 25 faltam quantas?'],
    [{ ...ciclo8, registro: [1], figura: 'circulo' }, 'Sobra 1: é o 1º do bloco, não o 2º.'],
    [
      { ...ciclo8, registro: [1], figura: 'quadrado' },
      'O quadrado fecha o bloco. Sobra 1: é o 1º.',
    ],
    [
      { ...ciclo8, registro: [1], figura: 'estrela', mesmo: 26 },
      '26 − 25 = 1: anda 1 dentro do bloco. É círculo.',
    ],
    [
      { ...ciclo8, registro: [1], figura: 'estrela', mesmo: 27 },
      '27 − 25 = 2: anda 2 dentro do bloco. É quadrado.',
    ],
    [
      { ...ciclo8, registro: [1], figura: 'estrela', mesmo: 29 },
      '29 − 25 = 4: um bloco e mais 1. É círculo.',
    ],
    [
      { ...ciclo8, registro: [1], figura: 'estrela', mesmo: 30 },
      '30 − 25 = 5, que não é múltiplo de 3. O 30 fecha bloco: quadrado.',
    ],
  ],
  '26-2': ERROS_BASE.ciclo2,
  '30-1': [
    [
      { casas: cheiaTabela30, registro: [8] },
      '5 mais 3 conta as peças, não os pares. Cada linha tem 3 casas.',
    ],
    [{ casas: cheiaTabela30, registro: [3] }, '3 é uma linha só. São 5 linhas de 3.'],
    [{ casas: cheiaTabela30, registro: [5] }, '5 são os símbolos. Cada um faz 3 pares.'],
    [{ casas: cheiaTabela30, registro: [14] }, 'Conte as casas: 5 linhas de 3.'],
  ],
  '30-2': ERROS_BASE.tabela2,
  '39-1': ERROS_BASE.pistas1,
  '39-2': ERROS_BASE.pistas2,
  '46-1': ERROS_BASE.pistas1,
  '46-2': ERROS_BASE.pistas2,
}

/**
 * Cada momento como no protótipo (`gen-aulas-rea/rNN.py`): a 1ª fala, a dica, o “No vídeo:”, o
 * plano e a festa (`MSG`, `PLANO`); a previsão (`PREVER`) e a situação nova (`SITUACAO`): o
 * contexto, os caminhos e a fala de cada um, o caminho da mesma matemática, a pergunta, as razões,
 * a certa e o porquê de cada errada.
 */
type Proto = Readonly<{
  prompt: string
  dica: string
  rever: string
  plano: readonly string[]
  festa: string
  prever: string
  opcoes: readonly string[]
  previsao: number
  contexto: string
  metodos: readonly string[]
  falasMetodos: readonly string[]
  metodo: number
  pergunta: string
  razoes: readonly string[]
  certa: number
  porques: Readonly<Record<number, string>>
}>
const PROTO: Readonly<Record<string, Proto>> = {
  '1-1': {
    prompt: 'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
    dica: 'A casa das centenas vale mais: comece por ela, com o maior cartão.',
    rever: 'No vídeo: a maior ordem recebe 4, depois 3; zero fica na unidade. O maior é 430.',
    plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
    festa: 'Isso! 400 + 30 + 0 = 430, o maior número com 0, 3 e 4.',
    prever: 'Com 0, 3 e 4, o maior número vai passar de 400?',
    opcoes: ['Passa de 400', 'Não passa'],
    previsao: 0,
    contexto:
      'Um aplicativo pede um código de 3 dígitos usando 2, 7 e 0, cada um uma vez. Qual é o maior código possível?',
    metodos: [
      'Somar os dígitos: 2 + 7 + 0',
      'Pôr o maior dígito na casa que vale mais',
      'Usar um código fácil de lembrar',
    ],
    falasMetodos: [
      'Somar dá 9, mas a pergunta é a posição: cada casa vale diferente.',
      'É a mesma matemática da aula: 7 na centena, 2 na dezena, 0 na unidade. Dá 720.',
      'Faz sentido na vida, mas não responde: a pergunta é sobre o valor das casas.',
    ],
    metodo: 1,
    pergunta: 'Por que esse caminho dá o maior código?',
    razoes: [
      'Cada casa vale 10 vezes a da direita: o maior dígito rende mais à esquerda.',
      'Porque códigos sempre começam pelo maior dígito.',
      'Porque o zero não conta em nenhuma casa.',
    ],
    certa: 0,
    porques: {
      1: 'Não há essa regra: 270 também é um código. 720 é o maior por causa do valor das casas.',
      2: 'O zero conta: em 720 ele ocupa a unidade e mantém o 7 nas centenas.',
    },
  },
  '1-2': {
    prompt: 'Agora sem registro: forme o maior número com 0, 4 e 5.',
    dica: 'Siga o plano: o maior cartão na centena, depois a dezena.',
    rever: 'No vídeo: relacione cada algarismo ao valor da casa que ele ocupa.',
    plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
    festa: '540 é o maior. A maior casa ficou com o maior cartão.',
    prever: 'Agora o 3 vira 5. O maior número muda?',
    opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],
    previsao: 0,
    contexto:
      'Uma conta de R$ 405 vai ser paga com notas de 100, de 10 e moedas de 1, usando o mínimo de peças. Quantas notas de 100?',
    metodos: [
      'Contar os algarismos de 405: 3',
      'Pagar com o que estiver na carteira',
      'Ler o algarismo da casa das centenas',
    ],
    falasMetodos: [
      '3 é quantos algarismos há, não quantas notas de 100.',
      'Resolve na prática, mas não diz quantas notas de 100 o valor pede.',
      'É a mesma matemática da aula: o 4 está nas centenas. São 4 notas de 100.',
    ],
    metodo: 2,
    pergunta: 'O que garante que são 4 notas de 100?',
    razoes: [
      'O 4 é o maior algarismo de 405.',
      'O 4 está na casa das centenas: vale 4 × 100 = 400.',
      'O zero do meio pode ser ignorado.',
    ],
    certa: 1,
    porques: {
      0: 'Em 459 o maior é 9, e ele está na unidade: o que conta é a casa, não o tamanho.',
      2: 'Sem o zero, 405 viraria 45: o zero segura a casa das dezenas.',
    },
  },
  '2-1': {
    prompt:
      'Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete.',
    dica: 'Pule de bloco em bloco sem passar do 23. Depois veja quantas posições sobram.',
    rever: 'No vídeo: use o resto da posição na divisão por três. Na posição 23 fica o círculo.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
    prever: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
    opcoes: ['Começo', 'Meio', 'Fim'],
    previsao: 1,
    contexto:
      'Uma escala de trabalho repete manhã, tarde, noite, um turno por dia. O dia 1 é manhã. Qual turno cai no dia 23?',
    metodos: [
      'Dividir 23 por 3 e olhar a sobra',
      'Perguntar a quem já fez essa escala',
      'Olhar o último algarismo: 3 é noite',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 23 = 7 blocos de 3 + 2. Sobra 2: tarde.',
      'Faz sentido na vida, mas não responde: a escala tem regra, e a conta confere o dia.',
      'O algarismo final engana: o dia 13 também termina em 3 e cai de manhã.',
    ],
    metodo: 0,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'A escala recomeça a cada 3 dias: os blocos inteiros não mudam o turno.',
      'Porque 23 é um número ímpar.',
      'Porque dividir sempre resolve escala.',
    ],
    certa: 0,
    porques: {
      1: 'Ser ímpar não decide: o dia 21 também é ímpar e cai à noite.',
      2: 'Dividir por 7 daria outra sobra. Só serve dividir pelo tamanho do bloco: 3.',
    },
  },
  '2-2': {
    prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
    dica: 'Pule blocos até o 30. Se não sobrar nada, é o último do bloco.',
    rever: 'No vídeo: resto zero indica o terceiro símbolo do bloco.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
    prever: 'Na posição 30, o resto por 3 vai ser zero?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    contexto:
      'Na academia, a ficha repete perna, braço, costas, um treino por dia. O dia 1 é perna. Qual treino cai no dia 30?',
    metodos: [
      'Fazer o treino que der vontade no dia',
      'Sobra 0: volta ao começo, perna',
      'Dividir 30 por 3 e olhar a sobra',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a ficha tem ordem, e a conta diz o treino.',
      'Sobra 0 não é o 1º: o dia 30 fecha o 10º bloco. Perna volta no dia 31.',
      'É a mesma matemática da aula: 30 = 10 blocos de 3, sem sobra. Fecha o bloco: costas.',
    ],
    metodo: 2,
    pergunta: 'O que garante que o dia 30 é costas?',
    razoes: [
      'Porque 30 é múltiplo de 10.',
      'Sem sobra, o dia 30 fecha um bloco: é o último dele, costas.',
      'Porque o mês tem 30 dias.',
    ],
    certa: 1,
    porques: {
      0: 'Não decide: o dia 20 também é múltiplo de 10 e cai em braço.',
      2: 'O tamanho do mês não entra: num mês de 31 dias, o dia 30 também é costas.',
    },
  },
  '7-1': {
    prompt: 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
    dica: 'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
    rever: 'No vídeo: 2 símbolos e 5 molduras. Conte todos os pares e tire o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 10 pares ao todo, menos 1 proibido: 9.',
    prever: '2 símbolos e 5 molduras: há mais de 7 pares?',
    opcoes: ['Mais de 7', 'Até 7'],
    previsao: 0,
    contexto:
      'Uma lanchonete tem 3 tipos de pão e 4 recheios, mas o pão integral não vai com atum. Quantos lanches diferentes dá para montar?',
    metodos: [
      'Multiplicar 3 × 4 e pronto',
      'Montar só os lanches de costume',
      'Contar todos os pares e tirar o proibido',
    ],
    falasMetodos: [
      '3 × 4 = 12 conta também o integral com atum, que não pode sair. Falta conferir o proibido.',
      'Faz sentido na vida, mas não responde: o costume não conta todas as opções do cardápio.',
      'É a mesma matemática da aula: 3 × 4 = 12 pares, menos 1 proibido. São 11 lanches.',
    ],
    metodo: 2,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque cardápio de lanche sempre tem 11 opções.',
      'Cada pão vai com cada recheio uma vez; só o par proibido sai da conta.',
      'Porque basta somar 3 + 4 e tirar 1.',
    ],
    certa: 1,
    porques: {
      0: 'Não há essa regra: com 5 recheios seriam 3 × 5 − 1 = 14 lanches.',
      2: '3 + 4 − 1 = 6, mas um pão só já monta 4 lanches: somar conta peças, não pares.',
    },
  },
  '7-2': {
    prompt: 'Agora 4 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
    dica: 'Conte a tabela toda e tire só o proibido.',
    rever: 'No vídeo: conte todos os pares e retire só o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    prever: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      'Um técnico atende em 4 dias e 4 horários, mas sexta às 8h já está ocupado. Quantas opções de agendamento ainda existem?',
    metodos: [
      'Fazer a tabela dia × horário e riscar a ocupada',
      'Somar 4 dias + 4 horários',
      'Marcar no primeiro horário livre',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 4 × 4 = 16 opções, menos a ocupada. São 15.',
      '4 + 4 = 8 conta dias e horários, não os encontros: só a segunda já tem 4 opções.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas opções existem.',
    ],
    metodo: 0,
    pergunta: 'O que garante que são 15?',
    razoes: [
      'Porque 15 é ímpar, e um horário saiu.',
      'Porque 4 × 4 dá 15 opções.',
      'A tabela tem cada dia com cada horário uma vez; só a ocupada sai.',
    ],
    certa: 2,
    porques: {
      0: 'Ser ímpar não prova nada: com 2 horários ocupados seriam 14.',
      1: '4 × 4 = 16. É a sexta às 8h que sai e deixa 15.',
    },
  },
  '12-1': {
    prompt:
      'Estrela, círculo, quadrado... Qual fica na posição 24? Primeiro toque no bloco que se repete.',
    dica: 'Pule de bloco em bloco até o 24. Depois veja se sobra alguma posição.',
    rever:
      'No vídeo: use o resto da posição na divisão por três; resto zero indica o terceiro símbolo.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Isso! 24 = 8 blocos de 3 + 0. Sem sobra, o 24 fecha o bloco: quadrado.',
    prever: 'Até a posição 24, quantos blocos de 3 cabem inteiros?',
    opcoes: ['7 blocos', '8 blocos', '9 blocos'],
    previsao: 1,
    contexto:
      'Num prédio, a limpeza da escada é um rodízio de 4 andares: 1º, 2º, 3º, 4º e recomeça. A semana 1 é do 1º. Quem cuida na semana 24?',
    metodos: [
      'Sobra 0: é a vez do 1º andar',
      'Dividir 24 por 4 e olhar a sobra',
      'Esperar o aviso no grupo do prédio',
    ],
    falasMetodos: [
      'Sobra 0 não é o começo: a semana 24 fecha a 6ª volta. O 1º andar volta na 25.',
      'É a mesma matemática da aula: 24 = 6 voltas de 4, sem sobra. Fecha a volta: 4º andar.',
      'Faz sentido na vida, mas não responde: o rodízio tem regra, e a conta diz de quem é a vez.',
    ],
    metodo: 1,
    pergunta: 'O que garante que é o 4º andar?',
    razoes: [
      'Porque 24 é par.',
      'Porque 24 dividido por 3 dá exato.',
      'O rodízio repete a cada 4 semanas: sem sobra, a 24 é a última da volta.',
    ],
    certa: 2,
    porques: {
      0: 'Ser par não decide: a semana 22 também é par e cai no 2º andar.',
      1: 'O bloco aqui tem 4 andares, não 3. A semana 21 divide por 3 e cai no 1º andar.',
    },
  },
  '12-2': {
    prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
    dica: 'Pule blocos até o 30. Se não sobrar nada, é o último do bloco.',
    rever: 'No vídeo: resto zero indica o terceiro símbolo do bloco.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
    prever: 'Do 24 ao 30 são mais 6 posições. O símbolo muda?',
    opcoes: ['Muda', 'Continua quadrado'],
    previsao: 1,
    contexto:
      'Numa planilha, as linhas repetem as cores azul, cinza, branco. A linha 1 é azul. Qual é a cor da linha 30?',
    metodos: [
      'Ver a sobra de 30 na divisão por 3',
      'Pegar a cor que mais aparece na tela',
      '30 ÷ 3 = 10: a 10ª cor',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 30 = 10 blocos de 3, sem sobra. Fecha o bloco: branco.',
      'Faz sentido na vida, mas não responde: as 3 cores se repetem igual; a vez vem da conta.',
      '10 é quantos blocos cabem, não o lugar dentro do bloco. O lugar vem da sobra.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar na resposta?',
    razoes: [
      'A linha 30 fecha o 10º bloco, e todo bloco termina no branco.',
      'Porque 30 é um número redondo.',
      'Porque a planilha começa no azul.',
    ],
    certa: 0,
    porques: {
      1: 'Redondo não decide: a linha 10 também é redonda e é azul.',
      2: 'O começo só diz o 1º do bloco. Quem decide a linha 30 é a sobra da divisão por 3.',
    },
  },
  '13-1': {
    prompt: 'Quantas peças garantem 4 numa caixa? Monte o pior caso: 3 em cada.',
    dica: 'Espalhe: ponha nas caixas por igual, sem deixar 4 numa.',
    rever: 'No vídeo: sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro.',
    plano: ['Pior caso: 3 em cada', 'Mais uma', 'Contar'],
    festa: 'Isso! No pior caso, 3 em cada: 6. Mais uma garante 4: 7.',
    prever: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
    opcoes: ['Bastam', 'Precisa mais'],
    previsao: 1,
    contexto:
      'Numa gaveta escura há meias pretas e brancas, misturadas. Quantas meias tirar, sem olhar, para garantir 4 da mesma cor?',
    metodos: [
      'Pior caso: 3 de cada cor, e mais 1',
      'Tirar 4: pode sair tudo da mesma cor',
      'Acender a luz e escolher',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 3 pretas e 3 brancas são 6 sem 4 iguais. A 7ª garante.',
      'Pode sair, mas não é garantido: 2 pretas e 2 brancas também são 4 meias.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas tirar sem olhar.',
    ],
    metodo: 0,
    pergunta: 'O que garante 4 iguais com 7 meias?',
    razoes: [
      'Na média, 7 meias dão 3,5 de cada cor.',
      'Com 6, ainda pode ser 3 e 3; a 7ª meia força uma cor a ter 4.',
      'Porque são só 2 cores.',
    ],
    certa: 1,
    porques: {
      0: 'Média não garante: o pior caso com 6 é 3 e 3, e nenhuma cor chega a 4.',
      2: 'As 2 cores entram na conta, mas sozinhas não dão o 7: são 2 × 3 + 1.',
    },
  },
  '13-2': {
    prompt: 'Agora 4 caixas. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
    dica: 'Encha todas as caixas por igual, uma de cada vez.',
    rever: 'No vídeo: para garantir, pense no pior caso: espalhe o máximo.',
    plano: ['Pior caso: 3 em cada', 'Mais uma', 'Contar'],
    festa: 'Isso! Com 12, todas podem ficar com 3. Com 13, alguma fica com 4.',
    prever: 'Com 4 caixas, precisa de 14 peças ou mais?',
    opcoes: ['Menos de 14', '14 ou mais'],
    previsao: 0,
    contexto:
      'Num grupo, cada pessoa nasceu numa das 4 estações do ano. Quantas pessoas garantem 4 nascidas na mesma estação?',
    metodos: [
      'Fazer uma enquete no grupo',
      '4 pessoas por estação: 4 × 4 = 16',
      'Pior caso: 3 por estação, e mais 1',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é quantas pessoas garantem, em qualquer grupo.',
      '16 garante, mas não é o menor: com 13 já não dá para ter só 3 em cada estação.',
      'É a mesma matemática da aula: 3 × 4 = 12 ainda pode ter 3 em cada. A 13ª pessoa garante 4.',
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar em 13?',
    razoes: [
      'Com 12 pode haver 3 em cada estação; com 13, alguma passa de 3.',
      'Porque 13 é o dobro de 6, mais 1.',
      'Porque cada estação tem 3 meses.',
    ],
    certa: 0,
    porques: {
      1: 'É conta solta: 2 × 6 + 1 = 13 por acaso. O que conta é 4 estações × 3 + 1.',
      2: 'Os meses não entram: com 6 estações seriam 6 × 3 + 1 = 19 pessoas.',
    },
  },
  '15-1': {
    prompt: 'A barra tem 12 peças. Use a metade: corte a barra em 2 partes iguais.',
    dica: 'Corte a barra no meio e use uma metade. Depois o resto vira o novo inteiro.',
    rever: 'No vídeo: após usar metade, restam 6. Um terço dessas é 2; sobram 4.',
    plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
    festa: 'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
    prever: 'Vão sobrar mais ou menos que 6 peças?',
    opcoes: ['Mais que 6', 'Menos que 6'],
    previsao: 1,
    contexto:
      'De um salário de R$ 1.800, metade vai para o aluguel e 1/3 do que sobra vai para o mercado. Quanto fica livre?',
    metodos: [
      'Tirar 1/2 e 1/3 de R$ 1.800',
      'Gastar e ver o que sobra no fim do mês',
      'Metade, depois 1/3 do que restou',
    ],
    falasMetodos: [
      '1/3 de 1.800 é 600, mas o mercado é 1/3 do que sobrou: depois do aluguel, o inteiro é outro.',
      'Faz sentido na vida, mas não responde: a pergunta é quanto fica livre antes de gastar.',
      'É a mesma matemática da aula: sobram 900; 1/3 de 900 é 300. Ficam R$ 600 livres.',
    ],
    metodo: 2,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Depois do aluguel, o inteiro passa a ser o que sobrou: R$ 900.',
      'Porque 1/2 + 1/3 = 2/5 do salário.',
      'Porque toda fração é do valor do começo.',
    ],
    certa: 0,
    porques: {
      1: 'Somar denominadores não vale: 1/2 + 1/3 = 5/6. E o terço nem é do salário todo.',
      2: 'Não aqui: 1/3 de 1.800 daria R$ 600 de mercado, e sobrariam só R$ 300.',
    },
  },
  '15-2': {
    prompt: 'Agora são 24 peças. Use a metade, depois um terço do que restou.',
    dica: 'Primeiro a metade. Depois um terço do que restou, não das 24.',
    rever: 'No vídeo: marque qual é o todo antes e depois de cada ação.',
    plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
    festa: 'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
    prever: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
    opcoes: ['Sim, o dobro', 'Não'],
    previsao: 0,
    contexto:
      'O tanque do carro tem 48 litros. A ida gasta metade, e a volta, 1/3 do que restou. Quantos litros sobram no tanque?',
    metodos: [
      'Atualizar o inteiro a cada etapa',
      'Olhar o ponteiro do painel na volta',
      'Somar 1/2 + 1/3 = 2/5 do tanque',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: sobram 24; 1/3 de 24 é 8. Restam 16 litros.',
      'Faz sentido na vida, mas não responde: o ponteiro mostra depois; a conta prevê antes de sair.',
      'Somar denominadores não vale, e o 1/3 é do que restou, não do tanque cheio.',
    ],
    metodo: 0,
    pergunta: 'Como conferir os 16 litros?',
    razoes: [
      'A volta gasta menos que a ida.',
      'O tanque fica abaixo da metade.',
      'Reconstruindo: 16 que sobram + 8 da volta + 24 da ida = 48 litros.',
    ],
    certa: 2,
    porques: {
      0: 'Gastar menos não diz quanto: com 1/4 do resto na volta, sobrariam 18 litros.',
      1: 'Abaixo da metade não dá o número: 10 ou 20 litros também ficam abaixo de 24.',
    },
  },
  '18-1': {
    prompt: 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
    dica: 'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
    rever: 'No vídeo: 3 símbolos e 6 molduras. Conte todos os pares e tire o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 18 pares ao todo, menos 1 proibido: 17.',
    prever: '3 símbolos, 6 molduras e 1 par proibido. Passa de 15 pares?',
    opcoes: ['Passa de 15', 'Até 15'],
    previsao: 0,
    contexto:
      'O uniforme da loja combina 1 de 4 camisas com 1 de 3 calças. Camisa verde com calça bege não pode. Quantas combinações valem?',
    metodos: [
      'Somar as peças: 4 + 3 − 1',
      'Contar todas, 4 × 3, e tirar a proibida',
      'Vestir o que estiver limpo no dia',
    ],
    falasMetodos: [
      '4 + 3 − 1 = 6 conta peças, não combinações: cada camisa vai com as 3 calças.',
      'É a mesma matemática da aula: 4 × 3 = 12 combinações, menos 1 proibida. Valem 11.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas combinações valem.',
    ],
    metodo: 1,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque tirar 1 no fim sempre acerta a conta.',
      'Porque há mais camisas que calças.',
      'Cada camisa vai com cada calça: 4 × 3 conta todas, e só a proibida sai.',
    ],
    certa: 2,
    porques: {
      0: 'Só porque há 1 combinação proibida. Com 2 proibidas, seriam 12 − 2 = 10.',
      1: 'Com 3 camisas e 4 calças daria o mesmo: 3 × 4 = 12, menos 1. A ordem não muda.',
    },
  },
  '18-2': {
    prompt: 'Agora 4 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
    dica: 'Conte a tabela toda e tire só o proibido.',
    rever: 'No vídeo: conte todos os pares e retire só o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    prever: 'Agora 4 × 4, com 1 proibido. Dá mais ou menos que os 17 de antes?',
    opcoes: ['Mais que 17', 'Menos que 17', 'Igual'],
    previsao: 1,
    contexto:
      'Um restaurante monta pratos com 1 de 5 carnes e 1 de 3 acompanhamentos. 2 desses pratos saíram do cardápio. Quantos restam?',
    metodos: [
      'Perguntar ao cozinheiro o que mais sai',
      'Tirar 2 carnes: 3 × 3',
      'Fazer 5 × 3 e tirar os 2 que saíram',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é quantos pratos ainda existem.',
      '3 × 3 = 9 tira 6 pratos, as carnes inteiras. Só 2 pratos saíram, não 2 carnes.',
      'É a mesma matemática da aula: 5 × 3 = 15 pratos, menos 2 fora do cardápio. Restam 13.',
    ],
    metodo: 2,
    pergunta: 'O que garante que restam 13?',
    razoes: [
      '5 × 3 conta cada prato uma vez; tirar os 2 que saíram deixa os que valem.',
      'Porque 13 é ímpar, como 15.',
      'Porque contar o que falta é sempre mais rápido.',
    ],
    certa: 0,
    porques: {
      1: 'Ser ímpar não prova nada: se saíssem 3 pratos, o certo seria 12, um número par.',
      2: 'Rapidez não garante: a conta vale porque 5 × 3 inclui cada prato uma única vez.',
    },
  },
  '19-1': {
    prompt: 'Comece pelo plano: toque na placa e leia a regra.',
    dica: 'Leia a regra: ela fala de todo triângulo.',
    rever: 'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
    plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
    festa: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
    prever: 'Todo triângulo é listrado e o cartão é triângulo. "É listrado" é:',
    opcoes: ['Certeza', 'Só uma possibilidade'],
    previsao: 0,
    contexto:
      'Uma loja garante: toda compra acima de R$ 200 tem frete grátis. Sua compra deu R$ 250. O frete vai ser cobrado?',
    metodos: [
      'Ligar para a loja e perguntar',
      'Dizer que não dá para saber',
      'Aplicar a regra: 250 passa de 200',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a regra escrita já garante a resposta.',
      'Dá para saber: a regra fala de toda compra acima de 200, e 250 está nesse grupo.',
      'É a mesma matemática da aula: a regra vale para toda compra acima de 200. O frete é grátis.',
    ],
    metodo: 2,
    pergunta: 'O que garante o frete grátis?',
    razoes: [
      'A maioria das lojas dá frete grátis.',
      'A regra vale para toda compra acima de 200, e R$ 250 está nesse grupo.',
      'Quem tem frete grátis sempre gastou mais de 200.',
    ],
    certa: 1,
    porques: {
      0: 'Isso é costume, não garantia: sem a regra, a loja poderia cobrar o frete.',
      2: 'Isso inverte a regra: uma promoção pode dar frete grátis numa compra de R$ 80.',
    },
  },
  '19-2': {
    prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    dica: 'Monte cartões listrados de várias formas e veja a tabela.',
    rever: 'No vídeo: confira cada pista sem trocar possível por necessário.',
    plano: ['Montar cartões', 'Conferir a regra', 'Concluir'],
    festa: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
    prever: 'Agora o cartão é listrado. "É triângulo" passa a ser:',
    opcoes: ['Certeza', 'Só uma possibilidade'],
    previsao: 1,
    contexto:
      'Na empresa, todo funcionário do turno da noite recebe adicional. Um contracheque veio com adicional. A pessoa precisa ser da noite?',
    metodos: [
      'Achar um caso com adicional fora da noite',
      'Inverter: quem tem adicional é da noite',
      'Perguntar a um colega como funciona',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: hora extra de dia também paga adicional. Não precisa ser da noite.',
      'Isso troca a regra de lado: ela fala do turno da noite, não de todo adicional.',
      'Faz sentido na vida, mas não responde: a pergunta é o que a regra obriga.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar na resposta "não precisa"?',
    razoes: [
      'Quase todo mundo com adicional trabalha à noite.',
      'A regra vale nos dois sentidos.',
      'Um caso que respeita a regra e não é da noite mostra que não precisa.',
    ],
    certa: 2,
    porques: {
      0: '"Quase todos" não é "todos": um caso de dia com adicional já basta para dizer não.',
      1: 'Não vale: todo triângulo é listrado, e mesmo assim existe quadrado listrado.',
    },
  },
  '21-1': {
    prompt: 'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
    dica: 'Ponha o 0 da régua no começo do segmento.',
    rever: 'No vídeo: 3 vezes 2000 cm é igual a 6000 cm, que é igual a 60 m.',
    plano: ['Medir no mapa', 'Cada cm vale 2000', 'Passar a metros'],
    festa: 'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
    prever: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
    opcoes: ['Mais de 100 m', 'Menos de 100 m'],
    previsao: 1,
    contexto:
      'A planta de um apartamento está na escala 1 : 50. A sala mede 8 cm na planta. Quantos metros ela tem de verdade?',
    metodos: [
      'Medir a sala com passos',
      'Fazer 8 × 50 = 400 e dizer 400 m',
      'Fazer 8 × 50 cm e passar para metros',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é o que a planta informa.',
      '400 está em cm, a unidade da planta. 400 cm são 4 m, não 400 m.',
      'É a mesma matemática da aula: 8 × 50 = 400 cm, que são 4 m.',
    ],
    metodo: 2,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque planta de casa sempre usa metros.',
      'Cada cm da planta vale 50 cm reais; depois, 100 cm = 1 m.',
      'Porque multiplicar sempre aumenta a medida.',
    ],
    certa: 1,
    porques: {
      0: 'A escala 1 : 50 não tem unidade: 1 cm vale 50 cm. O metro só entra ao converter.',
      2: 'Aumentar não basta: 8 × 5 também aumenta e dá 40 cm, que está errado.',
    },
  },
  '21-2': {
    prompt: 'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
    dica: 'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
    rever: 'No vídeo: mantenha as grandezas e a unidade identificadas.',
    plano: ['Medir no mapa', 'Cada cm vale 4000', 'Passar a metros'],
    festa: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
    prever: 'A escala passou para 1 : 4000. E a distância de verdade?',
    opcoes: ['Dobra', 'Fica igual', 'Cai pela metade'],
    previsao: 0,
    contexto:
      'Um táxi cobra R$ 5 fixos mais R$ 3 por km. Uma corrida de 4 km custou R$ 17. Uma de 8 km vai custar R$ 34?',
    metodos: [
      'Refazer a conta: 5 + 8 × 3',
      'Dobrar o preço: 2 × 17 = 34',
      'Lembrar quanto pagou da última vez',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: só a parte por km é proporcional. 5 + 24 = R$ 29.',
      'Dobrar paga os R$ 5 fixos duas vezes, mas eles entram uma vez só. Dá R$ 29.',
      'Faz sentido na vida, mas não responde: a pergunta é o preço com estas tarifas.',
    ],
    metodo: 0,
    pergunta: 'O que decide se dá para dobrar?',
    razoes: [
      'Corridas maiores sempre custam o dobro.',
      'Os dois números são inteiros.',
      'Só dobra se a razão preço por km for constante, sem parte fixa.',
    ],
    certa: 2,
    porques: {
      0: '4 km custam R$ 17 e 8 km custam R$ 29: a parte fixa de R$ 5 não dobra.',
      1: '17 e 34 são inteiros, e mesmo assim o dobro falha: o problema é a parte fixa.',
    },
  },
  '24-1': {
    prompt: 'O sino A toca a cada 12 s e o apito B a cada 18 s. Toque em +12 s para marcar A.',
    dica: 'Marque os toques de A e de B. Onde as duas trilhas tocam juntas?',
    rever: 'No vídeo: MMC(12, 18) = 36. Os sinais voltam a coincidir aos 36 s.',
    plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
    festa: 'Isso! 36 está nas duas listas: o primeiro encontro é aos 36 s.',
    prever: 'Os sinais voltam a tocar juntos antes de 1 minuto?',
    opcoes: ['Antes', 'Depois'],
    previsao: 0,
    contexto:
      'Para um evento no trabalho, copos vêm em pacotes de 8 e pratos em pacotes de 12. Qual a menor quantidade igual de copos e pratos?',
    metodos: [
      'Multiplicar: 8 × 12 = 96',
      'Comprar a mais e guardar o que sobrar',
      'Listar múltiplos de 8 e de 12 até coincidir',
    ],
    falasMetodos: [
      '96 também serve, mas não é a menor: 24 já aparece nas duas listas.',
      'Faz sentido na vida, mas não responde: a pergunta é a menor quantidade igual.',
      'É a mesma matemática da aula: 8, 16, 24 e 12, 24. O MMC é 24: 3 pacotes e 2 pacotes.',
    ],
    metodo: 2,
    pergunta: 'O que garante que 24 é a menor quantidade?',
    razoes: [
      '24 é o primeiro número que aparece nas duas listas de múltiplos.',
      'Porque 24 é o dobro de 12.',
      'Porque 8 + 12 = 20 fica perto de 24.',
    ],
    certa: 0,
    porques: {
      1: 'Ser o dobro é coincidência: com 8 e 10, o dobro de 10 é 20, e 20 não é múltiplo de 8.',
      2: 'Somar não dá múltiplo: 20 copos seriam 2 pacotes e meio de 8.',
    },
  },
  '24-2': {
    prompt: 'Agora 16 s e 24 s, sem o registro do meio. Marque os toques de A.',
    dica: 'Marque as duas trilhas e procure o primeiro número que está nas duas.',
    rever: 'No vídeo: liste os múltiplos de cada um e ache o primeiro comum.',
    plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
    festa: '48 s! É o primeiro número que está nas duas listas.',
    prever: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
    opcoes: ['Antes', 'Só em 16 × 24'],
    previsao: 0,
    contexto:
      'Numa oficina, o óleo de uma máquina é trocado a cada 6 semanas e o filtro a cada 8. Hoje trocaram os dois. Quando trocam juntos de novo?',
    metodos: [
      'Achar o MMC: múltiplos de 6 e de 8',
      'Somar os prazos: 6 + 8 = 14',
      'Trocar tudo junto quando lembrar',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 6, 12, 18, 24 e 8, 16, 24. Juntos de novo em 24 semanas.',
      'Na semana 14 não há troca nenhuma: 14 não é múltiplo de 6 nem de 8.',
      'Faz sentido na vida, mas não responde: a pergunta é quando as duas trocas caem juntas.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar em 24 semanas?',
    razoes: [
      'Porque 6 × 8 = 48, e a metade é 24.',
      '24 é múltiplo de 6 e de 8, e nenhum número menor é.',
      'Porque 24 é múltiplo do prazo maior, 8.',
    ],
    certa: 1,
    porques: {
      0: 'A metade é coincidência: com 3 e 5 semanas, a metade de 15 é 7,5, e o encontro é em 15.',
      2: '16 também é múltiplo de 8, mas não de 6: precisa ser múltiplo dos dois.',
    },
  },
  '26-1': {
    prompt:
      'Estrela, círculo, quadrado... O 25 tem estrela? Primeiro toque no bloco que se repete.',
    dica: 'Pule de bloco em bloco sem passar do 25. Depois veja quantas posições sobram.',
    rever: 'No vídeo: posições com diferença múltipla de três têm o mesmo símbolo: 25 e 28.',
    plano: ['O bloco', 'Pular blocos', 'A sobra', 'Mesmo símbolo'],
    festa: 'Isso! 25 e 28 têm estrela: a diferença, 3, é um bloco inteiro.',
    prever: 'O 25 tem estrela. De 26 a 30, quantas posições também têm?',
    opcoes: ['Nenhuma', 'Uma', 'Duas'],
    previsao: 1,
    contexto:
      'Uma escala repete sempre: manhã, tarde, noite. O dia 1 é de manhã. Em quais dias, de 10 a 15, o turno é de manhã?',
    metodos: [
      'Ver quais diferem do dia 1 por múltiplo de 3',
      'Os dias que terminam em 1: só o 11',
      'Conferir a escala do mês passado',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 10 − 1 = 9 e 13 − 1 = 12. Manhã nos dias 10 e 13.',
      'O final do número não decide: 11 − 1 = 10, que não é múltiplo de 3. O 11 é tarde.',
      'Faz sentido na vida, mas não responde: o mês passado pode ter começado em outro turno.',
    ],
    metodo: 0,
    pergunta: 'O que garante que 10 e 13 são de manhã?',
    razoes: [
      'Porque 10 e 13 estão perto um do outro.',
      'Testei os dias 1, 4 e 7, e deu certo.',
      'O turno repete a cada 3 dias: diferença múltipla de 3, mesmo turno.',
    ],
    certa: 2,
    porques: {
      0: '11 e 12 estão ainda mais perto, e são tarde e noite.',
      1: 'Testar casos ajuda, mas não prova. O que garante é o bloco de 3 que se repete sempre.',
    },
  },
  '26-2': {
    prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
    dica: 'Pule blocos até o 30. Se não sobrar nada, é o último do bloco.',
    rever: 'No vídeo: resto zero indica o terceiro símbolo do bloco.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
    prever: 'Se o 25 tem estrela, o 30 também tem?',
    opcoes: ['Tem estrela', 'Não tem'],
    previsao: 1,
    contexto:
      'Um aplicativo de treino repete 3 exercícios: flexão, agachamento, prancha. Qual é o 30º exercício do mês?',
    metodos: [
      'Fazer o que tiver vontade no dia',
      '30 é par: cai no 2º, o agachamento',
      'Dividir 30 por 3 e olhar o resto',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é o que a sequência marca no 30º.',
      'Par ou ímpar não decide: o bloco tem 3. 30 ÷ 3 = 10, sem sobra.',
      'É a mesma matemática da aula: 30 = 10 blocos de 3, resto 0. É o 3º: prancha.',
    ],
    metodo: 2,
    pergunta: 'Por que o resto 0 leva à prancha?',
    razoes: [
      'Resto 0 quer dizer que o 30 fecha um bloco: é o último, a prancha.',
      'Porque o resto 0 indica o primeiro do bloco.',
      'Porque 30 é um número redondo.',
    ],
    certa: 0,
    porques: {
      1: 'Resto 1 é o primeiro: 1º, 4º, 7º. Os que fecham bloco, como 3º, 6º e 30º, têm resto 0.',
      2: 'Redondo não decide: 20 = 6 blocos de 3 + 2, e o 20º é o agachamento.',
    },
  },
  '30-1': {
    prompt: 'Toque num símbolo para testar cada moldura. Aqui todo par vale.',
    dica: 'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
    rever: 'No vídeo: para cada símbolo há 3 molduras; 5 × 3 = 15.',
    plano: ['Todos os pares', '5 × 3', 'Contar'],
    festa: 'Isso! 5 símbolos, cada um com 3 molduras: 5 × 3 = 15 pares.',
    prever: 'Cada símbolo vai com 3 molduras. O total sai de qual conta?',
    opcoes: ['5 + 3', '5 × 3'],
    previsao: 1,
    contexto:
      'Uma lanchonete monta lanches com 1 de 4 pães e 1 de 6 recheios. Quantos lanches diferentes ela pode anunciar?',
    metodos: [
      'Somar as opções: 4 + 6',
      'Contar os lanches que mais saem',
      'Cada pão com cada recheio: 4 × 6',
    ],
    falasMetodos: [
      '4 + 6 = 10 conta as opções, não os lanches. Cada pão vai com cada um dos 6 recheios.',
      'Faz sentido no balcão, mas não responde: a pergunta é quantos lanches diferentes existem.',
      'É a mesma matemática da aula: 4 linhas de 6. São 24 lanches diferentes.',
    ],
    metodo: 2,
    pergunta: 'Por que multiplicar dá todos os lanches?',
    razoes: [
      'Cada um dos 4 pães combina com os 6 recheios: 4 linhas de 6, sem repetir.',
      'Multiplicar sempre dá mais que somar.',
      'São duas escolhas, então o total dobra.',
    ],
    certa: 0,
    porques: {
      1: 'Nem sempre: 1 × 6 = 6 é menos que 1 + 6 = 7. Multiplica porque cada pão vai com cada recheio.',
      2: 'Dobrar daria 2 × 10 = 20. Cada um dos 4 pães abre 6 recheios: 4 × 6.',
    },
  },
  '30-2': {
    prompt: 'Agora 4 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
    dica: 'Conte a tabela toda e tire só o proibido.',
    rever: 'No vídeo: conte todos os pares e retire só o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    prever: 'Agora há 1 par proibido. Ele tira quantos pares da tabela?',
    opcoes: ['Só 1', 'Uma linha inteira'],
    previsao: 0,
    contexto:
      'Para chegar ao trabalho, você pega 1 de 3 ônibus e depois 1 de 4 trens. Um ônibus não conecta com um trem. Quantos trajetos servem?',
    metodos: [
      'Tirar um ônibus inteiro: 3 × 4 − 4',
      'Todos menos o que não serve: 3 × 4 − 1',
      'Ir sempre pelo trajeto de costume',
    ],
    falasMetodos: [
      'Só aquele par não conecta. 12 − 4 joga fora 3 trajetos que servem.',
      'É a mesma matemática da aula: 3 × 4 = 12 trajetos, menos o que não conecta: 11.',
      'Faz sentido no dia a dia, mas não responde: a pergunta é quantos trajetos servem.',
    ],
    metodo: 1,
    pergunta: 'O que garante que são 11 trajetos?',
    razoes: [
      'Um par que não conecta tira o ônibus inteiro.',
      'Porque 3 + 4 + 4 = 11.',
      'A tabela 3 × 4 tem 12 trajetos, cada um uma vez; só 1 par sai: 11.',
    ],
    certa: 2,
    porques: {
      0: 'Esse ônibus ainda conecta com os outros 3 trens: só aquele par sai.',
      1: 'Bate por acaso: com 2 pares que não conectam, 3 + 4 + 4 ainda daria 11, mas são 10.',
    },
  },
  '39-1': {
    prompt: 'Comece pelo plano: toque na placa e leia a regra.',
    dica: 'Leia a regra: ela fala de todo triângulo.',
    rever: 'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
    plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
    festa: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
    prever: 'O cartão é triângulo. Dá para saber como ele é por dentro sem virar?',
    opcoes: ['Dá, pela regra', 'Só virando'],
    previsao: 0,
    contexto:
      'Regras do condomínio: toda vaga coberta tem tomada, e toda vaga com tomada aceita carro elétrico. A vaga 12 é coberta. Aceita?',
    metodos: [
      'Encadear: coberta → tomada → elétrico',
      'Não dá para saber se a vaga tem tomada',
      'Perguntar ao síndico',
    ],
    falasMetodos: [
      'É a mesma dedução da aula, em cadeia: coberta dá tomada, e tomada dá carro elétrico. Aceita.',
      'Dá, sim: a 1ª regra garante a tomada em toda vaga coberta. Aí a 2ª regra vale.',
      'Faz sentido na vida, mas não responde: a pergunta é o que as regras garantem.',
    ],
    metodo: 0,
    pergunta: 'O que garante a resposta?',
    razoes: [
      'Cada regra vale para todas: a 12 entra na 1ª, e o resultado entra na 2ª.',
      'Vagas cobertas costumam ser as melhores.',
      'Toda vaga que aceita elétrico é coberta.',
    ],
    certa: 0,
    porques: {
      1: 'Costume não garante: o que liga coberta a elétrico são as 2 regras, uma após a outra.',
      2: 'Isso é a recíproca, que ninguém disse: uma vaga descoberta com tomada também aceita.',
    },
  },
  '39-2': {
    prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    dica: 'Monte cartões listrados de várias formas e veja a tabela.',
    rever: 'No vídeo: confira cada pista sem trocar possível por necessário.',
    plano: ['Montar cartões', 'Conferir a regra', 'Concluir'],
    festa: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
    prever: 'Agora a pista vem ao contrário: o cartão é listrado. A conclusão continua garantida?',
    opcoes: ['Continua', 'Não continua'],
    previsao: 1,
    contexto:
      'O procedimento do estoque manda todo item vencido para a caixa vermelha. Um item está na caixa vermelha. Ele está vencido, com certeza?',
    metodos: [
      'Sim: a caixa vermelha é dos vencidos',
      'Ver se outro item pode ir para a vermelha',
      'Cheirar o produto para ver',
    ],
    falasMetodos: [
      'Isso troca a hipótese: o procedimento diz vencido → vermelha, e não vermelha → vencido.',
      'É a mesma ideia da aula: um item avariado na vermelha não quebra o procedimento. Não é certeza.',
      'Faz sentido na vida, mas não responde: a pergunta é o que o procedimento garante.',
    ],
    metodo: 1,
    pergunta: 'Por que dá para confiar na resposta?',
    razoes: [
      'A maioria dos itens da caixa vermelha está vencida.',
      '"Vencido → vermelha" e "vermelha → vencido" dizem a mesma coisa.',
      'O procedimento só diz para onde vão os vencidos: não proíbe outros ali.',
    ],
    certa: 2,
    porques: {
      0: 'Maioria não é todos: 1 item avariado na vermelha já basta para dizer não.',
      1: 'Não dizem: um item avariado na vermelha cumpre a 1ª frase e derruba a 2ª.',
    },
  },
  '46-1': {
    prompt: 'Comece pelo plano: toque na placa e leia a regra.',
    dica: 'Leia a regra: ela fala de todo triângulo.',
    rever: 'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
    plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
    festa: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
    prever: 'A regra diz "todo triângulo é listrado". Pode existir um triângulo liso?',
    opcoes: ['Pode', 'Não pode'],
    previsao: 1,
    contexto:
      'No contrato, toda parcela paga depois do dia 10 tem multa de R$ 5. A parcela de março foi paga no dia 14. Ela tem multa?',
    metodos: [
      'Lembrar se já pagou multa antes',
      'Nem toda parcela tem multa: então não',
      'Aplicar o "toda": 14 é depois do dia 10',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: quem decide é a regra para esta parcela.',
      'Nem toda tem, mas a regra fala de toda parcela paga depois do dia 10. E 14 é depois.',
      'É a mesma lógica da aula: toda parcela depois do dia 10 tem multa, e 14 > 10. Tem multa de R$ 5.',
    ],
    metodo: 2,
    pergunta: 'O que garante a multa?',
    razoes: [
      '14 é maior que 10 e é par.',
      '"Toda" não deixa exceção: qualquer parcela paga depois do dia 10 entra.',
      'Quem atrasa uma vez sempre paga multa.',
    ],
    certa: 1,
    porques: {
      0: 'Ser par não importa: paga no dia 13, ímpar, a parcela também teria multa.',
      2: 'A regra é por parcela: uma outra paga no dia 8 não teria multa.',
    },
  },
  '46-2': {
    prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    dica: 'Monte cartões listrados de várias formas e veja a tabela.',
    rever: 'No vídeo: confira cada pista sem trocar possível por necessário.',
    plano: ['Montar cartões', 'Conferir a regra', 'Concluir'],
    festa: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
    prever: 'Se é triângulo, então é listrado. E "se é listrado, então é triângulo" também vale?',
    opcoes: ['Vale também', 'Não vale'],
    previsao: 1,
    contexto:
      'O gerente diz: todos os 8 caixas aceitam cartão. Um cliente quer mostrar que ele está errado. O que basta mostrar?',
    metodos: [
      'Achar 1 caixa que não aceita cartão',
      'Mostrar que nenhum caixa aceita cartão',
      'Juntar reclamações de outros clientes',
    ],
    falasMetodos: [
      'É a mesma lógica da aula: para negar "todos", basta 1 contraexemplo. Um caixa sem cartão.',
      'É mais do que precisa: com 7 aceitando e 1 não, o gerente já errou.',
      'Faz sentido na vida, mas não responde: a pergunta é o que derruba o "todos".',
    ],
    metodo: 0,
    pergunta: 'Por que 1 caixa basta?',
    razoes: [
      '1 em 8 é pouco e não muda a média.',
      '"Todos" e "nenhum" são o contrário um do outro.',
      'Negar "todos aceitam" é dizer "pelo menos 1 não aceita".',
    ],
    certa: 2,
    porques: {
      0: 'Não é média: "todos" cai com 1 caixa fora, seja em 8 ou em 100.',
      1: 'Não são a negação: com 7 aceitando e 1 não, as duas frases são falsas.',
    },
  },
}

const todos = () =>
  Object.entries(RR1_AULAS).flatMap(([aula, par]) =>
    par.map((item, i) => {
      const chave = `${aula}-${i + 1}`
      const proto = PROTO[chave]
      const vence = VENCE[chave]
      if (!proto || !vence) throw new Error(`Sem dados: ${chave}`)
      return { aula: Number(aula), m: (i + 1) as 1 | 2, chave, item, proto, vence }
    }),
  )
const momento = (aula: number, m: 1 | 2) => {
  const item = RR1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Sem momento: ${aula}-${m}`)
  return item
}
/** O brinquedo certo, já com a previsão certa: a situação está aberta. */
const pronto = (vence: Patch, proto: Proto) => ({ ...vence, previsao: proto.previsao })

describe('aulas do Realizador, grupo rr1 (as que reaproveitam brinquedos)', () => {
  test('as 14 aulas têm os dois momentos, no catálogo do Realizador', () => {
    expect(Object.keys(RR1_AULAS).map(Number)).toEqual([
      1, 2, 7, 12, 13, 15, 18, 19, 21, 24, 26, 30, 39, 46,
    ])
    for (const [aula, par] of Object.entries(RR1_AULAS)) {
      expect(par).toHaveLength(2)
      expect(AULAS_REALIZADOR_BASE[Number(aula)]).toBe(par)
    }
    expect(todos()).toHaveLength(28)
  })

  test('cada momento parte do Visionário: o mesmo brinquedo; o tema do Realizador; sem porquê, revisão nem fronteira', () => {
    for (const { aula, m, chave, item } of todos()) {
      const dados = AULAS[aula]
      if (!dados) throw new Error(`Sem aula: ${aula}`)
      const base = AULAS_VISIONARIO_BASE[dados.visionario]?.[m - 1]
      if (!base) throw new Error(`Sem base: ${chave}`)
      const mudou = MUDOU[chave]
      if (!mudou) {
        expect(item.prompt).toBe(base.prompt)
        expect(item.hints).toEqual(base.hints)
        expect(item.rever).toBe(base.rever)
        expect(sol(item).explanation).toBe(
          (base.solution as unknown as { explanation: string }).explanation,
        )
      } else {
        // As dicas além da 1ª (as do sistema, que o protótipo não tem) continuam as da base.
        expect(item.hints.slice(1)).toEqual(base.hints.slice(1))
      }
      const passos = ['tema', 'previsao', 'porque', 'revisao', 'fronteira', 'situacao']
      expect(item.config).toMatchObject(sem(base.config, [...passos, ...(mudou?.config ?? [])]))
      expect(item.solution).toMatchObject(
        sem(base.solution, [...passos, 'explanation', ...(mudou?.solution ?? [])]),
      )
      expect(cfg(item).mechanic).toBe(dados.mecanica)
      expect(cfg(item).momento).toBe(m)
      expect(cfg(item).tema).toBe(TEMA[aula] ?? '')
      expect(cfg(item).tema).toBe(temaRealizador(aula))
      for (const chavePasso of ['porque', 'revisao', 'fronteira']) {
        expect(item.config).not.toHaveProperty(chavePasso)
        expect(item.solution).not.toHaveProperty(chavePasso)
      }
    }
  })

  test('o que o protótipo mudou no brinquedo: R12 sobra 0; R18 3 × 6; R26 o mesmo símbolo; R30 5 × 3', () => {
    const r12 = momento(12, 1).config as unknown as Patch
    expect(r12).toMatchObject({ posicao: 24, sobraZero: true, lacunas: [1] })
    expect(conCicloRegua(r12 as never)).toBe(24)
    const r18 = momento(18, 1).config as unknown as Parameters<typeof tabelaContas>[0]
    expect(r18).toMatchObject({ proibido: [1, 2], contas: ['todos', 'podem'], registro: [2, 2] })
    expect(r18.molduras.at(-1)).toBe('pentagono')
    expect(tabelaContas(r18)).toEqual({ todas: 18, permitidos: 17 })
    const r26 = momento(26, 1).config as unknown as Parameters<typeof conCicloMesmo>[0]
    expect(r26).toMatchObject({ posicao: 25, mesmo: { de: 26, ate: 30 } })
    expect(conCicloRegua(r26)).toBe(30)
    expect(conCicloMesmo(r26)).toBe(28)
    const r30 = momento(30, 1).config as unknown as Parameters<typeof tabelaContas>[0]
    expect(r30).toMatchObject({ proibido: null, contas: ['todos'], registro: [2] })
    expect(r30.simbolos.at(-1)).toBe('raio')
    expect(tabelaContas(r30)).toEqual({ todas: 15, permitidos: 15 })
    // Os momentos 2 e as outras aulas não usam as opções novas.
    for (const { chave, item } of todos()) {
      if (MUDOU[chave]) continue
      for (const opcao of ['sobraZero', 'mesmo']) expect(item.config).not.toHaveProperty(opcao)
      const c = item.config as unknown as Patch
      if (c.mechanic === 'aula_con_tabela') expect(c.proibido).not.toBeNull()
    }
  })

  test('as falas, o plano, a previsão e a situação são os do protótipo', () => {
    for (const { item, proto } of todos()) {
      expect(item.prompt).toBe(proto.prompt)
      expect(item.hints[0]).toBe(proto.dica)
      expect(item.rever).toBe(proto.rever)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      const c = cfg(item)
      const s = sol(item)
      expect(c.plano).toEqual(proto.plano)
      expect(c.previsao).toEqual({ pergunta: proto.prever, opcoes: proto.opcoes })
      expect(s.previsao).toBe(proto.previsao)
      // Sem `perg1` no protótipo: a situação abre com a fala padrão do kit.
      expect(c.situacao).toEqual({
        contexto: proto.contexto,
        metodos: proto.metodos,
        pergunta: proto.pergunta,
        razoes: proto.razoes,
      })
      expect(s.situacao.metodo).toBe(proto.metodo)
      expect(s.situacao.falasMetodos).toEqual(proto.falasMetodos)
      expect(s.situacao.certa).toBe(proto.certa)
      expect(s.explanation).toBe(proto.festa)
      // A fala da razão certa é a festa do momento.
      expect(s.situacao.falas).toEqual(
        [0, 1, 2].map((i) => (i === proto.certa ? proto.festa : (proto.porques[i] ?? ''))),
      )
    }
  })

  test('cada momento é válido e sem erro editorial; a solução da situação não chega ao aluno', () => {
    for (const { item, proto } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: item.hints,
        config: item.config,
        solution: item.solution,
      })
      const learner = JSON.stringify(toLearnerActivityInteraction(definition))
      expect(learner).not.toContain('"solution"')
      for (const privado of ['explanation', 'falas', 'falasMetodos', 'certa'])
        expect(learner).not.toContain(`"${privado}"`)
      for (const fala of [...proto.falasMetodos, ...Object.values(proto.porques)])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(proto.contexto))
    }
  })

  test('a jogada inicial não passa: pede a previsão', () => {
    for (const { item, vence } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chave of ['porque', 'revisaoLinha', 'revisaoCorrecao', 'fronteiraCaso'])
        expect(start.play).not.toHaveProperty(chave)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toEqual({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        summary: expect.any(String),
        marks: ['previsao'],
      })
      // Mesmo com o brinquedo certo, sem a previsão não passa.
      expect(check(item, vence).marks).toEqual(['previsao'])
    }
  })

  test('com a previsão e o brinquedo certo, abre a situação (marca `situacao`), com a comparação', () => {
    for (const { item, proto, vence } of todos()) {
      expect(check(item, pronto(vence, proto))).toEqual({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('um caminho que não serve devolve a sua fala; o certo devolve a dele e pede a razão', () => {
    for (const { item, proto, vence } of todos()) {
      const jogada = pronto(vence, proto)
      for (const [i, fala] of proto.falasMetodos.entries()) {
        if (i === proto.metodo) continue
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: proto.metodo }
      expect(decides(item, jogada, achou)).toBe(true)
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: proto.falasMetodos[proto.metodo] as string,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      expect(proto.falasMetodos[proto.metodo]).toMatch(
        /^É a mesma (matemática|dedução|ideia|lógica) da aula/,
      )
      // Com a previsão diferente, a comparação muda e o resto não.
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...achou, previsao: outra }).marks).toEqual([
        'situacao',
        'situacao-razao',
        'previsao-diferente',
      ])
    }
  })

  test('uma razão errada devolve o seu porquê; a certa passa com a festa', () => {
    for (const { item, proto, vence } of todos()) {
      const achou = { ...pronto(vence, proto), situacaoMetodo: proto.metodo }
      const erradas = [0, 1, 2].filter((i) => i !== proto.certa)
      expect(Object.keys(proto.porques).map(Number)).toEqual(erradas)
      for (const i of erradas) {
        const escolheu = { ...achou, situacaoRazao: i }
        expect(decides(item, achou, escolheu)).toBe(true)
        expect(check(item, escolheu)).toEqual({
          result: 'not_yet',
          feedback: proto.porques[i] as string,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, situacaoRazao: proto.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: proto.festa })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho não passa: pede o caminho de novo.
      expect(check(item, { ...pronto(vence, proto), situacaoRazao: proto.certa }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros do brinquedo devolvem os porquês (depois da previsão), sem situação', () => {
    for (const { chave, item, proto } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: proto.previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('o porquê, a revisão, a fronteira e a situação fora dos limites não entram na jogada', () => {
    for (const { item } of todos()) {
      for (const patch of [
        { porque: 0 },
        { revisaoLinha: 0 },
        { fronteiraCaso: 0 },
        { situacaoMetodo: 3 },
        { situacaoRazao: 3 },
        { previsao: cfg(item).previsao.opcoes.length },
      ])
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
    }
  })
})

/** As falas que guiam o brinquedo (com a previsão feita): a jogada, a fala e as marcas. */
const guia = (aula: number, passos: readonly (readonly [Patch, string, readonly string[]])[]) => {
  const item = momento(aula, 1)
  const previsao = sol(item).previsao
  for (const [patch, fala, marks] of passos)
    expect(check(item, { ...patch, previsao })).toEqual({
      result: 'not_yet',
      feedback: fala,
      summary: expect.any(String),
      marks: [...marks],
    })
}

describe('R12 · a sobra zero no ciclo (`sobraZero` de aula_con_ciclo)', () => {
  test('as falas do protótipo: “quanto sobra depois deles?” e “Sobra 0: o 8º bloco termina no 24”', () => {
    guia(12, [
      [
        { marcados: [0, 1, 2] },
        'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 24.',
        ['etapa-2'],
      ],
      [
        ciclo8,
        '8 blocos chegam ao 24. Complete o registro: quanto sobra depois deles?',
        ['etapa-3', 'registro'],
      ],
      [
        { ...ciclo8, registro: [0] },
        'Sobra 0: o 8º bloco termina no 24. Qual símbolo fica no 24?',
        ['etapa-3', 'escolha'],
      ],
    ])
  })

  test('o que acende: o bloco a mais (3), o último bloco (outro número, a estrela), o meio', () => {
    const item = momento(12, 1)
    const previsao = sol(item).previsao
    const marcas = (patch: Patch) => check(item, { ...patch, previsao }).marks ?? []
    expect(marcas({ ...ciclo8, registro: [3] })).toContain('outro')
    expect(marcas({ ...ciclo8, registro: [5] })).toContain('ultimo')
    expect(marcas({ ...ciclo8, registro: [0], figura: 'estrela' })).toContain('ultimo')
    expect(marcas({ ...ciclo8, registro: [0], figura: 'circulo' })).toContain('meio')
  })

  test('a opção pede o registro e uma posição que fecha bloco; desligada, nada muda', () => {
    const item = momento(12, 1)
    const config = item.config as unknown as Patch
    expect(() => FaiscaGameConfigSchema.parse({ ...config, posicao: 25 })).toThrow()
    const { lacunas: _l, ...semRegistro } = config
    expect(() => FaiscaGameConfigSchema.parse(semRegistro)).toThrow()
    // A base (V03) não tem a opção: a fala da sobra continua “Sobram 2: o 22 e o 23.”
    const base = AULAS_VISIONARIO_BASE[3]?.[0]
    if (!base) throw new Error('Sem base')
    expect(base.config).not.toHaveProperty('sobraZero')
    const r02 = momento(2, 1)
    expect(check(r02, { ...ciclo7, registro: [2], previsao: 1 }).feedback).toBe(
      'Sobram 2: o 22 e o 23. Qual símbolo fica no 23?',
    )
  })
})

describe('R26 · o passo “Mesmo símbolo” no ciclo (`mesmo` de aula_con_ciclo)', () => {
  const r26 = () => momento(26, 1)
  const estrela = { ...ciclo8, registro: [1], figura: 'estrela' }

  test('as falas do protótipo até o passo novo, que pede a posição de 26 a 30', () => {
    guia(26, [
      [
        ciclo8,
        '8 blocos chegam ao 24. Complete o registro: quanto sobra até o 25?',
        ['etapa-3', 'registro'],
      ],
      [
        { ...ciclo8, registro: [1] },
        'Sobra 1: só o 25, o 1º depois do 24. Qual símbolo fica no 25?',
        ['etapa-3', 'escolha'],
      ],
      [
        estrela,
        'Isso: sobra 1, o 1º do bloco. Agora generalize: de 26 a 30, onde mais há estrela?',
        ['etapa-4', 'mesmo'],
      ],
      [
        { ...estrela, mesmo: 27 },
        '27 − 25 = 2: anda 2 dentro do bloco. É quadrado.',
        ['etapa-4', 'mesmo', 'mesmo-27'],
      ],
    ])
  })

  test('a posição 28 passa; tocar no passo decide; a jogada começa sem posição', () => {
    const item = r26()
    const start = createFaiscaGameState(item.config)
    expect(start.play).toMatchObject({ mesmo: null })
    expect(decides(item, estrela, { ...estrela, mesmo: 26 })).toBe(true)
    expect(decides(item, { ...estrela, mesmo: 26 }, { ...estrela, mesmo: 28 })).toBe(true)
    expect(
      check(item, { ...estrela, mesmo: 28, previsao: 1, situacaoMetodo: 0, situacaoRazao: 2 }),
    ).toMatchObject({ result: 'passed', feedback: PROTO['26-1']?.festa })
  })

  test('fora do passo, antes do símbolo certo ou sem a opção, a posição não entra na jogada', () => {
    const item = r26()
    for (const patch of [
      { ...estrela, mesmo: 25 },
      { ...estrela, mesmo: 31 },
      { ...ciclo8, registro: [1], figura: 'circulo', mesmo: 28 },
      { ...ciclo8, registro: [1], mesmo: 28 },
    ])
      expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
    const r02 = momento(2, 1)
    expect(createFaiscaGameState(r02.config).play).not.toHaveProperty('mesmo')
    expect(() =>
      parseFaiscaGameState(
        r02.config,
        stateOf(r02, { ...ciclo7, registro: [2], figura: 'circulo', mesmo: 26 }),
      ),
    ).toThrow()
  })

  test('a opção pede uma só posição com a mesma figura, depois da perguntada', () => {
    const config = r26().config as unknown as Patch
    for (const mesmo of [
      { de: 25, ate: 29 },
      { de: 26, ate: 31 },
      { de: 29, ate: 30 },
      { de: 27, ate: 26 },
    ])
      expect(() => FaiscaGameConfigSchema.parse({ ...config, mesmo })).toThrow()
    // A solução precisa do passo, e o porquê é de uma posição errada do passo.
    const solucao = r26().solution as unknown as Patch & { mesmo: Patch }
    const config2 = FaiscaGameConfigSchema.parse(config)
    const { mesmo: _m, ...semMesmo } = solucao
    expect(
      faiscaGameSolutionIssue(config2, FaiscaGameSolutionSchema.parse(semMesmo)),
    ).not.toBeNull()
    const comCerta = {
      ...solucao,
      mesmo: { ...solucao.mesmo, porques: [{ posicao: 28, text: 'Não.' }] },
    }
    expect(
      faiscaGameSolutionIssue(config2, FaiscaGameSolutionSchema.parse(comCerta)),
    ).not.toBeNull()
  })
})

describe('R18 e R30 · a 6ª moldura, o raio e a tabela sem proibido (aula_con_tabela)', () => {
  test('R18: as falas da tabela 3 × 6, com o proibido', () => {
    guia(18, [
      [
        { casas: [0, 1, 2] },
        'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
        ['etapa-1'],
      ],
      [
        { casas: cheiaTabela18 },
        'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?',
        ['etapa-1'],
      ],
      [
        { casas: cheiaTabela18, registro: [18] },
        'Isso, 18 pares ao todo. Agora tire o proibido: 18 − 1.',
        ['etapa-2'],
      ],
    ])
    const item = momento(18, 1)
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { casas: [8] }))).toThrow()
  })

  test('R30: sem proibido, todo par vale; o registro 5 × 3 é o passo 2 do plano', () => {
    guia(30, [
      [
        { casas: [0, 1, 2] },
        'Toque num símbolo para testar cada moldura. Aqui todo par vale.',
        ['etapa-1'],
      ],
      [
        { casas: cheiaTabela30 },
        'Tabela pronta: 5 linhas de 3. Registro: 5 × 3 é igual a quanto?',
        ['etapa-2'],
      ],
      [
        { casas: cheiaTabela30, registro: [8] },
        '5 mais 3 conta as peças, não os pares. Cada linha tem 3 casas.',
        ['lacuna', 'lacuna-0', 'etapa-2', 'contas-todas'],
      ],
    ])
    // A tabela cheia tem as 15 casas: com 14, o registro ainda não entra.
    const item = momento(30, 1)
    expect(() =>
      parseFaiscaGameState(
        item.config,
        stateOf(item, { casas: cheiaTabela30.slice(1), registro: [15] }),
      ),
    ).toThrow()
  })

  test('sem proibido, o registro é só o de todos os pares; com ele, nada muda', () => {
    const config = momento(30, 1).config as unknown as Patch
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...config, contas: ['todos', 'podem'], registro: [2, 2] }),
    ).toThrow()
    expect(() => FaiscaGameConfigSchema.parse({ ...config, contas: ['podem'] })).toThrow()
    // A base (V12) continua com o proibido e as falas dele.
    const base = AULAS_VISIONARIO_BASE[12]?.[0]
    if (!base) throw new Error('Sem base')
    expect((base.config as unknown as Patch).proibido).toEqual([1, 2])
    expect(check(momento(7, 1), { casas: [0], previsao: 0 }).feedback).toBe(
      'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
    )
  })
})
