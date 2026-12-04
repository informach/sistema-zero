/**
 * Vocabulário do Jogo de Treino: a fonte única de onde saem os blocos, a IR, o código e a
 * leitura do código (a Ponte). Cada entrada é UM método do global `SZTreino` do motor.
 *
 * Um jogo de treino tem três áreas próprias (`areas.ts`): a aparência roda uma vez, a regra roda
 * a cada rodada (é onde está o conceito que a criança treina) e as rodadas dizem como o jogo anda.
 * Cada bloco declara a área em que encaixa; a família só decide a gaveta da paleta.
 */

export const TRAINING_GLOBAL = 'SZTreino'
export const TRAINING_EXTENSION_ID = 'jogo-de-treino'
export const TRAINING_BLOCK_PREFIX = 'sz_jt_'

/** As três áreas do jogo. */
export type TrainingArea = 'look' | 'rule' | 'rounds'
export const TRAINING_AREAS = ['look', 'rule', 'rounds'] as const satisfies readonly TrainingArea[]

/** As gavetas da paleta. */
export type TrainingFamily = 'look' | 'rule' | 'pieces' | 'rounds' | 'robot' | 'story'

export type TrainingOption = readonly [label: string, value: string]

/**
 * Como cada argumento aparece no bloco:
 * - `value`: soquete que aceita qualquer valor (nasce com o número ou o texto padrão);
 * - `text`/`number`: campo de digitar;
 * - `select`: lista fechada;
 * - `art`: seletor de arte (as prontas da extensão e as do projeto, vindas do Pinta);
 * - `declares`: o nome que este bloco cria para a rodada (ex.: "grupos");
 * - `picks`: um nome criado por outro bloco da regra.
 */
export type TrainingArgKind = 'value' | 'text' | 'number' | 'select' | 'art' | 'declares' | 'picks'

export interface TrainingArgument {
  name: string
  kind: TrainingArgKind
  value: string | number
  options?: readonly TrainingOption[]
  /** Para `art`: que tipo de arte o seletor lista primeiro. */
  art?: 'scene' | 'character' | 'object'
}

export interface TrainingMethod {
  method: string
  /** Sufixo do tipo do bloco: `sz_jt_<block>`. */
  block: string
  message: string
  args: readonly TrainingArgument[]
  family: TrainingFamily
  /** Área em que o comando encaixa (ausente nos valores). */
  area?: TrainingArea
  /** Bloco de valor (sai numa expressão). */
  value?: boolean
  /** "Quando…": o corpo roda quando o acontecimento chega. */
  event?: boolean
  tooltip: string
}

export const TRAINING_MECHANICS: readonly TrainingOption[] = [
  ['tocando na resposta', 'tocar'],
  ['completando a sequência', 'sequencia'],
  ['ordenando e conferindo', 'ordenar'],
  ['arrastando para a caixa', 'caixas'],
  ['pondo na reta', 'reta'],
  ['montando com peças', 'montar'],
  ['programando o caminho', 'caminho'],
  ['verdadeiro ou falso', 'vf'],
  ['digitando o número', 'digitar'],
  ['escolhendo na história', 'historia'],
]

export const TRAINING_PIECES: readonly TrainingOption[] = [
  ['grupos iguais', 'grupos'],
  ['quadro de dez', 'quadroDez'],
  ['reta numérica', 'reta'],
  ['base dez', 'baseDez'],
  ['contas', 'contas'],
  ['dinheiro', 'dinheiro'],
  ['relógio', 'relogio'],
  ['barras de fração', 'fracao'],
  ['balança', 'balanca'],
  ['malha', 'malha'],
  ['plano cartesiano', 'plano'],
  ['formas', 'formas'],
  ['gráfico de colunas', 'grafico'],
  ['roleta', 'roleta'],
  ['cartões binários', 'binario'],
  ['só o número', 'numero'],
]

export const TRAINING_OPERATIONS: readonly TrainingOption[] = [
  ['×', '*'],
  ['+', '+'],
  ['−', '-'],
  ['÷', '/'],
]

const value = (name: string, fallback: string | number): TrainingArgument => ({
  name,
  kind: 'value',
  value: fallback,
})
const select = (name: string, options: readonly TrainingOption[]): TrainingArgument => ({
  name,
  kind: 'select',
  value: options[0]![1],
  options,
})

/** O vocabulário inteiro, na ordem da paleta. */
export const TRAINING_METHODS: readonly TrainingMethod[] = [
  // 🎨 Aparência do jogo
  {
    method: 'cenario',
    block: 'scene',
    message: 'Cenário %1',
    args: [{ name: 'ART', kind: 'art', value: 'pronta:feira', art: 'scene' }],
    family: 'look',
    area: 'look',
    tooltip: 'Onde o jogo acontece. Escolha uma arte pronta ou um desenho seu do Pinta.',
  },
  {
    method: 'personagem',
    block: 'host',
    message: 'Quem faz as perguntas %1',
    args: [{ name: 'ART', kind: 'art', value: 'pronta:zappy', art: 'character' }],
    family: 'look',
    area: 'look',
    tooltip: 'O personagem que lê as perguntas em voz alta.',
  },
  {
    method: 'objeto',
    block: 'object',
    message: 'Objeto das peças %1',
    args: [{ name: 'ART', kind: 'art', value: 'pronta:maca', art: 'object' }],
    family: 'look',
    area: 'look',
    tooltip: 'O que aparece nas peças: as maçãs da cesta, os vagões, as fichas.',
  },
  {
    method: 'nome',
    block: 'title',
    message: 'Nome do jogo %1',
    args: [{ name: 'TEXT', kind: 'text', value: 'Meu jogo de treino' }],
    family: 'look',
    area: 'look',
    tooltip: 'O nome que aparece no começo do jogo.',
  },
  {
    method: 'somAcerto',
    block: 'win_sound',
    message: 'Som de acerto %1',
    args: [
      select('SOUND', [
        ['sininho', 'sininho'],
        ['palmas', 'palmas'],
        ['sem som', 'nenhum'],
      ]),
    ],
    family: 'look',
    area: 'look',
    tooltip: 'O som que toca quando a resposta está certa.',
  },

  // 🧩 A regra do desafio (roda a cada rodada)
  {
    method: 'sortear',
    block: 'draw',
    message: 'Cada rodada sorteia %1 de %2 a %3',
    args: [{ name: 'NAME', kind: 'declares', value: 'grupos' }, value('A', 2), value('B', 5)],
    family: 'rule',
    area: 'rule',
    tooltip: 'A cada rodada, escolhe um número ao acaso entre os dois e dá a ele este nome.',
  },
  {
    method: 'escolher',
    block: 'pick',
    message: 'Cada rodada escolhe %1 de %2',
    args: [
      { name: 'NAME', kind: 'declares', value: 'figura' },
      { name: 'LIST', kind: 'text', value: 'círculo, quadrado, triângulo' },
    ],
    family: 'rule',
    area: 'rule',
    tooltip: 'A cada rodada, escolhe um item da lista (separe os itens por vírgula).',
  },
  {
    method: 'perguntar',
    block: 'ask',
    message: 'Perguntar %1',
    args: [value('TEXT', 'Quantos são ao todo?')],
    family: 'rule',
    area: 'rule',
    tooltip: 'A pergunta da rodada. O personagem lê em voz alta.',
  },
  {
    method: 'certa',
    block: 'answer',
    message: 'A resposta certa é %1',
    args: [value('VALUE', 0)],
    family: 'rule',
    area: 'rule',
    tooltip: 'A conta ou o valor que torna a resposta certa. Aqui está o que o jogo ensina.',
  },
  {
    method: 'erradas',
    block: 'wrong',
    message: 'Respostas erradas: %1',
    args: [
      select('KIND', [
        ['perto da certa', 'vizinhas'],
        ['erros comuns', 'comuns'],
        ['sorteadas', 'sorteadas'],
      ]),
    ],
    family: 'rule',
    area: 'rule',
    tooltip: 'Como o jogo inventa as opções erradas.',
  },
  {
    method: 'valor',
    block: 'get',
    message: '%1',
    args: [{ name: 'NAME', kind: 'picks', value: 'grupos' }],
    family: 'rule',
    value: true,
    tooltip: 'O número ou o item que a rodada sorteou com este nome.',
  },
  {
    method: 'conta',
    block: 'calc',
    message: '%1 %2 %3',
    args: [
      { name: 'A', kind: 'picks', value: 'grupos' },
      select('OP', TRAINING_OPERATIONS),
      { name: 'B', kind: 'picks', value: 'itens' },
    ],
    family: 'rule',
    value: true,
    tooltip: 'Uma conta com dois valores da rodada.',
  },

  // 🔷 Peças (mostram a pergunta)
  {
    method: 'mostrar',
    block: 'show',
    message: 'Mostrar com %1 usando %2 e %3',
    args: [select('PIECE', TRAINING_PIECES), value('A', 3), value('B', 4)],
    family: 'pieces',
    area: 'rule',
    tooltip: 'Desenha a pergunta com uma peça de matemática: grupos, quadro de dez, reta e outras.',
  },

  // 🏁 Rodadas
  {
    method: 'responder',
    block: 'mechanic',
    message: 'Responder %1 com %2 opções',
    args: [select('MECHANIC', TRAINING_MECHANICS), { name: 'COUNT', kind: 'number', value: 4 }],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'O jeito de responder em cada rodada.',
  },
  {
    method: 'rodadas',
    block: 'rounds',
    message: 'Terminar depois de %1 rodadas',
    args: [{ name: 'COUNT', kind: 'number', value: 10 }],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'Quantas rodadas tem uma partida.',
  },
  {
    method: 'aoErrar',
    block: 'on_miss_mode',
    message: 'Quando errar: %1',
    args: [
      select('MODE', [
        ['tentar de novo', 'tentar'],
        ['mostrar uma dica', 'dica'],
        ['mostrar com peças', 'pecas'],
      ]),
    ],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'O que acontece quando a resposta está errada. Errar nunca tira pontos.',
  },
  {
    method: 'dificuldade',
    block: 'harder',
    message: 'Ficar mais difícil a cada %1 acertos',
    args: [{ name: 'COUNT', kind: 'number', value: 3 }],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'Depois de alguns acertos seguidos, os números sorteados crescem um pouco.',
  },
  {
    method: 'tempo',
    block: 'time',
    message: 'Tempo para responder: %1',
    args: [
      select('SECONDS', [
        ['sem tempo', '0'],
        ['20 segundos', '20'],
        ['10 segundos', '10'],
      ]),
    ],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'Sem tempo é o padrão. Com tempo, a rodada passa quando o relógio acaba.',
  },
  {
    method: 'quandoAcertar',
    block: 'on_hit',
    message: 'Quando acertar',
    args: [],
    family: 'rounds',
    area: 'rounds',
    event: true,
    tooltip: 'Os blocos daqui rodam toda vez que a resposta está certa.',
  },
  {
    method: 'quandoErrar',
    block: 'on_miss',
    message: 'Quando errar',
    args: [],
    family: 'rounds',
    area: 'rounds',
    event: true,
    tooltip: 'Os blocos daqui rodam toda vez que a resposta está errada.',
  },
  {
    method: 'quandoTerminar',
    block: 'on_end',
    message: 'Quando terminar as rodadas',
    args: [],
    family: 'rounds',
    area: 'rounds',
    event: true,
    tooltip: 'Os blocos daqui rodam quando a partida acaba.',
  },
  {
    method: 'dizer',
    block: 'say',
    message: 'Dizer %1',
    args: [value('TEXT', 'Muito bem!')],
    family: 'rounds',
    area: 'rounds',
    tooltip: 'O personagem fala uma frase.',
  },
]

const BY_METHOD = new Map(TRAINING_METHODS.map((entry) => [entry.method, entry]))
const BY_BLOCK = new Map(TRAINING_METHODS.map((entry) => [trainingBlockType(entry), entry]))

export function trainingBlockType(entry: Pick<TrainingMethod, 'block'>): string {
  return `${TRAINING_BLOCK_PREFIX}${entry.block}`
}
export const trainingMethod = (method: string): TrainingMethod | undefined => BY_METHOD.get(method)
export const trainingMethodOfBlock = (type: string): TrainingMethod | undefined =>
  BY_BLOCK.get(type)

/** O bloco escondido que vive num soquete de nome e lista os nomes da rodada. */
export const TRAINING_NAME_BLOCK = `${TRAINING_BLOCK_PREFIX}name`
