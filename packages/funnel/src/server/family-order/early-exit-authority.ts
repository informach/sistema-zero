import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
  type ResolvedOwnRegularSession,
} from '@sistemazero/core/account-session'
import {
  canonicalEarlyExitAcceptance,
  type EarlyExitAcceptanceRecord,
  EarlyExitAcceptanceRecordSchema,
  FamilyEarlyExitRequestSchema,
} from '@sistemazero/core/commerce/family-order'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../db/client'
import { FamilyOrderConflictError, FamilyOrderValidationError } from './ports'
export type EarlyExitAction = 'early-exits' | 'early-exit' | 'early-exit-resume'
export class EarlyExitAuthorityDeniedError extends Error {
  readonly code = 'EARLY_EXIT_AUTHORITY_DENIED'
  constructor() {
    super('Use uma sessão regular própria com a permissão atual da equipe.')
  }
}
export class EarlyExitAuthorityUnavailableError extends Error {
  readonly code = 'EARLY_EXIT_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a autoridade atual antes desta operação.')
  }
}
export type EarlyExitHumanActor = Readonly<{
  userId: string
  sessionId: string
  sessionExpiresAt: string
}>
export function earlyExitActionBody(action: EarlyExitAction, body: unknown) {
  return action === 'early-exit'
    ? FamilyEarlyExitRequestSchema.parse(body)
    : action === 'early-exits'
      ? z.strictObject({ familyId: IdentityUuidSchema }).parse(body)
      : z.strictObject({ operationId: IdentityUuidSchema }).parse(body)
}
const bodyHash = (action: EarlyExitAction, body: unknown) =>
  sha256Hex(JSON.stringify([action, earlyExitActionBody(action, body)]))
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Capacidade local nominal, ligada ao ator+ação+pedido e à janela original; nunca vai ao browser. */
export class CurrentEarlyExitAuthority {
  private last: number
  private lastMonotonic: number
  private closed = false
  private constructor(
    readonly actorId: string,
    readonly action: EarlyExitAction,
    private readonly commandHash: string,
    private readonly frame: ResolvedOwnRegularSession,
    private readonly deadline: number,
    private readonly started: number,
    private readonly startedMonotonic: number,
    private readonly clock: () => Date,
  ) {
    this.last = started
    this.lastMonotonic = startedMonotonic
  }
  static async capture(input: {
    actor: EarlyExitHumanActor
    action: EarlyExitAction
    body: unknown
    clock: () => Date
    read: (request: OwnRegularSessionRequest, remainingMs: number) => Promise<unknown>
  }) {
    const startedMonotonic = performance.now(),
      started = input.clock().getTime(),
      expires = Date.parse(InstantSchema.parse(input.actor.sessionExpiresAt)),
      deadline = Math.min(started + 2000, expires),
      request = OwnRegularSessionRequestSchema.parse({
        purpose: 'own_regular_session',
        actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
      }),
      hash = bodyHash(input.action, input.body)
    if (!Number.isFinite(started) || deadline <= started) throw new EarlyExitAuthorityDeniedError()
    let last = started,
      lastMonotonic = startedMonotonic,
      closed = false
    const observe = () => {
      const at = input.clock().getTime(),
        monotonic = performance.now()
      if (
        closed ||
        !Number.isFinite(startedMonotonic) ||
        !Number.isFinite(at) ||
        !Number.isFinite(monotonic) ||
        at < last ||
        at >= deadline ||
        monotonic < lastMonotonic ||
        monotonic - startedMonotonic >= deadline - started
      ) {
        closed = true
        throw new EarlyExitAuthorityUnavailableError()
      }
      last = at
      lastMonotonic = monotonic
      return at
    }
    observe()
    let raw: unknown
    try {
      const at = observe()
      raw = await input.read(
        request,
        Math.max(
          1,
          Math.floor(
            Math.min(deadline - at, deadline - started - (lastMonotonic - startedMonotonic)),
          ),
        ),
      )
    } catch {
      throw new EarlyExitAuthorityUnavailableError()
    }
    observe()
    const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!parsed.success || JSON.stringify(parsed.data.request) !== JSON.stringify(request))
      throw new EarlyExitAuthorityUnavailableError()
    if (parsed.data.state === 'denied') throw new EarlyExitAuthorityDeniedError()
    const frame = parsed.data,
      roles: readonly string[] = input.action === 'early-exits' ? TEAM_ROLES : TEAM_ADMIN_ROLES
    if (!roles.includes(frame.role)) throw new EarlyExitAuthorityDeniedError()
    if (Date.parse(frame.checkedAt) > observe() || Date.parse(frame.validUntil) <= last)
      throw new EarlyExitAuthorityUnavailableError()
    const current = new CurrentEarlyExitAuthority(
      request.actor.userId,
      input.action,
      hash,
      frame,
      Math.min(deadline, Date.parse(frame.validUntil)),
      started,
      startedMonotonic,
      input.clock,
    )
    current.last = last
    current.lastMonotonic = lastMonotonic
    current.assertCurrent()
    return current
  }
  assertCurrent() {
    const at = this.clock().getTime(),
      monotonic = performance.now()
    if (
      this.closed ||
      !Number.isFinite(at) ||
      !Number.isFinite(monotonic) ||
      at < this.last ||
      at < this.started ||
      at >= this.deadline ||
      monotonic < this.lastMonotonic ||
      monotonic - this.startedMonotonic >= this.deadline - this.started
    ) {
      this.closed = true
      throw new EarlyExitAuthorityUnavailableError()
    }
    this.last = at
    this.lastMonotonic = monotonic
    return at
  }
  assertFor(action: EarlyExitAction, body: unknown) {
    this.assertCurrent()
    if (this.action !== action || this.commandHash !== bodyHash(action, body))
      throw new EarlyExitAuthorityDeniedError()
  }
  async beforeSql(tx: Pick<Database, 'execute'>) {
    const at = this.assertCurrent(),
      remaining = Math.max(
        1,
        Math.floor(
          Math.min(
            this.deadline - at,
            this.deadline - this.started - (this.lastMonotonic - this.startedMonotonic),
          ),
        ),
      )
    await tx.execute(
      sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
    )
    this.assertCurrent()
  }
  private async transaction<T>(
    db: Database,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
    readOnly: boolean,
  ) {
    this.assertCurrent()
    try {
      const result = await db.transaction(
        async (tx) => {
          const budget = () => this.beforeSql(tx)
          await budget()
          const value = await work(tx, budget)
          await budget()
          if (!readOnly) await tx.execute(sql`set constraints all immediate`)
          await budget()
          this.assertCurrent()
          return value
        },
        {
          isolationLevel: readOnly ? 'repeatable read' : 'read committed',
          accessMode: readOnly ? 'read only' : 'read write',
        },
      )
      this.assertCurrent()
      return result
    } catch (error) {
      if (
        error instanceof EarlyExitAuthorityDeniedError ||
        error instanceof EarlyExitAuthorityUnavailableError ||
        error instanceof FamilyOrderConflictError ||
        error instanceof FamilyOrderValidationError
      )
        throw error
      throw new EarlyExitAuthorityUnavailableError()
    }
  }
  read<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    return this.transaction(db, work, true)
  }
  write<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    return this.transaction(db, work, false)
  }
  acceptance(input: {
    command: EarlyExitAcceptanceRecord['command']
    familyId: string
    endsAt: string
    basis: EarlyExitAcceptanceRecord['basis']
  }): EarlyExitAcceptanceRecord {
    this.assertFor('early-exit', input.command)
    const record = EarlyExitAcceptanceRecordSchema.parse({
      kind: 'family_early_exit_acceptance_v2',
      ...input,
      acceptedAt: new Date(this.assertCurrent()).toISOString(),
      operator: {
        accountId: this.actorId,
        role: this.frame.role,
        userVersion: this.frame.userVersion,
        checkedAt: this.frame.checkedAt,
        validUntil: new Date(this.deadline).toISOString(),
        sourceHash: sha256Hex(JSON.stringify(this.frame)),
      },
      recordHash: '0'.repeat(64),
    })
    return { ...record, recordHash: sha256Hex(canonicalEarlyExitAcceptance(record)) }
  }
}
export interface EarlyExitHumanAuthority {
  capture(
    actor: EarlyExitHumanActor,
    action: EarlyExitAction,
    body: unknown,
  ): Promise<CurrentEarlyExitAuthority>
}
