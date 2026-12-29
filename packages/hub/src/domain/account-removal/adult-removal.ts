import type {
  AdultRemovalPeerReceipt,
  AdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import {
  type AdultRemovalPurpose,
  type AdultRemovalPurposeRequest,
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { DomainError } from '../shared/errors'

export class AdultRemovalPurposeUnavailableError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o propósito de remoção adulta. Tente novamente.')
  }
}
export class AdultRemovalPeerConflictError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PEER_CONFLICT'
  constructor() {
    super('Esta operação de remoção já foi aplicada com outro propósito.')
  }
}
export class AdultRemovalPeerNotConfirmedError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PEER_NOT_CONFIRMED'
  constructor() {
    super('A remoção não está confirmada no Auth com este propósito.')
  }
}

/** Propósito confirmado real do Auth; o par confere correlação, hash e janela (≤2s). */
export interface AdultRemovalPurposeSource {
  read(request: AdultRemovalPurposeRequest): Promise<AdultRemovalPurpose>
}
export interface AdultRemovalPeerRepository {
  purge(
    request: AdultRemovalPeerRequest,
    assertPurposeCurrent: () => number,
  ): Promise<AdultRemovalPeerReceipt>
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
