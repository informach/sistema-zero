import type { CreateAssurancePolicyCommand } from '@sistemazero/core/assurance'
import { CreateAssurancePolicyCommandSchema } from '@sistemazero/core/assurance'
import { DomainError } from '@sistemazero/core/errors'
import { sha256Hex } from '@sistemazero/core/security'

export function assurancePolicyHash(input: CreateAssurancePolicyCommand): string {
  const command = CreateAssurancePolicyCommandSchema.parse(input)
  return sha256Hex(
    JSON.stringify({
      purpose: command.purpose,
      subjectKind: command.subjectKind,
      policyVersion: command.policyVersion,
      rules: {
        methods: [...command.rules.methods].sort(),
        allowedAgeBands: [...command.rules.allowedAgeBands].sort(),
        maxValiditySeconds: command.rules.maxValiditySeconds,
        onInconclusive: command.rules.onInconclusive,
        rationale: command.rules.rationale,
      },
    }),
  )
}

export type AssurancePolicyErrorCode =
  | 'ASSURANCE_POLICY_NOT_FOUND'
  | 'ASSURANCE_POLICY_CONFLICT'
  | 'ASSURANCE_POLICY_REVIEW_REQUIRED'
  | 'ASSURANCE_POLICY_INTEGRITY_ERROR'
const messages: Record<AssurancePolicyErrorCode, string> = {
  ASSURANCE_POLICY_NOT_FOUND: 'Política de aferição não encontrada.',
  ASSURANCE_POLICY_CONFLICT:
    'A política mudou ou o pedido corresponde a outra operação. Atualize a revisão.',
  ASSURANCE_POLICY_REVIEW_REQUIRED: 'Revise as regras e o hash atual antes de publicar.',
  ASSURANCE_POLICY_INTEGRITY_ERROR:
    'A política não possui regras e recibo de revisão consistentes.',
}
export class AssurancePolicyCommandError extends DomainError {
  constructor(readonly code: AssurancePolicyErrorCode) {
    super(messages[code])
  }
}
