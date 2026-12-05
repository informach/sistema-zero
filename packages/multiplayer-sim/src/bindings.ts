/** A fonte é schema/*.json; Core hospeda os contratos puros para compilador e servidor. */

export type {
  PrivateState,
  PublicState,
  RuleEffect,
  RuleExpression,
  RulesArtifact,
} from '@sistemazero/core/multiplayer'
export {
  KERNEL_ABI,
  parsePrivateStateShape,
  parsePublicStateShape,
  parseRulesArtifactShape,
  RULES_GENERATOR_HASH,
  RULES_SCHEMA_HASH,
} from '@sistemazero/core/multiplayer'
