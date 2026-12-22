import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaVisionario } from '../src/activity-games/explorador/wr-comum'
import { WR1_AULAS } from '../src/activity-games/explorador/wr1-aulas'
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
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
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

/** Cada aula do Visionário do grupo: a aula do Arquiteto de onde vem o brinquedo e a mecânica. */
const AULAS: Readonly<Record<number, Readonly<{ arquiteto: number; mecanica: string }>>> = {
  1: { arquiteto: 1, mecanica: 'aula_con_casas' },
  2: { arquiteto: 2, mecanica: 'aula_con_fracoes' },
  3: { arquiteto: 3, mecanica: 'aula_con_ciclo' },
  4: { arquiteto: 12, mecanica: 'aula_con_escala' },
  5: { arquiteto: 6, mecanica: 'aula_inv_sinais' },
  6: { arquiteto: 10, mecanica: 'aula_arq_candidatos' },
  7: { arquiteto: 13, mecanica: 'aula_arq_regras' },
  11: { arquiteto: 19, mecanica: 'aula_arq_separadores' },
  12: { arquiteto: 4, mecanica: 'aula_con_tabela' },
  13: { arquiteto: 5, mecanica: 'aula_con_caixas' },
}
/** O tema de cada aula, como no protótipo (`tema(n)`: um por módulo de 4 aulas). */
const TEMA: Readonly<Record<number, string>> = {
  1: '#a3271f',
  2: '#a3271f',
  3: '#a3271f',
  4: '#a3271f',
  5: '#1b5cf3',
  6: '#1b5cf3',
  7: '#1b5cf3',
  11: '#0b7a3e',
  12: '#0b7a3e',
  13: '#7036a7',
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Arquiteto: o brinquedo não muda).
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const fracoes1 = { corte: 6, metade: 'direita', cortes: [2, 4], terco: 2 }
const fracoes2 = { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4 }
const ciclo1 = { marcados: [0, 1, 2], blocos: 7, parou: true }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const escala2 = { regua: true, medida: 3, tocados: [0, 1, 2] }
const lista6 = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
]
const fila15 = { seps: [1, 4], montou: true }
const cheiaTabela1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
const cheiaTabela2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)
const seteCaixas = em(0, 1, 0, 1, 0, 1, 1)
const trezeCaixas = em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2)

const VENCE: Readonly<Record<string, Patch>> = {
  '1-1': { casas: [2, 0, 1], registro: [430] },
  '1-2': { casas: [2, 0, 1] },
  '2-1': { ...fracoes1, registro: [6, 2, 4] },
  '2-2': { ...fracoes2, registro: [8] },
  '3-1': { ...ciclo1, registro: [2], figura: 'circulo' },
  '3-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '4-1': { ...escala1, registro: [6000, 60] },
  '4-2': { ...escala2, registro: [120] },
  '5-1': { A: 2, B: 2, registro: [36, 36] },
  '5-2': { A: 3, B: 2, registro: [48] },
  '6-1': { testados: [0, 2, 1], registro: [7, 3, 10] },
  '6-2': { testados: [1, 4, 0], registro: [4] },
  '7-1': { x: 6, empate: true, registro: [7, 5] },
  '7-2': { x: 4, empate: true, registro: [4] },
  '11-1': { lista: lista6, registro: [6] },
  '11-2': { ...fila15, registro: [15] },
  '12-1': { casas: cheiaTabela1, registro: [10, 9] },
  '12-2': { casas: cheiaTabela2, registro: [15] },
  '13-1': { postas: seteCaixas, registro: [6, 7] },
  '13-2': { postas: trezeCaixas, registro: [13] },
}

/** Erros do brinquedo (os da SPEC: os do Arquiteto, sem mudança): a jogada e o porquê exato. */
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
    [{ regua: true, medida: 2 }, 'O segmento passa do 2. Olhe na régua onde ele termina.'],
    [{ ...escala1, registro: [6000, 600] }, '1 m tem 100 cm, não 10.'],
  ],
  '4-2': [
    [{ ...escala2, registro: [12000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala2, registro: [1200] }, '1 m tem 100 cm, não 10.'],
  ],
  '5-1': [
    [{ A: 2, registro: [30] }, 'A toca a cada 12 s: some 12 ao 24.'],
    [{ A: 2, B: 2, registro: [36, 216] }, '12 × 18 também é um encontro, mas não o primeiro.'],
  ],
  '5-2': [
    [{ A: 2, B: 2, registro: [384] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [40] }, 'Somar não dá o encontro: A não toca aos 40.'],
  ],
  '6-1': [
    [{ testados: [1], registro: [3] }, '3 é a diferença. Aqui é a soma: o maior mais o menor.'],
    [
      { testados: [1], registro: [7, 3, 4] },
      '7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.',
    ],
    [{ testados: [1], registro: [7, 3, 21] }, 'Junte as condições somando, não multiplicando.'],
  ],
  '6-2': [
    [{ testados: [0], registro: [8] }, '8 é a soma dos dois. O maior é um número só.'],
    [{ testados: [0], registro: [0] }, '0 é a diferença. O maior é um dos números do par.'],
  ],
  '7-1': [
    [
      { x: 5, empate: true, registro: [12] },
      '12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.',
    ],
    [{ x: 5, empate: true, registro: [7, 12] }, '12 é a saída. A pergunta pede a entrada x.'],
  ],
  '7-2': [
    [
      { x: 4, empate: true, registro: [12] },
      '12 é a saída das duas regras. A pergunta pede a entrada x.',
    ],
    [
      { x: 4, empate: true, registro: [8] },
      '8 é a saída de g em x = 0. Leia o x da coluna do empate.',
    ],
  ],
  '11-1': [
    [
      { lista: lista6, registro: [12] },
      '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [
      { lista: lista6, registro: [9] },
      '3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.',
    ],
  ],
  '11-2': [
    [
      { ...fila15, registro: [30] },
      '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { ...fila15, registro: [3] },
      'Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.',
    ],
  ],
  '12-1': [
    [
      { casas: cheiaTabela1, registro: [7] },
      '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
    ],
  ],
  '12-2': [[{ casas: cheiaTabela2, registro: [16] }, '16 é a tabela toda. Um par é proibido.']],
  '13-1': [
    [{ postas: seteCaixas, registro: [6, 6] }, 'Com 6 dá para não ter 4. Conte a peça a mais.'],
  ],
  '13-2': [[{ postas: trezeCaixas, registro: [12] }, 'Com 12 todas ficam com 3.']],
}

/**
 * Cada momento como no protótipo (`gen-aulas-vis/vNN.py`): a 1ª fala (`rodada`), a dica, o "No
 * vídeo:", o plano e a festa (`MSG`, `PLANO`); a previsão (`PREVER`) e a fronteira (`FRONTEIRA`):
 * a afirmação, os casos e a fala de cada um, o caso que testa, a pergunta, as condições, a certa e o
 * porquê de cada errada.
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
  afirmacao: string
  casos: readonly string[]
  falasCasos: readonly string[]
  caso: number
  pergunta: string
  condicoes: readonly string[]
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
    afirmacao: 'Para formar o maior número, o zero sempre vai na unidade.',
    casos: ['2, 5 e 8', '0, 3 e 7', '0, 0 e 4'],
    falasCasos: [
      'Com 2, 5 e 8 não há zero: 852 nem testa a afirmação.',
      '0, 3 e 7 dá 730: o zero na unidade. Este caso só confirma.',
      '0, 0 e 4 dá 400: um zero tem de ir na dezena. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, o que precisa estar nos dados?',
    condicoes: [
      'Os cartões não podem ter o 7.',
      'Há um só zero entre os 3 cartões.',
      'Os cartões chegam em ordem.',
    ],
    certa: 1,
    porques: {
      0: 'O 7 não tem nada com isso: 0, 0 e 4 não tem 7 e a afirmação falha.',
      2: 'A ordem em que chegam não muda a casa onde cada um rende mais.',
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
    afirmacao: 'Trocar dois algarismos de lugar sempre muda o número.',
    casos: ['550: trocar os dois 5', '540: trocar 4 e 0', '540: trocar 5 e 4'],
    falasCasos: [
      'Trocar os dois 5 de 550 dá 550 de novo. A afirmação cai!',
      '540 vira 504: muda. Este caso só confirma.',
      '540 vira 450: muda. Este caso também só confirma.',
    ],
    caso: 0,
    pergunta: 'Quando trocar dois algarismos muda mesmo o número?',
    condicoes: [
      'Quando o número tem um zero.',
      'Quando o número passa de 100.',
      'Quando os dois algarismos trocados são diferentes.',
    ],
    certa: 2,
    porques: {
      0: '550 tem zero e não muda ao trocar os dois 5.',
      1: '550 passa de 100 e não muda ao trocar os dois 5.',
    },
  },
  '2-1': {
    prompt: 'A barra tem 12 peças. Use a metade: corte a barra em 2 partes iguais.',
    dica: 'Corte a barra no meio e use uma metade. Depois o resto vira o novo inteiro.',
    rever: 'No vídeo: após usar metade, restam 6. Um terço dessas é 2; sobram 4.',
    plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
    festa: 'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
    prever: 'Vão sobrar mais ou menos que 6 peças?',
    opcoes: ['Mais que 6', 'Menos que 6'],
    previsao: 1,
    afirmacao: 'Usar 1/2 e depois 1/3 do resto sempre deixa peças inteiras.',
    casos: ['18 peças', '12 peças, usando só 1/4', '10 peças'],
    falasCasos: [
      '18: usa 9, restam 9; usa 3, sobram 6. Tudo inteiro: este caso só confirma.',
      'Usar só 1/4 não é usar 1/2 e depois 1/3: nem testa a afirmação.',
      '10: usa 5, restam 5. Um terço de 5 não é inteiro. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, o que precisa ter o total?',
    condicoes: ['O total é par.', 'O total é múltiplo de 6.', 'O total termina em 0.'],
    certa: 1,
    porques: {
      0: '10 é par: a metade dá 5, mas 5 não se reparte em 3 partes inteiras.',
      2: '10 termina em 0 e mesmo assim restam 5, que não se divide por 3.',
    },
  },
  '2-2': {
    prompt: 'Agora são 24 peças. Use a metade, depois um terço do que restou.',
    dica: 'Primeiro a metade. Depois um terço do que restou, não das 24.',
    rever: 'No vídeo: marque qual é o todo antes e depois de cada ação.',
    plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
    festa: 'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
    prever: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
    opcoes: ['Sim, o dobro', 'Não'],
    previsao: 0,
    afirmacao: 'Um terço do resto é o mesmo que um terço das peças do começo.',
    casos: ['24, sem usar nada antes', '24, usada a metade antes', 'Metade de 24'],
    falasCasos: [
      'Sem nada usado, o resto é o total: 1/3 de 24 = 8 nos dois. Só confirma.',
      'O resto é 12: 1/3 dá 4. Do começo, 1/3 de 24 dá 8. A afirmação cai!',
      'Aqui não há terço nenhum: metade de 24 nem testa a afirmação.',
    ],
    caso: 1,
    pergunta: 'Quando o terço do resto é o terço do começo?',
    condicoes: [
      'Quando nada foi usado antes do terço.',
      'Quando o total é múltiplo de 3.',
      'Quando o total é par.',
    ],
    certa: 0,
    porques: {
      1: '24 é múltiplo de 3, mas o resto é 12: o terço dá 4, não 8.',
      2: '24 é par, e o resto 12 dá 4, não 8. O inteiro mudou.',
    },
  },
  '3-1': {
    prompt:
      'Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete.',
    dica: 'Pule de bloco em bloco sem passar do 23. Depois veja quantas posições sobram.',
    rever: 'No vídeo: use o resto da posição na divisão por três. Na posição 23 fica o círculo.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
    prever: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
    opcoes: ['Começo', 'Meio', 'Fim'],
    previsao: 1,
    afirmacao: 'Posições que terminam no mesmo algarismo têm o mesmo símbolo.',
    casos: ['23 e 53', '23 e 13', '23 e 26'],
    falasCasos: [
      '53 = 17 blocos de 3 + 2: círculo, como o 23. Este caso só confirma.',
      '13 = 4 blocos de 3 + 1: estrela. O 23 é círculo. A afirmação cai!',
      '23 e 26 nem terminam no mesmo algarismo: nem testa a afirmação.',
    ],
    caso: 1,
    pergunta: 'Quando duas posições têm, de fato, o mesmo símbolo?',
    condicoes: [
      'Quando as duas são ímpares.',
      'Quando a diferença entre elas é múltiplo de 3.',
      'Quando as duas passam de 10.',
    ],
    certa: 1,
    porques: {
      0: '23 e 13 são ímpares, e uma dá círculo e a outra, estrela.',
      2: '23 e 13 passam de 10 e têm símbolos diferentes.',
    },
  },
  '3-2': {
    prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
    dica: 'Pule blocos até o 30. Se não sobrar nada, é o último do bloco.',
    rever: 'No vídeo: resto zero indica o terceiro símbolo do bloco.',
    plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
    festa: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
    prever: 'Na posição 30, o resto por 3 vai ser zero?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    afirmacao: 'Se começa estrela, círculo, quadrado, a posição 30 é quadrado.',
    casos: ['Começa igual e muda', 'Bloco declarado: repete', 'Só até a posição 3'],
    falasCasos: [
      'Estrela, círculo, quadrado e depois só estrelas: o 30 é estrela. A afirmação cai!',
      'Com o bloco que se repete, 30 = 10 blocos: quadrado. Este caso só confirma.',
      'Até a posição 3 tudo está nos dados: nem chega ao 30, nem testa.',
    ],
    caso: 0,
    pergunta: 'Para a afirmação valer, o que precisa ser dito?',
    condicoes: [
      'Que os 3 primeiros sejam diferentes.',
      'Que a posição seja múltipla de 3.',
      'Que o bloco de 3 se repita sempre.',
    ],
    certa: 2,
    porques: {
      0: 'No caso que muda, os 3 primeiros são diferentes e o 30 é estrela.',
      1: '30 é múltiplo de 3 e, no caso que muda, o 30 é estrela.',
    },
  },
  '4-1': {
    prompt: 'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
    dica: 'Ponha o 0 da régua no começo do segmento.',
    rever: 'No vídeo: 3 vezes 2000 cm é igual a 6000 cm, que é igual a 60 m.',
    plano: ['Medir no mapa', 'Cada cm vale 2000', 'Passar a metros'],
    festa: 'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
    prever: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
    opcoes: ['Mais de 100 m', 'Menos de 100 m'],
    previsao: 1,
    afirmacao: 'Na escala 1 : 2000, tudo no real é 2000 vezes o do mapa.',
    casos: ['Segmento de 3 cm', 'Contorno da praça: 10 cm', 'Área de 1 cm² no mapa'],
    falasCasos: [
      '3 cm viram 3 × 2000 = 6000 cm. Este caso só confirma.',
      'Contorno também é comprimento: 10 cm viram 20000 cm. Só confirma.',
      '1 cm² vira 2000 cm × 2000 cm = 4 000 000 cm². A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Quando o fator 2000 vale de verdade?',
    condicoes: [
      'Quando a figura é um quadrado.',
      'Quando se mede um comprimento.',
      'Quando a medida no mapa é pequena.',
    ],
    certa: 1,
    porques: {
      0: 'No quadrado, o lado vira 2000 vezes, mas a área, 2000 × 2000 vezes.',
      2: '1 cm² é pequeno e mesmo assim a área cresce 2000 × 2000 vezes.',
    },
  },
  '4-2': {
    prompt: 'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
    dica: 'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
    rever: 'No vídeo: mantenha as grandezas e a unidade identificadas.',
    plano: ['Medir no mapa', 'Cada cm vale 4000', 'Passar a metros'],
    festa: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
    prever: 'A escala passou para 1 : 4000. E a distância de verdade?',
    opcoes: ['Dobra', 'Fica igual', 'Cai pela metade'],
    previsao: 0,
    afirmacao: 'Se uma grandeza dobra, a outra também dobra.',
    casos: ['1 → 2 torneiras iguais', '3 cm → 6 cm no mapa', 'Escala 1 : 2000 → 1 : 4000'],
    falasCasos: [
      'Com 2 torneiras iguais, o tanque enche na metade do tempo. A afirmação cai!',
      'Na mesma escala, 6 cm dão o dobro de metros. Este caso só confirma.',
      'Cada cm passa a valer o dobro: 60 m viram 120 m. Também só confirma.',
    ],
    caso: 0,
    pergunta: 'Quando dobrar uma grandeza dobra a outra?',
    condicoes: [
      'Quando as duas são números inteiros.',
      'Quando uma depende da outra.',
      'Quando a razão entre as duas fica constante.',
    ],
    certa: 2,
    porques: {
      0: '1 e 2 torneiras são inteiros, e o tempo cai pela metade.',
      1: 'O tempo depende das torneiras, mas cai pela metade quando elas dobram.',
    },
  },
  '5-1': {
    prompt: 'O sino A toca a cada 12 s e o apito B a cada 18 s. Toque em +12 s para marcar A.',
    dica: 'Marque os toques de A e de B. Onde as duas trilhas tocam juntas?',
    rever: 'No vídeo: MMC(12, 18) = 36. Os sinais voltam a coincidir aos 36 s.',
    plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
    festa: 'Isso! 36 está nas duas listas: o primeiro encontro é aos 36 s.',
    prever: 'Os sinais voltam a tocar juntos antes de 1 minuto?',
    opcoes: ['Antes', 'Depois'],
    previsao: 0,
    afirmacao: 'Sinais de a e b segundos se reencontram primeiro em a × b.',
    casos: ['4 e 9 s', 'Um sinal só, de 12 s', '6 e 8 s'],
    falasCasos: [
      '4 e 9: o 1º encontro é aos 36 s, e 36 = 4 × 9. Este caso só confirma.',
      'Com um sinal só, não há encontro: nem testa a afirmação.',
      '6 e 8: tocam juntos aos 24 s, antes de 6 × 8 = 48. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Quando o 1º encontro é mesmo em a × b?',
    condicoes: [
      'Quando a é menor que b.',
      'Quando a e b são pares.',
      'Quando o único divisor comum de a e b é 1.',
    ],
    certa: 2,
    porques: {
      0: '6 é menor que 8, e o encontro vem aos 24, não aos 48.',
      1: '6 e 8 são pares, e o encontro vem aos 24, antes de 48.',
    },
  },
  '5-2': {
    prompt: 'Agora 16 s e 24 s, sem o registro do meio. Marque os toques de A.',
    dica: 'Marque as duas trilhas e procure o primeiro número que está nas duas.',
    rever: 'No vídeo: liste os múltiplos de cada um e ache o primeiro comum.',
    plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
    festa: '48 s! É o primeiro número que está nas duas listas.',
    prever: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
    opcoes: ['Antes', 'Só em 16 × 24'],
    previsao: 0,
    afirmacao: 'O 1º encontro é sempre no tempo do sinal mais lento.',
    casos: ['10 e 15 s', '8 e 24 s', 'Dois sinais de 24 s'],
    falasCasos: [
      '10 e 15: A toca aos 10, 20, 30. O encontro é aos 30, não aos 15. A afirmação cai!',
      '8 e 24: A toca aos 8, 16, 24. Encontram-se aos 24. Só confirma.',
      'Sinais iguais tocam sempre juntos: aos 24 s. Também só confirma.',
    ],
    caso: 0,
    pergunta: 'Quando o encontro é no tempo do mais lento?',
    condicoes: [
      'Quando o tempo maior é múltiplo do menor.',
      'Quando os dois tempos são múltiplos de 5.',
      'Quando o mais lento passa de 12 s.',
    ],
    certa: 0,
    porques: {
      1: '10 e 15 são múltiplos de 5, e o encontro é aos 30, não aos 15.',
      2: '15 passa de 12, e o 1º encontro é aos 30, não aos 15.',
    },
  },
  '6-1': {
    prompt: 'Estes pares somam 7. Toque num par para testar a diferença.',
    dica: 'Toque nos pares da tabela e olhe a diferença de cada um.',
    rever: 'No vídeo: somam 7, diferença 3. Somando, 2 × maior = 10: o maior é 5.',
    plano: ['Testar os pares', 'Voltar ao enunciado', 'Só um par?'],
    festa: 'Isso! Maior + maior = 10, então o maior é 5. Só o par 5 e 2 serve.',
    prever: 'Quantos pares somam 7 e têm diferença 3?',
    opcoes: ['Nenhum', 'Um só', 'Vários'],
    previsao: 1,
    afirmacao: 'Para qualquer soma e diferença, há dois inteiros que as cumprem.',
    casos: ['Soma 9, diferença 3', 'Soma 7, diferença 2', 'Soma 8, diferença 0'],
    falasCasos: [
      'Maior 6 e menor 3: 6 + 3 = 9 e 6 − 3 = 3. Este caso só confirma.',
      '7 + 2 = 9, e o maior seria 9 ÷ 2 = 4,5: não é inteiro. A afirmação cai!',
      'Diferença 0: os dois são 4. Inteiros de novo: este caso só confirma.',
    ],
    caso: 1,
    pergunta: 'Para haver dois inteiros, o que soma e diferença precisam ter?',
    condicoes: [
      'As duas são pares, ou as duas são ímpares.',
      'A soma é maior que a diferença.',
      'A diferença não é zero.',
    ],
    certa: 0,
    porques: {
      1: '7 é maior que 2, e o maior daria 9 ÷ 2 = 4,5.',
      2: 'A diferença 2 não é zero, e o maior daria 4,5.',
    },
  },
  '6-2': {
    prompt: 'Agora os pares somam 8 e a diferença é 0. Teste os pares.',
    dica: 'Procure o par com diferença 0: o ponto cai no eixo.',
    rever: 'No vídeo: depois de achar, substitua a resposta nas duas condições.',
    plano: ['Testar os pares', 'O maior'],
    festa: 'O maior é 4: só 4 e 4 somam 8 com diferença 0.',
    prever: 'Agora a diferença é 0. Os dois números vão ser…',
    opcoes: ['Iguais', 'Diferentes'],
    previsao: 0,
    afirmacao: 'Se x² = 16, então x = 4.',
    casos: ['x = 4', 'x² = 25', 'x = −4'],
    falasCasos: [
      '4² = 16: o 4 resolve. Este caso só confirma.',
      'x² = 25 é outra equação: nem testa a afirmação.',
      '(−4)² = 16 também: o −4 resolve e não é 4. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Quando x² = 16 dá só x = 4?',
    condicoes: [
      'Quando x é inteiro.',
      'Quando x é uma medida: x ≥ 0.',
      'Quando conferimos que 4² = 16.',
    ],
    certa: 1,
    porques: {
      0: '−4 é inteiro, e (−4)² = 16 também.',
      2: 'Conferir o 4 não exclui o −4: (−4)² = 16 também.',
    },
  },
  '7-1': {
    prompt: 'Em x = 0, f dá 2 e g dá 7. Avance x, um passo por vez.',
    dica: 'Avance x e compare as duas saídas de cada coluna.',
    rever: 'No vídeo: 2x + 2 = x + 7 dá x = 5. As duas saídas valem 12.',
    plano: ['Avançar x', 'Achar o empate', 'Pela regra'],
    festa: 'Isso! x = 5: as duas regras dão 12. A resposta é a entrada.',
    prever: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
    opcoes: ['Vai alcançar', 'Nunca alcança'],
    previsao: 0,
    afirmacao: 'Duas regras afins sempre têm a mesma saída em algum x.',
    casos: ['2x + 2 e x + 7', '2x + 2 e 2x + 7', '2x + 2 e 2x + 2'],
    falasCasos: [
      'Em x = 5, as duas dão 12. Este caso só confirma.',
      'A distância fica sempre 5: as saídas nunca se igualam. A afirmação cai!',
      'É a mesma regra: empata em todo x. Este caso também só confirma.',
    ],
    caso: 1,
    pergunta: 'Quando duas regras afins se encontram de verdade?',
    condicoes: [
      'Quando os números que multiplicam x são diferentes.',
      'Quando os números somados são diferentes.',
      'Quando uma começa abaixo da outra.',
    ],
    certa: 0,
    porques: {
      1: '2 e 7 são diferentes, e 2x + 2 e 2x + 7 nunca se encontram.',
      2: '2x + 2 começa abaixo de 2x + 7 e nunca a alcança.',
    },
  },
  '7-2': {
    prompt: 'Agora f(x) = 2x + 4 e g(x) = x + 8. Avance x e ache o empate.',
    dica: 'f sobe 2 por passo e g sobe 1: a distância cai 1 a cada passo.',
    rever: 'No vídeo: f(x) = 2x + 3 e g(x) = x + 9 empatam em x = 6.',
    plano: ['Avançar x', 'Achar o empate', 'Responder x'],
    festa: 'x = 4: as duas regras dão 12. O 12 é a saída; a resposta é a entrada.',
    prever: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
    opcoes: ['Antes', 'Em x = 5', 'Depois'],
    previsao: 0,
    afirmacao: 'g(x) = x + 8 fica acima de f(x) = 2x + 4 para todo x.',
    casos: ['x = 2', 'x = −1', 'x = 6'],
    falasCasos: [
      'Em x = 2, f dá 8 e g dá 10: g acima. Este caso só confirma.',
      'Em x = −1, f dá 2 e g dá 7: g acima de novo. Também só confirma.',
      'Em x = 6, f dá 16 e g dá 14: f passou de g. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para que valores de x a afirmação vale?',
    condicoes: ['Para x positivo.', 'Para x menor que 4.', 'Para x inteiro.'],
    certa: 1,
    porques: {
      0: '6 é positivo, e f(6) = 16 passa de g(6) = 14.',
      2: '6 é inteiro, e f(6) = 16 passa de g(6) = 14.',
    },
  },
  '11-1': {
    prompt: 'Ponha os 2 separadores na fila: toque num separador e depois numa posição.',
    dica: 'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
    rever: 'No vídeo: 2 objetos e 2 separadores. Escolher 2 posições em 4: total 6.',
    plano: ['Pôr os separadores', 'Listar todas', 'Contar sem listar'],
    festa: 'Isso! 2 separadores em 4 posições: 4 × 3 ÷ 2 = 6 filas.',
    prever: '2 objetos iguais em 3 caixas. Quantas distribuições?',
    opcoes: ['Menos de 9', '9', 'Mais de 9'],
    previsao: 0,
    afirmacao: 'Distribuir n objetos em 3 caixas dá sempre 3ⁿ maneiras.',
    casos: ['1 objeto, 3 caixas', '2 bolas de cores diferentes', '2 bolas iguais'],
    falasCasos: [
      '1 objeto: 3 maneiras, e 3¹ = 3. Igual ou diferente, tanto faz. Só confirma.',
      'Cada bola escolhe a caixa: 3 × 3 = 9 = 3². Este caso só confirma.',
      '2 bolas iguais: são as 6 filas da lista, não 9. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, o que precisa ser verdade?',
    condicoes: [
      'Pode haver caixa vazia.',
      'Os objetos são todos diferentes entre si.',
      'Há menos objetos que caixas.',
    ],
    certa: 1,
    porques: {
      0: 'Com 2 bolas iguais a caixa vazia vale, e mesmo assim são 6, não 9.',
      2: '2 bolas iguais em 3 caixas: menos objetos, e são 6, não 9.',
    },
  },
  '11-2': {
    prompt: 'Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores.',
    dica: 'Cada fila é uma escolha de 2 posições em 6 para os separadores.',
    rever: 'No vídeo: 3 objetos, 2 separadores, 2 posições em 5: total 10.',
    plano: ['Pôr os separadores', 'Contar as filas'],
    festa: '15 filas: 2 separadores em 6 posições, 6 × 5 ÷ 2 = 15.',
    prever: 'De 2 para 4 objetos. As distribuições...',
    opcoes: ['Dobram', 'Mais que dobram', 'Menos que dobram'],
    previsao: 1,
    afirmacao: '4 objetos iguais em 3 caixas dão sempre 15 distribuições.',
    casos: ['Nenhuma caixa vazia', 'Caixa vazia vale', '5 objetos iguais'],
    falasCasos: [
      'Com 1 em cada caixa, sobra 1 objeto: só 3 filas, não 15. A afirmação cai!',
      'Caixa vazia vale: 6 posições, escolha 2, 15 filas. Este caso só confirma.',
      'Com 5 objetos o problema é outro: nem testa a afirmação sobre 4.',
    ],
    caso: 0,
    pergunta: 'Quando as 15 distribuições valem de verdade?',
    condicoes: [
      'Quando os objetos são iguais.',
      'Quando as caixas têm nome.',
      'Quando qualquer caixa pode ficar vazia.',
    ],
    certa: 2,
    porques: {
      0: 'Sem caixa vazia os objetos seguem iguais, e são só 3 filas.',
      1: 'Sem caixa vazia as caixas seguem com nome, e são só 3 filas.',
    },
  },
  '12-1': {
    prompt: 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
    dica: 'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
    rever: 'No vídeo: 2 símbolos e 5 molduras. Conte todos os pares e tire o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 10 pares ao todo, menos 1 proibido: 9.',
    prever: '2 símbolos e 5 molduras: há mais de 7 pares?',
    opcoes: ['Mais de 7', 'Até 7'],
    previsao: 0,
    afirmacao: 'Os pares possíveis são sempre símbolos × molduras.',
    casos: ['3 pães e 4 recheios', '2 × 5 com 1 par proibido', '1 símbolo e 5 molduras'],
    falasCasos: [
      '3 × 4 = 12 lanches, e todos valem. Este caso só confirma.',
      'A tabela tem 10 casas, mas a do cadeado não vale: 9 pares. A afirmação cai!',
      '1 × 5 = 5: uma linha só, e todas valem. Também só confirma.',
    ],
    caso: 1,
    pergunta: 'Quando símbolos × molduras conta os pares que valem?',
    condicoes: [
      'Quando há mais molduras que símbolos.',
      'Quando o total passa de 9.',
      'Quando nenhum par é proibido.',
    ],
    certa: 2,
    porques: {
      0: '2 símbolos e 5 molduras: há mais molduras, e o cadeado tira 1 par.',
      1: 'O total 10 passa de 9, mas o par do cadeado não pode ser feito.',
    },
  },
  '12-2': {
    prompt: 'Agora 4 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
    dica: 'Conte a tabela toda e tire só o proibido.',
    rever: 'No vídeo: conte todos os pares e retire só o proibido.',
    plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
    festa: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    prever: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Para contar "com A ou com B", basta somar os dois grupos.',
    casos: ['Com estrela ou com círculo', 'Com estrela ou com lua', 'Só com gota'],
    falasCasos: [
      '4 + 4 = 8, mas a estrela no círculo conta 2 vezes: são 7. A afirmação cai!',
      'A linha da estrela e a da lua não se cruzam: 4 + 4 = 8. Só confirma.',
      'Só um grupo, sem "ou": não há o que somar. Nem testa a afirmação.',
    ],
    caso: 0,
    pergunta: 'Quando somar os dois grupos dá a conta certa?',
    condicoes: [
      'Quando os dois grupos têm 4 pares.',
      'Quando nenhum par está nos dois grupos.',
      'Quando a tabela é quadrada, 4 por 4.',
    ],
    certa: 1,
    porques: {
      0: 'Estrela e círculo têm 4 pares cada, e a soma passa: são 7.',
      2: 'A tabela 4 por 4 é quadrada, e a estrela no círculo conta 2 vezes.',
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
    afirmacao: 'Com 7 peças em 2 caixas, cada caixa fica com 3 ou mais.',
    casos: ['6 peças: 3 e 3', '7 peças: 7 e 0', '7 peças: 4 e 3'],
    falasCasos: [
      'São 6 peças, não 7: este caso nem testa a afirmação.',
      'Tudo numa caixa: 7 e 0. A outra fica vazia. A afirmação cai!',
      '4 e 3: as duas têm 3 ou mais. Este caso só confirma.',
    ],
    caso: 1,
    pergunta: 'Para a afirmação valer, o que precisa ser verdade?',
    condicoes: [
      'Há mais peças que caixas.',
      'A média passa de 3 por caixa.',
      'Nenhuma caixa fica com mais de 4.',
    ],
    certa: 2,
    porques: {
      0: '7 e 0 tem mais peças que caixas, e uma fica vazia.',
      1: '7 e 0 tem média 3,5 por caixa, e uma fica vazia.',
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
    afirmacao: 'Com 3 peças por caixa ou mais, alguma caixa tem 4.',
    casos: ['2 caixas, 5 peças', '4 caixas, 13 peças', '4 caixas, 12 peças'],
    falasCasos: [
      '5 peças é menos que 3 por caixa: este caso nem testa a afirmação.',
      '13 passa de 12: alguma caixa fica com 4. Este caso só confirma.',
      '3, 3, 3 e 3 usa as 12 e nenhuma caixa chega a 4. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para garantir 4 numa caixa, o que precisa valer?',
    condicoes: [
      'Mais de 3 peças por caixa: 13 ou mais em 4.',
      'As peças caem ao acaso.',
      'A média é de 3 por caixa.',
    ],
    certa: 0,
    porques: {
      1: 'Ao acaso pode sair 3, 3, 3 e 3 com 12: nenhuma caixa tem 4.',
      2: '12 em 4 tem média 3, e 3, 3, 3 e 3 não tem caixa com 4.',
    },
  },
}

const todos = () =>
  Object.entries(WR1_AULAS).flatMap(([aula, par]) =>
    par.map((item, i) => {
      const chave = `${aula}-${i + 1}`
      const proto = PROTO[chave]
      const vence = VENCE[chave]
      if (!proto || !vence) throw new Error(`Sem dados: ${chave}`)
      return { aula: Number(aula), m: (i + 1) as 1 | 2, chave, item, proto, vence }
    }),
  )
/** O brinquedo certo, já com a previsão certa: a fronteira está aberta. */
const pronto = (vence: Patch, proto: Proto) => ({ ...vence, previsao: proto.previsao })

describe('aulas do Visionário, grupo wr1 (V01–V07, V11–V13)', () => {
  test('as dez aulas têm os dois momentos, no catálogo do Visionário', () => {
    expect(Object.keys(WR1_AULAS).map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 11, 12, 13])
    for (const [aula, par] of Object.entries(WR1_AULAS)) {
      expect(par).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(par)
    }
    expect(todos()).toHaveLength(20)
  })

  test('cada momento parte do Arquiteto: o mesmo brinquedo; o tema do Visionário; sem porquê nem revisão', () => {
    for (const { aula, m, item } of todos()) {
      const dados = AULAS[aula]
      if (!dados) throw new Error(`Sem aula: ${aula}`)
      const base = AULAS_ARQUITETO_BASE[dados.arquiteto]?.[m - 1]
      if (!base) throw new Error(`Sem base: ${dados.arquiteto}`)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      expect(item.rever).toBe(base.rever)
      const { tema: _t, revisao: _r, previsao: _p, ...configBase } = base.config as Patch
      const { revisao: _rs, previsao: _ps, ...solucaoBase } = base.solution as Patch
      expect(item.config).toMatchObject(configBase)
      expect(item.solution).toMatchObject(solucaoBase)
      expect(cfg(item).mechanic).toBe(dados.mecanica)
      expect(cfg(item).momento).toBe(m)
      expect(cfg(item).tema).toBe(TEMA[aula] ?? '')
      expect(cfg(item).tema).toBe(temaVisionario(aula))
      for (const chave of ['porque', 'revisao']) {
        expect(item.config).not.toHaveProperty(chave)
        expect(item.solution).not.toHaveProperty(chave)
      }
    }
  })

  test('as falas, o plano, a previsão e a fronteira são os do protótipo', () => {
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
      // Sem `perg1` no protótipo: a fronteira abre com a fala padrão do kit.
      expect(c.fronteira).toEqual({
        afirmacao: proto.afirmacao,
        casos: proto.casos,
        pergunta: proto.pergunta,
        condicoes: proto.condicoes,
      })
      expect(s.fronteira.caso).toBe(proto.caso)
      expect(s.fronteira.falasCasos).toEqual(proto.falasCasos)
      expect(s.fronteira.certa).toBe(proto.certa)
      expect(s.explanation).toBe(proto.festa)
      // A fala da condição certa é a festa do momento.
      expect(s.fronteira.falas).toEqual(
        [0, 1, 2].map((i) => (i === proto.certa ? proto.festa : (proto.porques[i] ?? ''))),
      )
    }
  })

  test('cada momento é válido e sem erro editorial; a solução da fronteira não chega ao aluno', () => {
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
      for (const privado of ['explanation', 'falas', 'falasCasos', 'certa'])
        expect(learner).not.toContain(`"${privado}"`)
      for (const fala of [...proto.falasCasos, ...Object.values(proto.porques)])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(proto.afirmacao))
    }
  })

  test('a jogada inicial não passa: pede a previsão', () => {
    for (const { item, vence } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        previsao: null,
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
      for (const chave of ['porque', 'revisaoLinha', 'revisaoCorrecao'])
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

  test('com a previsão e o brinquedo certo, pede o caso, com a comparação', () => {
    for (const { item, proto, vence } of todos()) {
      expect(check(item, pronto(vence, proto))).toEqual({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
    }
  })

  test('um caso que não testa devolve a sua fala; o caso certo devolve a dele e pede a condição', () => {
    for (const { item, proto, vence } of todos()) {
      const jogada = pronto(vence, proto)
      for (const [i, fala] of proto.falasCasos.entries()) {
        if (i === proto.caso) continue
        const tocou = { ...jogada, fronteiraCaso: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, fronteiraCaso: proto.caso }
      expect(decides(item, jogada, achou)).toBe(true)
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: proto.falasCasos[proto.caso] as string,
        summary: expect.any(String),
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      // Com a previsão diferente, a comparação muda e o resto não.
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...achou, previsao: outra }).marks).toEqual([
        'fronteira',
        'fronteira-condicao',
        'previsao-diferente',
      ])
    }
  })

  test('uma condição errada devolve o seu porquê; a certa passa com a festa', () => {
    for (const { item, proto, vence } of todos()) {
      const achou = { ...pronto(vence, proto), fronteiraCaso: proto.caso }
      const erradas = [0, 1, 2].filter((i) => i !== proto.certa)
      expect(Object.keys(proto.porques).map(Number)).toEqual(erradas)
      for (const i of erradas) {
        const escolheu = { ...achou, fronteiraCondicao: i }
        expect(decides(item, achou, escolheu)).toBe(true)
        expect(check(item, escolheu)).toEqual({
          result: 'not_yet',
          feedback: proto.porques[i] as string,
          summary: expect.any(String),
          marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, fronteiraCondicao: proto.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: proto.festa })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A condição certa sem o caso que testa não passa: pede o caso de novo.
      expect(check(item, { ...pronto(vence, proto), fronteiraCondicao: proto.certa }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros do brinquedo devolvem os porquês da SPEC (depois da previsão), sem fronteira', () => {
    for (const { chave, item, proto } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: proto.previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('o porquê, a revisão e a fronteira fora dos limites não entram na jogada', () => {
    for (const { item } of todos()) {
      for (const patch of [
        { porque: 0 },
        { revisaoLinha: 0 },
        { revisaoCorrecao: 0 },
        { fronteiraCaso: 3 },
        { fronteiraCondicao: 3 },
        { previsao: cfg(item).previsao.opcoes.length },
      ])
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
    }
  })
})
