import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { comoAntesDoInventor } from '../src/activity-games/explorador/antes-do-inventor'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { QR1_AULAS } from '../src/activity-games/explorador/qr1-aulas'
import { REVER_ANTES_DO_INVENTOR_FLAT2D } from '../src/activity-games/explorador/rever-antes-do-inventor'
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

/**
 * Cada aula do Arquiteto: a aula do Inventor de onde vem o brinquedo, a mecânica e o tema do
 * módulo do Arquiteto.
 */
const AULAS: Readonly<
  Record<number, Readonly<{ inventor: number; mecanica: string; tema: string }>>
> = {
  1: { inventor: 1, mecanica: 'aula_con_casas', tema: '#0b7a3e' },
  2: { inventor: 2, mecanica: 'aula_con_fracoes', tema: '#0b7a3e' },
  3: { inventor: 9, mecanica: 'aula_con_ciclo', tema: '#0b7a3e' },
  4: { inventor: 14, mecanica: 'aula_con_tabela', tema: '#0b7a3e' },
  5: { inventor: 15, mecanica: 'aula_con_caixas', tema: '#1b5cf3' },
  6: { inventor: 7, mecanica: 'aula_inv_sinais', tema: '#1b5cf3' },
  7: { inventor: 5, mecanica: 'aula_inv_restos', tema: '#1b5cf3' },
  8: { inventor: 6, mecanica: 'aula_inv_paridade', tema: '#1b5cf3' },
  9: { inventor: 8, mecanica: 'aula_inv_barras', tema: '#7036a7' },
  11: { inventor: 3, mecanica: 'aula_con_porcento', tema: '#7036a7' },
  12: { inventor: 4, mecanica: 'aula_con_escala', tema: '#7036a7' },
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Inventor).
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const fracoes1 = { corte: 6, metade: 'direita', cortes: [2, 4], terco: 2 }
const fracoes2 = { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4 }
const ciclo1 = { marcados: [0, 1, 2], blocos: 7, parou: true }
const cheiaTabela1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
const cheiaTabela2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)
const seteCaixas = em(0, 1, 0, 1, 0, 1, 1)
const trezeCaixas = em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2)
const sobra = { grupos: 5, viuSobra: true }
const trio = { trio: 1, grupos: [[0], [1], [2]], paridade: ['impar', 'impar'] }
const tres = [
  { r: 0, c: 0, d: 'h' },
  { r: 0, c: 2, d: 'v' },
  { r: 2, c: 0, d: 'h' },
]
const porcento1 = { novas: 2, nova: true, tirado: 2 }
const porcento2 = { novas: 2, nova: true, tirado: 0 }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const escala2 = { regua: true, medida: 3, tocados: [0, 1, 2] }

const VENCE: Readonly<Record<string, Patch>> = {
  '1-1': { casas: [2, 0, 1], registro: [430] },
  '1-2': { casas: [2, 0, 1] },
  '2-1': { ...fracoes1, registro: [6, 2, 4] },
  '2-2': { ...fracoes2, registro: [8] },
  '3-1': { ...ciclo1, registro: [2], figura: 'circulo' },
  '3-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '4-1': { casas: cheiaTabela1, registro: [10, 9] },
  '4-2': { casas: cheiaTabela2, registro: [15] },
  '5-1': { postas: seteCaixas, registro: [6, 7] },
  '5-2': { postas: trezeCaixas, registro: [13] },
  '6-1': { A: 2, B: 2, registro: [36, 36] },
  '6-2': { A: 3, B: 2, registro: [48] },
  '7-1': { ...sobra, registro: [5, 1] },
  '7-2': { testes: [0, 1], registro: [2, 2, 2] },
  '8-1': { ...trio, registro: [15] },
  '8-2': { dominos: tres, contou: true, registro: [1] },
  '9-1': { pedaco: 'volta', registro: [4, 2, 5] },
  '9-2': { pedaco: 'fora', registro: [4] },
  '11-1': { ...porcento1, registro: [40, 240, 60, 180] },
  '11-2': { ...porcento2, registro: [360] },
  '12-1': { ...escala1, registro: [6000, 60] },
  '12-2': { ...escala2, registro: [120] },
}

/** Erros do brinquedo (os do Inventor, sem mudança): a jogada e o porquê exato. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '1-1': [
    [{ casas: [0, null, null] }, 'Para o maior número, a centena recebe o maior cartão.'],
    [
      { casas: [2, 0, 1], registro: [7] },
      '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
    ],
    [{ casas: [2, 0, 1], registro: [403] }, 'Leia na ordem das casas: centena, dezena, unidade.'],
  ],
  '1-2': [
    [
      { casas: [2, 1, 0] },
      '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
    ],
  ],
  '2-1': [
    [{ ...fracoes1, registro: [6, 4] }, '4 é o terço de 12. O inteiro agora é o resto: 6.'],
    [{ ...fracoes1, registro: [6, 2, 6] }, 'Falta tirar o terço que você usou.'],
  ],
  '2-2': [
    [{ ...fracoes2, registro: [4] }, 'O terço é do resto, 12 peças, não das 24.'],
    [{ ...fracoes2, registro: [12] }, 'Essa é a metade. Falta usar um terço do resto.'],
  ],
  '3-1': [
    [{ ...ciclo1, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 24.'],
    [{ ...ciclo1, registro: [2], figura: 'estrela' }, 'Sobra 2: é o 2º do bloco.'],
  ],
  '3-2': [
    [{ blocos: 10, parou: true, figura: 'estrela' }, 'Sobra zero: a posição 30 fecha o 10º bloco.'],
    [{ blocos: 10, parou: true, figura: 'circulo' }, 'Círculo fica no meio do bloco.'],
  ],
  '4-1': [
    [
      { casas: cheiaTabela1, registro: [7] },
      '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
    ],
  ],
  '4-2': [[{ casas: cheiaTabela2, registro: [16] }, '16 é a tabela toda. Um par é proibido.']],
  '5-1': [
    [{ postas: seteCaixas, registro: [6, 6] }, 'Com 6 dá para não ter 4. Conte a peça a mais.'],
  ],
  '5-2': [[{ postas: trezeCaixas, registro: [12] }, 'Com 12 todas ficam com 3.']],
  '6-1': [
    [{ A: 2, registro: [30] }, 'A toca a cada 12 s: some 12 ao 24.'],
    [{ A: 2, B: 2, registro: [36, 216] }, '12 × 18 também é um encontro, mas não o primeiro.'],
  ],
  '6-2': [
    [{ A: 2, B: 2, registro: [384] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [40] }, 'Somar não dá o encontro: A não toca aos 40.'],
  ],
  '7-1': [
    [{ ...sobra, registro: [4] }, 'Com 4 sobrando, ainda cabe um grupo de 3.'],
    [{ ...sobra, registro: [5, 2] }, 'Conte as peças que ficaram fora das bandejas.'],
  ],
  '7-2': [[{ testes: [0, 1], registro: [2, 2, 5] }, 'O resto por 5 vai de 0 a 4.']],
  '8-1': [
    [{ grupos: [[0, 1, 2]], registro: [8] }, '8 é a soma de só dois cartões. Falta o terceiro.'],
    [{ grupos: [[0, 1, 2]], registro: [14] }, 'Conte de novo: 3 + 5 dá 8, mais 7.'],
  ],
  '8-2': [
    [{ dominos: tres, contou: true, registro: [2] }, 'Se sobram 2, ainda cabe mais um dominó.'],
  ],
  '9-1': [
    [{ pedaco: 'fora', registro: [10] }, 'Tire o pedaço: 7 menos 3, não mais.'],
    [{ pedaco: 'fora', registro: [4, 4] }, '4 são as duas barras iguais juntas.'],
  ],
  '9-2': [
    [{ pedaco: 'fora', registro: [8] }, '8 é a soma dos dois.'],
    [{ pedaco: 'fora', registro: [0] }, '0 é a diferença.'],
  ],
  '11-1': [
    [
      { novas: 2, registro: [20, null, null, null] },
      '20 é 10%, uma coluna só. 20% são duas colunas.',
    ],
    [{ ...porcento1, registro: [40, 240, 50, null] }, 'Os 25% são do novo valor, 240.'],
  ],
  '11-2': [
    [{ ...porcento2, registro: [380] }, 'Os 25% são do novo valor, 480, não de 400.'],
    [{ ...porcento2, registro: [400] }, 'Aumentar 20% e tirar 25% não se anulam.'],
  ],
  '12-1': [
    [{ regua: true, medida: 2 }, 'O segmento passa do 2. Olhe na régua onde ele termina.'],
    [{ ...escala1, registro: [6000, 600] }, '1 m tem 100 cm, não 10.'],
  ],
  '12-2': [
    [{ ...escala2, registro: [12000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala2, registro: [1200] }, '1 m tem 100 cm, não 10.'],
  ],
}

/**
 * O passo do Arquiteto de cada momento, como no protótipo (`PREVER` e `REVISAR` de `aNN.py`): a
 * previsão e qual opção acontece; a revisão (título, linhas, a errada, a fala de cada linha, a
 * pergunta, os cartões, o certo e o porquê de cada errado); e a fala da festa.
 */
type Passo = Readonly<{
  prever: string
  previsao: number
  titulo: string
  linhas: readonly string[]
  errada: number
  falasLinhas: readonly string[]
  pergunta: string
  certo: number
  cartoes: readonly string[]
  porques: Readonly<Record<number, string>>
  festa: string
}>
const PASSO: Readonly<Record<string, Passo>> = {
  '1-1': {
    prever: 'Com 0, 3 e 4, o maior número vai passar de 400?',
    previsao: 0,
    titulo: 'A solução de um colega para 0, 3 e 4',
    linhas: [
      'O maior cartão, 4, vai na centena.',
      'Depois o 0 na dezena, para o número ficar redondo.',
      'O 3 fica na unidade: 403.',
      'Resposta: 403.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: a centena é a casa que vale mais.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 0,
    cartoes: [
      'Depois o 3 na dezena, porque a dezena vale mais que a unidade.',
      'Depois o 0 na dezena: o zero não muda nada.',
      'Somar 4 + 3 + 0 para conferir o total.',
    ],
    porques: {
      1: 'Muda: 403 é menor que 430. O zero na dezena desperdiça a casa.',
      2: 'A soma é 7 em qualquer ordem: ela não diz qual é o maior número.',
    },
    festa: 'Isso! 400 + 30 + 0 = 430, o maior número com 0, 3 e 4.',
  },
  '1-2': {
    prever: 'Agora o 3 vira 5. O maior número muda?',
    previsao: 0,
    titulo: 'Outra solução, para 0, 4 e 5',
    linhas: [
      'O maior cartão, 5, vai na centena.',
      'Depois o 4 na dezena.',
      'O zero não vale nada, então tanto faz: 504 ou 540.',
      'Resposta: 504.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: o 5 rende mais na centena.',
      'Esta está certa: o 4 é o maior que sobrou.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 1,
    cartoes: [
      'O 5 deveria ir na unidade.',
      'Não tanto faz: com o 4 na dezena e o 0 na unidade, 540 é maior que 504.',
      'O zero deveria ir na centena.',
    ],
    porques: {
      0: 'Na unidade o 5 vale só 5. Na centena vale 500.',
      2: 'Zero na centena não forma número de três algarismos.',
    },
    festa: '540 é o maior. A maior casa ficou com o maior cartão.',
  },
  '2-1': {
    prever: 'Vão sobrar mais ou menos que 6 peças?',
    previsao: 1,
    titulo: 'A solução de um colega para 12 peças',
    linhas: [
      'Usa a metade: 12 ÷ 2 = 6. Restam 6.',
      'Um terço das 12 peças: 12 ÷ 3 = 4.',
      'Sobram 6 − 4 = 2.',
      'Resposta: sobram 2 peças.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: metade de 12 é 6, e as outras 6 ficam.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 2,
    cartoes: [
      'Um terço de 12 é 4 mesmo: a linha está certa.',
      'Somar 1/2 + 1/3 = 2/5 e tirar 2/5 das 12.',
      'Um terço do que restou: 6 ÷ 3 = 2. Depois sobram 4.',
    ],
    porques: {
      0: 'A conta está certa, mas o terço é do que restou: 6, e não 12.',
      1: 'Não se somam denominadores. Cada fração tem o seu inteiro.',
    },
    festa: 'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
  },
  '2-2': {
    prever: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
    previsao: 0,
    titulo: 'Outra solução, para 24 peças',
    linhas: [
      'Metade de 24 é 12. Restam 12.',
      'Um terço do resto: 12 ÷ 3 = 4.',
      'Sobram 24 − 4 = 20.',
      'Resposta: sobram 20 peças.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: usou 12 e ficaram 12.',
      'Esta está certa: o terço é do que restou, 12.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 0,
    cartoes: [
      'Tirou o 4 das 24. Deve tirar do que restou: 12 − 4 = 8.',
      'Um terço de 24 é 8: sobram 24 − 8 = 16.',
      'Nada: 20 + 4 = 24, a conta fecha.',
    ],
    porques: {
      1: 'O terço é do resto, 12, e não das 24. E a metade usada também sai.',
      2: 'Falta a metade usada: 12 + 4 + 20 = 36, mais que 24.',
    },
    festa: 'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
  },
  '3-1': {
    prever: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
    previsao: 1,
    titulo: 'A solução de um colega para a posição 23',
    linhas: [
      'O bloco é estrela, círculo, quadrado: 3 símbolos.',
      '7 blocos de 3 chegam ao 21. De 21 a 23 sobram 2.',
      'Conto o 21 como estrela, então o 23 é quadrado.',
      'Resposta: quadrado.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: o bloco que se repete tem 3 símbolos.',
      'Esta está certa: 7 × 3 = 21, e de 21 até 23 faltam 2.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 1,
    cartoes: [
      'Devia contar 2 depois do 23: 24 e 25.',
      'O 21 fecha o 7º bloco: é quadrado. O 22 é estrela e o 23, círculo.',
      'Desenhar até o 9 e ver o símbolo que mais aparece.',
    ],
    porques: {
      0: 'A pergunta é a posição 23. Passar dela muda a pergunta.',
      2: 'Contar o que mais aparece não diz quem está no 23. O resto por 3 diz.',
    },
    festa: 'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
  },
  '3-2': {
    prever: 'Na posição 30, o resto por 3 vai ser zero?',
    previsao: 0,
    titulo: 'Outra solução, para a posição 30',
    linhas: [
      '30 ÷ 3 = 10 blocos, e não sobra nada.',
      'Sem sobra, o 30 abre um bloco novo: estrela.',
      'Resposta: estrela.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: 10 blocos de 3 chegam ao 30, sem sobra.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 2,
    cartoes: [
      'Sem sobra, o 30 fica no meio: círculo.',
      'A posição 10 é estrela, então a 30 também é.',
      'Sem sobra, o 30 fecha o 10º bloco: é o último, o quadrado.',
    ],
    porques: {
      0: 'Meio é sobra 2, como no 23. Sobra zero não é o meio.',
      1: 'Um caso não prova. E o 10 deixa sobra 1; o 30, sobra 0.',
    },
    festa: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
  },
  '4-1': {
    prever: '2 símbolos e 5 molduras: há mais de 7 pares?',
    previsao: 0,
    titulo: 'Uma solução para 2 símbolos e 5 molduras',
    linhas: [
      'Cada símbolo pode ir com 5 molduras.',
      'São 2 símbolos: 2 × 5 = 10 pares.',
      'Um par é proibido.',
      'Tiro 1 de cada símbolo: 10 − 2 = 8.',
    ],
    errada: 3,
    falasLinhas: [
      'Esta está certa: cada linha da tabela tem 5 casas.',
      'Esta está certa: 2 linhas de 5 casas dão 10 pares.',
      'Esta está certa: só a casa do cadeado é proibida.',
      '',
    ],
    pergunta: 'Como fica a linha 4 certa?',
    certo: 1,
    cartoes: [
      '2 + 5 = 7 pares.',
      'Só um par é proibido: 10 − 1 = 9.',
      'Fica 10: o proibido também é um par.',
    ],
    porques: {
      0: 'Somar conta as peças. Os pares são símbolo com moldura: 2 × 5.',
      2: 'O proibido não pode ser feito. Ele sai da conta.',
    },
    festa: 'Isso! 10 pares ao todo, menos 1 proibido: 9.',
  },
  '4-2': {
    prever: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
    previsao: 0,
    titulo: 'Outra solução, para 4 símbolos e 4 molduras',
    linhas: [
      '4 símbolos com 4 molduras: 4 × 4 = 16 pares.',
      'O par proibido é o coração no quadrado.',
      'Tiro os pares com coração e com quadrado: 16 − 7.',
      'Resposta: 9 pares.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: a tabela 4 por 4 tem 16 casas.',
      'Esta está certa: é a casa do cadeado.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 0,
    cartoes: [
      'Só sai o par coração no quadrado: 16 − 1 = 15.',
      'Devia tirar só os 4 com coração: 16 − 4 = 12.',
      'Devia somar as peças: 4 + 4 = 8 pares.',
    ],
    porques: {
      1: 'O coração em outra moldura é permitido. Só um par é proibido.',
      2: 'Somar conta as peças. Os pares são as 16 casas da tabela.',
    },
    festa: 'Isso! 16 pares na tabela, menos o proibido: 15.',
  },
  '5-1': {
    prever: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
    previsao: 1,
    titulo: 'Uma solução para 4 numa caixa, com 2 caixas',
    linhas: [
      'Quero garantir 4 peças numa mesma caixa.',
      'Ponho as 4 peças na caixa 1. Pronto: tem 4.',
      'Então 4 peças bastam.',
      'Resposta: 4.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: é isso que a pergunta pede.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 2?',
    certo: 2,
    cartoes: [
      'Faltou a caixa 2: 4 + 4 = 8 peças.',
      'Melhor dividir por igual: 4 ÷ 2 = 2 por caixa.',
      'Quem garante não escolhe: no pior caso ficam 3 e 3, e só a 7ª faz 4.',
    ],
    porques: {
      0: '8 dá 4 em cada uma. Basta uma caixa com 4: antes disso já garante.',
      1: 'A média não garante nada. Garantir é pensar no pior caso.',
    },
    festa: 'Isso! No pior caso, 3 em cada: 6. Mais uma garante 4: 7.',
  },
  '5-2': {
    prever: 'Com 4 caixas, precisa de 14 peças ou mais?',
    previsao: 0,
    titulo: 'Outra solução, com 4 caixas',
    linhas: [
      'Sem 4 numa caixa, cada uma tem no máximo 3.',
      '4 caixas com 3: são 12 peças sem ter 4.',
      'Testei com 12 e sempre saiu uma caixa com 4.',
      'Resposta: 12 peças garantem.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: com 3 em cada, ainda não há 4 juntas.',
      'Esta está certa: esse é o pior caso, 12 peças espalhadas.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 1,
    cartoes: [
      'Precisava testar mais vezes com 12.',
      'Os testes não garantem: 3 em cada caixa usa 12 sem ter 4. Só 13 garante.',
      'Com 12 a média é 3, então falta 1 em cada: 16.',
    ],
    porques: {
      0: 'Testar mais não basta: 3, 3, 3 e 3 já mostra que 12 não garante.',
      2: 'Basta uma caixa com 4, não todas. 16 é mais do que precisa.',
    },
    festa: 'Isso! Com 12, todas podem ficar com 3. Com 13, alguma fica com 4.',
  },
  '6-1': {
    prever: 'Um sinal toca a cada 12 s e o outro a cada 18 s. Coincidem de novo antes de 1 minuto?',
    previsao: 0,
    titulo: 'Uma solução para sinais de 12 e 18 s',
    linhas: [
      'A toca aos 12, 24, 36, 48 segundos…',
      'B toca aos 18, 36, 54 segundos…',
      'Tocam juntos em 12 × 18 = 216 segundos.',
      'Resposta: 216 s.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: são os múltiplos de 12.',
      'Esta está certa: são os múltiplos de 18.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 0,
    cartoes: [
      'O primeiro número nas duas listas é 36: tocam juntos aos 36 s.',
      '6 divide 12 e 18: tocam juntos aos 6 s.',
      'Somar: 12 + 18 = 30 s.',
    ],
    porques: {
      1: 'Aos 6 s nenhum sinal toca. 6 divide os dois; o encontro é múltiplo.',
      2: '30 não está na lista de A: 12, 24, 36.',
    },
    festa: 'Isso! 36 está nas duas listas: o primeiro encontro é aos 36 s.',
  },
  '6-2': {
    prever: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
    previsao: 0,
    titulo: 'Outra solução, para 16 e 24 s',
    linhas: [
      'A toca de 16 em 16 s; B, de 24 em 24 s.',
      '24 é múltiplo de 16, então aos 24 s tocam juntos.',
      'Confere: B toca aos 24 s.',
      'Resposta: 24 s.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      '',
      'Esta confere só o B. O erro começou antes: procure.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 2?',
    certo: 2,
    cartoes: [
      'Nada: 24 é o maior dos dois, então é o encontro.',
      'Devia ser 16 × 24 = 384 s.',
      '24 não é múltiplo de 16: A toca aos 16, 32, 48. O 1º encontro é 48.',
    ],
    porques: {
      0: 'Ser o maior não basta: A toca aos 16, 32, 48. Não toca aos 24.',
      1: 'Aos 384 também tocam juntos, mas antes já coincidiram.',
    },
    festa: '48 s! É o primeiro número que está nas duas listas.',
  },
  '7-1': {
    prever: '16 em grupos de 3: vai sobrar alguma peça?',
    previsao: 0,
    titulo: 'Uma solução para 16 dividido por 3',
    linhas: [
      'Faço grupos de 3 com as 16 peças.',
      'Fecho 4 grupos: 4 × 3 = 12, e sobram 4.',
      'Então 16 = 3 × 4 + 4.',
      'Resposta: resto 4.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: dividir por 3 é fazer grupos de 3.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 1,
    cartoes: [
      '4 grupos e sobram 4: o resto pode ser 4.',
      'Com 4 sobrando cabe mais um grupo: 5 grupos, e sobra 1.',
      'Fecho 6 grupos: 6 × 3 = 18.',
    ],
    porques: {
      0: 'Com 4 sobrando ainda cabe um grupo de 3. O resto é menor que 3.',
      2: '18 passa de 16: não há peças para o 6º grupo.',
    },
    festa: 'Isso! 16 = 3 × 5 + 1. O resto, 1, é menor que 3.',
  },
  '7-2': {
    prever: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
    previsao: 0,
    titulo: 'Outra solução: resto 2 por 5',
    linhas: [
      'O número deixa resto 2 por 5.',
      'Só o resto importa: 3 × 2 + 1 = 7.',
      'Então o triplo mais 1 deixa resto 7.',
      'Resposta: resto 7.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: é o dado do problema.',
      'Esta está certa: o triplo mais 1 do resto dá 7.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 2,
    cartoes: [
      'Testei 7 e 12, e deu 2 nos dois: isso basta.',
      'O resto é 7 − 2 = 5.',
      'Resto por 5 vai de 0 a 4: 7 = 5 + 2, então o resto é 2.',
    ],
    porques: {
      0: 'Dois testes não provam para todos. A conta com o resto prova.',
      1: 'O resto por 5 vai de 0 a 4. 5 é uma volta inteira.',
    },
    festa: 'O resto é sempre 2: só o resto do número importa.',
  },
  '8-1': {
    prever: 'Três ímpares podem somar um número par?',
    previsao: 1,
    titulo: 'A solução de um colega: três ímpares',
    linhas: [
      'Todo ímpar é pares de bolinhas e 1 sozinha.',
      'Dois ímpares: as 2 sozinhas formam um par.',
      'O terceiro ímpar junta a sua sozinha a outra: par.',
      'Resposta: três ímpares podem somar par.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: é isso que faz o número ser ímpar.',
      'Esta está certa: 3 + 5 = 8, par.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 2,
    cartoes: [
      'Testei 3 + 5 + 7 = 15: deu ímpar, então nunca dá par.',
      'O terceiro é par, então a soma fica par.',
      'A sozinha do terceiro não tem com quem formar par: a soma é ímpar.',
    ],
    porques: {
      0: 'Um teste não prova para todos. A bolinha sozinha explica.',
      1: 'Os três são ímpares. Nenhum deles é par.',
    },
    festa: 'Isso! 3 + 5 + 7 = 15, ímpar. E 1 + 9 + 11 = 21, ímpar também.',
  },
  '8-2': {
    prever: 'Dá para cobrir o tabuleiro 5×5 com dominós?',
    previsao: 1,
    titulo: 'Outra solução: o tabuleiro 5×5',
    linhas: [
      'O tabuleiro 5×5 tem 25 casas.',
      'Cada dominó cobre 2 casas.',
      '12 dominós cobrem 24 casas, e sobra 1.',
      'Essa casa eu cubro com mais um dominó: dá!',
    ],
    errada: 3,
    falasLinhas: [
      'Esta está certa: 5 × 5 = 25.',
      'Esta está certa: o dominó é 1×2.',
      'Esta está certa: 12 × 2 = 24, e 25 − 24 = 1.',
      '',
    ],
    pergunta: 'O que está errado na linha 4?',
    certo: 0,
    cartoes: [
      'Um dominó cobre 2 casas, e só sobra 1. 25 é ímpar: nunca dá.',
      'Tentei e não consegui, então não dá.',
      'Dá, se o dominó ficar meio para fora.',
    ],
    porques: {
      1: 'Não conseguir não prova. A conta das casas prova.',
      2: 'Sem sair do tabuleiro: cada dominó cobre 2 casas dentro dele.',
    },
    festa: 'Não dá: 25 casas, de 2 em 2, sempre sobra 1.',
  },
  '9-1': {
    prever: 'Soma 7, diferença 3. O maior passa da metade de 7?',
    previsao: 0,
    titulo: 'Uma solução para soma 7 e diferença 3',
    linhas: [
      'O maior é o menor mais o pedaço 3.',
      'Tiro o pedaço: 7 − 3 = 4. O maior é 4.',
      'O menor é 4 − 3 = 1.',
      'Resposta: o maior é 4.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: a diferença 3 é o pedaço a mais do maior.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 2,
    cartoes: [
      'Tiro o pedaço: 7 + 3 = 10.',
      'O maior é 7, que é o total.',
      '7 − 3 = 4 são as duas barras iguais: o menor é 4 ÷ 2 = 2.',
    ],
    porques: {
      0: 'Tirar o pedaço é menos, não mais: 7 − 3.',
      1: '7 é a soma dos dois juntos, não um número só.',
    },
    festa: 'Isso! O maior é 5: 5 + 2 = 7 e 5 − 2 = 3.',
  },
  '9-2': {
    prever: 'Diferença 0: os dois números são iguais?',
    previsao: 0,
    titulo: 'Outra solução, para soma 8 e diferença 0',
    linhas: [
      'Os dois somam 8 e a diferença é 0.',
      'Testo 8 e 0: 8 + 0 = 8.',
      'A soma confere, então o maior é 8.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: são as duas condições.',
      'Esta está certa: 8 + 0 dá 8 mesmo. Confira a próxima.',
      '',
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 1,
    cartoes: [
      'O maior é sempre a metade da soma: 4.',
      'Falta a diferença: 8 − 0 = 8, e não 0. Com diferença 0 são iguais: 4 e 4.',
      'Devia testar 7 e 1: 7 + 1 = 8.',
    ],
    porques: {
      0: 'Só com diferença 0. Com soma 7 e diferença 3, deu 5.',
      2: '7 − 1 = 6, não 0. Teste as duas condições.',
    },
    festa: 'Cada barra vale 4. Juntas somam 8 e a diferença é 0.',
  },
  '11-1': {
    prever: 'Aumenta 20% e depois diminui 25%. Volta a 200?',
    previsao: 2,
    titulo: 'Uma solução para 200, +20% e −25%',
    linhas: [
      '20% de 200 é 40: 200 + 40 = 240.',
      'Tira 25% de 200: 25% de 200 é 50.',
      '240 − 50 = 190.',
      'Resposta: 190.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: 20% são 2 colunas de 20.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 0,
    cartoes: [
      'Os 25% são do novo valor: 25% de 240 é 60.',
      'Juntar as taxas: 20% − 25% = −5% de 200.',
      '25% de 240 é 24.',
    ],
    porques: {
      1: 'Não se juntam taxas: cada uma tem a sua base, 200 e depois 240.',
      2: '24 é 10% de 240. 25% é um quarto: 240 ÷ 4.',
    },
    festa: 'Isso! 200 virou 240, e 25% de 240 é 60: sobram 180.',
  },
  '11-2': {
    prever: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',
    previsao: 0,
    titulo: 'Outra solução, para 400',
    linhas: [
      'Começa com 400; sobe 20% e depois desce 25%.',
      'As taxas se juntam: +20% − 25% = −5%.',
      '5% de 400 é 20: 400 − 20 = 380.',
      'Resposta: 380.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: são os dados, nessa ordem.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 2?',
    certo: 2,
    cartoes: [
      'A conta certa é +20% + 25% = 45%.',
      'Juntar está certo, mas 5% de 400 é 40.',
      'Não se juntam: os 25% são de 480, o valor depois do aumento.',
    ],
    porques: {
      0: 'Somar taxas não serve: a 2ª taxa é de outra base.',
      1: '5% de 400 é 20 mesmo. O erro é juntar taxas de bases diferentes.',
    },
    festa: 'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
  },
  '12-1': {
    prever: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
    previsao: 1,
    titulo: 'Uma solução para 3 cm em 1 : 2000',
    linhas: [
      'Na escala 1 : 2000, 1 cm vale 2000 cm.',
      '3 cm valem 3 × 2000 = 6000 cm.',
      '1 m tem 1000 cm: 6000 ÷ 1000 = 6 m.',
      'Resposta: 6 m.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: é o que a escala diz.',
      'Esta está certa: cada um dos 3 cm vale 2000 cm.',
      '',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 1,
    cartoes: [
      'Tirar um zero: 6000 cm = 600 m.',
      '1 m tem 100 cm: 6000 ÷ 100 = 60 m.',
      'Deixar em cm: a resposta é 6000.',
    ],
    porques: {
      0: 'Tirar um zero divide por 10. Para metros, divida por 100.',
      2: '6000 está em centímetros. A pergunta pede metros.',
    },
    festa: 'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
  },
  '12-2': {
    prever: 'A escala passou para 1 : 4000. E a distância de verdade?',
    previsao: 0,
    titulo: 'Outra solução, para 1 : 4000',
    linhas: [
      'Com 1 : 2000, os 3 cm deram 60 m.',
      'A escala dobrou, então a distância cai pela metade.',
      '60 ÷ 2 = 30 m.',
      'Resposta: 30 m.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: foi o caso de antes.',
      '',
      'Esta só repete o erro de antes. Procure onde ele começou.',
      'A resposta vem do erro de antes. Procure onde ele começou.',
    ],
    pergunta: 'O que está errado na linha 2?',
    certo: 0,
    cartoes: [
      'Cada cm passou a valer 4000 cm, o dobro: a distância dobra, 120 m.',
      'A distância fica igual: o segmento ainda tem 3 cm.',
      'Somar as escalas: 2000 + 4000 = 6000 cm, 60 m.',
    ],
    porques: {
      1: 'O segmento é o mesmo, mas cada cm agora vale mais.',
      2: 'Não se somam escalas: são 3 cm de 4000 cm cada.',
    },
    festa: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
  },
}

const todos = () =>
  Object.entries(QR1_AULAS).flatMap(([aula, par]) =>
    par.map((item, i) => {
      const chave = `${aula}-${i + 1}`
      const passo = PASSO[chave]
      if (!passo) throw new Error(`Sem passo: ${chave}`)
      return {
        aula: Number(aula),
        m: (i + 1) as 1 | 2,
        chave,
        item,
        passo,
        vence: VENCE[chave] ?? {},
      }
    }),
  )
/** A jogada com o brinquedo certo e a previsão que acontece (a comparação é `previsao-certa`). */
const pronto = (chave: string, passo: Passo): Patch => ({
  ...VENCE[chave],
  previsao: passo.previsao,
})

describe('aulas do Arquiteto, grupo qr1 (A01–A09, A11, A12)', () => {
  test('as onze aulas têm os dois momentos, no catálogo do Arquiteto', () => {
    expect(Object.keys(QR1_AULAS).map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12])
    for (const [aula, par] of Object.entries(QR1_AULAS)) {
      expect(par).toHaveLength(2)
      expect(AULAS_ARQUITETO_BASE[Number(aula)]).toBe(par)
    }
    expect(todos()).toHaveLength(22)
  })

  test('cada momento parte do Inventor: o mesmo brinquedo, falas e plano; o tema do Arquiteto; sem porquê', () => {
    for (const { aula, m, item } of todos()) {
      const dados = AULAS[aula]
      if (!dados) throw new Error(`Sem aula: ${aula}`)
      const doInventor = AULAS_INVENTOR_BASE[dados.inventor]?.[m - 1]
      if (!doInventor) throw new Error(`Sem base: ${dados.inventor}`)
      // O Inventor como o Arquiteto o conhecia: o caso do momento 1 de antes do caso próprio do Inventor.
      const base = comoAntesDoInventor(doInventor, dados.inventor, m)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      // O "No vídeo:" é o do Inventor de antes da revisão flat 2D do Inventor (22/12/2026), que passou
      // a citar os próprios vídeos: o Arquiteto continua com o texto de antes.
      expect(item.rever).toBe(REVER_ANTES_DO_INVENTOR_FLAT2D[dados.inventor]?.[m - 1] as never)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      const { porque: _c, tema: _t, revisao: _r, ...configBase } = base.config as Patch
      const { porque: _s, revisao: _rs, ...solucaoBase } = base.solution as Patch
      expect(item.config).toMatchObject(configBase)
      expect(item.solution).toMatchObject(solucaoBase)
      expect(cfg(item).mechanic).toBe(dados.mecanica)
      expect(cfg(item).momento).toBe(m)
      expect(cfg(item).tema).toBe(dados.tema)
      expect(item.config).not.toHaveProperty('porque')
      expect(item.solution).not.toHaveProperty('porque')
    }
  })

  test('cada momento é válido, sem erro editorial, com a previsão e a revisão do protótipo', () => {
    for (const { item, passo } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      const c = cfg(item)
      const s = sol(item)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
      expect(c.previsao.pergunta).toBe(passo.prever)
      expect(s.previsao).toBe(passo.previsao)
      expect(c.revisao).toEqual({
        titulo: passo.titulo,
        linhas: passo.linhas,
        pergunta: passo.pergunta,
        itens: passo.cartoes,
      })
      expect(s.revisao.errada).toBe(passo.errada)
      expect(s.revisao.falasLinhas).toEqual(passo.falasLinhas)
      expect(s.revisao.certo).toBe(passo.certo)
      // A fala da correção certa é a festa do momento.
      expect(s.explanation).toBe(passo.festa)
      expect(s.revisao.falas[passo.certo]).toBe(passo.festa)
      // A solução fica no servidor: nada da revisão privada chega ao aluno.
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
      for (const privado of ['explanation', 'falas', 'falasLinhas', 'errada'])
        expect(learner).not.toContain(`"${privado}"`)
      for (const fala of Object.values(passo.porques)) expect(learner).not.toContain(fala)
      expect(learner).toContain(passo.titulo)
    }
  })

  test('a jogada inicial não passa: pede a previsão', () => {
    for (const { item, vence } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        previsao: null,
        revisaoLinha: null,
        revisaoCorrecao: null,
      })
      expect(start.play).not.toHaveProperty('porque')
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

  test('com a previsão e o brinquedo certo, pede a revisão com a comparação', () => {
    for (const { item, passo, vence } of todos()) {
      expect(check(item, { ...vence, previsao: passo.previsao })).toEqual({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        summary: expect.any(String),
        marks: ['revisao', 'previsao-certa'],
      })
      const outra = passo.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'revisao',
        'previsao-diferente',
      ])
    }
  })

  test('uma linha certa devolve a sua fala; a errada pede a correção', () => {
    for (const { chave, item, passo } of todos()) {
      const jogada = pronto(chave, passo)
      for (const [i, fala] of passo.falasLinhas.entries()) {
        if (i === passo.errada) continue
        expect(fala.length).toBeGreaterThan(0)
        expect(decides(item, jogada, { ...jogada, revisaoLinha: i })).toBe(true)
        expect(check(item, { ...jogada, revisaoLinha: i })).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['revisao', `revisao-linha-${i}`, 'previsao-certa'],
        })
      }
      const errada = { ...jogada, revisaoLinha: passo.errada }
      expect(decides(item, jogada, errada)).toBe(true)
      expect(check(item, errada)).toEqual({
        result: 'not_yet',
        feedback: passo.pergunta,
        summary: expect.any(String),
        marks: ['revisao', 'revisao-corrigir', 'previsao-certa'],
      })
    }
  })

  test('a correção errada devolve o seu porquê; a certa passa com a festa', () => {
    for (const { chave, item, passo } of todos()) {
      const errada = { ...pronto(chave, passo), revisaoLinha: passo.errada }
      const erradas = [0, 1, 2].filter((i) => i !== passo.certo)
      expect(Object.keys(passo.porques).map(Number)).toEqual(erradas)
      for (const i of erradas) {
        expect(decides(item, errada, { ...errada, revisaoCorrecao: i })).toBe(true)
        expect(check(item, { ...errada, revisaoCorrecao: i })).toEqual({
          result: 'not_yet',
          feedback: passo.porques[i] as string,
          summary: expect.any(String),
          marks: ['revisao', 'revisao-corrigir', `revisao-correcao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...errada, revisaoCorrecao: passo.certo }
      expect(decides(item, errada, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: passo.festa })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros do brinquedo devolvem os porquês da SPEC (depois da previsão), sem revisão', () => {
    for (const { chave, item, passo } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: passo.previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('o porquê do Inventor e a revisão fora das linhas não entram na jogada', () => {
    for (const { item } of todos()) {
      const linhas = cfg(item).revisao.linhas.length
      for (const patch of [
        { porque: 0 },
        { revisaoLinha: linhas },
        { revisaoCorrecao: 3 },
        { previsao: cfg(item).previsao.opcoes.length },
      ])
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
    }
  })
})
