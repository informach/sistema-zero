import type { BlockDefinition } from '../../blockly/blocks/types'
import type { ExtensionToolboxCategory } from '../../extensions/toolboxTypes'
import { buildExtensionPalette } from '../extensionPalette'
import {
  MULTIPLAYER_BRIDGE_PLACEMENT,
  MULTIPLAYER_FOR_EACH_BODY_CHECK,
  MULTIPLAYER_LOCAL_COMMAND_PLACEMENT,
  MULTIPLAYER_RULE_CONTEXT,
  MULTIPLAYER_RULE_EFFECT_PLACEMENT,
  MULTIPLAYER_RULE_STATEMENT_CHECK,
} from './blockContracts'
import { MULTIPLAYER_PALETTE } from './toolbox'

/**
 * Os blocos do complemento Multiplayer: os 31 IDs estáveis do contrato §5.1 (prefixo
 * `multiplayer_`, um por operação de `MULTIPLAYER_OPERATIONS`) e quatro blocos ESTRUTURAIS que
 * não são operações do catálogo: a configuração da partida e os três trechos preservados de
 * código (valor, efeito e declaração), que garantem a ida e volta sem perda.
 *
 * Cor base própria (verde-oliva), distinta das categorias do núcleo e das extensões principais;
 * cada subcategoria recebe um tom dela (`buildExtensionPalette`).
 */
const C = '#4d7c0f'

const JS_STMT = 'JSStmt'

const TRIGGER_OPTIONS = [
  ['alguém pedir', 'input'],
  ['a partida começar', 'started'],
  ['um jogador entrar', 'player-joined'],
  ['um jogador sair', 'player-left'],
  ['a fase começar', 'phase-entered'],
  ['a rodada começar', 'round-started'],
  ['a rodada acabar', 'round-ended'],
  ['cada passo do jogo', 'tick'],
] as const

const SCOPE_OPTIONS = [
  ['todos', 'public'],
  ['o dono', 'owner'],
  ['só o servidor', 'server'],
] as const

const VALUE_TYPE_OPTIONS = [
  ['número', 'number'],
  ['verdadeiro ou falso', 'boolean'],
] as const

const OWNER_POLICY_OPTIONS = [
  ['começa do zero', 'reset'],
  ['leva os segredos junto', 'transfer-private'],
] as const

const YES_NO_OPTIONS = [
  ['não', 'false'],
  ['sim', 'true'],
] as const

const value = (name: string) => ({ type: 'input_value', name, check: 'JSValue' })
const text = (name: string, initial: string) => ({ type: 'field_input', name, text: initial })
const dropdown = (name: string, options: readonly (readonly [string, string])[]) => ({
  type: 'field_dropdown',
  name,
  options: options.map(([label, option]) => [label, option]),
})
const number = (name: string, initial: number) => ({ type: 'field_number', name, value: initial })
const body = (name = 'BODY') => ({ type: 'input_statement', name })

const multiplayerBlockDefinitions: BlockDefinition[] = [
  // ---- Sala e jogadores ----
  {
    type: 'multiplayer_configure',
    hidden: true,
    placement: 'mold-declaration',
    message0: 'Configuração da partida %1',
    args0: [{ type: 'field_label_serializable', name: 'SUMMARY', text: 'sem configuração' }],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Guarda o mundo da partida: modo de jogo, fases, personagens, equipes e colisões. Ela é uma só por projeto e é editada no modo Código.',
  },
  {
    type: 'multiplayer_when_started',
    placement: 'event',
    bodyExecution: 'deferred-callback',
    message0: 'Quando a partida começar',
    message1: 'fazer %1',
    args1: [body()],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Roda os blocos na sua tela quando o servidor confirma que a partida começou. Bom para mostrar avisos e preparar a câmera.',
  },
  {
    type: 'multiplayer_when_player_joined',
    placement: 'event',
    bodyExecution: 'deferred-callback',
    message0: 'Quando um jogador entrar',
    message1: 'fazer %1',
    args1: [body()],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Roda os blocos quando alguém entra na sala e o servidor confirma. Quem decide se a pessoa pode entrar é a plataforma.',
  },
  {
    type: 'multiplayer_when_player_left',
    placement: 'event',
    bodyExecution: 'deferred-callback',
    message0: 'Quando um jogador sair',
    message1: 'fazer %1',
    args1: [body()],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Roda os blocos quando um jogador sai da sala e o servidor confirma a saída.',
  },
  {
    type: 'multiplayer_my_player',
    message0: 'meu jogador',
    output: 'JSValue',
    colour: C,
    tooltip: 'O número do seu jogador, de 1 a 4. Dentro de uma regra, é quem pediu a ação.',
  },
  {
    type: 'multiplayer_player_count',
    message0: 'quantidade de jogadores',
    output: 'JSValue',
    colour: C,
    tooltip: 'Quantos jogadores estão na partida agora, de 1 a 4.',
  },
  {
    type: 'multiplayer_for_each_player',
    placement: MULTIPLAYER_BRIDGE_PLACEMENT,
    bodyExecution: 'sync-callback',
    message0: 'Para cada jogador %1',
    args0: [text('VAR', 'jogador')],
    message1: 'fazer %1',
    args1: [{ type: 'input_statement', name: 'BODY', check: MULTIPLAYER_FOR_EACH_BODY_CHECK }],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Repete os blocos uma vez para cada jogador da sala, no máximo 4. Use o nome escolhido para falar do jogador da vez.',
  },
  {
    type: 'multiplayer_is_connected',
    message0: 'jogador %1 está conectado',
    args0: [value('PLAYER')],
    inputsInline: true,
    output: 'JSValue',
    colour: C,
    tooltip: 'Verdadeiro quando esse jogador está na sala e com a conexão ativa.',
  },

  // ---- Mundo compartilhado ----
  {
    type: 'multiplayer_bind_player',
    placement: MULTIPLAYER_BRIDGE_PLACEMENT,
    message0: 'Associar %1 ao jogador %2 e quando trocar de dono %3',
    args0: [value('TARGET'), value('PLAYER'), dropdown('OWNER', OWNER_POLICY_OPTIONS)],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Liga um personagem a um jogador. Na sua tela, o personagem mostra o que o servidor confirmou; dentro de uma regra, a ligação vale para todos.',
  },
  {
    type: 'multiplayer_spawn_shared',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Criar para todos um %1 na posição %2 com dono %3 ligado ao jogador %4',
    args0: [
      text('KIND', 'estrela'),
      value('POSITION'),
      value('OWNER'),
      dropdown('BIND', YES_NO_OPTIONS),
    ],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Dentro de uma regra, cria um objeto que todos os jogadores veem. O tipo precisa existir na configuração da partida.',
  },
  {
    type: 'multiplayer_define_shared',
    placement: 'mold-declaration',
    message0: 'Valor compartilhado %1 visto por %2 do tipo %3',
    args0: [
      text('ID', 'placar'),
      dropdown('SCOPE', SCOPE_OPTIONS),
      dropdown('TYPE', VALUE_TYPE_OPTIONS),
    ],
    message1: 'entre %1 e %2 começando com %3',
    args1: [number('MIN', 0), number('MAX', 100), value('INITIAL')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Cria um valor que o servidor guarda para a partida inteira, com tipo e limites. Ninguém pode enviar texto livre por ele.',
  },
  {
    type: 'multiplayer_set_shared',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Mudar o valor compartilhado %1 para %2',
    args0: [text('FIELD', 'placar'), value('VALUE')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Dentro de uma regra, muda um valor compartilhado para todos. Fora da regra, use "Pedir a ação da partida".',
  },
  {
    type: 'multiplayer_shared_value',
    message0: 'valor compartilhado %1',
    args0: [text('FIELD', 'placar')],
    output: 'JSValue',
    colour: C,
    tooltip: 'Lê o valor que o servidor confirmou por último.',
  },
  {
    type: 'multiplayer_when_shared_changed',
    placement: 'event',
    bodyExecution: 'deferred-callback',
    message0: 'Quando o valor compartilhado %1 mudar',
    args0: [text('FIELD', 'placar')],
    message1: 'fazer %1',
    args1: [body()],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Roda os blocos na sua tela quando o servidor confirma um valor novo.',
  },
  {
    type: 'multiplayer_request_action',
    placement: MULTIPLAYER_LOCAL_COMMAND_PLACEMENT,
    message0: 'Pedir a ação da partida %1 com os valores %2',
    args0: [text('ACTION', 'coletar'), value('VALUES')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Manda um pedido ao servidor. A regra da ação decide se ele vale; a sua tela só muda quando o servidor confirma.',
  },
  {
    type: 'multiplayer_define_action_rule',
    placement: 'mold-declaration',
    message0: 'Regra da ação %1 quando %2',
    args0: [text('ID', 'coletar'), dropdown('TRIGGER', TRIGGER_OPTIONS)],
    message1: 'se %1',
    args1: [value('WHEN')],
    message2: 'fazer %1',
    args2: [{ type: 'input_statement', name: 'EFFECTS', check: MULTIPLAYER_RULE_STATEMENT_CHECK }],
    bodyContext: MULTIPLAYER_RULE_CONTEXT,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Ensina ao servidor quando uma ação vale e o que ela muda. A regra roda no servidor, igual para todos os jogadores.',
  },

  // ---- Cooperação ----
  {
    type: 'multiplayer_set_team',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Colocar o jogador %1 na equipe %2',
    args0: [value('PLAYER'), text('TEAM', 'familia')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, coloca um jogador numa equipe declarada na configuração.',
  },
  {
    type: 'multiplayer_team_score',
    message0: 'pontos da equipe %1',
    args0: [text('TEAM', 'familia')],
    output: 'JSValue',
    colour: C,
    tooltip: 'Os pontos da equipe que o servidor confirmou.',
  },
  {
    type: 'multiplayer_set_team_score',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Mudar os pontos da equipe %1 para %2',
    args0: [text('TEAM', 'familia'), value('VALUE')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, troca os pontos da equipe pelo valor escolhido.',
  },
  {
    type: 'multiplayer_define_objective',
    placement: 'mold-declaration',
    message0: 'Objetivo coletivo %1 com meta %2 começando em %3',
    args0: [text('ID', 'tesouro'), number('TARGET', 10), number('PROGRESS', 0)],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Cria um objetivo que a equipe completa junta. O servidor conta o progresso.',
  },
  {
    type: 'multiplayer_when_objective_completed',
    placement: 'event',
    bodyExecution: 'deferred-callback',
    message0: 'Quando a equipe completar o objetivo %1',
    args0: [text('OBJECTIVE', 'tesouro')],
    message1: 'fazer %1',
    args1: [body()],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Roda os blocos na sua tela quando o servidor confirma o objetivo completo.',
  },

  // ---- Turnos ----
  {
    type: 'multiplayer_start_round',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Começar a rodada',
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, começa uma rodada nova para todos.',
  },
  {
    type: 'multiplayer_current_player',
    message0: 'jogador da vez',
    output: 'JSValue',
    colour: C,
    tooltip: 'O número do jogador que tem a vez agora, de 1 a 4.',
  },
  {
    type: 'multiplayer_is_my_turn',
    message0: 'é a minha vez',
    output: 'JSValue',
    colour: C,
    tooltip: 'Verdadeiro quando o servidor diz que a vez é sua.',
  },
  {
    type: 'multiplayer_submit_turn',
    placement: MULTIPLAYER_LOCAL_COMMAND_PLACEMENT,
    message0: 'Enviar a jogada %1 com os valores %2',
    args0: [text('ACTION', 'jogar'), value('VALUES')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Manda a sua jogada ao servidor. Ela só vale se for a sua vez e se a regra da jogada aceitar.',
  },
  {
    type: 'multiplayer_pass_turn',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Passar a vez para o jogador %1',
    args0: [value('PLAYER')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, entrega a vez para outro jogador.',
  },
  {
    type: 'multiplayer_end_round',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Encerrar a rodada',
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, encerra a rodada para todos.',
  },

  // ---- Ação e competição ----
  {
    type: 'multiplayer_use_player_controls',
    placement: MULTIPLAYER_BRIDGE_PLACEMENT,
    message0: 'Usar os controles do meu jogador em %1',
    args0: [value('TARGET')],
    message1: 'na regra: direção %1 pulo %2',
    args1: [value('AXES'), value('JUMP')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Na sua tela, as teclas mandam só a intenção de andar. Dentro de uma regra, o servidor move o personagem com a direção e o pulo.',
  },
  {
    type: 'multiplayer_follow_player',
    placement: MULTIPLAYER_LOCAL_COMMAND_PLACEMENT,
    message0: 'Acompanhar com a câmera %1',
    args0: [value('TARGET')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'A sua câmera segue o personagem escolhido. Só a sua tela muda.',
  },
  {
    type: 'multiplayer_confirm_point',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Marcar ponto confirmado para a equipe %1 valendo %2',
    args0: [text('TEAM', 'familia'), value('VALUE')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Dentro de uma regra, soma pontos à equipe. O servidor confirma uma vez só, mesmo se a conexão falhar.',
  },
  {
    type: 'multiplayer_round_result',
    message0: 'resultado da rodada',
    output: 'JSValue',
    colour: C,
    tooltip: 'O resultado que o servidor confirmou. Use para mostrar quem venceu na sua tela.',
  },
  {
    type: 'multiplayer_declare_winner',
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'Declarar a vitória de %1',
    args0: [value('WINNER')],
    inputsInline: true,
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Dentro de uma regra, encerra a partida com o vencedor. Vazio quer dizer empate.',
  },

  // ---- Trechos preservados (estruturais) ----
  {
    type: 'multiplayer_rule_value',
    hidden: true,
    message0: 'valor da regra no código %1',
    args0: [text('CODE', '{ kind: "literal", value: 0 }')],
    output: 'JSValue',
    colour: C,
    tooltip: 'Um pedaço de regra que só existe no modo Código. Ele é guardado do jeito que está.',
  },
  {
    type: 'multiplayer_rule_code',
    hidden: true,
    placement: MULTIPLAYER_RULE_EFFECT_PLACEMENT,
    message0: 'efeito da regra no código %1',
    args0: [text('CODE', '{ kind: "round", operation: "start" }')],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip: 'Um efeito de regra que só existe no modo Código. Ele é guardado do jeito que está.',
  },
  {
    type: 'multiplayer_code',
    hidden: true,
    placement: 'mold-declaration',
    message0: 'regra mantida no código %1',
    args0: [text('CODE', '')],
    previousStatement: JS_STMT,
    nextStatement: JS_STMT,
    colour: C,
    tooltip:
      'Um trecho de regra que os blocos ainda não mostram. Ele fica no começo do código, do jeito que está.',
  },
]

const MULTIPLAYER_PALETTE_VIEW = buildExtensionPalette({
  name: 'Multiplayer',
  colour: C,
  tree: MULTIPLAYER_PALETTE,
  blocks: multiplayerBlockDefinitions,
  order: 'source',
})

export const multiplayerBlocks = MULTIPLAYER_PALETTE_VIEW.blocks

export const multiplayerToolboxCategory: ExtensionToolboxCategory = MULTIPLAYER_PALETTE_VIEW.toolbox

/**
 * Blocos estruturais: existem para a ida e volta, fora dos 31 IDs do catálogo. Ficam fora da
 * paleta (`hidden`): nascem do código (Ponte/Código) ou de um modelo pronto, nunca vazios.
 */
export const MULTIPLAYER_STRUCTURAL_BLOCK_TYPES = [
  'multiplayer_configure',
  'multiplayer_rule_value',
  'multiplayer_rule_code',
  'multiplayer_code',
] as const
