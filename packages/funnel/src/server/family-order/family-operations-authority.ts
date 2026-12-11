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

const ActionSchema = z.enum([
  'rider-reviews',
  'rider-review-retry',
  'rider-review-end',
  'renewal-reviews',
  'renewal-inspect',
  'renewal-retry',
])
export type FamilyOperationsAction = z.infer<typeof ActionSchema>
const readOnly = (action: FamilyOperationsAction) =>
  action === 'rider-reviews' || action === 'renewal-reviews'
const rolesFor = (action: FamilyOperationsAction): readonly string[] =>
  readOnly(action) || action === 'renewal-inspect' ? TEAM_ROLES : TEAM_ADMIN_ROLES
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export class FamilyOperationsRoleDeniedError extends Error {
  readonly code = 'FAMILY_OPERATIONS_FORBIDDEN'
  constructor() {
    super('Sua conta atual não pode realizar esta conferência.')
  }
}

/** Capacidade de equipe atual, vinculada ao comando; a sessão própria não concede papel TEAM. */
export class CurrentFamilyOperationsAuthority {
  #sessionId: string
  private constructor(
    private readonly current: CurrentFamilyAccountAuthority,
    private readonly action: FamilyOperationsAction,
    private readonly clock: () => Date,
    private readonly role: string,
    sessionId: string,
  ) {
    this.#sessionId = sessionId
  }
  static async capture(input: {
    actor: FamilyAccountActor
    action: FamilyOperationsAction
    body: unknown
    clock: () => Date
    read(request: OwnRegularSessionRequest, remainingMs: number): Promise<unknown>
  }) {
    const action = ActionSchema.parse(input.action)
    let observedRole: string | undefined,
      passwordSet = false
    const current = await CurrentFamilyAccountAuthority.capture({
      ...input,
      action,
      includeAuthentication: true,
      async read(request, remainingMs) {
        const raw = await input.read(request, remainingMs)
        const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
        // capture() correlaciona/valida este MESMO frame antes de a factory usar o papel abaixo.
        if (parsed.success && parsed.data.state === 'resolved') {
          observedRole = parsed.data.role
          passwordSet = parsed.data.authentication?.passwordSet === true
        }
        return raw
      },
    })
    const roles = rolesFor(action)
    if (!observedRole || !passwordSet || !roles.includes(observedRole))
      throw new FamilyOperationsRoleDeniedError()
    if (!readOnly(action)) current.requireRecentAuthentication()
    current.assertCurrent()
    return new CurrentFamilyOperationsAuthority(
      current,
      action,
      input.clock,
      observedRole,
      input.actor.sessionId,
    )
  }
  get actorId() {
    return this.current.accountId
  }
  canPerform(action: FamilyOperationsAction) {
    this.current.assertCurrent()
    return rolesFor(action).includes(this.role)
  }
  /** Somente para o ledger privado da inspeção; não integra o DTO entregue ao navegador. */
  operator(action: FamilyOperationsAction, command: unknown) {
    this.assertFor(action, command)
    return {
      accountId: this.actorId,
      sessionId: this.#sessionId,
      role: z.enum(TEAM_ROLES).parse(this.role),
      at: this.clock(),
    }
  }
  assertFor(action: FamilyOperationsAction, body: unknown) {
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
    if (readOnly(this.action)) throw new FamilyOperationsRoleDeniedError()
    return this.current.write(db, work)
  }
}

export interface FamilyOperationsAuthoritySource {
  capture(
    actor: FamilyAccountActor,
    action: FamilyOperationsAction,
    body: unknown,
  ): Promise<CurrentFamilyOperationsAuthority>
}
