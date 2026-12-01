import {
  type AdultRemovalPurpose,
  type AdultRemovalPurposeRequest,
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { DomainError } from '@sistemazero/core/errors'
import { sha256Hex } from '@sistemazero/core/security'

export class AdultRemovalPurposeUnavailableError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o propósito de remoção adulta. Tente novamente.')
  }
}
export function captureAdultRemovalPurpose(
  input: AdultRemovalPurpose,
  expectedInput: AdultRemovalPurposeRequest,
  clock: () => Date,
) {
  try {
    const expected = AdultRemovalPurposeRequestSchema.parse(expectedInput),
      facts = AdultRemovalPurposeSchema.parse(input),
      started = clock().getTime(),
      checkedAt = Date.parse(facts.checkedAt),
      deadline = Date.parse(facts.validUntil)
    if (
      JSON.stringify(facts.request) !== JSON.stringify(expected) ||
      facts.snapshotHash !== sha256Hex(canonicalAdultRemovalPurpose(facts)) ||
      !Number.isFinite(started) ||
      checkedAt > started ||
      deadline <= started
    )
      throw new AdultRemovalPurposeUnavailableError()
    Object.freeze(facts.request.target)
    if (facts.confirmation) {
      Object.freeze(facts.confirmation.target)
      Object.freeze(facts.confirmation.counts)
      Object.freeze(facts.confirmation)
    }
    const assertCurrent = () => {
      const at = clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new AdultRemovalPurposeUnavailableError()
      return at
    }
    assertCurrent()
    return { facts, assertCurrent }
  } catch {
    throw new AdultRemovalPurposeUnavailableError()
  }
}
