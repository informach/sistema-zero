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
  value: string | number | boolean
  options?: readonly TrainingOption[]
  /** Para `art`: que tipo de arte o seletor lista primeiro. */
  art?: 'companion' | 'scene' | 'character' | 'object'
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

export const BOXES: readonly TrainingOption[] = [
  ['A', 'A'],
  ['B', 'B'],
  ['C', 'C'],
]

export const TRAINING_OPERATIONS: readonly TrainingOption[] = [
  ['×', '*'],
  ['+', '+'],
  ['−', '-'],
  ['÷', '/'],
]

const value = (name: string, fallback: string | number | boolean): TrainingArgument => ({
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
  {
    method: 'lembrarLista',
    block: 'lembrar_lista',
    message: 'Lembrar a lista %1',
    tooltip: 'Separe as peças com vírgula.',
    args: [{ name: 'TEXT', kind: 'text', value: 'sol, lua, mar' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'esconderDepois',
    block: 'esconder_depois',
    message: 'Mostrar por %1 segundos e esconder',
    tooltip: 'Escolha de 1 a 30 segundos.',
    args: [{ name: 'COUNT', kind: 'number', value: 5 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'ordemDaLista',
    block: 'ordem_da_lista',
    message: 'Repetir %1',
    tooltip: 'Escolha a direção da resposta.',
    args: [
      {
        name: 'ORDER',
        kind: 'select',
        value: 'normal',
        options: [
          ['na mesma ordem', 'normal'],
          ['de trás pra frente', 'inversa'],
        ],
      },
    ],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'espalhar',
    block: 'espalhar',
    message: 'Espalhar na cena %1',
    tooltip: 'Escreva o que vale encontrar.',
    args: [{ name: 'TEXT', kind: 'text', value: 'Lua' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'parecido',
    block: 'parecido',
    message: 'Misturar com %1',
    tooltip: 'Escreva o que distrai.',
    args: [{ name: 'TEXT', kind: 'text', value: 'Sol' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'quantosAchar',
    block: 'quantos_achar',
    message: 'Procurar %1 vezes',
    tooltip: 'Quantas peças iguais vão aparecer?',
    args: [{ name: 'COUNT', kind: 'number', value: 3 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'valeTocar',
    block: 'vale_tocar',
    message: 'Vale tocar em %1',
    tooltip: 'O que deve passar para tocar?',
    args: [{ name: 'TEXT', kind: 'text', value: 'Barco' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'deixarPassar',
    block: 'deixar_passar',
    message: 'Deixar passar %1',
    tooltip: 'O que não vale tocar?',
    args: [{ name: 'TEXT', kind: 'text', value: 'Pedra' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'ritmoDoToque',
    block: 'ritmo_do_toque',
    message: 'Trocar a cada %1 segundos',
    tooltip: 'Mude o intervalo a cada passagem.',
    args: [{ name: 'COUNT', kind: 'number', value: 3 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'alvoDoSalto',
    block: 'alvo_do_salto',
    message: 'Pôr o alvo em %1',
    tooltip: 'Posição de 1 a 10.',
    args: [{ name: 'COUNT', kind: 'number', value: 7 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'forcaDoSalto',
    block: 'forca_do_salto',
    message: 'Ajustar a força inicial para %1',
    tooltip: 'Força de 1 a 10.',
    args: [{ name: 'COUNT', kind: 'number', value: 3 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'margemDoSalto',
    block: 'margem_do_salto',
    message: 'Aceitar até %1 de distância',
    tooltip: 'O zero exige acertar em cheio.',
    args: [{ name: 'COUNT', kind: 'number', value: 0 }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'segredoDaDupla',
    block: 'segredo_da_dupla',
    message: 'Mostrar em segredo %1',
    tooltip: 'Só quem começa vê a palavra.',
    args: [{ name: 'TEXT', kind: 'text', value: 'Bola' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'opcoesDaDupla',
    block: 'opcoes_da_dupla',
    message: 'Misturar com as opções %1',
    tooltip: 'Separe as outras palavras com vírgula.',
    args: [{ name: 'TEXT', kind: 'text', value: 'Copo, Chave, Sol' }],
    family: 'pieces',
    area: 'rule',
  },
  {
    method: 'passarAparelho',
    block: 'passar_aparelho',
    message: 'Passar o aparelho para %1',
    tooltip: 'Como chamar a segunda pessoa?',
    args: [{ name: 'TEXT', kind: 'text', value: 'a outra pessoa' }],
    family: 'pieces',
    area: 'rule',
  },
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
  {
    method: 'padrao',
    block: 'pattern',
    message: 'O padrão repete %1',
    args: [{ name: 'LIST', kind: 'text', value: 'vermelho, azul' }],
    family: 'rule',
    area: 'rule',
    tooltip:
      'O pedaço que se repete (separe por vírgula). A rodada mostra o padrão e pergunta o que vem depois.',
  },
  {
    method: 'sequencia',
    block: 'sequence',
    message: 'A sequência começa em %1 e anda de %2',
    args: [value('START', 2), value('STEP', 2)],
    family: 'rule',
    area: 'rule',
    tooltip: 'Uma sequência de números. A rodada pergunta o próximo número.',
  },
  {
    method: 'ordenarNumeros',
    block: 'to_sort',
    message: 'Mostrar %1 números de %2 a %3 para pôr em ordem',
    args: [{ name: 'COUNT', kind: 'number', value: 5 }, value('A', 1), value('B', 50)],
    family: 'rule',
    area: 'rule',
    tooltip: 'A criança põe os números do menor para o maior.',
  },
  {
    method: 'separar',
    block: 'to_sort_boxes',
    message: 'Separar %1 itens de %2',
    args: [
      { name: 'COUNT', kind: 'number', value: 4 },
      {
        name: 'LIST',
        kind: 'text',
        value: 'círculo vermelho, triângulo azul, círculo azul, quadrado vermelho',
      },
    ],
    family: 'rule',
    area: 'rule',
    tooltip: 'Os itens que a rodada mostra para separar nas caixas.',
  },
  {
    method: 'caixa',
    block: 'box_when',
    message: 'Vai para a caixa %1 quando %2',
    args: [select('BOX', BOXES), value('WHEN', true)],
    family: 'rule',
    area: 'rule',
    tooltip: 'A regra de uma caixa: o item vai para ela quando a condição é verdadeira.',
  },
  {
    method: 'resto',
    block: 'box_rest',
    message: 'O resto vai para a caixa %1',
    args: [select('BOX', [BOXES[1]!, BOXES[0]!, BOXES[2]!])],
    family: 'rule',
    area: 'rule',
    tooltip: 'Para onde vai o item que nenhuma regra pegou.',
  },
  {
    method: 'itemTem',
    block: 'item_has',
    message: 'o item tem %1',
    args: [{ name: 'TEXT', kind: 'text', value: 'vermelho' }],
    family: 'rule',
    value: true,
    tooltip: 'Verdadeiro quando o nome do item tem esta palavra.',
  },
  {
    method: 'itemNumero',
    block: 'item_number',
    message: 'o número do item',
    args: [],
    family: 'rule',
    value: true,
    tooltip: 'O número que o item mostra (quando o item é um número).',
  },
  {
    method: 'e',
    block: 'and',
    message: '%1 e %2',
    args: [value('A', true), value('B', true)],
    family: 'rule',
    value: true,
    tooltip: 'Verdadeiro quando as duas coisas são verdadeiras.',
  },
  {
    method: 'ou',
    block: 'or',
    message: '%1 ou %2',
    args: [value('A', true), value('B', true)],
    family: 'rule',
    value: true,
    tooltip: 'Verdadeiro quando pelo menos uma das duas é verdadeira.',
  },
  {
    method: 'nao',
    block: 'not',
    message: 'não %1',
    args: [value('A', true)],
    family: 'rule',
    value: true,
    tooltip: 'O contrário: verdadeiro vira falso e falso vira verdadeiro.',
  },
  {
    method: 'pecasParaMontar',
    block: 'build_pieces',
    message: 'Peças para montar: %1',
    args: [{ name: 'LIST', kind: 'text', value: '1, 2, 5, 10' }],
    family: 'pieces',
    area: 'rule',
    tooltip: 'Os valores das peças que a criança junta até chegar na resposta (moedas, blocos).',
  },

  // 🤖 Robô (algoritmos, repetição, decisões e caminhos)
  {
    method: 'malha',
    block: 'grid',
    message: 'Malha de %1 linhas e %2 colunas',
    args: [
      { name: 'ROWS', kind: 'number', value: 5 },
      { name: 'COLS', kind: 'number', value: 6 },
    ],
    family: 'robot',
    area: 'rule',
    tooltip: 'O tamanho do labirinto do robô.',
  },
  {
    method: 'roboInicio',
    block: 'robot_start',
    message: 'O robô começa na linha %1 coluna %2',
    args: [
      { name: 'ROW', kind: 'number', value: 1 },
      { name: 'COL', kind: 'number', value: 1 },
    ],
    family: 'robot',
    area: 'rule',
    tooltip: 'Onde o robô começa.',
  },
  {
    method: 'tesouro',
    block: 'treasure',
    message: 'Tesouro na linha %1 coluna %2',
    args: [
      { name: 'ROW', kind: 'number', value: 5 },
      { name: 'COL', kind: 'number', value: 6 },
    ],
    family: 'robot',
    area: 'rule',
    tooltip: 'Aonde o robô precisa chegar.',
  },
  {
    method: 'parede',
    block: 'wall',
    message: 'Parede na linha %1 coluna %2',
    args: [
      { name: 'ROW', kind: 'number', value: 2 },
      { name: 'COL', kind: 'number', value: 2 },
    ],
    family: 'robot',
    area: 'rule',
    tooltip: 'Uma casa onde o robô não pode passar.',
  },
  {
    method: 'comandosRobo',
    block: 'robot_commands',
    message: 'Comandos do robô: %1',
    args: [
      select('SET', [
        ['andar nas quatro direções', 'setas'],
        ['setas e repetir', 'repetir'],
        ['setas, repetir e se tiver parede', 'se'],
      ]),
    ],
    family: 'robot',
    area: 'rule',
    tooltip:
      'Escolha os comandos disponíveis. Se o robô bater, a seta fica marcada para trocar ou apagar.',
  },

  // 🎭 Situações (escolhas no mundo digital)
  {
    method: 'cena',
    block: 'scene_step',
    message: 'Cena %1 : %2 A cara %3 Quem aparece junto %4',
    args: [
      { name: 'ID', kind: 'text', value: '1' },
      { name: 'TEXT', kind: 'text', value: 'Um site pede o endereço da sua casa.' },
      select('FACE', [
        ['automático', 'auto'],
        ['alegre', 'alegre'],
        ['calma', 'calma'],
        ['triste', 'triste'],
        ['brava', 'brava'],
        ['com medo', 'medo'],
        ['em dúvida', 'duvida'],
        ['festejando', 'festa'],
      ]),
      { name: 'WITH', kind: 'art', art: 'companion', value: 'auto' },
    ],
    family: 'story',
    area: 'rule',
    tooltip:
      'Escolha a expressão e quem aparece junto. No automático, o jogo usa as palavras da cena.',
  },
  {
    method: 'escolha',
    block: 'choice',
    message: 'Escolha %1 leva para a cena %2 e é %3',
    args: [
      { name: 'TEXT', kind: 'text', value: 'Pergunto a um adulto antes' },
      { name: 'TO', kind: 'text', value: '2' },
      select('KIND', [
        ['uma boa escolha', 'boa'],
        ['para pensar de novo', 'repensar'],
      ]),
    ],
    family: 'story',
    area: 'rule',
    tooltip: 'Uma escolha da cena anterior e para onde ela leva.',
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
