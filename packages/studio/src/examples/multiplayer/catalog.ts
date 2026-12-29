/**
 * Os 33 projetos de referência do Multiplayer (MP-51): os dez motores nas três modalidades e três
 * híbridos (2D JavaScript, 3D JavaScript e Python). Um catálogo só, sem exemplo paralelo com o
 * mesmo `id`; `referenceExamples` e `hybridReferenceExamples` são só os recortes da prova de
 * cobertura.
 *
 * Os exemplos são independentes dos cursos (não trocam a Ilha do Farol, a Chave, o Jardim nem o
 * Cadê). Como toda a galeria do Estúdio, aparecem só para a equipe (admin): as crianças não veem
 * exemplos prontos. A arte é só a do próprio motor (formas e cores); nada de imagem nova. O
 * Pygame Zero, cujo `Actor` só nasce de uma imagem do projeto, usa o desenho `jogador` que a
 * galeria já tem (Bolhas que se Dividem), para a criança trocar pelo dela no Pinta.
 */
import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { BOLHAS_QUE_SE_DIVIDEM_MEDIA } from '../python/bolhasQueSeDividem.media.generated'
import { pgzeroGameAssets } from '../python/pgzeroGameAssets'
import { MULTIPLAYER_ENGINE_VERSIONS } from './engineVersions'
import {
  type ExampleScene,
  javascriptProgram,
  pythonProgram,
  SPACE_SENDS_FIRST_BUTTON,
} from './programs'
import {
  actionRules,
  cooperativeRules,
  drawingCooperativeRules,
  type ExampleSpace,
  hybridRules,
  type ReferenceRules,
  turnRules,
} from './rules'
import { rulesSource } from './source'
import type { ExampleBlueprint, ExpectedCheck, MultiplayerExample } from './types'

/** O personagem do Pygame Zero: o desenho `jogador` da galeria, a mesma imagem para as vagas. */
const PGZERO_PLAYER_PATH = 'images/jogador.svg'
function pgzeroPlayerAssets() {
  const dataUrl = BOLHAS_QUE_SE_DIVIDEM_MEDIA[PGZERO_PLAYER_PATH]
  if (!dataUrl) throw new Error(`A galeria do Pygame Zero não tem ${PGZERO_PLAYER_PATH}.`)
  return pgzeroGameAssets('multiplayer', { [PGZERO_PLAYER_PATH]: dataUrl })
}

const PYTHON_ENGINES: readonly EngineId[] = [
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
]

/** O espaço de cada motor: a escala da tabela de posições cabe na tela padrão dele. */
const SPACES: Readonly<Record<EngineId, ExampleSpace>> = {
  'game-2d': { dimension: '2d', spread: 2.5, hero: 'top-down', height: 0 },
  'game-2d-advanced': { dimension: '2d', spread: 1.6, hero: 'top-down', height: 0 },
  'game-3d': { dimension: '3d', spread: 1.5, hero: 'top-down', height: 0.5 },
  'game-3d-advanced': { dimension: '3d', spread: 1.5, hero: 'top-down', height: 0.5 },
  'world-3d': { dimension: '3d', spread: 1.5, hero: 'top-down', height: 1 },
  'python-turtle': { dimension: '2d', spread: 1.8, hero: 'drawing', height: 0 },
  'python-pgzero': { dimension: '2d', spread: 1.5, hero: 'top-down', height: 0 },
  'python-pygame': { dimension: '2d', spread: 1.5, hero: 'top-down', height: 0 },
  'python-raylib-2d': { dimension: '2d', spread: 1.5, hero: 'top-down', height: 0 },
  'python-raylib-3d': { dimension: '3d', spread: 1.5, hero: 'top-down', height: 0.5 },
}

const CHECK = {
  sameView: {
    id: 'mesma-visao',
    description: 'Todas as telas veem o mesmo estado confirmado no fim de cada etapa.',
  },
  objective: {
    id: 'objetivo-completo',
    description: 'A meta da turma completa e a rodada acaba sem vencedor: todos vencem juntos.',
  },
  once: {
    id: 'conta-uma-vez',
    description: 'Passar de novo onde um item já foi pego não conta outra vez.',
  },
  ceiling: {
    id: 'teto-de-pontos',
    description: 'Depois da meta, um pedido a mais é recusado pelo servidor.',
  },
  outOfTurn: {
    id: 'vez-recusada',
    description: 'Quem tenta jogar fora da vez é recusado e nada muda.',
  },
  turnRotates: {
    id: 'vez-roda',
    description: 'A vez passa por todos os jogadores da sala, na ordem das vagas.',
  },
  invalidMove: {
    id: 'jogada-invalida-recusada',
    description: 'Uma jogada que passa do alvo é recusada, mesmo na vez certa.',
  },
  uniqueWinner: {
    id: 'vencedor-unico',
    description: 'O resultado sai uma vez só, com o vencedor que o servidor confirmou.',
  },
  far: {
    id: 'longe-recusado',
    description: 'Apertar o botão longe da bandeira é recusado.',
  },
  afterEnd: {
    id: 'depois-do-fim-recusado',
    description: 'Depois do resultado, ninguém muda o vencedor.',
  },
  finishFirst: {
    id: 'chegada-primeiro',
    description: 'Quem chega primeiro vence; quem chega depois não muda o resultado.',
  },
  points: {
    id: 'pontos-de-cada-um',
    description:
      'Os pontos de cada jogador são dele: o servidor conta cada coleta para quem pegou.',
  },
  chest: {
    id: 'bau-por-referencia',
    description: 'O pedido leva a referência do baú; o servidor só abre o baú perto de quem pediu.',
  },
  team: {
    id: 'equipe-escolhida',
    description: 'Na sua vez, cada um escolhe a equipe (um valor de escolha) e a sala confirma.',
  },
  transitions: {
    id: 'transicoes-confirmadas',
    description:
      'Cooperação, turnos e ação mudam na mesma sala, quando o estado confirmado pede, em todas as telas.',
  },
  teamWins: {
    id: 'equipe-vence',
    description: 'A equipe que junta as estrelas primeiro vence a rodada.',
  },
} as const satisfies Record<string, ExpectedCheck>

export interface MultiplayerExampleDefinition {
  readonly engineId: EngineId
  readonly order: 1 | 2 | 3 | 4
  readonly name: string
  readonly scene: ExampleScene
  readonly blueprint: ExampleBlueprint
  /** O item no singular e no plural, para as frases ("maçã", "maçãs"). */
  readonly words?: { readonly one: string; readonly many: string; readonly article: 'a' | 'o' }
}

function modeOf(blueprint: ExampleBlueprint): {
  mode: MultiplayerMode
  enabledModes: MultiplayerMode[]
} {
  switch (blueprint.kind) {
    case 'cooperative':
    case 'drawing':
      return { mode: 'cooperative', enabledModes: ['cooperative'] }
    case 'turns':
      return { mode: 'turn-based', enabledModes: ['turn-based'] }
    case 'action':
      return { mode: 'competitive-action', enabledModes: ['competitive-action'] }
    case 'hybrid':
      return {
        mode: 'competitive-action',
        enabledModes: ['cooperative', 'turn-based', 'competitive-action'],
      }
  }
}

/** As regras do exemplo, no formato que o compilador monta. */
export function exampleRules(space: ExampleSpace, blueprint: ExampleBlueprint): ReferenceRules {
  switch (blueprint.kind) {
    case 'cooperative':
      return cooperativeRules(space, blueprint.theme)
    case 'drawing':
      return drawingCooperativeRules(space, blueprint.theme)
    case 'turns':
      return turnRules(space, blueprint.theme)
    case 'action':
      return actionRules(space, blueprint.theme)
    case 'hybrid':
      return hybridRules(space, blueprint.theme)
  }
}

const COMMON_LOCAL = ['As cores, o chão e o texto da sua tela', 'O aviso que aparece só para você']

function texts(definition: MultiplayerExampleDefinition) {
  const { blueprint, words } = definition
  const one = words?.one ?? 'item'
  const many = words?.many ?? 'itens'
  const article = words?.article ?? 'o'
  const some = article === 'a' ? 'uma' : 'um'
  const start = 'Abra a partida com 2, 3 ou 4 pessoas.'
  const walk = 'Use as setas para andar com o seu personagem.'
  switch (blueprint.kind) {
    case 'cooperative': {
      const total = blueprint.theme.items.length
      return {
        summary: `A turma junta ${total} ${many}. Cada ${one} conta uma vez só, para todos.`,
        steps: [
          start,
          walk,
          `Encoste em ${some} ${one} para pegar.`,
          'O placar da turma sobe na tela de todo mundo.',
          `Quando a turma pegar ${article}s ${total}, todos vencem juntos.`,
        ],
        learningGoals: [
          'Cooperar para um objetivo único',
          'O servidor conta cada coleta uma vez só',
          'Ler um valor que é de todos (o placar da equipe)',
        ],
        sharedState: [
          'O placar da turma e a meta',
          `${article === 'a' ? 'As' : 'Os'} ${many} que já foram ${article === 'a' ? 'pegas' : 'pegos'}`,
          'Onde cada personagem está',
        ],
        localState: COMMON_LOCAL,
        checks: [CHECK.objective, CHECK.once, CHECK.sameView],
      }
    }
    case 'drawing':
      return {
        summary: `A turma desenha junta: cada tartaruga marca pontos até a figura ter ${blueprint.theme.marks}.`,
        steps: [
          start,
          'Use as setas para andar com a sua tartaruga.',
          'Aperte a barra de espaço para marcar um ponto onde ela está.',
          'O ponto aparece na tela de todo mundo, no lugar exato.',
          `Com ${blueprint.theme.marks} pontos, a figura fica pronta para a turma.`,
        ],
        learningGoals: [
          'Desenhar junto, com o servidor guardando cada ponto',
          'Mover e marcar: a posição do ponto é a da tartaruga',
          'Uma meta coletiva com limite de pontos',
        ],
        sharedState: ['Os pontos do desenho', 'O placar da turma', 'Onde cada tartaruga está'],
        localState: COMMON_LOCAL,
        checks: [CHECK.objective, CHECK.ceiling, CHECK.sameView],
      }
    case 'turns': {
      const { target, maxStep } = blueprint.theme
      const threeD = SPACES[definition.engineId].dimension === '3d'
      const keys = threeD
        ? ['Q', 'E', 'R'].slice(0, maxStep).join(', ')
        : ['1', '2', '3'].slice(0, maxStep).join(', ')
      return {
        summary: `Cada um, na sua vez, põe de 1 a ${maxStep} ${many}. Quem chegar exatamente em ${target} vence.`,
        steps: [
          start,
          'Espere a sua vez: o placar mostra de quem é.',
          `Na sua vez, aperte ${keys} para pôr essa quantidade.`,
          `Não dá para passar de ${target}: a sala recusa.`,
          'Depois da sua jogada, a vez passa para a próxima pessoa.',
          `Quem chegar exatamente em ${target} vence a rodada.`,
        ],
        learningGoals: [
          'Esperar a vez e seguir uma regra válida',
          'O servidor recusa jogada fora da vez ou que quebra a regra',
          'Planejar: contar quanto falta para o alvo',
        ],
        sharedState: [`O total de ${many}`, 'De quem é a vez', 'Quem venceu'],
        localState: COMMON_LOCAL,
        checks: [
          CHECK.outOfTurn,
          CHECK.turnRotates,
          CHECK.invalidMove,
          CHECK.uniqueWinner,
          CHECK.sameView,
        ],
      }
    }
    case 'action': {
      const theme = blueprint.theme
      if (theme.kind === 'flag')
        return {
          summary: `Corra até ${article} ${one} e aperte o botão. O primeiro pedido confirmado vence.`,
          steps: [
            start,
            walk,
            `Chegue perto ${article === 'a' ? 'da' : 'do'} ${one}.`,
            'Aperte a barra de espaço para pegar.',
            'Longe demais, a sala recusa o pedido.',
            'O primeiro pedido confirmado vence a rodada.',
          ],
          learningGoals: [
            'Ação com resultado decidido pelo servidor',
            'Pedir uma ação e aceitar a resposta',
            'Distância como regra',
          ],
          sharedState: ['Onde cada personagem está', 'Quem venceu'],
          localState: COMMON_LOCAL,
          checks: [CHECK.far, CHECK.uniqueWinner, CHECK.afterEnd, CHECK.sameView],
        }
      if (theme.kind === 'race')
        return {
          summary: `Uma corrida até ${article} ${one}. Quem chegar primeiro vence.`,
          steps: [
            start,
            walk,
            `Chegue ${article === 'a' ? 'na' : 'no'} ${one} antes de todo mundo.`,
            'A sala vê quem chegou primeiro.',
            'Quem chegar depois não muda o resultado.',
          ],
          learningGoals: [
            'Ação competitiva com chegada conferida pelo servidor',
            'Movimento confirmado: todos veem a mesma corrida',
            'Um resultado só',
          ],
          sharedState: ['Onde cada personagem está', 'Quem venceu'],
          localState: COMMON_LOCAL,
          checks: [CHECK.finishFirst, CHECK.uniqueWinner, CHECK.sameView],
        }
      return {
        summary: `Cada um junta ${many} para si. Quem pegar ${theme.toWin} primeiro vence.`,
        steps: [
          start,
          walk,
          `Encoste em ${some} ${one} para pegar.`,
          'Cada coleta vale um ponto só para quem pegou.',
          `Quem juntar ${theme.toWin} primeiro vence a rodada.`,
        ],
        learningGoals: [
          'Disputa justa: o servidor conta cada coleta',
          'Pontos de cada jogador',
          'Um resultado só, confirmado para todos',
        ],
        sharedState: [
          `${article === 'a' ? 'As' : 'Os'} ${many} que sobraram`,
          'Os pontos de cada um',
          'Quem venceu',
        ],
        localState: COMMON_LOCAL,
        checks: [CHECK.points, CHECK.uniqueWinner, CHECK.afterEnd, CHECK.sameView],
      }
    }
    case 'hybrid': {
      const [sun, moon] = blueprint.theme.teams
      const threeD = SPACES[definition.engineId].dimension === '3d'
      const sunKey = threeD ? 'Q' : 'S'
      const moonKey = threeD ? 'E' : 'L'
      return {
        summary: `Três partes na mesma sala: a turma abre os baús, cada um escolhe a equipe na vez e as equipes ${sun.label} e ${moon.label} disputam as estrelas.`,
        steps: [
          start,
          `Parte 1, juntos: chegue perto de um baú e aperte o número dele: ${chestNames(blueprint.theme.chests.length)}.`,
          'Quando todos os baús abrirem, começa a parte 2.',
          `Parte 2, na sua vez: aperte ${sunKey} para a equipe ${sun.label} ou ${moonKey} para a equipe ${moon.label}.`,
          'Quando todos escolherem, começa a parte 3.',
          `Parte 3, disputa: encoste nas estrelas. A equipe que juntar ${blueprint.theme.toWin} primeiro vence.`,
        ],
        learningGoals: [
          'Fases que mudam quando o estado confirmado pede',
          'Pedidos com referência (o baú) e com escolha (a equipe)',
          'Equipes: cooperar dentro da equipe e disputar com a outra',
        ],
        sharedState: [
          'Os baús abertos e a meta da parte 1',
          'De quem é a vez e a equipe de cada um',
          'O placar das equipes e quem venceu',
        ],
        localState: COMMON_LOCAL,
        checks: [
          CHECK.chest,
          CHECK.transitions,
          CHECK.team,
          CHECK.outOfTurn,
          CHECK.teamWins,
          CHECK.uniqueWinner,
          CHECK.sameView,
        ],
      }
    }
  }
}

const JS_RULE_BLOCKS = ['multiplayer_configure', 'multiplayer_define_action_rule']
const PY_RULE_BLOCKS = ['sz_py_multiplayer_configure', 'sz_py_multiplayer_define_action_rule']

/** Os blocos Multiplayer que o exemplo usa, pela forma das regras e da parte local. */
export function requiredBlocksFor(
  language: 'javascript' | 'python',
  blueprint: ExampleBlueprint,
  engineId: EngineId,
) {
  // Marcar e pegar a bandeira são a ação sem valores: onde o Espaço já é o botão do controle do
  // personagem, o programa não a pede de novo (`SPACE_SENDS_FIRST_BUTTON`).
  const ownButton = !SPACE_SENDS_FIRST_BUTTON.has(engineId)
  const has = {
    objective: false,
    turn: false,
    choice: false,
    request: false,
    shared: false,
  }
  if (blueprint.kind === 'cooperative' || blueprint.kind === 'drawing') has.objective = true
  if (blueprint.kind === 'drawing') has.request = ownButton
  if (blueprint.kind === 'turns') has.turn = true
  if (blueprint.kind === 'action' && blueprint.theme.kind === 'flag') has.request = ownButton
  if (blueprint.kind === 'hybrid') {
    has.objective = true
    has.choice = true
    has.request = true
    has.shared = true
  }
  const local = [
    'when_started',
    ...(has.objective ? ['when_objective_completed'] : []),
    ...(has.shared ? ['when_shared_changed'] : []),
    ...(has.turn ? ['submit_turn', 'is_my_turn'] : []),
    ...(has.choice ? ['submit_turn', 'team_score'] : []),
    ...(has.request ? ['request_action'] : []),
    // Cada jogador ganha um objeto do motor ligado à partida, e o próprio recebe as setas: só o
    // objeto que o programa liga e pede recebe os controles (no editor, no Pro e no pacote local).
    // O Mundo 3D tem uma pessoa a pé só: liga a de quem joga, sem o "para cada jogador".
    ...(engineId === 'world-3d' ? [] : ['for_each_player']),
    'bind_player',
    'my_player',
    'use_player_controls',
  ]
  const prefix = language === 'python' ? 'sz_py_multiplayer_' : 'multiplayer_'
  return [
    ...(language === 'python' ? PY_RULE_BLOCKS : JS_RULE_BLOCKS),
    `${prefix}define_shared`,
    ...(has.objective ? [`${prefix}define_objective`] : []),
    ...local.map((operation) => `${prefix}${operation}`),
  ]
}

const HEADER = {
  javascript: (name: string) =>
    `// ${name}\n// 1. As regras da partida: o servidor confere cada pedido.\n`,
  python: (name: string) =>
    `# ${name}\n# 1. As regras da partida: o servidor confere cada pedido.\n`,
}
const LOCAL_HEADER = {
  javascript: '// 2. O jogo na sua tela: mostra o que a sala confirmou e pede as jogadas.',
  python: '# 2. O jogo na sua tela: mostra o que a sala confirmou e pede as jogadas.',
}

export function buildMultiplayerExample(
  definition: MultiplayerExampleDefinition,
): MultiplayerExample {
  const { engineId, blueprint, scene, name, order } = definition
  const language = PYTHON_ENGINES.includes(engineId) ? 'python' : 'javascript'
  const space = SPACES[engineId]
  const rules = exampleRules(space, blueprint)
  const { mode, enabledModes } = modeOf(blueprint)
  const program =
    language === 'python'
      ? pythonProgram(engineId, blueprint, scene)
      : javascriptProgram(engineId, blueprint, scene)
  const source = [
    HEADER[language](name),
    rulesSource(rules, language),
    '',
    LOCAL_HEADER[language],
    program,
    '',
  ].join('\n')
  const entrypoint = language === 'python' ? 'main.py' : 'script.js'
  const variant = blueprint.kind === 'hybrid' ? 'hibrido' : MODE_SLUG[mode]
  const { checks, ...words } = texts(definition)
  return {
    id: `multiplayer:${engineId}:${variant}`,
    engineId,
    mode,
    enabledModes,
    hybrid: blueprint.kind === 'hybrid',
    order,
    name,
    ...words,
    players: { min: 2, max: 4 },
    requiredBlocks: requiredBlocksFor(language, blueprint, engineId),
    expectedChecks: checks,
    space,
    blueprint,
    project: {
      name,
      programmingLanguage: language,
      kind: 'classic',
      mode: 'bridge',
      entrypoint,
      files:
        language === 'python'
          ? { 'main.py': source }
          : { 'index.html': '<canvas id="tela"></canvas>', 'style.css': '', 'script.js': source },
      installedExtensions: [
        { id: engineId, version: MULTIPLAYER_ENGINE_VERSIONS[engineId] },
        { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
      ],
      assets: engineId === 'python-pgzero' ? pgzeroPlayerAssets() : [],
    },
  }
}

const MODE_SLUG: Readonly<Record<MultiplayerMode, string>> = {
  cooperative: 'cooperacao',
  'turn-based': 'turnos',
  'competitive-action': 'acao',
}

const scene = (
  title: string,
  hint: string,
  help: string,
  background: string,
  floor: string,
  extra: Partial<ExampleScene> = {},
): ExampleScene => ({ title, hint, help, background, floor, ...extra })

const COOP_HELP = 'Setas: andar. Encoste para pegar.'
const RACE_HELP = 'Setas: andar. Chegue primeiro!'
const FLAG_HELP = 'Setas: andar. Espaço perto da bandeira: pegar.'
const turnHelp = (maxStep: number, threeD: boolean) =>
  `Na sua vez, aperte ${(threeD ? ['Q', 'E', 'R'] : ['1', '2', '3']).slice(0, maxStep).join(' ou ')}.`
/** Os baús do híbrido ficam numa fila, da esquerda para a direita: o número diz qual é. */
const chestNames = (chests: number) => {
  const names = (chests === 2 ? ['esquerda', 'direita'] : ['esquerda', 'meio', 'direita']).map(
    (name, index) => `${index + 1} (${name})`,
  )
  return `${names.slice(0, -1).join(', ')} ou ${names.at(-1)}`
}
const hybridHelp = (threeD: boolean, chests: number) =>
  `${chests === 2 ? '1 ou 2' : '1, 2 ou 3'}: abrir o baú. ${threeD ? 'Q' : 'S'}: equipe Sol. ${threeD ? 'E' : 'L'}: equipe Lua.`

const TEAMS = [
  { id: 'sol', label: 'Sol' },
  { id: 'lua', label: 'Lua' },
] as const

const RING: readonly (readonly [number, number])[] = [
  [-2, -1],
  [2, -1],
  [0, 2],
  [-5, 0],
  [5, 0],
  [0, -4],
]

export const MULTIPLAYER_EXAMPLE_DEFINITIONS: readonly MultiplayerExampleDefinition[] = [
  // ------------------------------------------------------------ Jogo 2D
  {
    engineId: 'game-2d',
    order: 1,
    name: 'Pomar da Turma',
    words: { one: 'maçã', many: 'maçãs', article: 'a' },
    scene: scene('Pomar da Turma', 'Peguem as maçãs juntos!', COOP_HELP, '#0b3d2e', '#14532d', {
      itemLabel: 'Maçãs',
      done: 'Conseguimos! A turma pegou todas as maçãs.',
    }),
    blueprint: { kind: 'cooperative', theme: { item: 'maca', items: RING } },
  },
  {
    engineId: 'game-2d',
    order: 2,
    name: 'Torre de Caixas',
    words: { one: 'caixa', many: 'caixas', article: 'a' },
    scene: scene(
      'Torre de Caixas',
      'Quem puser a décima caixa vence.',
      turnHelp(2, false),
      '#1e1b4b',
      '#4338ca',
    ),
    blueprint: { kind: 'turns', theme: { target: 10, maxStep: 2 } },
  },
  {
    engineId: 'game-2d',
    order: 3,
    name: 'Pega-Bandeira',
    words: { one: 'bandeira', many: 'bandeiras', article: 'a' },
    scene: scene('Pega-Bandeira', 'Corra até a bandeira!', FLAG_HELP, '#0c4a6e', '#075985'),
    blueprint: { kind: 'action', theme: { kind: 'flag', flag: [0, 0], item: 'bandeira' } },
  },
  {
    engineId: 'game-2d',
    order: 4,
    name: 'Festival do Pomar',
    scene: scene(
      'Festival do Pomar',
      'Abram os baús juntos!',
      hybridHelp(false, 3),
      '#14532d',
      '#166534',
      { done: 'Baús abertos! Na sua vez, escolha a equipe.' },
    ),
    blueprint: {
      kind: 'hybrid',
      theme: {
        chests: [
          [-3, 0],
          [0, 0],
          [3, 0],
        ],
        stars: [
          [-5, 1],
          [5, 1],
          [0, 3],
          [-3, -4],
          [3, -4],
        ],
        toWin: 2,
        teams: TEAMS,
      },
    },
  },
  // ------------------------------------------------------------ Jogo 2D Avançado
  {
    engineId: 'game-2d-advanced',
    order: 1,
    name: 'Cristais da Caverna',
    words: { one: 'cristal', many: 'cristais', article: 'o' },
    scene: scene(
      'Cristais da Caverna',
      'Juntem os cristais da caverna!',
      COOP_HELP,
      '#1c1917',
      '#44403c',
      { itemLabel: 'Cristais', done: 'A caverna brilhou! A turma juntou todos os cristais.' },
    ),
    blueprint: {
      kind: 'cooperative',
      theme: {
        item: 'cristal',
        items: [
          [-2, 0],
          [2, 0],
          [0, 3],
          [-5, 1],
          [5, 1],
        ],
      },
    },
  },
  {
    engineId: 'game-2d-advanced',
    order: 2,
    name: 'Escada de Pedras',
    words: { one: 'pedra', many: 'pedras', article: 'a' },
    scene: scene(
      'Escada de Pedras',
      'Quem puser a pedra 12 vence.',
      turnHelp(3, false),
      '#292524',
      '#78716c',
    ),
    blueprint: { kind: 'turns', theme: { target: 12, maxStep: 3 } },
  },
  {
    engineId: 'game-2d-advanced',
    order: 3,
    name: 'Corrida das Moedas',
    words: { one: 'moeda', many: 'moedas', article: 'a' },
    scene: scene(
      'Corrida das Moedas',
      'Junte 3 moedas antes de todo mundo!',
      COOP_HELP,
      '#422006',
      '#854d0e',
    ),
    blueprint: {
      kind: 'action',
      theme: { kind: 'collect', item: 'moeda', items: RING, toWin: 3 },
    },
  },
  // ------------------------------------------------------------ Jogo 3D
  {
    engineId: 'game-3d',
    order: 1,
    name: 'Luzes do Parque',
    words: { one: 'luz', many: 'luzes', article: 'a' },
    scene: scene('Luzes do Parque', 'Acendam as luzes juntos!', COOP_HELP, '#0f172a', '#166534', {
      itemLabel: 'Luzes',
      done: 'O parque acendeu! A turma pegou todas as luzes.',
    }),
    blueprint: { kind: 'cooperative', theme: { item: 'luz', items: RING } },
  },
  {
    engineId: 'game-3d',
    order: 2,
    name: 'Pilha de Cubos',
    words: { one: 'cubo', many: 'cubos', article: 'o' },
    scene: scene(
      'Pilha de Cubos',
      'Quem puser o nono cubo vence.',
      turnHelp(2, true),
      '#bae6fd',
      '#86efac',
    ),
    blueprint: { kind: 'turns', theme: { target: 9, maxStep: 2 } },
  },
  {
    engineId: 'game-3d',
    order: 3,
    name: 'Corrida até a Torre',
    words: { one: 'torre', many: 'torres', article: 'a' },
    scene: scene('Corrida até a Torre', 'Corra até a torre!', RACE_HELP, '#bae6fd', '#a3e635'),
    blueprint: { kind: 'action', theme: { kind: 'race', finish: [0, 4], item: 'torre' } },
  },
  {
    engineId: 'game-3d',
    order: 4,
    name: 'Expedição no Parque',
    scene: scene(
      'Expedição no Parque',
      'Abram os baús juntos!',
      hybridHelp(true, 2),
      '#bae6fd',
      '#4ade80',
      { done: 'Baús abertos! Na sua vez, escolha a equipe.' },
    ),
    blueprint: {
      kind: 'hybrid',
      theme: {
        chests: [
          [-2, 0],
          [2, 0],
        ],
        stars: [
          [-5, 1],
          [5, 1],
          [0, 3],
          [0, -4],
        ],
        toWin: 2,
        teams: TEAMS,
      },
    },
  },
  // ------------------------------------------------------------ Jogo 3D Avançado
  {
    engineId: 'game-3d-advanced',
    order: 1,
    name: 'Frutas da Floresta',
    words: { one: 'fruta', many: 'frutas', article: 'a' },
    scene: scene(
      'Frutas da Floresta',
      'Colham as frutas juntos!',
      COOP_HELP,
      '#bbf7d0',
      '#15803d',
      {
        itemLabel: 'Frutas',
        done: 'Cesta cheia! A turma colheu todas as frutas.',
      },
    ),
    blueprint: { kind: 'cooperative', theme: { item: 'fruta', items: RING } },
  },
  {
    engineId: 'game-3d-advanced',
    order: 2,
    name: 'Ponte de Tábuas',
    words: { one: 'tábua', many: 'tábuas', article: 'a' },
    scene: scene(
      'Ponte de Tábuas',
      'Quem puser a tábua 11 termina a ponte.',
      turnHelp(3, true),
      '#e0f2fe',
      '#a16207',
    ),
    blueprint: { kind: 'turns', theme: { target: 11, maxStep: 3 } },
  },
  {
    engineId: 'game-3d-advanced',
    order: 3,
    name: 'Pega-Estrela',
    words: { one: 'estrela', many: 'estrelas', article: 'a' },
    scene: scene(
      'Pega-Estrela',
      'Corra até a estrela!',
      'Setas: andar. Espaço perto da estrela: pegar.',
      '#1e3a8a',
      '#3b82f6',
    ),
    blueprint: { kind: 'action', theme: { kind: 'flag', flag: [0, 1], item: 'estrela' } },
  },
  // ------------------------------------------------------------ Mundo 3D
  {
    engineId: 'world-3d',
    order: 1,
    name: 'Sinos da Vila',
    words: { one: 'sino', many: 'sinos', article: 'o' },
    scene: scene('Sinos da Vila', 'Toquem os sinos juntos!', COOP_HELP, '#bae6fd', '#65a30d', {
      itemLabel: 'Sinos',
      done: 'Todos os sinos tocaram! A vila agradece.',
    }),
    blueprint: {
      kind: 'cooperative',
      theme: {
        item: 'sino',
        items: [
          [-2, 0],
          [2, 0],
          [0, 3],
          [-5, -1],
          [5, -1],
        ],
      },
    },
  },
  {
    engineId: 'world-3d',
    order: 2,
    name: 'Fogueira de Gravetos',
    words: { one: 'graveto', many: 'gravetos', article: 'o' },
    scene: scene(
      'Fogueira de Gravetos',
      'Quem puser o décimo graveto acende a fogueira.',
      turnHelp(2, true),
      '#bae6fd',
      '#65a30d',
    ),
    blueprint: { kind: 'turns', theme: { target: 10, maxStep: 2 } },
  },
  {
    engineId: 'world-3d',
    order: 3,
    name: 'Coleta de Cogumelos',
    words: { one: 'cogumelo', many: 'cogumelos', article: 'o' },
    scene: scene(
      'Coleta de Cogumelos',
      'Junte 3 cogumelos antes de todo mundo!',
      COOP_HELP,
      '#bae6fd',
      '#65a30d',
    ),
    blueprint: {
      kind: 'action',
      theme: { kind: 'collect', item: 'cogumelo', items: RING, toWin: 3 },
    },
  },
  // ------------------------------------------------------------ Turtle
  {
    engineId: 'python-turtle',
    order: 1,
    name: 'Constelação da Turma',
    words: { one: 'estrela', many: 'estrelas', article: 'a' },
    scene: scene(
      'Constelação da Turma',
      'Marquem as estrelas juntos!',
      'Setas: andar. Espaço: marcar uma estrela.',
      '#0b1026',
      '#1e293b',
      { itemLabel: 'Estrelas', done: 'A constelação ficou pronta!' },
    ),
    blueprint: { kind: 'drawing', theme: { marks: 8 } },
  },
  {
    engineId: 'python-turtle',
    order: 2,
    name: 'Escada de Traços',
    words: { one: 'degrau', many: 'degraus', article: 'o' },
    scene: scene(
      'Escada de Traços',
      'Quem desenhar o degrau 8 vence.',
      turnHelp(2, false),
      '#fef3c7',
      '#fde68a',
    ),
    blueprint: { kind: 'turns', theme: { target: 8, maxStep: 2 } },
  },
  {
    engineId: 'python-turtle',
    order: 3,
    name: 'Corrida até a Bandeira',
    words: { one: 'bandeira', many: 'bandeiras', article: 'a' },
    scene: scene(
      'Corrida até a Bandeira',
      'Leve a tartaruga até a bandeira!',
      RACE_HELP,
      '#ecfccb',
      '#bef264',
    ),
    blueprint: { kind: 'action', theme: { kind: 'race', finish: [0, 3], item: 'bandeira' } },
  },
  // ------------------------------------------------------------ Pygame Zero
  {
    engineId: 'python-pgzero',
    order: 1,
    name: 'Pescaria Juntos',
    words: { one: 'peixe', many: 'peixes', article: 'o' },
    scene: scene('Pescaria Juntos', 'Pesquem os peixes juntos!', COOP_HELP, '#0c4a6e', '#0369a1', {
      itemLabel: 'Peixes',
      done: 'Rede cheia! A turma pescou todos os peixes.',
    }),
    blueprint: { kind: 'cooperative', theme: { item: 'peixe', items: RING } },
  },
  {
    engineId: 'python-pgzero',
    order: 2,
    name: 'Baú de Moedas',
    words: { one: 'moeda', many: 'moedas', article: 'a' },
    scene: scene(
      'Baú de Moedas',
      'Quem puser a moeda 15 fecha o baú.',
      turnHelp(3, false),
      '#3f2a14',
      '#92400e',
    ),
    blueprint: { kind: 'turns', theme: { target: 15, maxStep: 3 } },
  },
  {
    engineId: 'python-pgzero',
    order: 3,
    name: 'Bandeira do Castelo',
    words: { one: 'bandeira', many: 'bandeiras', article: 'a' },
    scene: scene(
      'Bandeira do Castelo',
      'Corra até a bandeira do castelo!',
      FLAG_HELP,
      '#334155',
      '#64748b',
    ),
    blueprint: { kind: 'action', theme: { kind: 'flag', flag: [0, 1], item: 'bandeira' } },
  },
  {
    engineId: 'python-pgzero',
    order: 4,
    name: 'Feira da Vila',
    scene: scene(
      'Feira da Vila',
      'Abram os baús juntos!',
      hybridHelp(false, 3),
      '#1f2937',
      '#4b5563',
      {
        done: 'Baús abertos! Na sua vez, escolha a equipe.',
      },
    ),
    blueprint: {
      kind: 'hybrid',
      theme: {
        chests: [
          [-3, 0],
          [0, 0],
          [3, 0],
        ],
        stars: [
          [-5, 1],
          [5, 1],
          [0, 3],
          [-3, -4],
          [3, -4],
        ],
        toWin: 2,
        teams: TEAMS,
      },
    },
  },
  // ------------------------------------------------------------ pygame-ce
  {
    engineId: 'python-pygame',
    order: 1,
    name: 'Bolhas do Aquário',
    words: { one: 'bolha', many: 'bolhas', article: 'a' },
    scene: scene(
      'Bolhas do Aquário',
      'Estourem as bolhas juntos!',
      COOP_HELP,
      '#082f49',
      '#0e7490',
      {
        itemLabel: 'Bolhas',
        done: 'O aquário ficou limpo! A turma estourou todas as bolhas.',
      },
    ),
    blueprint: { kind: 'cooperative', theme: { item: 'bolha', items: RING } },
  },
  {
    engineId: 'python-pygame',
    order: 2,
    name: 'Contagem até 20',
    words: { one: 'ponto', many: 'pontos', article: 'o' },
    scene: scene(
      'Contagem até 20',
      'Quem chegar em 20 vence.',
      turnHelp(3, false),
      '#1e1b4b',
      '#6d28d9',
    ),
    blueprint: { kind: 'turns', theme: { target: 20, maxStep: 3 } },
  },
  {
    engineId: 'python-pygame',
    order: 3,
    name: 'Coleta de Gemas',
    words: { one: 'gema', many: 'gemas', article: 'a' },
    scene: scene(
      'Coleta de Gemas',
      'Junte 3 gemas antes de todo mundo!',
      COOP_HELP,
      '#2e1065',
      '#7c3aed',
    ),
    blueprint: {
      kind: 'action',
      theme: { kind: 'collect', item: 'gema', items: RING, toWin: 3 },
    },
  },
  // ------------------------------------------------------------ Raylib 2D
  {
    engineId: 'python-raylib-2d',
    order: 1,
    name: 'Planetas da Galáxia',
    words: { one: 'planeta', many: 'planetas', article: 'o' },
    scene: scene(
      'Planetas da Galáxia',
      'Visitem os planetas juntos!',
      COOP_HELP,
      '#020617',
      '#1e293b',
      { itemLabel: 'Planetas', done: 'A turma visitou todos os planetas!' },
    ),
    blueprint: {
      kind: 'cooperative',
      theme: {
        item: 'planeta',
        items: [
          [-2, 0],
          [2, 0],
          [0, 3],
          [-5, 1],
          [5, 1],
        ],
      },
    },
  },
  {
    engineId: 'python-raylib-2d',
    order: 2,
    name: 'Muralha de Blocos',
    words: { one: 'bloco', many: 'blocos', article: 'o' },
    scene: scene(
      'Muralha de Blocos',
      'Quem puser o décimo bloco fecha a muralha.',
      turnHelp(2, false),
      '#18181b',
      '#52525b',
    ),
    blueprint: { kind: 'turns', theme: { target: 10, maxStep: 2 } },
  },
  {
    engineId: 'python-raylib-2d',
    order: 3,
    name: 'Corrida Espacial',
    words: { one: 'estação', many: 'estações', article: 'a' },
    scene: scene('Corrida Espacial', 'Voe até a estação!', RACE_HELP, '#020617', '#1e293b'),
    blueprint: { kind: 'action', theme: { kind: 'race', finish: [0, 3], item: 'estacao' } },
  },
  // ------------------------------------------------------------ Raylib 3D
  {
    engineId: 'python-raylib-3d',
    order: 1,
    name: 'Cristais de Gelo',
    words: { one: 'cristal', many: 'cristais', article: 'o' },
    scene: scene(
      'Cristais de Gelo',
      'Juntem os cristais de gelo!',
      COOP_HELP,
      '#e0f2fe',
      '#bae6fd',
      {
        itemLabel: 'Cristais',
        done: 'A turma juntou todos os cristais de gelo!',
      },
    ),
    blueprint: {
      kind: 'cooperative',
      theme: {
        item: 'cristal',
        items: [
          [-2, 0],
          [2, 0],
          [0, 3],
          [-5, 1],
          [5, 1],
        ],
      },
    },
  },
  {
    engineId: 'python-raylib-3d',
    order: 2,
    name: 'Torre de Cubos',
    words: { one: 'cubo', many: 'cubos', article: 'o' },
    scene: scene(
      'Torre de Cubos',
      'Quem puser o cubo 12 termina a torre.',
      turnHelp(3, true),
      '#f1f5f9',
      '#cbd5e1',
    ),
    blueprint: { kind: 'turns', theme: { target: 12, maxStep: 3 } },
  },
  {
    engineId: 'python-raylib-3d',
    order: 3,
    name: 'Bandeira na Montanha',
    words: { one: 'bandeira', many: 'bandeiras', article: 'a' },
    scene: scene('Bandeira na Montanha', 'Corra até a bandeira!', FLAG_HELP, '#e0f2fe', '#a8a29e'),
    blueprint: { kind: 'action', theme: { kind: 'flag', flag: [0, 1], item: 'bandeira' } },
  },
]

/** O catálogo único dos projetos de referência, na ordem do percurso (motor, depois etapa). */
export const multiplayerExamples: readonly MultiplayerExample[] = Object.freeze(
  MULTIPLAYER_EXAMPLE_DEFINITIONS.map(buildMultiplayerExample),
)

/** A prova de cobertura: um projeto por motor e modalidade (30). */
export const referenceExamples: readonly MultiplayerExample[] = Object.freeze(
  multiplayerExamples.filter((example) => !example.hybrid),
)

/** Os três híbridos: 2D JavaScript, 3D JavaScript e Python. */
export const hybridReferenceExamples: readonly MultiplayerExample[] = Object.freeze(
  multiplayerExamples.filter((example) => example.hybrid),
)

export function findMultiplayerExample(id: string): MultiplayerExample | undefined {
  return multiplayerExamples.find((example) => example.id === id)
}
