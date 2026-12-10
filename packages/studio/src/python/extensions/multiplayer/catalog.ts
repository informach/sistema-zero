import {
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer/compiler-contract'
import {
  type PythonApiParam,
  type PythonApiSpec,
  pythonApiCallCodec,
  required,
} from '../../blocks/apiCallCodec'
import { PYTHON_IDENTIFIER } from '../../blocks/catalogHelpers'
import type { PythonBlockCodec, PythonBlockShape } from '../../blocks/contract'
import {
  attribute,
  boolean,
  call,
  integer,
  isNode,
  name,
  node,
  nodes,
  pass,
  text,
} from '../../blocks/nodes'
import type { PythonProvidedBuiltin, PythonResolverOptions } from '../../blocks/scope'
import type { PythonNode } from '../../language/types'
import { withMultiplayerChoiceFields } from './choiceFields'

/**
 * Blocos Python do complemento Multiplayer (MP-30). A superfície é EXATAMENTE a que o
 * compilador do servidor (MP-08) aceita:
 *
 * - `sz` é fornecido pelo complemento, sem import (como o `screen` do Pygame Zero). Importar ou
 *   dar outro nome a ele é recusado pelo compilador, e nenhum bloco lê essa forma.
 * - Regras: `sz.rules.<op>(...)` por palavra-chave, no nível do módulo. Os efeitos são valores
 *   dentro da lista `effects=[...]`.
 * - Na tela: `sz.<op>(...)`. Os "Quando…" são decoradores (`@sz.when_started()`) sobre uma função
 *   e o "Para cada jogador" é um `for jogador in sz.for_each_player():`.
 *
 * O que não cabe num bloco fica como código preservado: a projeção não deixa os blocos genéricos
 * lerem nada com raiz `sz` (`reservedNamespaces`).
 */

const OWNER = 'multiplayer' as const
const PROVIDER = 'multiplayer'
const NAMESPACE = 'sz'

export const PYTHON_MULTIPLAYER_BUILTINS: ReadonlyMap<string, PythonProvidedBuiltin> = new Map([
  [NAMESPACE, { provider: PROVIDER }],
])
export const PYTHON_MULTIPLAYER_RESOLVER_OPTIONS: PythonResolverOptions = {
  builtins: PYTHON_MULTIPLAYER_BUILTINS,
  reservedNamespaces: new Map([[NAMESPACE, OWNER]]),
}

type Category =
  | 'Sala e jogadores'
  | 'Mundo compartilhado'
  | 'Cooperação'
  | 'Turnos'
  | 'Ação e competição'

const CATEGORY_BY_OPERATION: Readonly<Record<MultiplayerOperationName, Category>> = {
  when_started: 'Sala e jogadores',
  when_player_joined: 'Sala e jogadores',
  when_player_left: 'Sala e jogadores',
  my_player: 'Sala e jogadores',
  player_count: 'Sala e jogadores',
  for_each_player: 'Sala e jogadores',
  is_connected: 'Sala e jogadores',
  bind_player: 'Mundo compartilhado',
  spawn_shared: 'Mundo compartilhado',
  define_shared: 'Mundo compartilhado',
  set_shared: 'Mundo compartilhado',
  shared_value: 'Mundo compartilhado',
  when_shared_changed: 'Mundo compartilhado',
  request_action: 'Mundo compartilhado',
  define_action_rule: 'Mundo compartilhado',
  set_team: 'Cooperação',
  team_score: 'Cooperação',
  set_team_score: 'Cooperação',
  define_objective: 'Cooperação',
  when_objective_completed: 'Cooperação',
  start_round: 'Turnos',
  current_player: 'Turnos',
  is_my_turn: 'Turnos',
  submit_turn: 'Turnos',
  pass_turn: 'Turnos',
  end_round: 'Turnos',
  use_player_controls: 'Ação e competição',
  follow_player: 'Ação e competição',
  confirm_point: 'Ação e competição',
  round_result: 'Ação e competição',
  declare_winner: 'Ação e competição',
}

/** Operação do catálogo (`multiplayer_<op>`, o id do mapa de fonte do compilador) de cada codec. */
const operationByCodec = new Map<string, MultiplayerOperationName>()

// ------------------------------------------------------------------ construtores de nós

const load = () => node('Load')
const t = (value: string) => () => text(value)
const n = (value: number) => () => integer(String(value))
const list = (items: PythonNode[] = []) => node('List', { elts: items, ctx: load() })
const dict = (entries: readonly (readonly [string, PythonNode])[]) =>
  node('Dict', { keys: entries.map(([key]) => text(key)), values: entries.map(([, v]) => v) })
const sz = (...path: string[]) =>
  path.reduce<PythonNode>((value, member) => attribute(value, member), name(NAMESPACE))
const builder = (op: string, keywords: readonly (readonly [string, PythonNode])[] = []) =>
  call(
    sz('rules', op),
    [],
    keywords.map(([arg, value]) => node('keyword', { arg, value })),
  )
const literal = (value: PythonNode) =>
  dict([
    ['kind', text('literal')],
    ['value', value],
  ])
const actorTarget = () =>
  dict([
    ['kind', text('actor')],
    ['definitionId', text('jogador')],
  ])
const zeroVector = () => list([literal(integer('0')), literal(integer('0')), literal(integer('0'))])

const kw = (param: string, label: string, value: () => PythonNode): PythonApiParam =>
  required(param, label, value, 'kw')
const pos = (param: string, label: string, value: () => PythonNode): PythonApiParam =>
  required(param, label, value, 'pos')

interface Spec {
  op: MultiplayerOperationName
  id: string
  title: string
  help: string
  role: 'statement' | 'value'
  path: readonly string[]
  params: readonly PythonApiParam[]
  hidden?: boolean
}

function api(spec: Spec): PythonBlockCodec {
  operationByCodec.set(spec.id, spec.op)
  const full: PythonApiSpec = {
    id: spec.id,
    owner: OWNER,
    title: spec.title,
    category: CATEGORY_BY_OPERATION[spec.op],
    level: 2,
    role: spec.role,
    help: spec.help,
    api: `${spec.path.join('.')}(${spec.params.map((param) => (param.form === 'kw' ? `${param.name}=…` : param.name)).join(', ')})`,
    callee: { kind: 'path', path: spec.path, builtin: PROVIDER },
    params: spec.params,
    ...(spec.hidden ? { hidden: true } : {}),
  }
  return withMultiplayerChoiceFields(pythonApiCallCodec(full), full.params)
}

// ------------------------------------------------------------------ na sua tela (sz.<op>)

const local = (
  op: MultiplayerOperationName,
  title: string,
  help: string,
  role: 'statement' | 'value',
  params: readonly PythonApiParam[] = [],
) => api({ op, id: `sz_py_multiplayer_${op}`, title, help, role, path: [NAMESPACE, op], params })

const LOCAL_CODECS: PythonBlockCodec[] = [
  local('my_player', 'meu jogador', 'O número do seu jogador, de 1 a 4.', 'value'),
  local(
    'player_count',
    'quantidade de jogadores',
    'Quantos jogadores estão na partida agora, de 1 a 4.',
    'value',
  ),
  local(
    'is_connected',
    'jogador está conectado',
    'Verdadeiro quando esse jogador está na sala e com a conexão ativa.',
    'value',
    [pos('player', 'jogador', n(1))],
  ),
  local(
    'shared_value',
    'valor compartilhado',
    'Lê o valor que o servidor confirmou por último.',
    'value',
    [pos('field', 'nome do valor', t('placar'))],
  ),
  local(
    'team_score',
    'pontos da equipe',
    'Os pontos da equipe que o servidor confirmou.',
    'value',
    [pos('team', 'equipe', t('familia'))],
  ),
  local(
    'current_player',
    'jogador da vez',
    'O número do jogador que tem a vez agora, de 1 a 4.',
    'value',
  ),
  local(
    'is_my_turn',
    'é a minha vez',
    'Verdadeiro quando o servidor diz que a vez é sua.',
    'value',
  ),
  local(
    'round_result',
    'resultado da rodada',
    'O resultado que o servidor confirmou. Use para mostrar quem venceu na sua tela.',
    'value',
  ),
  local(
    'request_action',
    'Pedir a ação da partida',
    'Manda um pedido ao servidor. A regra da ação decide se ele vale; a sua tela só muda quando o servidor confirma.',
    'statement',
    [pos('action', 'ação', t('coletar')), pos('values', 'valores', () => list())],
  ),
  local(
    'submit_turn',
    'Enviar a jogada',
    'Manda a sua jogada ao servidor. Ela só vale se for a sua vez e se a regra da jogada aceitar.',
    'statement',
    [pos('action', 'jogada', t('jogar')), pos('values', 'valores', () => list())],
  ),
  local(
    'follow_player',
    'Acompanhar com a câmera',
    'A sua câmera segue o personagem escolhido. Só a sua tela muda.',
    'statement',
    [pos('target', 'personagem', () => name('heroi'))],
  ),
  local(
    'bind_player',
    'Associar ao jogador',
    'Liga um personagem a um jogador. Na sua tela, ele mostra o que o servidor confirmou.',
    'statement',
    [pos('target', 'personagem', () => name('heroi')), pos('player', 'jogador', n(1))],
  ),
  local(
    'use_player_controls',
    'Usar os controles do meu jogador',
    'Na sua tela, as teclas mandam só a intenção de andar. Quem move o personagem é o servidor.',
    'statement',
    [pos('target', 'personagem', () => name('heroi'))],
  ),
]

// ------------------------------------------------------------------ regras do servidor (sz.rules.<op>)

const rule = (
  op: MultiplayerOperationName,
  title: string,
  help: string,
  params: readonly PythonApiParam[] = [],
) =>
  api({
    op,
    id: `sz_py_multiplayer_rules_${op}`,
    title,
    help,
    role: 'value',
    path: [NAMESPACE, 'rules', op],
    params,
  })

const myPlayerRule = () => builder('my_player')
const RULE_CODECS: PythonBlockCodec[] = [
  rule('my_player', 'meu jogador (na regra)', 'Dentro de uma regra, é o jogador que pediu a ação.'),
  rule(
    'player_count',
    'quantidade de jogadores (na regra)',
    'Dentro de uma regra, quantos jogadores há na partida.',
  ),
  rule(
    'current_player',
    'jogador da vez (na regra)',
    'Dentro de uma regra, o jogador que tem a vez.',
  ),
  rule(
    'is_my_turn',
    'é a minha vez (na regra)',
    'Dentro de uma regra, verdadeiro quando é a vez do jogador que pediu a ação.',
  ),
  rule(
    'is_connected',
    'jogador está conectado (na regra)',
    'Dentro de uma regra, verdadeiro quando o jogador está na sala.',
    [kw('player', 'jogador', myPlayerRule)],
  ),
  rule(
    'shared_value',
    'valor compartilhado (na regra)',
    'Dentro de uma regra, o valor compartilhado atual.',
    [kw('fieldId', 'nome do valor', t('placar'))],
  ),
  rule(
    'team_score',
    'pontos da equipe (na regra)',
    'Dentro de uma regra, os pontos atuais da equipe.',
    [kw('teamId', 'equipe', t('familia'))],
  ),
  rule(
    'for_each_player',
    'Para cada jogador (na regra)',
    'Dentro de uma regra, repete os efeitos para cada jogador da sala, no máximo 4.',
    [kw('iteratorId', 'nome do jogador', t('jogador')), kw('body', 'efeitos', () => list())],
  ),
  rule(
    'bind_player',
    'Associar ao jogador (na regra)',
    'Dentro de uma regra, liga um personagem a um jogador para todos.',
    [
      kw('player', 'jogador', myPlayerRule),
      kw('target', 'personagem', actorTarget),
      kw('ownerPolicy', 'ao trocar de dono', t('reset')),
    ],
  ),
  rule(
    'spawn_shared',
    'Criar para todos',
    'Dentro de uma regra, cria um objeto que todos os jogadores veem.',
    [
      kw('definitionId', 'tipo', t('estrela')),
      kw('owner', 'dono', () => node('Constant', { value: null, kind: null })),
      kw('position', 'posição', zeroVector),
      kw('fields', 'campos', () => list()),
      kw('bindPlayer', 'ligado ao jogador', () => boolean(false)),
    ],
  ),
  rule(
    'set_shared',
    'Mudar o valor compartilhado',
    'Dentro de uma regra, muda um valor compartilhado para todos.',
    [
      kw('fieldId', 'nome do valor', t('placar')),
      kw('value', 'novo valor', () => literal(integer('0'))),
    ],
  ),
  rule(
    'set_team',
    'Colocar o jogador na equipe',
    'Dentro de uma regra, coloca um jogador numa equipe da configuração.',
    [kw('teamId', 'equipe', t('familia')), kw('player', 'jogador', myPlayerRule)],
  ),
  rule(
    'set_team_score',
    'Mudar os pontos da equipe',
    'Dentro de uma regra, troca os pontos da equipe pelo valor escolhido.',
    [kw('teamId', 'equipe', t('familia')), kw('value', 'pontos', () => literal(integer('0')))],
  ),
  rule(
    'confirm_point',
    'Marcar ponto confirmado',
    'Dentro de uma regra, soma pontos à equipe uma vez só.',
    [kw('teamId', 'equipe', t('familia')), kw('value', 'pontos', () => literal(integer('1')))],
  ),
  rule(
    'use_player_controls',
    'Usar os controles do meu jogador (na regra)',
    'Dentro de uma regra, o servidor move o personagem com a direção e o pulo.',
    [
      kw('target', 'personagem', actorTarget),
      kw('axes', 'direção', zeroVector),
      kw('jump', 'pulo', () => literal(boolean(false))),
    ],
  ),
  rule(
    'start_round',
    'Começar a rodada',
    'Dentro de uma regra, começa uma rodada nova para todos.',
  ),
  rule('pass_turn', 'Passar a vez', 'Dentro de uma regra, entrega a vez para outro jogador.', [
    kw('player', 'jogador', () => builder('current_player')),
  ]),
  rule('end_round', 'Encerrar a rodada', 'Dentro de uma regra, encerra a rodada para todos.'),
  rule(
    'declare_winner',
    'Declarar a vitória',
    'Dentro de uma regra, encerra a partida com o vencedor. Vazio é empate.',
    [kw('winner', 'vencedor', () => node('Constant', { value: null, kind: null }))],
  ),
]

const actionParams = [
  kw('id', 'nome da ação', t('coletar')),
  kw('trigger', 'quando', t('input')),
  kw('allowedRoles', 'quem pode pedir', () => list([text('host'), text('player')])),
  kw('phaseIds', 'fases', () => list()),
  kw('arguments', 'valores pedidos', () => list()),
  kw('when', 'se', () => literal(boolean(true))),
  kw('effects', 'fazer', () => list()),
]
const declaration = (
  op: MultiplayerOperationName,
  id: string,
  method: string,
  title: string,
  help: string,
  params: readonly PythonApiParam[],
  hidden = false,
) =>
  api({
    op,
    id,
    title,
    help,
    role: 'statement',
    path: [NAMESPACE, 'rules', method],
    params,
    hidden,
  })

const DECLARATION_CODECS: PythonBlockCodec[] = [
  declaration(
    'define_action_rule',
    'sz_py_multiplayer_define_action_rule',
    'action',
    'Regra da ação',
    'Ensina ao servidor quando uma ação vale e o que ela muda, igual para todos.',
    actionParams,
  ),
  // O nome longo do catálogo também é aceito pelo compilador: o mesmo bloco, outra grafia.
  declaration(
    'define_action_rule',
    'sz_py_multiplayer_define_action_rule_long',
    'define_action_rule',
    'Regra da ação',
    'Ensina ao servidor quando uma ação vale e o que ela muda, igual para todos.',
    actionParams,
    true,
  ),
  declaration(
    'define_shared',
    'sz_py_multiplayer_define_shared',
    'define_shared',
    'Valor compartilhado',
    'Cria um valor que o servidor guarda para a partida, com tipo e limites.',
    [
      kw('id', 'nome', t('placar')),
      kw('scope', 'visto por', t('public')),
      kw('valueType', 'tipo', () =>
        dict([
          ['kind', text('number')],
          ['minimum', integer('0')],
          ['maximum', integer('100')],
        ]),
      ),
      kw('initialValue', 'começa com', n(0)),
    ],
  ),
  declaration(
    'define_objective',
    'sz_py_multiplayer_define_objective',
    'define_objective',
    'Objetivo coletivo',
    'Cria um objetivo que a equipe completa junta. O servidor conta o progresso.',
    [
      kw('id', 'nome', t('tesouro')),
      kw('target', 'meta', n(10)),
      kw('initialProgress', 'começa em', n(0)),
    ],
  ),
]

/** Configuração da partida: o mundo inteiro, escrito no modo Código (fora da paleta). */
const configureCodec = pythonApiCallCodec({
  id: 'sz_py_multiplayer_configure',
  owner: OWNER,
  title: 'Configuração da partida',
  category: 'Sala e jogadores',
  level: 2,
  role: 'statement',
  help: 'Guarda o mundo da partida: modo, fases, personagens, equipes e colisões. É editada no modo Código.',
  api: 'sz.rules.configure(configuracao)',
  callee: { kind: 'path', path: [NAMESPACE, 'rules', 'configure'], builtin: PROVIDER },
  params: [pos('config', 'configuração', () => dict([]))],
  hidden: true,
})

// ------------------------------------------------------------------ "Quando…" (decoradores)

const EVENT_OPS = [
  ['when_started', 'Quando a partida começar', 'quando_a_partida_comecar', undefined],
  ['when_player_joined', 'Quando um jogador entrar', 'quando_um_jogador_entrar', undefined],
  ['when_player_left', 'Quando um jogador sair', 'quando_um_jogador_sair', undefined],
  ['when_shared_changed', 'Quando o valor compartilhado mudar', 'quando_o_valor_mudar', 'placar'],
  [
    'when_objective_completed',
    'Quando a equipe completar o objetivo',
    'quando_completar',
    'tesouro',
  ],
] as const satisfies readonly (readonly [
  MultiplayerOperationName,
  string,
  string,
  string | undefined,
])[]

const emptyArguments = () =>
  node('arguments', {
    posonlyargs: [],
    args: [],
    vararg: null,
    kwonlyargs: [],
    kw_defaults: [],
    kwarg: null,
    defaults: [],
  })

function isPlainText(value: unknown): value is PythonNode {
  return (
    isNode(value as PythonNode) &&
    (value as PythonNode).kind === 'Constant' &&
    typeof (value as PythonNode).fields.value === 'string' &&
    (value as PythonNode).fields.kind === null
  )
}

/** `sz.<op>(...)` com o caminho exato, sem keywords; os argumentos posicionais, ou undefined. */
function namespaceCall(value: unknown, op: string): PythonNode[] | undefined {
  const target = value as PythonNode
  if (!isNode(target) || target.kind !== 'Call') return
  const func = target.fields.func
  if (!isNode(func) || func.kind !== 'Attribute' || func.fields.attr !== op) return
  if (!isNode(func.fields.ctx) || func.fields.ctx.kind !== 'Load') return
  const root = func.fields.value
  if (!isNode(root) || root.kind !== 'Name' || root.fields.id !== NAMESPACE) return
  if (!isNode(root.fields.ctx) || root.fields.ctx.kind !== 'Load') return
  if (!nodes(target.fields.args) || !nodes(target.fields.keywords) || target.fields.keywords.length)
    return
  return target.fields.args
}

const fieldValue = (shape: PythonBlockShape, key: string) =>
  shape.fields.find((item) => item.name === key)?.value ?? ''
const statements = (shape: PythonBlockShape, key: string) =>
  shape.inputs.find((item) => item.name === key)?.nodes ?? []

function identifier(value: string): string {
  if (!PYTHON_IDENTIFIER.test(value)) throw new Error('Use um nome de função válido em Python.')
  return value
}

function eventCodec(
  op: MultiplayerOperationName,
  title: string,
  defaultName: string,
  defaultId: string | undefined,
): PythonBlockCodec {
  const id = `sz_py_multiplayer_${op}`
  operationByCodec.set(id, op)
  const withId = defaultId !== undefined
  const template = (functionName: string, eventId: string | undefined, body: PythonNode[]) =>
    node('FunctionDef', {
      name: functionName,
      args: emptyArguments(),
      body: body.length ? body : [pass()],
      decorator_list: [call(sz(op), eventId === undefined ? [] : [text(eventId)])],
      returns: null,
      type_comment: null,
      type_params: [],
    })
  const decoratorOf = (value: PythonNode) =>
    nodes(value.fields.decorator_list) && value.fields.decorator_list.length === 1
      ? value.fields.decorator_list[0]
      : undefined
  return {
    id,
    owner: OWNER,
    title,
    category: CATEGORY_BY_OPERATION[op],
    level: 2,
    role: 'statement',
    api: `@sz.${op}(${withId ? 'nome' : ''})\ndef funcao():`,
    help: 'Roda a função na sua tela quando o servidor confirma o acontecimento.',
    match: { kinds: ['FunctionDef'] },
    bindingFor: () => ({ root: NAMESPACE, builtin: PROVIDER }),
    bindingScopeNode: (value) => decoratorOf(value),
    defaultNode: () => template(defaultName, defaultId, []),
    decode(value) {
      const f = value.fields
      if (
        value.kind !== 'FunctionDef' ||
        typeof f.name !== 'string' ||
        !nodes(f.body) ||
        f.returns !== null ||
        f.type_comment !== null ||
        !nodes(f.type_params) ||
        f.type_params.length ||
        !isNode(f.args)
      )
        return
      const a = f.args.fields
      for (const key of ['posonlyargs', 'args', 'kwonlyargs', 'kw_defaults', 'defaults'])
        if (!Array.isArray(a[key]) || (a[key] as unknown[]).length) return
      if (a.vararg !== null || a.kwarg !== null) return
      const args = namespaceCall(decoratorOf(value), op)
      if (!args || args.length !== (withId ? 1 : 0)) return
      const eventId = withId ? args[0] : undefined
      if (withId && !isPlainText(eventId)) return
      return {
        fields: [
          { name: 'NAME', label: 'função', value: f.name },
          ...(withId && eventId
            ? [{ name: 'ID', label: 'nome', value: String(eventId.fields.value) }]
            : []),
        ],
        inputs: [
          {
            name: 'body',
            label: '',
            role: 'statement',
            nodes: f.body.length === 1 && f.body[0]!.kind === 'Pass' ? [] : f.body,
          },
        ],
      }
    },
    encode(shape) {
      return template(
        identifier(fieldValue(shape, 'NAME')),
        withId ? fieldValue(shape, 'ID') : undefined,
        statements(shape, 'body'),
      )
    },
  }
}

const EVENT_CODECS = EVENT_OPS.map(([op, title, defaultName, defaultId]) =>
  eventCodec(op, title, defaultName, defaultId),
)

// ------------------------------------------------------------------ "Para cada jogador" (na tela)

function forEachPlayerCodec(): PythonBlockCodec {
  const id = 'sz_py_multiplayer_for_each_player'
  operationByCodec.set(id, 'for_each_player')
  const template = (variable: string, body: PythonNode[]) =>
    node('For', {
      target: name(variable, 'Store'),
      iter: call(sz('for_each_player')),
      body: body.length ? body : [pass()],
      orelse: [],
      type_comment: null,
    })
  return {
    id,
    owner: OWNER,
    title: 'Para cada jogador',
    category: CATEGORY_BY_OPERATION.for_each_player,
    level: 2,
    role: 'statement',
    api: 'for jogador in sz.for_each_player():',
    help: 'Repete os blocos uma vez para cada jogador da sala, no máximo 4.',
    match: { kinds: ['For'] },
    bindingFor: () => ({ root: NAMESPACE, builtin: PROVIDER }),
    bindingScopeNode: (value) => (isNode(value.fields.iter) ? value.fields.iter : undefined),
    defaultNode: () => template('jogador', []),
    decode(value) {
      const f = value.fields
      if (
        value.kind !== 'For' ||
        !nodes(f.body) ||
        !nodes(f.orelse) ||
        f.orelse.length ||
        f.type_comment !== null ||
        !isNode(f.target) ||
        f.target.kind !== 'Name' ||
        typeof f.target.fields.id !== 'string' ||
        !isNode(f.target.fields.ctx) ||
        f.target.fields.ctx.kind !== 'Store'
      )
        return
      const args = namespaceCall(f.iter, 'for_each_player')
      if (!args || args.length) return
      return {
        fields: [{ name: 'VAR', label: 'jogador', value: f.target.fields.id }],
        inputs: [
          {
            name: 'body',
            label: '',
            role: 'statement',
            nodes: f.body.length === 1 && f.body[0]!.kind === 'Pass' ? [] : f.body,
          },
        ],
      }
    },
    encode(shape) {
      return template(identifier(fieldValue(shape, 'VAR')), statements(shape, 'body'))
    },
  }
}

// ------------------------------------------------------------------ valores da regra (dicts da IR)

/** Dict com estas chaves de texto, nesta ordem; os valores, ou undefined. */
function exactDict(value: PythonNode, keys: readonly string[]): PythonNode[] | undefined {
  const f = value.fields
  if (value.kind !== 'Dict' || !nodes(f.keys) || !nodes(f.values)) return
  if (f.keys.length !== keys.length || f.values.length !== keys.length) return
  if (!f.keys.every((key, index) => isPlainText(key) && key.fields.value === keys[index])) return
  return f.values
}

const RULE_OPERATORS = [
  ['=', 'eq'],
  ['<', 'lt'],
  ['≤', 'lte'],
  ['+', 'add'],
  ['−', 'subtract'],
  ['×', 'multiply'],
  ['÷', 'divide'],
  ['resto', 'modulo'],
  ['menor valor', 'min'],
  ['maior valor', 'max'],
  ['e', 'and'],
  ['ou', 'or'],
] as const

interface ValueSpec {
  id: string
  category: Category
  title: string
  help: string
  /** Um exemplo em palavras, sem o dicionário que fica no código. */
  example: string
  /** Chaves em ordem; `fixed` = valor de texto fixo, `field` = campo do bloco, `input` = encaixe. */
  keys: readonly (
    | { key: string; fixed: string }
    | {
        key: string
        field: string
        label: string
        options?: readonly (readonly [string, string])[]
      }
    | { key: string; input: string; label: string }
  )[]
  defaultNode(): PythonNode
}

function ruleValueCodec(spec: ValueSpec): PythonBlockCodec {
  const keys = spec.keys.map((item) => item.key)
  return {
    id: spec.id,
    owner: OWNER,
    title: spec.title,
    category: spec.category,
    level: 2,
    role: 'value',
    api: spec.example,
    plainApi: true,
    help: spec.help,
    match: { kinds: ['Dict'] },
    defaultNode: spec.defaultNode,
    decode(value) {
      const values = exactDict(value, keys)
      if (!values) return
      const shape: PythonBlockShape = { fields: [], inputs: [] }
      for (const [index, item] of spec.keys.entries()) {
        const current = values[index]!
        if ('fixed' in item) {
          if (!isPlainText(current) || current.fields.value !== item.fixed) return
        } else if ('field' in item) {
          if (!isPlainText(current)) return
          const text = String(current.fields.value)
          if (item.options && !item.options.some(([, option]) => option === text)) return
          if (!item.options && !PYTHON_IDENTIFIER.test(text)) return
          shape.fields.push({
            name: item.field,
            label: item.label,
            value: text,
            ...(item.options ? { options: item.options } : {}),
          })
        } else {
          shape.inputs.push({
            name: item.input,
            label: item.label,
            role: 'value',
            nodes: [current],
          })
        }
      }
      return shape
    },
    encode(shape) {
      return node('Dict', {
        keys: keys.map((key) => text(key)),
        values: spec.keys.map((item) => {
          if ('fixed' in item) return text(item.fixed)
          if ('field' in item) return text(fieldValue(shape, item.field))
          const found = shape.inputs.find((input) => input.name === item.input)
          if (found?.nodes.length !== 1) throw new Error('Preencha todas as entradas do bloco.')
          return found.nodes[0]!
        }),
      })
    },
  }
}

const RULE_VALUE_CODECS: PythonBlockCodec[] = [
  ruleValueCodec({
    id: 'sz_py_multiplayer_rule_literal',
    category: 'Mundo compartilhado',
    title: 'valor que não muda',
    help: 'Um número, ou verdadeiro ou falso, para usar dentro da regra.',
    example: 'Por exemplo: 3 ou verdadeiro.',
    keys: [
      { key: 'kind', fixed: 'literal' },
      { key: 'value', input: 'VALUE', label: 'valor' },
    ],
    defaultNode: () => literal(integer('0')),
  }),
  ruleValueCodec({
    id: 'sz_py_multiplayer_rule_binary',
    category: 'Mundo compartilhado',
    title: 'comparar ou fazer conta',
    help: 'Compara dois valores, ou faz uma conta com eles, dentro da regra.',
    example: 'Por exemplo: os pontos são iguais a 10, ou os pontos mais 1.',
    keys: [
      { key: 'kind', fixed: 'binary' },
      {
        key: 'op',
        field: 'OP',
        label: 'o que fazer',
        options: RULE_OPERATORS.map(([label, op]) => [label, op] as const),
      },
      { key: 'left', input: 'LEFT', label: 'primeiro valor' },
      { key: 'right', input: 'RIGHT', label: 'segundo valor' },
    ],
    defaultNode: () =>
      dict([
        ['kind', text('binary')],
        ['op', text('lt')],
        ['left', literal(integer('0'))],
        ['right', literal(integer('1'))],
      ]),
  }),
  ruleValueCodec({
    id: 'sz_py_multiplayer_rule_not',
    category: 'Mundo compartilhado',
    title: 'o contrário de',
    help: 'Troca verdadeiro por falso, e falso por verdadeiro, dentro da regra.',
    example: 'Por exemplo: o contrário de "a moeda já foi pega".',
    keys: [
      { key: 'kind', fixed: 'unary' },
      { key: 'op', fixed: 'not' },
      { key: 'value', input: 'VALUE', label: 'condição' },
    ],
    defaultNode: () =>
      dict([
        ['kind', text('unary')],
        ['op', text('not')],
        ['value', literal(boolean(false))],
      ]),
  }),
  ruleValueCodec({
    id: 'sz_py_multiplayer_rule_iterator_player',
    category: 'Sala e jogadores',
    title: 'jogador desta repetição',
    help: 'Cada jogador, um por vez, dentro de "Para cada jogador (na regra)".',
    example: 'Por exemplo: dar 1 ponto para cada jogador.',
    keys: [
      { key: 'kind', fixed: 'player' },
      { key: 'source', fixed: 'iterator' },
      { key: 'iteratorId', field: 'NAME', label: 'nome' },
    ],
    defaultNode: () =>
      dict([
        ['kind', text('player')],
        ['source', text('iterator')],
        ['iteratorId', text('jogador')],
      ]),
  }),
]

// ------------------------------------------------------------------ paleta (espelho do JavaScript)

export interface PythonMultiplayerPaletteSection {
  readonly name: 'Na sua tela' | 'Em todos os jogadores' | 'Regras do servidor'
  readonly ids: readonly string[]
}
export interface PythonMultiplayerPaletteFamily {
  readonly name: Category
  readonly sections: readonly PythonMultiplayerPaletteSection[]
}

const screen = (op: MultiplayerOperationName) => `sz_py_multiplayer_${op}`
const inRule = (op: MultiplayerOperationName) => `sz_py_multiplayer_rules_${op}`

/**
 * As mesmas cinco subcategorias e seções da `MULTIPLAYER_PALETTE` do JavaScript. Em cada seção
 * vêm primeiro os blocos que o JavaScript mostra ali, na mesma ordem; depois a forma "na regra"
 * das operações que também rodam na tela; por último as peças de valor da regra.
 *
 * No JavaScript o mesmo bloco escreve `mp.myPlayer()` na tela e `mp.rules.myPlayer()` na regra.
 * No Python o bloco É a linha de código, e o compilador só aceita `sz.rules.*` e os dicionários
 * da IR dentro da regra: por isso a forma na regra é um bloco próprio, ao lado do conceito.
 */
export const PYTHON_MULTIPLAYER_PALETTE: readonly PythonMultiplayerPaletteFamily[] = [
  {
    name: 'Sala e jogadores',
    sections: [
      {
        name: 'Na sua tela',
        ids: [
          screen('when_started'),
          screen('when_player_joined'),
          screen('when_player_left'),
          screen('my_player'),
          screen('player_count'),
          screen('is_connected'),
        ],
      },
      {
        name: 'Em todos os jogadores',
        ids: [
          screen('for_each_player'),
          inRule('for_each_player'),
          'sz_py_multiplayer_rule_iterator_player',
        ],
      },
      {
        name: 'Regras do servidor',
        ids: [inRule('my_player'), inRule('player_count'), inRule('is_connected')],
      },
    ],
  },
  {
    name: 'Mundo compartilhado',
    sections: [
      {
        name: 'Na sua tela',
        ids: [
          screen('when_shared_changed'),
          screen('shared_value'),
          screen('request_action'),
          screen('bind_player'),
        ],
      },
      {
        name: 'Regras do servidor',
        ids: [
          screen('define_shared'),
          screen('define_action_rule'),
          inRule('set_shared'),
          inRule('spawn_shared'),
          inRule('shared_value'),
          inRule('bind_player'),
          'sz_py_multiplayer_rule_literal',
          'sz_py_multiplayer_rule_binary',
          'sz_py_multiplayer_rule_not',
        ],
      },
    ],
  },
  {
    name: 'Cooperação',
    sections: [
      { name: 'Na sua tela', ids: [screen('when_objective_completed'), screen('team_score')] },
      {
        name: 'Regras do servidor',
        ids: [
          screen('define_objective'),
          inRule('set_team'),
          inRule('set_team_score'),
          inRule('team_score'),
        ],
      },
    ],
  },
  {
    name: 'Turnos',
    sections: [
      {
        name: 'Na sua tela',
        ids: [screen('is_my_turn'), screen('current_player'), screen('submit_turn')],
      },
      {
        name: 'Regras do servidor',
        ids: [
          inRule('start_round'),
          inRule('pass_turn'),
          inRule('end_round'),
          inRule('is_my_turn'),
          inRule('current_player'),
        ],
      },
    ],
  },
  {
    name: 'Ação e competição',
    sections: [
      {
        name: 'Na sua tela',
        ids: [screen('round_result'), screen('follow_player'), screen('use_player_controls')],
      },
      {
        name: 'Regras do servidor',
        ids: [inRule('confirm_point'), inRule('declare_winner'), inRule('use_player_controls')],
      },
    ],
  },
]

/** Codecs internos: leem documentos e conversões, fora da paleta. */
const INTERNAL_CODECS: readonly PythonBlockCodec[] = [
  configureCodec,
  ...DECLARATION_CODECS.filter((codec) => codec.hidden),
]

function placeInPalette(): PythonBlockCodec[] {
  const byId = new Map(
    [
      ...EVENT_CODECS,
      forEachPlayerCodec(),
      ...DECLARATION_CODECS,
      ...LOCAL_CODECS,
      ...RULE_CODECS,
      ...RULE_VALUE_CODECS,
    ].map((codec) => [codec.id, codec]),
  )
  const placed: PythonBlockCodec[] = []
  for (const family of PYTHON_MULTIPLAYER_PALETTE)
    for (const section of family.sections)
      for (const id of section.ids) {
        const codec = byId.get(id)
        if (!codec || codec.hidden) throw new Error(`Bloco Multiplayer fora do catálogo: ${id}`)
        byId.delete(id)
        placed.push({ ...codec, category: family.name, section: section.name })
      }
  const missing = [...byId.values()].filter((codec) => !INTERNAL_CODECS.includes(codec))
  if (missing.length)
    throw new Error(`Bloco Multiplayer fora da paleta: ${missing.map((c) => c.id).join(', ')}`)
  return placed
}

/**
 * Ordem da paleta, com os internos no fim. Também é a ordem de leitura, e ela não muda o que
 * cada bloco lê: cada codec aceita só o seu caminho exato (`sz.<op>`, `sz.rules.<op>`, o
 * decorador ou o `for` exatos) ou o seu dicionário de chaves exatas, e todos ficam antes dos
 * blocos do motor e dos genéricos (`withPythonMultiplayer`). A proteção do namespace impede que
 * os genéricos leiam o que nenhum deles aceitou.
 */
export const PYTHON_MULTIPLAYER_CODECS: readonly PythonBlockCodec[] = [
  ...placeInPalette(),
  ...INTERNAL_CODECS,
]

/**
 * Junta o complemento ao motor: os blocos do Multiplayer antes dos do motor (e ambos antes dos
 * genéricos), os nomes fornecidos somados e o namespace `sz` reservado.
 */
export function withPythonMultiplayer(engine: {
  codecs: readonly PythonBlockCodec[]
  options: PythonResolverOptions
}): { codecs: readonly PythonBlockCodec[]; options: PythonResolverOptions } {
  return {
    codecs: [...PYTHON_MULTIPLAYER_CODECS, ...engine.codecs],
    options: {
      ...engine.options,
      builtins: new Map([...(engine.options.builtins ?? []), ...PYTHON_MULTIPLAYER_BUILTINS]),
      reservedNamespaces: new Map([
        ...(engine.options.reservedNamespaces ?? []),
        ...(PYTHON_MULTIPLAYER_RESOLVER_OPTIONS.reservedNamespaces ?? []),
      ]),
    },
  }
}

/** A operação do catálogo (contrato §5.1) que cada bloco Python representa. */
export function pythonMultiplayerOperation(codecId: string): MultiplayerOperationName | undefined {
  return operationByCodec.get(codecId)
}

/** As 31 operações têm bloco Python (a conferência fica no teste de catálogo). */
export const PYTHON_MULTIPLAYER_OPERATIONS: readonly MultiplayerOperationName[] = Object.keys(
  MULTIPLAYER_OPERATIONS,
) as MultiplayerOperationName[]
