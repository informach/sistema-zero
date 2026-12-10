import { BODY_CONTEXTS, NESTED_STATEMENT_CHECKS } from '../../blockly/blockContracts'
import type { BlockPlacement } from '../../blockly/blocks/types'

/**
 * Contratos de encaixe do Multiplayer. A separação que importa (contrato §5): o que DECLARA
 * regra do servidor, o que roda DENTRO de uma regra e o que é apresentação local.
 *
 * - Declarações e a configuração são receitas: só em 🧩 Meus moldes (`mold-declaration`),
 *   e o gerador as leva para o nível principal.
 * - Efeitos de regra só cabem no corpo de "Regra da ação" (contexto `multiplayer-rule`).
 *   Fora dele não existe mudança compartilhada: a criança usa "Pedir a ação da partida".
 * - A ponte local (associar, controles, para cada jogador) cabe nos dois lugares.
 * - Pedidos e apresentação nunca entram numa regra (`forbiddenNested`).
 */

export const MULTIPLAYER_RULE_CONTEXT = 'multiplayer-rule' as const
/** Check do Blockly da boca de efeitos da regra (ver `CHECK_BY_CONTEXT`). */
export const MULTIPLAYER_RULE_STATEMENT_CHECK = 'MPRuleStmt'

/** Corpo do "Para cada jogador": aceita código local E efeitos, conforme onde ele está. */
export const MULTIPLAYER_FOR_EACH_BODY_CHECK: readonly string[] = [
  ...NESTED_STATEMENT_CHECKS,
  MULTIPLAYER_RULE_STATEMENT_CHECK,
]

export const MULTIPLAYER_RULE_EFFECT_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: [MULTIPLAYER_RULE_CONTEXT] as const,
  role: 'command',
})

export const MULTIPLAYER_BRIDGE_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start'] as const,
  nested: [...BODY_CONTEXTS, MULTIPLAYER_RULE_CONTEXT] as const,
  role: 'command',
})

export const MULTIPLAYER_LOCAL_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start'] as const,
  nested: BODY_CONTEXTS,
  forbiddenNested: [MULTIPLAYER_RULE_CONTEXT] as const,
  role: 'command',
})
