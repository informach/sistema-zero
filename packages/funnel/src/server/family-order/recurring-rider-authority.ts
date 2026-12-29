import { FAMILY_COMMERCE_AUTHORITY_WINDOW_MS } from '@sistemazero/core/family-identity'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  type FamilyAuthority,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
} from './ports'

/** Original Auth window, including the RPC and every SQL wait; never renewed by the store. */
export class CurrentRiderFamilyAuthority {
  #closed = false
  private constructor(
    readonly familyId: string,
    private readonly source: { assertCurrent(): void; remainingMs(): number },
    private readonly startedAt: number,
    private readonly startedMono: number,
    private readonly clock: () => Date,
    private readonly account?: CurrentFamilyAccountAuthority,
  ) {}

  static async capture(
    source: Pick<FamilyAuthority, 'buyerFamily'>,
    accountId: string,
    clock: () => Date,
    familyId?: string,
    account?: CurrentFamilyAccountAuthority,
  ): Promise<CurrentRiderFamilyAuthority> {
    account?.assertAccount(accountId)
    const startedAt = clock().getTime(),
      startedMono = performance.now()
    const proof = await source.buyerFamily(accountId, familyId)
    account?.assertAccount(accountId)
    const authority = new CurrentRiderFamilyAuthority(
      proof.familyId,
      proof,
      startedAt,
      startedMono,
      clock,
      account,
    )
    authority.assertFor(familyId ?? proof.familyId)
    return authority
  }

  assertFor(familyId: string): void {
    this.account?.assertCurrent()
    if (familyId !== this.familyId) throw new FamilyOrderNotFoundError('Família não encontrada.')
    const wall = this.clock().getTime() - this.startedAt
    const mono = performance.now() - this.startedMono
    if (
      this.#closed ||
      !Number.isFinite(wall) ||
      wall < 0 ||
      mono < 0 ||
      Math.max(wall, mono) >= FAMILY_COMMERCE_AUTHORITY_WINDOW_MS
    ) {
      this.#closed = true
      throw new OrderDependencyUnavailableError(
        'P1-02',
        'A conferência familiar venceu antes do efeito.',
      )
    }
    try {
      this.source.assertCurrent()
    } catch (error) {
      this.#closed = true
      throw error
    }
  }

  asOf(): Date {
    this.assertFor(this.familyId)
    return new Date(this.startedAt)
  }

  remainingMs(): number {
    this.assertFor(this.familyId)
    const sourceRemaining = this.source.remainingMs()
    if (!Number.isFinite(sourceRemaining) || sourceRemaining <= 0)
      throw new OrderDependencyUnavailableError('P1-02', 'A janela da fonte familiar não é válida.')
    return Math.max(
      1,
      Math.floor(
        Math.min(
          this.account?.remainingMs() ?? Number.POSITIVE_INFINITY,
          sourceRemaining,
          FAMILY_COMMERCE_AUTHORITY_WINDOW_MS -
            Math.max(this.clock().getTime() - this.startedAt, performance.now() - this.startedMono),
        ),
      ),
    )
  }
}
