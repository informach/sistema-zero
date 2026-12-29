import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { comoAntesDoInventor } from '../src/activity-games/explorador/antes-do-inventor'
import type {
  AulaFaiscaMomento,
  AulasFaiscaDoGrupo,
} from '../src/activity-games/explorador/aulas-tipos'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { N3_AULAS } from '../src/activity-games/explorador/n3-aulas'
import { NR2_AULAS } from '../src/activity-games/explorador/nr2-aulas'
import { QR3_AULAS } from '../src/activity-games/explorador/qr3-aulas'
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

const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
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

/** Aula do Arquiteto → a aula do Inventor de onde vem o brinquedo, a mecânica e o tema do módulo. */
const AULAS: Readonly<
  Record<
    number,
    Readonly<{ grupo: AulasFaiscaDoGrupo; inventor: number; mechanic: string; tema: string }>
  >
> = {
  29: { grupo: N3_AULAS, inventor: 28, mechanic: 'aula_inv_maquina', tema: '#3f3fb5' },
  30: { grupo: N3_AULAS, inventor: 27, mechanic: 'aula_inv_magico', tema: '#3f3fb5' },
  31: { grupo: NR2_AULAS, inventor: 26, mechanic: 'aula_con_diagonais', tema: '#3f3fb5' },
  32: { grupo: NR2_AULAS, inventor: 29, mechanic: 'aula_con_guardar', tema: '#3f3fb5' },
  33: { grupo: NR2_AULAS, inventor: 30, mechanic: 'aula_con_unidade', tema: '#6b4fa0' },
  34: { grupo: NR2_AULAS, inventor: 31, mechanic: 'aula_con_tempo', tema: '#6b4fa0' },
  35: { grupo: NR2_AULAS, inventor: 32, mechanic: 'aula_con_retangulos', tema: '#6b4fa0' },
  36: { grupo: NR2_AULAS, inventor: 23, mechanic: 'aula_con_trocas', tema: '#6b4fa0' },
  37: { grupo: NR2_AULAS, inventor: 24, mechanic: 'aula_con_produtos', tema: '#b3261e' },
  38: { grupo: NR2_AULAS, inventor: 25, mechanic: 'aula_con_divisao', tema: '#b3261e' },
}
/** Os momentos em que a previsão do Arquiteto mudou em relação à do Inventor. */
const PREVISAO_NOVA = ['29-2', '33-2']

// As jogadas do brinquedo que chegam ao fim (as mesmas do Inventor).
const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)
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
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '29-1': { desfeitos: [1, 0], registro: [12, 6, 17] },
  '29-2': { desfeitos: [1, 0], registro: [8] },
  '30-1': { casas: [null, 2, null, 3, null, 0, null, 1, null], registro: [45, 15] },
  '30-2': { casas: [null, 3, null, 4, null, 0, 2, 1, null], registro: [18] },
  '31-1': { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1260] },
  '31-2': { diagonais: [2, 3, 4, 5], registro: [900] },
  '32-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '32-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '33-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '33-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '34-1': { andou: 6, registro: [15, 75] },
  '34-2': { andou: 10, registro: [90] },
  '35-1': { lista: lista12, registro: [16, 14], escolha: 2 },
  '35-2': { lista: lista24, registro: [50, 28, 22, 20], escolha: 3 },
  '36-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '36-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '37-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '37-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
  '38-1': { tiradas: T1, registro: [160, 5] },
  '38-2': { tiradas: T2, registro: [2] },
}

/**
 * O passo do Arquiteto de cada momento, como no protótipo (`PREVER` e `REVISAR` de `aNN.py`): a
 * previsão e qual acontece; a revisão (título, linhas, a errada, a fala exata de cada linha certa,
 * a pergunta, os cartões, o certo e o porquê exato de cada cartão errado) e a festa.
 */
const PROTO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      titulo: string
      linhas: readonly string[]
      errada: number
      falasLinhas: Readonly<Record<number, string>>
      pergunta: string
      itens: readonly string[]
      certo: number
      porques: Readonly<Record<number, string>>
      festa: string
    }>
  >
> = {
  '29-1': {
    prever: 'A máquina dobra e depois soma 5. Para achar a entrada, o que você desfaz primeiro?',
    opcoes: ['O × 2', 'O + 5'],
    previsao: 1,
    titulo: 'A solução de um colega para a saída 17',
    linhas: [
      'A máquina fez × 2 e depois + 5. Saiu 17.',
      'Desfaço o + 5 somando mais 5: 17 + 5 = 22.',
      'Desfaço o × 2: 22 ÷ 2 = 11.',
      'Resposta: a entrada era 11.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os passos e a saída da máquina.',
      2: 'A conta 22 ÷ 2 está certa, mas o 22 veio do erro de antes.',
      3: 'A resposta vem do erro de antes. Confira: 11 × 2 + 5 = 27, não 17.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Desfazer o + 5 é tirar 5: 17 − 5 = 12.',
      'Desfazer o × 2 antes: 17 ÷ 2.',
      'Desfazer o + 5 é dividir por 5: 17 ÷ 5.',
    ],
    certo: 0,
    porques: {
      1: 'O × 2 foi o 1º passo. Do fim para o começo, o + 5 vem antes.',
      2: 'Dividir desfaz uma multiplicação. A máquina somou 5: o contrário é tirar 5.',
    },
    festa: 'Isso! (17 − 5) ÷ 2 = 6, e 6 × 2 + 5 = 17. A entrada era 6.',
  },
  '29-2': {
    prever: 'Nova máquina: + 3 e depois × 3. Saiu 33. O primeiro a desfazer muda?',
    opcoes: ['Muda: agora é o × 3', 'Não: ainda é a soma'],
    previsao: 0,
    titulo: 'Outra solução, para a saída 33',
    linhas: [
      'A máquina fez + 3 e depois × 3. Saiu 33.',
      'Começo pelo último passo: 33 ÷ 3 = 11.',
      'Depois desfaço o + 3: 11 − 3 = 8.',
      'Conferi: 8 × 3 + 3 = 27, não 33. Então não é 8.',
    ],
    errada: 3,
    falasLinhas: {
      0: 'Esta está certa: são os passos e a saída da máquina.',
      1: 'Esta está certa: o × 3 foi o último, e ÷ 3 desfaz o × 3.',
      2: 'Esta está certa: tirar 3 desfaz o + 3.',
    },
    pergunta: 'O que está errado na linha 4?',
    itens: [
      'A conta: 8 × 3 + 3 dá 30, não 27.',
      'Rodou fora de ordem: a máquina soma 3 antes. (8 + 3) × 3 = 33.',
      'Conferir não precisa: desfazer já basta.',
    ],
    certo: 1,
    porques: {
      0: '8 × 3 + 3 dá 27 mesmo. O problema é a ordem dos passos.',
      2: 'Conferir é bom. Só precisa rodar na ordem da máquina: + 3, depois × 3.',
    },
    festa: 'Isso! 33 ÷ 3 = 11 e 11 − 3 = 8. A entrada era 8.',
  },
  '30-1': {
    prever: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    titulo: 'A solução de um colega para 1 a 9',
    linhas: [
      'De 1 a 9, a soma de todos é 45.',
      'As 3 linhas juntas usam cada número uma vez.',
      'Então cada linha soma 45 ÷ 9 = 5.',
      'Resposta: cada linha soma 5.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: 1 + 2 + … + 9 = 45.',
      1: 'Esta está certa: as 3 linhas cobrem os 9 números, sem repetir.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      'Cada linha soma 45, o total.',
      'Cada linha soma 9, o maior número.',
      'São 3 linhas iguais, não 9: 45 ÷ 3 = 15.',
    ],
    certo: 2,
    porques: {
      0: '45 é a soma das 3 linhas juntas. Cada linha leva uma parte.',
      1: '9 é o maior número, não a soma da linha.',
    },
    festa: 'Isso! Todas as linhas, colunas e diagonais somam 15.',
  },
  '30-2': {
    prever: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
    opcoes: ['1', '3', '9'],
    previsao: 1,
    titulo: 'Outra solução, para 2 a 10',
    linhas: [
      'Agora vai de 2 a 10: cada número cresceu 1.',
      'Se cada número cresceu 1, cada linha cresce 1.',
      'Antes cada linha somava 15. Agora, 15 + 1 = 16.',
      'Resposta: cada linha soma 16.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: 2 a 10 é 1 a 9 com 1 a mais em cada.',
      2: 'O 15 está certo, mas o + 1 veio do erro de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Cada linha tem 3 números, e cada um cresceu 1: a linha cresce 3.',
      'Cada linha cresce 9, porque são 9 números.',
      'A linha não cresce: ainda soma 15.',
    ],
    certo: 0,
    porques: {
      1: 'Uma linha tem só 3 dos 9 números. Só esses 3 cresceram nela.',
      2: 'Os números ficaram maiores, então a soma cresce. Some todos: 54.',
    },
    festa: 'Isso! Com 2 a 10, cada linha, coluna e diagonal soma 18.',
  },
  '31-1': {
    prever: 'De um canto do polígono de 9 lados saem quantos triângulos?',
    opcoes: ['9', '7', '6'],
    previsao: 1,
    titulo: 'A solução de um colega para 9 lados',
    linhas: [
      'O polígono tem 9 lados e 9 cantos.',
      'Cada lado forma um triângulo: são 9 triângulos.',
      'Cada triângulo tem 180°: 9 × 180 = 1620.',
      'Resposta: os ângulos somam 1620°.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os dados do polígono.',
      2: 'Cada triângulo tem 180° mesmo, mas o 9 veio do erro de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'São 6 triângulos, um para cada diagonal.',
      'De um canto saem 6 diagonais, que formam 9 − 2 = 7 triângulos.',
      'São 9 triângulos, mas cada um tem 140°.',
    ],
    certo: 1,
    porques: {
      0: '6 são as diagonais. Elas cortam o polígono em mais partes: conte.',
      2: 'Todo triângulo tem 180°. O que muda é quantos triângulos cabem.',
    },
    festa: 'Isso! 7 triângulos de 180°: 7 × 180 = 1260°.',
  },
  '31-2': {
    prever: 'Com 7 lados, a soma é menor que 1260?',
    opcoes: ['Menor', 'Igual', 'Maior'],
    previsao: 0,
    titulo: 'Outra solução, para 7 lados',
    linhas: [
      'Com 9 lados, a soma deu 1260°.',
      'Agora são 7 lados: 2 lados a menos.',
      'Cada lado a menos tira 1°: 1260 − 2 = 1258.',
      'Resposta: os ângulos somam 1258°.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: 7 triângulos de 180° dão 1260°.',
      1: 'Esta está certa: 9 − 2 = 7.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'O que está errado na linha 3?',
    itens: [
      'Cada lado a menos tira um triângulo, 180°: 1260 − 360 = 900.',
      'Cada lado a menos tira 90°: 1260 − 180 = 1080.',
      'Com menos lados a soma não muda: 1260°.',
    ],
    certo: 0,
    porques: {
      1: 'Cada lado a menos tira um triângulo inteiro, e um triângulo tem 180°.',
      2: 'Muda: com 7 lados cabem menos triângulos que com 9.',
    },
    festa: 'Isso! 5 triângulos de 180°: 900°.',
  },
  '32-1': {
    prever: '31 peças em caixas de 5: bastam 6 caixas?',
    opcoes: ['Bastam', 'Precisa mais'],
    previsao: 1,
    titulo: 'A solução de um colega para 31 peças',
    linhas: [
      'São 31 peças, e cada caixa leva até 5.',
      '6 caixas cheias guardam 6 × 5 = 30.',
      'Sobra 1 peça, mas 1 é pouco: não conta.',
      'Resposta: bastam 6 caixas.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: são os dados do problema.',
      1: 'Esta está certa: 6 × 5 = 30.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      'Sobra 1 peça: ela vai numa caixa cheia.',
      'Não sobra nada: 31 ÷ 5 dá 6.',
      'Sobra 1 peça, e ela também precisa de caixa: mais uma.',
    ],
    certo: 2,
    porques: {
      0: 'Uma caixa cheia já tem 5: não cabe mais nada.',
      1: '6 × 5 = 30. A conta deixa 1 peça de fora.',
    },
    festa: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
  },
  '32-2': {
    prever: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
    opcoes: ['Sobra', 'Fica certinho'],
    previsao: 0,
    titulo: 'Outra solução, para 47 peças',
    linhas: [
      'São 47 peças, e cada caixa leva até 6.',
      '47 ÷ 6 dá 7 e sobra; arredondo para baixo: 7.',
      '7 caixas guardam 7 × 6 = 42.',
      'Resposta: 7 caixas.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os dados do problema.',
      2: 'A conta está certa, e ela mostra o problema: 42 é menos que 47.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Arredondo para cima porque a sobra é grande, 5.',
      '7 caixas cheias deixam 5 peças de fora: elas pedem a 8ª caixa.',
      'Sobram 5 peças: são mais 5 caixas.',
    ],
    certo: 1,
    porques: {
      0: 'Grande ou pequena não importa: até 1 peça de fora já pede outra caixa.',
      2: '5 são as peças que sobram. Numa caixa cabem 6, então basta uma.',
    },
    festa: 'Isso! 7 caixas guardam 42. As 5 que sobram precisam da caixa 8.',
  },
  '33-1': {
    prever: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
    opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
    previsao: 1,
    titulo: 'A solução de um colega para a caixa de 6 kg',
    linhas: [
      'A caixa aguenta 6 kg e já tem 5650 g.',
      'Tudo em gramas: 6 kg são 600 g.',
      '600 é menos que 5650: já passou do limite.',
      'Resposta: não cabe mais nada.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os dados da caixa.',
      2: '600 é menos que 5650, sim, mas o 600 veio do erro de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Tudo em gramas: 1 kg são 1000 g, então 6 kg são 6000 g.',
      'Não precisa passar para gramas: 5650 − 6 = 5644.',
      'Tudo em quilos: 5650 g são 56 kg.',
    ],
    certo: 0,
    porques: {
      1: 'O 6 está em quilos e o 5650 em gramas: essa conta mistura unidades.',
      2: '1 kg são 1000 g: 5650 g é pouco mais de 5 kg.',
    },
    festa: 'Isso! 6000 − 5650 = 350. A caixa ainda recebe 350 g.',
  },
  '33-2': {
    prever: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
    opcoes: ['Mais que antes', 'Menos que antes'],
    previsao: 0,
    titulo: 'Outra solução, para a caixa de 3 kg',
    linhas: [
      'A caixa aguenta 3 kg e já tem 2475 g.',
      'Tudo em gramas: 3 kg são 3000 g.',
      'Falta 3000 − 2475 = 525.',
      'Resposta: ainda cabem 525 kg.',
    ],
    errada: 3,
    falasLinhas: {
      0: 'Esta está certa: são os dados da caixa.',
      1: 'Esta está certa: 1 kg são 1000 g.',
      2: 'Esta está certa: 2475 + 525 = 3000.',
    },
    pergunta: 'O que está errado na linha 4?',
    itens: [
      'A conta: deveria ser 3000 + 2475.',
      'Nada: o número 525 está certo, a unidade tanto faz.',
      'A unidade: a conta foi em gramas, então cabem mais 525 g.',
    ],
    certo: 2,
    porques: {
      0: 'Somar passaria do limite. Quanto falta é uma subtração.',
      1: 'A caixa aguenta só 3 kg. 525 kg seria muito mais que isso.',
    },
    festa: 'Isso! 3 kg são 3000 g. Cabem mais 525 g.',
  },
  '34-1': {
    prever: 'O evento passa das 10h por mais ou menos de 1 hora?',
    opcoes: ['Mais de 1 hora', 'Menos'],
    previsao: 0,
    titulo: 'A solução de um colega para 9h45 e 90 min',
    linhas: [
      'O evento começa às 9h45 e dura 90 minutos.',
      'Até as 10h faltam 45 minutos.',
      'Depois das 10h ficam 90 − 45 = 45 minutos.',
      'Resposta: passa das 10h por 45 minutos.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os dados do evento.',
      2: 'A conta 90 − 45 está certa, mas o 45 veio do erro de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Até as 10h falta 1 hora inteira.',
      'Das 9h45 às 10h são 15 minutos: 60 − 45 = 15.',
      'Não precisa: 9h45 + 90 = 10h75.',
    ],
    certo: 1,
    porques: {
      0: 'De 9h45 até 10h não chega a 1 hora: o relógio já marca 45.',
      2: 'Uma hora tem 60 minutos: não existe 10h75.',
    },
    festa: 'Isso! 15 minutos até as 10h. Depois das 10h: 90 − 15 = 75 minutos.',
  },
  '34-2': {
    prever: 'O filme passa das 15h por mais de 1 hora?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    titulo: 'Outra solução, para 14h50 e 100 min',
    linhas: [
      'O filme começa às 14h50 e dura 100 minutos.',
      'Das 14h50 às 15h são 10 minutos.',
      '100 minutos são 1 hora, então acaba às 15h50.',
      'Das 15h às 15h50: passa das 15h por 50 minutos.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: são os dados do filme.',
      1: 'Esta está certa: 60 − 50 = 10.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      '100 minutos são 1 hora e 10 minutos: acaba às 16h.',
      'Está certa: 100 minutos são 1 hora, como 100 centavos são 1 real.',
      '100 minutos são 1 hora e 40 minutos: acaba às 16h30.',
    ],
    certo: 2,
    porques: {
      0: 'Confira: 60 + 10 = 70, não 100.',
      1: 'No relógio a troca é de 60, não de 100: 1 hora tem 60 minutos.',
    },
    festa: 'Isso! 10 minutos até as 15h. Depois: 100 − 10 = 90 minutos.',
  },
  '35-1': {
    prever: 'O retângulo mais comprido, 1 × 12, tem o menor contorno?',
    opcoes: ['Tem', 'Não tem'],
    previsao: 1,
    titulo: 'A solução de um colega para 12 quadradinhos',
    linhas: [
      '1 × 12 tem contorno 1 + 12 + 1 + 12 = 26.',
      '2 × 6 tem contorno 2 + 6 + 2 + 6 = 16.',
      'Com 12 não tem outro retângulo.',
      'Resposta: o menor contorno é 16.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: o contorno soma os 4 lados.',
      1: 'Esta está certa: 2 + 6 + 2 + 6 = 16.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      'Ainda tem 3 × 4, com contorno 3 + 4 + 3 + 4 = 14.',
      'Ainda tem 6 × 2, com contorno 16.',
      'Ainda tem 4 × 4, mais parecido com um quadrado.',
    ],
    certo: 0,
    porques: {
      1: '6 × 2 é o 2 × 6 girado: é o mesmo retângulo.',
      2: '4 × 4 usa 16 quadradinhos, não 12.',
    },
    festa: 'Isso! 3 × 4 tem o menor contorno: 14. Conferimos todas as escolhas.',
  },
  '35-2': {
    prever: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    titulo: 'Outra solução, para 24 quadradinhos',
    linhas: [
      '1 × 24 tem contorno 50.',
      '2 × 12 tem contorno 28.',
      '3 × 8 tem contorno 22.',
      'Testei três, e o 22 ganhou: o menor é 22.',
    ],
    errada: 3,
    falasLinhas: {
      0: 'Esta está certa: 1 + 24 + 1 + 24 = 50.',
      1: 'Esta está certa: 2 + 12 + 2 + 12 = 28.',
      2: 'Esta está certa: 3 + 8 + 3 + 8 = 22.',
    },
    pergunta: 'O que está errado na linha 4?',
    itens: [
      'Nada: 3 × 8 é o mais parecido com um quadrado.',
      'Três testes não bastam: falta 4 × 6, com contorno 20.',
      'Faltou o 24 × 1, que é o 1 × 24 girado.',
    ],
    certo: 1,
    porques: {
      0: 'Há um ainda mais parecido. A lista de 24 está completa?',
      2: 'Girar não muda o retângulo nem o contorno.',
    },
    festa: 'Isso! 4 × 6 tem o menor contorno: 20. Nenhum é melhor.',
  },
  '36-1': {
    prever: '4006 − 1756 dá mais ou menos que 2000?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    titulo: 'A solução de um colega para 4006 − 1756',
    linhas: [
      'Unidades: 6 − 6 = 0.',
      'Dezenas: 0 − 5 não dá, então faço 5 − 0 = 5.',
      'Centenas: do mesmo jeito, 7 − 0 = 7.',
      'Milhares: 4 − 1 = 3. Resposta: 3750.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: 6 − 6 = 0, sem troca.',
      2: 'Esta repete o erro de antes. Procure onde ele começou.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Dezenas: 0 − 5 = 0, porque não tem nada.',
      'Dezenas: troco 1 milhar direto por 10 dezenas.',
      'Falta: troco 1 milhar em 10 centenas e 1 centena em 10 dezenas.',
    ],
    certo: 2,
    porques: {
      0: 'De 0 não se tiram 5: falta. A troca traz 10 da ordem de cima.',
      1: 'A troca é com a ordem vizinha: 1 milhar vira 10 centenas.',
    },
    festa: 'Isso! 4006 − 1756 = 2250, e 2250 + 1756 volta a 4006.',
  },
  '36-2': {
    prever: '3005 − 1248 vai precisar de troca?',
    opcoes: ['Vai', 'Não vai'],
    previsao: 0,
    titulo: 'Outra solução, para 3005 − 1248',
    linhas: [
      '5 − 8 falta, e não há centenas nem dezenas.',
      'Troco 1 milhar: 9 centenas, 9 dezenas, 15 unidades.',
      'Tiro: 15 − 8 = 7, 9 − 4 = 5, 9 − 2 = 7, 3 − 1 = 2.',
      'Resposta: 2757.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: 3005 tem 0 centenas e 0 dezenas.',
      1: 'Esta está certa: o milhar desce em trocas até as unidades.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'O que está errado na linha 3?',
    itens: [
      'Nos milhares: depois da troca ficaram 2, e 2 − 1 = 1.',
      'Nas unidades: 15 − 8 dá 8.',
      'Nada: 2757 parece certo, é perto de 3000.',
    ],
    certo: 0,
    porques: {
      1: '15 − 8 = 7 mesmo. Confira: 7 + 8 = 15.',
      2: 'Parecer não confere. Some de volta: 2757 + 1248 = 4005, não 3005.',
    },
    festa: 'Isso! 3005 − 1248 = 1757, e 1757 + 1248 volta a 3005.',
  },
  '37-1': {
    prever: '26 × 15 passa de 300?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    titulo: 'A solução de um colega para 26 × 15',
    linhas: [
      'Corto 26 em 20 + 6 e 15 em 10 + 5.',
      'Faço 20 × 10 = 200 e 6 × 5 = 30.',
      'Somo as partes: 200 + 30 = 230.',
      'Resposta: 26 × 15 = 230.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são as dezenas e as unidades de cada lado.',
      2: 'A soma está certa, mas faltam partes desde a linha de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 2 certa?',
    itens: [
      'Faço as 4 partes: 20 × 10, 20 × 5, 6 × 10 e 6 × 5.',
      'Faço 26 + 15 = 41 e ponho um 0: 410.',
      'Faço 20 × 10, 6 × 5 e também 6 × 10.',
    ],
    certo: 0,
    porques: {
      1: 'Somar os lados não dá a área. A área junta as partes do retângulo.',
      2: 'O corte faz 4 partes. Ainda falta o 20 × 5.',
    },
    festa: 'Isso! 200 + 100 + 60 + 30 = 390. Então 26 × 15 = 390.',
  },
  '37-2': {
    prever: '34 × 12 passa de 400?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    titulo: 'Outra solução, para 34 × 12',
    linhas: [
      '34 × 12: o 12 é 1 dezena e 2 unidades.',
      'Pelas unidades: 34 × 2 = 68.',
      'Pela dezena do 12, que vale 1: 34 × 1 = 34.',
      'Resposta: 68 + 34 = 102.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: 12 = 10 + 2.',
      1: 'Esta está certa: 34 × 2 = 68.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      'A dezena do 12 vale 2: 34 × 2 = 68.',
      'A dezena vale 10, então 34 + 10 = 44.',
      'A dezena do 12 vale 10: 34 × 10 = 340. Então 340 + 68 = 408.',
    ],
    certo: 2,
    porques: {
      0: 'O 2 é das unidades. A dezena do 12 é o 1, que vale 10.',
      1: 'Vale 10 vezes o 34, não 10 a mais: é uma multiplicação.',
    },
    festa: 'Isso! 300 + 40 + 60 + 8 = 408. Então 34 × 12 = 408.',
  },
  '38-1': {
    prever: '1125 ÷ 7: dá mais de 100 grupos?',
    opcoes: ['Mais de 100', 'Menos de 100'],
    previsao: 0,
    titulo: 'A solução de um colega para 1125 ÷ 7',
    linhas: [
      '100 grupos de 7 usam 700. Restam 425.',
      '50 grupos de 7 usam 350. Restam 75.',
      'Restam 75: já é pouco, então paro aqui.',
      'Resposta: o resto é 75.',
    ],
    errada: 2,
    falasLinhas: {
      0: 'Esta está certa: 1125 − 700 = 425.',
      1: 'Esta está certa: 425 − 350 = 75.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'Como fica a linha 3 certa?',
    itens: [
      'Paro aqui, porque 75 é menos que 100.',
      'Em 75 ainda cabem grupos de 7: sigo até sobrar menos que 7.',
      'Tiro mais 1 grupo de 7: restam 68, o resto.',
    ],
    certo: 1,
    porques: {
      0: 'O resto tem de ser menor que 7, não que 100. Em 75 ainda cabem grupos.',
      2: 'Em 68 ainda cabem grupos de 7. O resto tem de ser menor que 7.',
    },
    festa: 'Isso! 1125 = 7 × 160 + 5. Sobram 5: o resto é 5.',
  },
  '38-2': {
    prever: '950 ÷ 6: o resto pode ser 6?',
    opcoes: ['Pode', 'Não pode'],
    previsao: 1,
    titulo: 'Outra solução, para 950 ÷ 6',
    linhas: [
      '950 ÷ 6: a pergunta é o resto.',
      'O resto é o último algarismo, como em 1125 ÷ 7.',
      'O último algarismo de 950 é 0.',
      'Resposta: o resto é 0, a divisão é exata.',
    ],
    errada: 1,
    falasLinhas: {
      0: 'Esta está certa: são os dados da divisão.',
      2: 'É verdade, mas o último algarismo não dá o resto. O erro vem de antes.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    pergunta: 'O que está errado na linha 2?',
    itens: [
      'Nada: o resto é sempre o último algarismo.',
      'O resto é o primeiro algarismo, 9.',
      'Um caso só não prova a regra. Os grupos dizem: 950 = 6 × 158 + 2.',
    ],
    certo: 2,
    porques: {
      0: '1135 também termina em 5, e 1135 ÷ 7 deixa resto 1.',
      1: 'O resto da divisão por 6 tem de ser menor que 6.',
    },
    festa: 'Isso! 950 = 6 × 158 + 2. O resto é 2.',
  },
}

/** Erros do brinquedo da SPEC de cada momento (os do Inventor): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly (readonly [Record<string, unknown>, string])[]>> = {
  '29-1': [
    [{ desfeitos: [1], registro: [22, null, null] }, 'Desfazer o + 5 é tirar 5, não somar.'],
    [{ desfeitos: [1, 0], registro: [12, 6, 12] }, 'Falta o + 5: 6 × 2 dá 12, e depois soma 5.'],
  ],
  '29-2': [
    [{ desfeitos: [1, 0], registro: [10] }, 'Confira: (10 + 3) × 3 = 39. O último passo foi × 3.'],
    [{ desfeitos: [1, 0], registro: [11] }, '11 é o meio do caminho: falta desfazer o + 3.'],
    [
      { desfeitos: [1, 0], registro: [30] },
      '33 − 3 desfaz o + 3 primeiro. O último passo foi × 3.',
    ],
  ],
  '30-1': [
    [{ registro: [36, null] }, 'Faltou o 9.'],
    [{ registro: [45, 9] }, '9 é o maior número, não a soma da linha.'],
    [{ registro: [45, 45] }, '45 é a soma de todos. Reparta em 3 linhas.'],
  ],
  '30-2': [
    [{ registro: [15] }, 'Os números agora vão de 2 a 10: a soma de todos é 54.'],
    [{ registro: [54] }, '54 é a soma de todos. Reparta em 3 linhas.'],
    [{ registro: [10] }, '10 é o maior número, não a soma da linha.'],
  ],
  '31-1': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7], registro: [6, null] },
      '6 são as diagonais. Conte os triângulos pintados.',
    ],
  ],
  '31-2': [[{ diagonais: [2, 3, 4, 5], registro: [1260] }, '1260 é para 9 lados.']],
  '32-1': [
    [
      { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 6] },
      'A peça que sobrou também precisa de caixa.',
    ],
  ],
  '32-2': [
    [
      { caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [5] },
      '5 são as peças que sobram, não as caixas.',
    ],
  ],
  '33-1': [[{ registro: [600, null] }, '1 kg são 1000 g. 600 g não chega nem a 1 kg.']],
  '33-2': [
    [
      { registro: [3000, 2472], pesos: [100, 100, 100, 100, 100, 25] },
      '3 está em quilos e 2475 em gramas.',
    ],
  ],
  '34-1': [[{ andou: 1, registro: [45, null] }, '45 é o minuto do começo. Conte de 9h45 até 10h.']],
  '34-2': [[{ andou: 10, registro: [100] }, '100 é o filme todo.']],
  '35-1': [
    [
      { lista: lista12, registro: [12, null] },
      '12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.',
    ],
  ],
  '35-2': [
    [
      { lista: lista24, registro: [24, null, null, null] },
      '24 são os quadradinhos de dentro. Some os 4 lados: 1 + 24 + 1 + 24.',
    ],
  ],
  '36-1': [
    [{ trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 494] }, 'Para conferir, some: 2250 mais 1756.'],
  ],
  '36-2': [
    [{ registro: [2243] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
  ],
  '37-1': [
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 230] },
      'Faltaram dois retângulos.',
    ],
  ],
  '37-2': [
    [
      { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 308] },
      'Faltaram dois retângulos: 30 × 2 e 4 × 10.',
    ],
  ],
  '38-1': [
    [
      { tiradas: T1, registro: [106, null] },
      'Cada toque do meio são 10 grupos. Veja o contador de grupos.',
    ],
  ],
  '38-2': [[{ tiradas: T2, registro: [158] }, '158 são os grupos. A pergunta é o resto.']],
}

const todos = () =>
  Object.entries(QR3_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => ({ chave: `${aula}-${index + 1}`, aula: Number(aula), item })),
  )
const proto = (chave: string) => {
  const p = PROTO[chave]
  if (!p) throw new Error(`Sem protótipo: ${chave}`)
  return p
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

describe('aulas do Arquiteto que reaproveitam o Inventor (qr3: A29–A38)', () => {
  test('as dez aulas, com os dois momentos, a mecânica, o tema do módulo e nenhum porquê', () => {
    expect(Object.keys(QR3_AULAS).map(Number)).toEqual([29, 30, 31, 32, 33, 34, 35, 36, 37, 38])
    for (const [aula, pair] of Object.entries(QR3_AULAS)) {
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
        expect('porque' in item.config).toBe(false)
        expect('porque' in item.solution).toBe(false)
      }
    }
  })

  test('o brinquedo, os números e as falas são os do Inventor; mudam o tema e o passo', () => {
    for (const { aula, item, chave } of todos()) {
      const esperado = AULAS[aula]
      const m = Number(chave.at(-1)) as 1 | 2
      const doInventor = esperado?.grupo[esperado.inventor]?.[m - 1]
      if (!doInventor) throw new Error(`Sem base: ${chave}`)
      // O Inventor como o Arquiteto o conhecia: o caso de antes do caso próprio do Inventor.
      const base = comoAntesDoInventor(doInventor, esperado.inventor, m)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      // O "No vídeo:" é o do Inventor de antes da revisão flat 2D do Inventor (22/12/2026), que passou
      // a citar os próprios vídeos: o Arquiteto continua com o texto de antes.
      expect(item.rever).toBe(
        REVER_ANTES_DO_INVENTOR_FLAT2D[esperado.inventor]?.[Number(chave.at(-1)) - 1] as never,
      )
      const { tema, previsao, revisao, ...resto } = item.config as Record<string, unknown>
      const {
        tema: _temaBase,
        previsao: previsaoBase,
        porque: _porqueBase,
        ...restoBase
      } = base.config as Record<string, unknown>
      expect(tema).toBe(esperado?.tema as never)
      expect(revisao).toBeDefined()
      expect(resto).toEqual(restoBase)
      const {
        previsao: previsaoSol,
        revisao: revisaoSol,
        ...restoSol
      } = item.solution as Record<string, unknown>
      const {
        previsao: previsaoSolBase,
        porque: _porqueSolBase,
        ...restoSolBase
      } = base.solution as Record<string, unknown>
      expect(revisaoSol).toBeDefined()
      expect(restoSol).toEqual(restoSolBase)
      // A previsão é a do Inventor, menos em A29 M2 e A33 M2, que o protótipo trocou.
      if (PREVISAO_NOVA.includes(chave)) expect(previsao).not.toEqual(previsaoBase)
      else {
        expect(previsao).toEqual(previsaoBase)
        expect(previsaoSol).toBe(previsaoSolBase as never)
      }
    }
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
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
      expect(learner).not.toContain('"falas"')
      expect(learner).not.toContain('"falasLinhas"')
      expect(learner).not.toContain('"errada"')
      expect(learner).not.toContain('"certo"')
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('a previsão e a revisão são as do protótipo, com as falas exatas', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao).toEqual({ pergunta: p.prever, opcoes: p.opcoes })
      expect(solution.previsao).toBe(p.previsao)
      expect(config.revisao).toEqual({
        titulo: p.titulo,
        linhas: p.linhas,
        pergunta: p.pergunta,
        itens: p.itens,
      })
      expect(solution.revisao.errada).toBe(p.errada)
      expect(solution.revisao.certo).toBe(p.certo)
      expect(solution.revisao.falasLinhas[p.errada]).toBe('')
      for (const [i, fala] of Object.entries(p.falasLinhas))
        expect(solution.revisao.falasLinhas[Number(i)]).toBe(fala)
      for (const [i, fala] of Object.entries(p.porques))
        expect(solution.revisao.falas[Number(i)]).toBe(fala)
      // A fala da correção certa é a festa do momento (a do protótipo).
      expect(solution.explanation).toBe(p.festa)
      expect(solution.revisao.falas[p.certo]).toBe(p.festa)
    }
    // A linha errada e o cartão certo mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ item }) => sol(item).revisao.errada)).size).toBe(3)
    expect(new Set(todos().map(({ item }) => sol(item).revisao.certo)).size).toBe(3)
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a revisão', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const jogada = vence(chave)
      const config = cfg(item)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: config.previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, jogada)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const outra = config.previsao.opcoes.findIndex((_, i) => i !== p.previsao)
      expect(check(item, { ...jogada, previsao: p.previsao })).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-diferente'],
      })
    }
  })

  test('linha certa devolve a fala dela; a errada pede a correção; a correção errada, o porquê', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const jogada = { ...vence(chave), previsao: p.previsao }
      for (const [i, fala] of Object.entries(p.falasLinhas)) {
        const linha = { ...jogada, revisaoLinha: Number(i) }
        expect(check(item, linha)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['revisao', `revisao-linha-${i}`, 'previsao-certa'],
        })
        // Tocar numa linha decide na hora.
        expect(decides(item, jogada, linha)).toBe(true)
      }
      const achou = { ...jogada, revisaoLinha: p.errada }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: p.pergunta,
        summary: expect.any(String),
        marks: ['revisao', 'revisao-corrigir', 'previsao-certa'],
      })
      expect(decides(item, jogada, achou)).toBe(true)
      for (const [i, porque] of Object.entries(p.porques)) {
        const correcao = { ...achou, revisaoCorrecao: Number(i) }
        expect(check(item, correcao)).toEqual({
          result: 'not_yet',
          feedback: porque,
          summary: expect.any(String),
          marks: ['revisao', 'revisao-corrigir', `revisao-correcao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, correcao)).toBe(true)
      }
      const certa = { ...achou, revisaoCorrecao: p.certo }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: p.festa })
      expect(decides(item, achou, certa)).toBe(true)
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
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
        expect(avaliado.marks).toContain('lacuna')
        expect(avaliado.marks).not.toContain('revisao')
      }
    }
  })

  test('a previsão, a linha e a correção fora das opções não entram; porquê também não', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      const linhas = cfg(item).revisao.linhas.length
      const invalida = (patch: Record<string, unknown>) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: opcoes })
      invalida({ revisaoLinha: linhas })
      invalida({ revisaoCorrecao: 3 })
      invalida({ porque: 0 })
    }
  })
})
