import {
  type OwnRegularSessionRequest,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { Database } from '../../db/client'
import {
  CurrentFamilyAccountAuthority,
  type FamilyAccountActor,
  FamilyAccountAuthorityUnavailableError,
} from './account-authority'

export type RiderReviewAction = 'rider-reviews' | 'rider-review-retry' | 'rider-review-end'
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export class RiderReviewRoleDeniedError extends Error {
  readonly code = 'RIDER_REVIEW_FORBIDDEN'
  constructor() {
    super('Sua conta atual não pode realizar esta conferência.')
  }
}

/** Capacidade de equipe atual, vinculada ao comando; a sessão própria não concede papel TEAM. */
export class CurrentRiderReviewAuthority {
  private constructor(
    private readonly current: CurrentFamilyAccountAuthority,
    private readonly action: RiderReviewAction,
    private readonly clock: () => Date,
    private readonly role: string,
  ) {}
  static async capture(input: {
    actor: FamilyAccountActor
    action: RiderReviewAction
    body: unknown
    clock: () => Date
    read(request: OwnRegularSessionRequest, remainingMs: number): Promise<unknown>
  }) {
    let observedRole: string | undefined
    const current = await CurrentFamilyAccountAuthority.capture({
      ...input,
      async read(request, remainingMs) {
        const raw = await input.read(request, remainingMs)
        const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
        // capture() correlaciona/valida este MESMO frame antes de a factory usar o papel abaixo.
        if (parsed.success && parsed.data.state === 'resolved') observedRole = parsed.data.role
        return raw
      },
    })
    const roles: readonly string[] =
      input.action === 'rider-reviews' ? TEAM_ROLES : TEAM_ADMIN_ROLES
    if (!observedRole || !roles.includes(observedRole)) throw new RiderReviewRoleDeniedError()
    current.assertCurrent()
    return new CurrentRiderReviewAuthority(current, input.action, input.clock, observedRole)
  }
  get actorId() {
    return this.current.accountId
  }
  assertFor(action: RiderReviewAction, body: unknown) {
    this.current.assertFor(action, body)
  }
  assertCurrent() {
    this.current.assertCurrent()
  }
  remainingMs() {
    return this.current.remainingMs()
  }
  acceptance(action: 'rider-review-retry' | 'rider-review-end', command: unknown) {
    this.assertFor(action, command)
    return {
      actorAccountId: this.actorId,
      actorRole: z.enum(['admin', 'superadmin']).parse(this.role),
      acceptedAt: this.clock(),
    }
  }
  /** Intersecta a fonte privada com a MESMA janela, inclusive o tempo já gasto no RPC. */
  async observe<T extends { checkedAt: string; validUntil: string }>(
    read: (remainingMs: number) => Promise<T>,
  ): Promise<T> {
    this.current.assertCurrent()
    const started = this.clock().getTime(),
      mono = performance.now()
    const value = await read(this.current.remainingMs())
    this.current.assertCurrent()
    const until = Date.parse(value.validUntil),
      checked = Date.parse(value.checkedAt)
    const remaining = () =>
      Math.min(until - this.clock().getTime(), until - started - (performance.now() - mono))
    this.current.restrictBy({
      assertCurrent: () => {
        if (
          !Number.isFinite(until) ||
          !Number.isFinite(checked) ||
          checked > this.clock().getTime() ||
          remaining() <= 0
        )
          throw new FamilyAccountAuthorityUnavailableError()
      },
      remainingMs: remaining,
    })
    return value
  }
  read<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    return this.current.read(db, work)
  }
  write<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    if (this.action === 'rider-reviews') throw new RiderReviewRoleDeniedError()
    return this.current.write(db, work)
  }
}

export interface RiderReviewAuthoritySource {
  capture(
    actor: FamilyAccountActor,
    action: RiderReviewAction,
    body: unknown,
  ): Promise<CurrentRiderReviewAuthority>
}
