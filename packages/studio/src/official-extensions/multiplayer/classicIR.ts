import type { MultiplayerOperationName } from '@sistemazero/core/multiplayer/compiler-contract'
import { z } from 'zod'
import type { JSExpr, JSStatement } from '../../ir/schema'
import { type RuleLit, ruleLitSchema } from './ruleLit'

/**
 * IR do complemento Multiplayer no namespace reservado `mp:` (contrato §3 do plano).
 *
 * ⚠️ São só TRÊS membros de `JSStatement` e UM de `JSExpr`: as uniões do núcleo estão perto do
 * limite estrutural do TypeScript (TS2590) e o `ir/schema.ts` tem teto de linhas. Cada nó é
 * discriminado pelo `op` do catálogo (`MULTIPLAYER_OPERATIONS`, os 31 IDs estáveis).
 *
 * - `mp:declaration`: o que vira REGRA DO SERVIDOR (`mp.rules.configure/action/defineShared/
 *   defineObjective`) ou o trecho preservado que precisa ficar no nível principal. O gerador
 *   o tira do envelope da partida (o compilador recusa declaração dentro de função).
 * - `mp:on`: os "Quando…" de apresentação, que só reagem a estado confirmado.
 * - `mp:call`: pedidos, apresentação e a ponte local (associar, controles, enumerar).
 * - `mp:expr`: consultas locais ao estado confirmado.
 *
 * O conteúdo das regras (`value`) é um {@link RuleLit}, não `JSStatement`: a regra não roda no
 * navegador e não pode ser confundida com código local pelos percursos da IR.
 */

export const MULTIPLAYER_EXTENSION_ID = 'multiplayer'

export const MULTIPLAYER_DECLARATION_OPS = [
  'configure',
  'action',
  'define_shared',
  'define_objective',
  'code',
] as const
export type MultiplayerDeclarationOp = (typeof MULTIPLAYER_DECLARATION_OPS)[number]

export const MULTIPLAYER_EVENT_OPS = [
  'when_started',
  'when_player_joined',
  'when_player_left',
  'when_shared_changed',
  'when_objective_completed',
] as const satisfies readonly MultiplayerOperationName[]
export type MultiplayerEventOp = (typeof MULTIPLAYER_EVENT_OPS)[number]

export const MULTIPLAYER_CALL_OPS = [
  'request_action',
  'submit_turn',
  'follow_player',
  'bind_player',
  'use_player_controls',
  'for_each_player',
] as const satisfies readonly MultiplayerOperationName[]
export type MultiplayerCallOp = (typeof MULTIPLAYER_CALL_OPS)[number]

export const MULTIPLAYER_EXPR_OPS = [
  'my_player',
  'player_count',
  'is_connected',
  'shared_value',
  'team_score',
  'current_player',
  'is_my_turn',
  'round_result',
] as const satisfies readonly MultiplayerOperationName[]
export type MultiplayerExprOp = (typeof MULTIPLAYER_EXPR_OPS)[number]

/** Eventos cujo primeiro argumento é o nome de um campo ou objetivo. */
export const MULTIPLAYER_EVENT_ID_OPS: ReadonlySet<MultiplayerEventOp> = new Set([
  'when_shared_changed',
  'when_objective_completed',
])

/** Pedidos com o nome da ação (o servidor só aceita ações declaradas). */
export const MULTIPLAYER_REQUEST_OPS: ReadonlySet<MultiplayerCallOp> = new Set([
  'request_action',
  'submit_turn',
])

/** Quantos argumentos de expressão cada chamada local recebe (além do nome). */
export const MULTIPLAYER_CALL_ARITY: Readonly<Record<MultiplayerCallOp, number>> = {
  request_action: 1,
  submit_turn: 1,
  follow_player: 1,
  bind_player: 2,
  use_player_controls: 1,
  for_each_player: 0,
}

/** Consultas com o nome de um campo/equipe ou com um jogador. */
export const MULTIPLAYER_EXPR_ID_OPS: ReadonlySet<MultiplayerExprOp> = new Set([
  'shared_value',
  'team_score',
])
export const MULTIPLAYER_EXPR_ARITY: Readonly<Record<MultiplayerExprOp, number>> = {
  my_player: 0,
  player_count: 0,
  is_connected: 1,
  shared_value: 0,
  team_score: 0,
  current_player: 0,
  is_my_turn: 0,
  round_result: 0,
}

interface Common {
  __id?: string
}

export interface MultiplayerDeclarationNode extends Common {
  type: 'mp:declaration'
  op: MultiplayerDeclarationOp
  value: RuleLit
}

export interface MultiplayerOnNode extends Common {
  type: 'mp:on'
  op: MultiplayerEventOp
  /** Campo ou objetivo observado (só nos eventos de {@link MULTIPLAYER_EVENT_ID_OPS}). */
  id?: string
  body: JSStatement[]
}

export interface MultiplayerCallNode extends Common {
  type: 'mp:call'
  op: MultiplayerCallOp
  /** Nome da ação pedida (só nos pedidos). */
  id?: string
  args: JSExpr[]
  /** Nome do jogador da vez no "Para cada jogador" local. */
  param?: string
  body?: JSStatement[]
}

export interface MultiplayerExprNode extends Common {
  type: 'mp:expr'
  op: MultiplayerExprOp
  id?: string
  args: JSExpr[]
}

export type MultiplayerStatement =
  | MultiplayerDeclarationNode
  | MultiplayerOnNode
  | MultiplayerCallNode
export type MultiplayerExpression = MultiplayerExprNode

export const MULTIPLAYER_STATEMENT_TYPES = ['mp:declaration', 'mp:on', 'mp:call'] as const
const STATEMENT_TYPES: ReadonlySet<string> = new Set(MULTIPLAYER_STATEMENT_TYPES)

export function isMultiplayerStatement(value: { type: string }): value is MultiplayerStatement {
  return STATEMENT_TYPES.has(value.type)
}

export function isMultiplayerExpression(value: { type: string }): value is MultiplayerExpression {
  return value.type === 'mp:expr'
}

/**
 * Declarações de regra: vivem só em 🧩 Meus moldes (a régua "molde é a receita que EU
 * escrevo") e são içadas para o nível principal pelo gerador.
 */
export const MULTIPLAYER_DECLARATION_TYPES: readonly string[] = ['mp:declaration']
/** Os "Quando…" de apresentação são raízes de ⚡ Quando acontecer. */
export const MULTIPLAYER_EVENT_TYPES: readonly string[] = ['mp:on']

export function isMultiplayerDeclaration(statement: {
  type: string
}): statement is MultiplayerDeclarationNode {
  return statement.type === 'mp:declaration'
}

/** Nomes que o corpo de um nó Multiplayer enxerga (o jogador do "Para cada jogador"). */
export function multiplayerLocalVariables(
  statement: { type: string },
  first: string | number | undefined,
): string[] | undefined {
  if (statement.type !== 'mp:call') return undefined
  const call = statement as MultiplayerCallNode
  return first === 'body' && call.param ? [call.param] : []
}

type IdField = { __id: z.ZodOptional<z.ZodString> }

const RULE_ID = /^[a-z][a-z0-9_-]{0,63}$/
/**
 * Nome digitado pela criança (ação, campo, equipe, objetivo). A IR guarda o texto como está:
 * trocar por um padrão em silêncio mudaria o programa. Quem recusa nome desconhecido ou fora
 * do formato é o servidor, na regra publicada.
 */
const AUTHOR_NAME = /^[^\r\n]{0,64}$/
const JS_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/

export function multiplayerStatementSchemas(
  expr: z.ZodType<JSExpr>,
  statement: z.ZodType<JSStatement>,
  id: IdField,
) {
  const value = ruleLitSchema(expr)
  return [
    z.object({
      type: z.literal('mp:declaration'),
      op: z.enum(MULTIPLAYER_DECLARATION_OPS),
      value,
      ...id,
    }),
    z.object({
      type: z.literal('mp:on'),
      op: z.enum(MULTIPLAYER_EVENT_OPS),
      id: z.string().regex(AUTHOR_NAME).optional(),
      body: z.array(statement),
      ...id,
    }),
    z.object({
      type: z.literal('mp:call'),
      op: z.enum(MULTIPLAYER_CALL_OPS),
      id: z.string().regex(AUTHOR_NAME).optional(),
      args: z.array(expr).max(2),
      param: z.string().regex(JS_IDENTIFIER).optional(),
      body: z.array(statement).optional(),
      ...id,
    }),
  ] as const
}

export function multiplayerExpressionSchemas(expr: z.ZodType<JSExpr>, id: IdField) {
  return [
    z.object({
      type: z.literal('mp:expr'),
      op: z.enum(MULTIPLAYER_EXPR_OPS),
      id: z.string().regex(AUTHOR_NAME).optional(),
      args: z.array(expr).max(1),
      ...id,
    }),
  ] as const
}

export function isRuleId(value: string): boolean {
  return RULE_ID.test(value)
}

export function isAuthorName(value: string): boolean {
  return AUTHOR_NAME.test(value)
}

export function isJsIdentifier(value: string): boolean {
  return JS_IDENTIFIER.test(value)
}
