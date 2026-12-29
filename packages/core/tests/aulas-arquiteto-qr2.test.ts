import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { comoAntesDoInventor } from '../src/activity-games/explorador/antes-do-inventor'
import type {
  AulaFaiscaMomento,
  AulasFaiscaDoGrupo,
} from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { N1_AULAS } from '../src/activity-games/explorador/n1-aulas'
import { N2_AULAS } from '../src/activity-games/explorador/n2-aulas'
import { N3_AULAS } from '../src/activity-games/explorador/n3-aulas'
import { NR1_AULAS } from '../src/activity-games/explorador/nr1-aulas'
import { NR2_AULAS } from '../src/activity-games/explorador/nr2-aulas'
import { QR2_AULAS } from '../src/activity-games/explorador/qr2-aulas'
import { REVER_ANTES_DO_INVENTOR_FLAT2D } from '../src/activity-games/explorador/rever-antes-do-inventor'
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
  revisao: Readonly<{
    titulo: string
    pedido?: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const D = '#b5470a'
const E = '#a51957'
const F = '#0b6e8a'
const G = '#8a5a00'

/** Aula do Arquiteto → a mecânica, o tema do módulo e o momento do Inventor de onde vem o brinquedo. */
const AULAS: Readonly<
  Record<
    number,
    Readonly<{ mechanic: string; tema: string; grupo: AulasFaiscaDoGrupo; inventor: number }>
  >
> = {
  14: { mechanic: 'aula_inv_malha', tema: D, grupo: N2_AULAS, inventor: 10 },
  17: { mechanic: 'aula_con_diagonais', tema: E, grupo: NR1_AULAS, inventor: 11 },
  18: { mechanic: 'aula_inv_piramide', tema: E, grupo: N2_AULAS, inventor: 13 },
  20: { mechanic: 'aula_inv_urna', tema: E, grupo: N2_AULAS, inventor: 16 },
  21: { mechanic: 'aula_con_pistas', tema: F, grupo: NR1_AULAS, inventor: 17 },
  22: { mechanic: 'aula_inv_invariante', tema: F, grupo: N3_AULAS, inventor: 18 },
  24: { mechanic: 'aula_con_codigo', tema: F, grupo: NR2_AULAS, inventor: 19 },
  25: { mechanic: 'aula_con_mediana', tema: G, grupo: NR1_AULAS, inventor: 20 },
  26: { mechanic: 'aula_inv_barras', tema: G, grupo: N1_AULAS, inventor: 21 },
  27: { mechanic: 'aula_con_aros', tema: G, grupo: NR2_AULAS, inventor: 22 },
}
const doInventor = (aula: number, m: number) => {
  const a = AULAS[aula]
  const base = a?.grupo[a.inventor]?.[m - 1]
  if (!base) throw new Error(`Sem base: ${aula}-${m}`)
  // O Inventor como o Arquiteto o conhecia: o caso do momento 1 de antes do caso próprio do Inventor.
  return comoAntesDoInventor(base, a.inventor, m as 1 | 2)
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Inventor).
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const visto = { leu: true, olhou: true }
const VENCE: Readonly<Record<string, Patch>> = {
  '14-1': { caminho: 'xxxyyyy', registro: [400, 20] },
  '14-2': { caminho: 'xxxyyyy', registro: [40] },
  '17-1': { diagonais: [2, 3], registro: [3, 540] },
  '17-2': { diagonais: [4, 2, 3], registro: [720] },
  '18-1': { camadas: 2, despejos: 3, registro: [60, 20] },
  '18-2': { camadas: 2, despejos: 3, registro: [32] },
  '20-1': {
    tirada: 1,
    fracoes: [
      [2, 7],
      [1, 6],
      [2, 42],
    ],
  },
  '20-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [3, 7],
      [12, 56],
    ],
  },
  '21-1': { ...visto, conclusao: 'listrado', desenho: 'listrado' },
  '21-2': {
    cartoes: [
      cartao('triangulo', 'liso'),
      cartao('triangulo', 'listrado'),
      cartao('circulo', 'liso'),
      cartao('quadrado', 'listrado'),
    ],
  },
  '22-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  '22-2': { jogadas: [1, 1, 1], registro: [12, 13] },
  '24-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '24-2': { registro: [8, 5, 18] },
  '25-1': { lugar: [1, 2, 0], registro: [8, 8] },
  '25-2': { mudou: true, registro: [8, 15] },
  '26-1': { pedaco: 'volta', registro: [10, 5, 6] },
  '26-2': { pedaco: 'fora', registro: [9] },
  '27-1': { regiao: 1, registro: [10, 8, 21] },
  '27-2': { regiao: 1, registro: [22] },
}

/** Erros do brinquedo de cada momento (os da SPEC, do Inventor): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '14-1': [
    [
      { caminho: 'xxxyyyy', registro: [28] },
      '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
    ],
    [{ caminho: 'xxxyyyy', registro: [400, 28] }, 'Pela malha são 28. AB é a reta, mais curta.'],
  ],
  '14-2': [
    [{ caminho: 'xxxyyyy', registro: [56] }, 'Pela malha são 56. AB é a reta.'],
    [{ caminho: 'xxxyyyy', registro: [1600] }, '1600 é AB vezes AB.'],
  ],
  '17-1': [
    [
      { diagonais: [2, 3], registro: [3, 900] },
      '5 × 180 conta um triângulo por lado; de um canto saem 3.',
    ],
  ],
  '17-2': [
    [
      { diagonais: [4, 2, 3], registro: [1080] },
      '6 × 180 conta um por lado. De um canto saem 4 triângulos.',
    ],
  ],
  '18-1': [
    [{ camadas: 2, registro: [32] }, '30 + 2 soma. São 2 camadas de 30: 30 × 2.'],
    [{ camadas: 2, despejos: 3, registro: [60, 30] }, '30 é a área da base.'],
  ],
  '18-2': [
    [{ camadas: 2, despejos: 3, registro: [96] }, '96 é o prisma inteiro.'],
    [{ camadas: 2, despejos: 3, registro: [16] }, 'Um terço de 96, e não de 48.'],
  ],
  '20-1': [
    [
      {
        fracoes: [
          [2, 5],
          [null, null],
          [null, null],
        ],
      },
      'O total são 7 peças, A e B juntas.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [2, 7],
          [2, 7],
          [null, null],
        ],
      },
      'A A que saiu não voltou: sobram 6 peças.',
    ],
  ],
  '20-2': [
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [3, 7],
          [1, 4],
        ],
      },
      'Na 2ª retirada não é mais metade: são 3 A em 7.',
    ],
  ],
  '21-1': [
    [{ ...visto, conclusao: 'liso' }, 'Liso não pode: a regra vale para todo triângulo.'],
    [
      { ...visto, conclusao: 'nao' },
      'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
    ],
  ],
  '21-2': [
    [{ cartoes: [cartao('triangulo', 'liso')] }, 'Quebra a regra: todo triângulo é listrado.'],
  ],
  '22-1': [
    [{ jogadas: [1, 1, -1, 1], registro: [2, null] }, '2 são os pares. A sobra é a peça sem par.'],
  ],
  '22-2': [
    [{ jogadas: [1, 1, 1], registro: [27, null] }, 'Aqui é somar, não multiplicar: 3 mais 9.'],
  ],
  '24-1': [
    [
      { tirados: [6, 6], registro: [22] },
      '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
    ],
  ],
  '24-2': [[{ registro: [6] }, '6 mais 6 dá 12, não 16.']],
  '25-1': [
    [
      { lugar: [1, 2, 0], registro: [8, 9] },
      '9 é a média, a conta dividida. A mediana é a do meio, em ordem.',
    ],
  ],
  '25-2': [
    [
      { mudou: true, registro: [15, null] },
      '15 é a média, a conta dividida. A mediana é a barra do meio.',
    ],
  ],
  '26-1': [[{ pedaco: 'volta', registro: [10, 5, 11] }, '11 é a soma dos dois.']],
  '26-2': [
    [{ pedaco: 'fora', registro: [7] }, '7 é a metade da soma; o maior tem 4 a mais que o menor.'],
    [{ pedaco: 'fora', registro: [5] }, '5 é o menor.'],
  ],
  '27-1': [[{ regiao: 1, registro: [10, 8, 24] }, 'Os 3 do meio foram contados duas vezes.']],
  '27-2': [[{ regiao: 1, registro: [17] }, 'Tirou o meio duas vezes.']],
}

/**
 * O passo do Arquiteto de cada momento, como no protótipo (`PREVER` e `REVISAR` de `aNN.py`): a
 * pergunta da previsão e a opção que acontece; o título, a pergunta da correção, a linha errada, a
 * correção certa, a fala exata de cada linha (a da errada vazia) e o porquê exato de cada correção
 * errada.
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      previsao: number
      titulo: string
      pergunta: string
      errada: number
      certo: number
      falasLinhas: readonly string[]
      porques: Readonly<Record<number, string>>
    }>
  >
> = {
  '14-1': {
    prever: 'São 12 para o lado e 16 para cima. O caminho reto de A a B é menor que 28?',
    previsao: 0,
    titulo: 'A solução de um colega para B = (12, 16)',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 1,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      'Esta está certa: 12 para a direita e 16 para cima.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Medir no desenho engana. A conta 144 + 256 = 400 garante.',
      2: 'Metade de 28 não vem de regra nenhuma: 14 × 14 = 196, e não 400.',
    },
  },
  '14-2': {
    prever: 'Os dois lados dobraram (24 e 32). E a distância?',
    previsao: 0,
    titulo: 'Outra solução, para B = (24, 32)',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 0,
    falasLinhas: [
      'Esta está certa: 24 para a direita e 32 para cima.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'A forma é a mesma, mas os lados cresceram. 20 × 20 = 400 não dá 1600.',
      2: 'Pela malha são 56. AB é a reta, mais curta.',
    },
  },
  '17-1': {
    prever: 'Quantos triângulos saem de um canto do pentágono?',
    previsao: 1,
    titulo: 'A solução de um colega para o pentágono',
    pergunta: 'Como fica a linha 2 certa?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: é o pentágono do problema.',
      '',
      'Cada triângulo soma 180°, sim. O erro é quantos são: procure antes.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Cantos e lados são 5. De um canto, as 2 diagonais cortam só 3 triângulos.',
      1: 'Medir parece, mas não prova. Os triângulos provam.',
    },
  },
  '17-2': {
    prever: 'Um lado a mais (6 lados). A soma cresce quanto?',
    previsao: 0,
    titulo: 'Outra solução, para o hexágono',
    pergunta: 'O que está errado na linha 3?',
    errada: 2,
    certo: 0,
    falasLinhas: [
      'Esta está certa: é o hexágono do problema.',
      'Esta está certa: cada lado e o centro formam um triângulo.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Partir do centro vale, sim. Só falta tirar a volta inteira em torno dele.',
      2: 'Um lado a mais soma 180°: 540 + 180 = 720, e não 1080.',
    },
  },
  '18-1': {
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    previsao: 1,
    titulo: 'Um colega resolveu: base 30 e altura 2',
    pergunta: 'Como fica a linha 2 certa?',
    errada: 1,
    certo: 0,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      '',
      'O prisma de 60 está certo. O ÷ 2 vem do erro de antes: procure onde começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Parecer não prova. No brinquedo, foram 3 pirâmides para encher o prisma.',
      2: '60 − 3 tira só 3. Foram 3 pirâmides iguais para encher o prisma.',
    },
  },
  '18-2': {
    prever: 'Base de área 48 e altura 2. O volume da pirâmide passa de 20?',
    previsao: 0,
    titulo: 'Outra solução, para base 48 e altura 2',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 2,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      'Esta está certa: 3 pirâmides enchem o prisma.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Somar 2 não é usar a altura. O prisma tem 2 camadas de 48: 48 × 2.',
      1: 'Metade não: foram 3 pirâmides para encher o prisma, e não 2.',
    },
  },
  '20-1': {
    prever: 'Há 2 A e 5 B. Sem devolver, tirar duas A é mais ou menos provável que tirar uma?',
    previsao: 1,
    titulo: 'A solução de um colega para 2 A e 5 B',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 1,
    falasLinhas: [
      'Esta está certa: 2 A mais 5 B dão 7 peças.',
      'Esta está certa: são 2 A entre 7 peças.',
      '',
      'Multiplicar está certo. O 2/7 de novo vem do erro de antes: procure.',
    ],
    porques: {
      0: 'São 2 tipos, mas não com a mesma chance: na urna há mais B que A.',
      2: 'A 1ª peça que saiu foi uma A. Conte de novo as A que sobraram.',
    },
  },
  '20-2': {
    prever: 'Com 4 A e 4 B, sem devolver, a chance de duas A seguidas é 1/4?',
    previsao: 1,
    titulo: 'Outra solução, para 4 A e 4 B',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 0,
    falasLinhas: [
      'Esta está certa: 4 A mais 4 B dão 8 peças.',
      '',
      'A 1ª, 4/8 = 1/2, está certa. A 2ª vem do erro de antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Não tanto faz: depois da 1ª A, a urna tem 3 A e 4 B.',
      2: 'Poucos testes variam. Conte a urna depois da 1ª A.',
    },
  },
  '21-1': {
    prever: 'A regra fala de todo triângulo. Ela diz algo dos quadrados?',
    previsao: 1,
    titulo: 'A solução de um colega: o cartão virado',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 1,
    falasLinhas: [
      'Esta está certa: é a regra, como está escrita.',
      'Esta está certa: o contorno é de triângulo.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'A regra vale para todo triângulo, virado ou não.',
      2: 'O cartão estava virado: quem garante é a regra.',
    },
  },
  '21-2': {
    prever: 'Um cartão listrado precisa ser triângulo?',
    previsao: 1,
    titulo: 'Outra solução, para o cartão listrado',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: é a regra, como está escrita.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Testes não bastam. Um contraexemplo basta: veja a sua tabela.',
      1: 'Também não: os triângulos são listrados. Isso troca um erro por outro.',
    },
  },
  '22-1': {
    prever: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
    previsao: 1,
    titulo: 'A solução de um colega: 5 peças e o 12',
    pergunta: 'O que está errado na linha 3?',
    errada: 2,
    certo: 0,
    falasLinhas: [
      'Esta está certa: é a regra do jogo.',
      'Esta está certa: 12 − 5 = 7.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Tirar 2 também não fecha: 5 + 6 − 2 = 9, ímpar de novo.',
      2: 'Quase não serve. Com +2, depois do 11 vem o 13: o 12 fica de fora.',
    },
  },
  '22-2': {
    prever: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    previsao: 1,
    titulo: 'Outra solução, de (3, 9) até (5, 8)',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 1,
    falasLinhas: [
      'Esta está certa: é a regra da jogada.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Não pode: cada jogada faz a + 1 e b − 1 ao mesmo tempo.',
      2: 'A conclusão até bate, mas tentar não prova. A soma que nunca muda prova.',
    },
  },
  '24-1': {
    prever: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
    previsao: 1,
    titulo: 'A solução de um colega para 2 peças e 6',
    pergunta: 'Como fica a linha 2 certa?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      '',
      'Esta conferência esqueceu as 6 unidades. O erro começou antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: '10 são as duas peças juntas. Falta repartir em 2.',
      1: 'O 6 não é uma peça igual às outras: são 6 unidades soltas.',
    },
  },
  '24-2': {
    prever: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
    previsao: 0,
    titulo: 'Outra solução, para a estrela e a lua',
    pergunta: 'O que está errado na linha 3?',
    errada: 2,
    certo: 1,
    falasLinhas: [
      'Esta está certa: é a pista 1.',
      'Esta está certa: é a pista 2.',
      '',
      'A conta está certa, mas usa os valores errados. Procure antes.',
    ],
    porques: {
      0: 'Confere uma pista só. Na pista 1, 7 + 7 = 14, e não 16.',
      2: 'Também não: 6 + 6 = 12 na pista 1. Comece pela pista que só tem estrelas.',
    },
  },
  '25-1': {
    prever: 'Os valores são 13, 6 e 8. A mediana vai ser um desses números?',
    previsao: 0,
    titulo: 'A solução de um colega para 6, 8 e 13',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 0,
    falasLinhas: [
      'Esta está certa: são as medidas do problema.',
      'Esta está certa: 6 + 8 + 13 = 27. Mas ela serve para a média.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Metade da soma não é o meio da fila. Ponha as medidas em ordem.',
      2: 'Na lista embaralhada, o do meio não diz nada. Primeiro ponha em ordem.',
    },
  },
  '25-2': {
    prever: 'Nos valores 6, 8 e 13, se o 13 virar 31, o que muda mais?',
    previsao: 1,
    titulo: 'Outra solução, quando o 13 vira 31',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: são os dados, antes e depois.',
      '',
      'A média de 15 está certa. A mediana subir vem do erro de antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'A ponta cresceu, mas o meio continua o 8: em ordem, 6, 8, 31.',
      1: 'Ao contrário: a soma virou 45, e a média, 15. O meio ficou 8.',
    },
  },
  '26-1': {
    prever: 'Soma 11, diferença 1: os dois números são quase iguais?',
    previsao: 0,
    titulo: 'Um colega resolveu: soma 11, diferença 1',
    pergunta: 'Como fica a linha 3 certa?',
    errada: 2,
    certo: 1,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      'Esta está certa: sem o pedaço, sobram duas barras iguais.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Arredondar não vale: o pedaço da diferença tem que voltar ao maior.',
      2: '16 passa da soma. Ao maior volta só o pedaço 1.',
    },
  },
  '26-2': {
    prever: 'Soma 14, diferença 4. O maior passa de 7?',
    previsao: 0,
    titulo: 'Outra solução, para soma 14 e diferença 4',
    pergunta: 'O que está errado na linha 2?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      '',
      'A soma confere, mas e a diferença? O erro começou antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Confere só a soma. 7 − 7 = 0, e a diferença tem que ser 4.',
      1: 'Com 11 e 7 a soma dá 18. Tire o pedaço 4 antes de repartir.',
    },
  },
  '27-1': {
    prever: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
    previsao: 1,
    titulo: 'A solução de um colega para 13, 11 e 3',
    pergunta: 'Como fica a linha 2 certa?',
    errada: 1,
    certo: 2,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      '',
      'Comparar não confere a conta. O 24 vem do erro de antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      0: 'Somar o meio de novo piora: os 3 já estão dentro do 13 e do 11.',
      1: '10 é só A. Faltam o meio e só B.',
    },
  },
  '27-2': {
    prever: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
    previsao: 1,
    titulo: 'Outra solução, para 15, 12 e 5',
    pergunta: 'O que está errado na linha 3?',
    errada: 2,
    certo: 0,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      'Esta está certa: só A e só B já estão sem os 5 do meio.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    porques: {
      1: 'Tirar de novo piora. Só A e só B já estão sem o meio.',
      2: 'Em 27, os 5 do meio contam duas vezes.',
    },
  },
}

const todos = () =>
  Object.entries(QR2_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => ({
      chave: `${aula}-${index + 1}`,
      aula: Number(aula),
      m: index + 1,
      item,
    })),
  )
const passoDe = (chave: string) => {
  const passo = PASSO[chave]
  const vence = VENCE[chave]
  if (!passo || !vence) throw new Error(`Sem passo: ${chave}`)
  return { passo, vence }
}
const outraPrevisao = (item: AulaFaiscaMomento, certa: number) =>
  cfg(item).previsao.opcoes.findIndex((_, i) => i !== certa)

describe('aulas do Arquiteto que reaproveitam o Inventor (qr2)', () => {
  test('as dez aulas, com os dois momentos, no catálogo, com a mecânica e o tema do módulo', () => {
    expect(Object.keys(QR2_AULAS).map(Number)).toEqual([14, 17, 18, 20, 21, 22, 24, 25, 26, 27])
    for (const [aula, pair] of Object.entries(QR2_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_ARQUITETO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(esperado?.tema as never)
        expect(config.plano.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('o brinquedo, os números, as falas e a previsão são os do Inventor; sem o porquê', () => {
    for (const { aula, m, item } of todos()) {
      const base = doInventor(aula, m)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      // O "No vídeo:" é o do Inventor de antes da revisão flat 2D do Inventor (22/12/2026), que passou
      // a citar os próprios vídeos: o Arquiteto continua com o texto de antes.
      expect(item.rever).toBe(
        REVER_ANTES_DO_INVENTOR_FLAT2D[AULAS[aula]?.inventor ?? 0]?.[m - 1] as never,
      )
      const { tema, revisao, plano, ...resto } = item.config as Record<string, unknown>
      const {
        tema: _tema,
        porque,
        plano: planoBase,
        ...restoBase
      } = base.config as Record<string, unknown>
      expect(porque).toBeDefined()
      expect('porque' in item.config).toBe(false)
      expect(tema).toBe(AULAS[aula]?.tema as never)
      expect(revisao).toBeDefined()
      expect(resto).toEqual(restoBase)
      // Só a A21 muda o plano: o 3º passo do momento 2 é “Revisar”.
      if (aula === 21 && m === 2)
        expect(plano).toEqual(['Montar cartões', 'Conferir a regra', 'Revisar'])
      else expect(plano).toEqual(planoBase)
      const { revisao: revisaoSol, ...restoSol } = item.solution as Record<string, unknown>
      const { porque: porqueSol, ...restoSolBase } = base.solution as Record<string, unknown>
      expect(porqueSol).toBeDefined()
      expect('porque' in item.solution).toBe(false)
      expect(revisaoSol).toBeDefined()
      expect(restoSol).toEqual(restoSolBase)
    }
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.safeParse(item.config)
      expect(config.error?.issues, chave).toBeUndefined()
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      if (!config.success) continue
      expect(faiscaGameSolutionIssue(config.data, solution)).toBeNull()
      const start = createFaiscaGameState(config.data)
      expect(parseFaiscaGameState(config.data, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config.data, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config.data)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        revisaoLinha: null,
        revisaoCorrecao: null,
      })
      expect('porque' in start.play).toBe(false)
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
      expect(learner).not.toContain('falasLinhas')
      expect(learner).not.toContain('"errada"')
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).revisao.titulo)
      expect(learner).toContain(cfg(item).previsao.pergunta)
    }
  })

  test('o passo do Arquiteto é o do protótipo: a previsão, a revisão e as falas exatas', () => {
    for (const { chave, item } of todos()) {
      const { passo } = passoDe(chave)
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta).toBe(passo.prever)
      expect(solution.previsao).toBe(passo.previsao)
      expect(config.revisao.titulo).toBe(passo.titulo)
      expect(config.revisao.pedido).toBeUndefined()
      expect(config.revisao.pergunta).toBe(passo.pergunta)
      expect(config.revisao.itens).toHaveLength(3)
      expect(config.revisao.linhas).toHaveLength(passo.falasLinhas.length)
      expect(solution.revisao.errada).toBe(passo.errada)
      expect(solution.revisao.certo).toBe(passo.certo)
      expect(solution.revisao.falasLinhas).toEqual(passo.falasLinhas)
      expect(solution.revisao.falasLinhas[passo.errada]).toBe('')
      // A fala da correção certa é a da festa; as das erradas, os porquês do protótipo.
      expect(solution.revisao.falas[passo.certo]).toBe(solution.explanation)
      for (const [indice, fala] of Object.entries(passo.porques))
        expect(solution.revisao.falas[Number(indice)]).toBe(fala)
      expect(Object.keys(passo.porques).map(Number)).not.toContain(passo.certo)
    }
    // A linha errada e a correção certa mudam de lugar entre os momentos.
    const certos = new Set(todos().map(({ item }) => sol(item).revisao.certo))
    expect([...certos].sort()).toEqual([0, 1, 2])
    const erradas = new Set(todos().map(({ item }) => sol(item).revisao.errada))
    expect([...erradas].sort()).toEqual([1, 2])
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a revisão', () => {
    for (const { chave, item } of todos()) {
      const { passo, vence } = passoDe(chave)
      const config = cfg(item)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: config.previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, { ...vence, previsao: passo.previsao })).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-certa'],
      })
      expect(
        check(item, { ...vence, previsao: outraPrevisao(item, passo.previsao) }),
      ).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-diferente'],
      })
    }
  })

  test('uma linha certa devolve a fala dela; a errada pede a correção', () => {
    for (const { chave, item } of todos()) {
      const { passo, vence } = passoDe(chave)
      const jogada = { ...vence, previsao: passo.previsao }
      for (const [linha, fala] of passo.falasLinhas.entries()) {
        if (linha === passo.errada) continue
        expect(check(item, { ...jogada, revisaoLinha: linha })).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['revisao', `revisao-linha-${linha}`, 'previsao-certa'],
        })
        // Tocar numa linha decide na hora.
        expect(decides(item, jogada, { ...jogada, revisaoLinha: linha })).toBe(true)
      }
      const outra = outraPrevisao(item, passo.previsao)
      expect(check(item, { ...jogada, previsao: outra, revisaoLinha: passo.errada })).toEqual({
        result: 'not_yet',
        feedback: passo.pergunta,
        summary: expect.any(String),
        marks: ['revisao', 'revisao-corrigir', 'previsao-diferente'],
      })
    }
  })

  test('a correção errada devolve o porquê dela; a certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const { passo, vence } = passoDe(chave)
      const jogada = { ...vence, previsao: passo.previsao, revisaoLinha: passo.errada }
      for (const [indice, fala] of Object.entries(passo.porques)) {
        expect(check(item, { ...jogada, revisaoCorrecao: Number(indice) })).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['revisao', 'revisao-corrigir', `revisao-correcao-${indice}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, { ...jogada, revisaoCorrecao: Number(indice) })).toBe(true)
      }
      expect(check(item, { ...jogada, revisaoCorrecao: passo.certo })).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      // A correção certa sem o brinquedo pronto não passa.
      expect(
        check(item, {
          previsao: passo.previsao,
          revisaoLinha: passo.errada,
          revisaoCorrecao: passo.certo,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('os erros do brinquedo continuam com os porquês do Inventor (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        // Antes da previsão, o que falta é a previsão.
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('a previsão, a linha e a correção fora das opções não entram na jogada', () => {
    for (const { item } of todos()) {
      const config = cfg(item)
      const invalida = (patch: Patch) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: config.previsao.opcoes.length })
      invalida({ revisaoLinha: config.revisao.linhas.length })
      invalida({ revisaoCorrecao: 3 })
      invalida({ porque: 0 })
    }
  })
})
