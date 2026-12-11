import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS, sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../db/client'
import {
  FamilyOrderConflictError,
  FamilyOrderInventoryUnavailableError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
} from './ports'

// A porta só captura ações registradas; toda ação nova recebe a MESMA guarda. O serviço
// valida seu DTO próprio, enquanto esta capacidade vincula o corpo JSON exato recebido.
const ActionSchema = z.string().regex(/^[a-z][a-z0-9-]{0,79}$/)
export type FamilyAccountActionName = z.infer<typeof ActionSchema>
export type FamilyAccountActor = Readonly<{
  userId: string
  sessionId: string
  sessionExpiresAt: string
}>
const commandHash = (action: FamilyAccountActionName, body: unknown) =>
  sha256Hex(JSON.stringify([action, body]))
export class FamilyAccountAuthorityDeniedError extends Error {
  readonly code = 'FAMILY_ACCOUNT_AUTHORITY_DENIED'
  constructor() {
    super('Use sua sessão regular atual para cuidar da cobrança.')
  }
}
export class FamilyAccountAuthorityUnavailableError extends Error {
  readonly code = 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir sua sessão atual antes desta operação.')
  }
}
export class FamilyAccountReauthenticationRequiredError extends Error {
  readonly code = 'PARENT_REAUTH_REQUIRED'
  constructor() {
    super('Confirme sua identidade novamente para continuar.')
  }
}
export type FamilyAccountAssurance = Readonly<{ requireRecentAuthentication?: true }>
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Sessão própria atual, sem privilégio TEAM; esta capacidade nunca sai do servidor. */
export class CurrentFamilyAccountAuthority {
  #closed = false
  #last: number
  #lastMono: number
  #guards: { assertCurrent(): void; remainingMs(): number }[] = []
  #authenticatedUntil: number | null = null
  #authenticationRestricted = false
  private constructor(
    readonly accountId: string,
    private readonly sessionId: string,
    private readonly action: FamilyAccountActionName,
    private readonly hash: string,
    private readonly started: number,
    private readonly startedMono: number,
    private readonly deadline: number,
    private readonly clock: () => Date,
  ) {
    this.#last = started
    this.#lastMono = startedMono
  }

  static async capture(input: {
    actor: FamilyAccountActor
    action: string
    body: unknown
    clock: () => Date
    includeAuthentication?: true
    requireRecentAuthentication?: true
    read(request: OwnRegularSessionRequest, remainingMs: number): Promise<unknown>
  }) {
    const mono = performance.now(),
      started = input.clock().getTime()
    const deadline = Math.min(
      started + 2000,
      Date.parse(InstantSchema.parse(input.actor.sessionExpiresAt)),
    )
    const request = OwnRegularSessionRequestSchema.parse({
      purpose: 'own_regular_session',
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
      ...(input.includeAuthentication || input.requireRecentAuthentication
        ? { includeAuthentication: true }
        : {}),
    })
    const action = ActionSchema.parse(input.action),
      hash = commandHash(action, input.body)
    const current = new CurrentFamilyAccountAuthority(
      request.actor.userId,
      request.actor.sessionId,
      action,
      hash,
      started,
      mono,
      deadline,
      input.clock,
    )
    current.assertCurrent()
    let raw: unknown
    try {
      raw = await input.read(request, current.remainingMs())
    } catch {
      throw new FamilyAccountAuthorityUnavailableError()
    }
    current.assertCurrent()
    const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!parsed.success || JSON.stringify(parsed.data.request) !== JSON.stringify(request))
      throw new FamilyAccountAuthorityUnavailableError()
    if (parsed.data.state !== 'resolved') throw new FamilyAccountAuthorityDeniedError()
    if (Date.parse(parsed.data.checkedAt) > current.#last)
      throw new FamilyAccountAuthorityUnavailableError()
    // Não adota o papel para conceder privilégios; o schema já correlaciona conta e SID.
    const until = Date.parse(parsed.data.validUntil)
    current.restrictBy({
      assertCurrent() {
        if (current.#last >= until || current.#lastMono - mono >= until - started)
          throw new FamilyAccountAuthorityUnavailableError()
      },
      remainingMs: () =>
        Math.min(until - current.#last, until - started - (current.#lastMono - mono)),
    })
    const authenticatedAt = parsed.data.authentication?.authenticatedAt
    if (authenticatedAt)
      current.#authenticatedUntil =
        Date.parse(authenticatedAt) + GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS * 1000
    if (input.requireRecentAuthentication) current.requireRecentAuthentication()
    return current
  }
  /** Usa o fato persistido do Auth; o authTime do JWT não estende nem substitui esta janela. */
  requireRecentAuthentication() {
    this.assertCurrent()
    const until = this.#authenticatedUntil
    if (until === null || !Number.isFinite(until) || until <= this.#last)
      throw new FamilyAccountReauthenticationRequiredError()
    if (!this.#authenticationRestricted) {
      this.#authenticationRestricted = true
      this.restrictBy({
        assertCurrent: () => {
          if (this.#last >= until || this.#lastMono - this.startedMono >= until - this.started)
            throw new FamilyAccountAuthorityUnavailableError()
        },
        remainingMs: () =>
          Math.min(until - this.#last, until - this.started - (this.#lastMono - this.startedMono)),
      })
    }
  }
  assertCurrent() {
    const at = this.clock().getTime(),
      mono = performance.now()
    if (
      this.#closed ||
      !Number.isFinite(this.started) ||
      !Number.isFinite(this.startedMono) ||
      !Number.isFinite(at) ||
      !Number.isFinite(mono) ||
      at < this.#last ||
      mono < this.#lastMono ||
      at >= this.deadline ||
      mono - this.startedMono >= this.deadline - this.started
    ) {
      this.#closed = true
      throw new FamilyAccountAuthorityUnavailableError()
    }
    this.#last = at
    this.#lastMono = mono
    try {
      for (const guard of this.#guards) guard.assertCurrent()
    } catch (error) {
      this.#closed = true
      throw error
    }
  }
  assertAccount(accountId: string) {
    this.assertCurrent()
    if (accountId !== this.accountId) throw new FamilyAccountAuthorityDeniedError()
  }
  assertActor(accountId: string, sessionId: string) {
    this.assertAccount(accountId)
    if (sessionId !== this.sessionId) throw new FamilyAccountAuthorityDeniedError()
  }
  assertFor(action: FamilyAccountActionName, body: unknown = {}) {
    this.assertCurrent()
    if (this.action !== action || this.hash !== commandHash(action, body))
      throw new FamilyAccountAuthorityDeniedError()
  }
  remainingMs() {
    this.assertCurrent()
    let remaining = Math.min(
      this.deadline - this.#last,
      this.deadline - this.started - (this.#lastMono - this.startedMono),
    )
    try {
      for (const guard of this.#guards) remaining = Math.min(remaining, guard.remainingMs())
    } catch (error) {
      this.#closed = true
      throw error
    }
    if (!Number.isFinite(remaining) || remaining <= 0) {
      this.#closed = true
      throw new FamilyAccountAuthorityUnavailableError()
    }
    return Math.max(1, Math.floor(remaining))
  }
  /** Só estreita a sessão original com outra fonte atual; captura os métodos, não um guard substituível. */
  restrictBy(source: { assertCurrent(): void; remainingMs(): number }) {
    this.assertCurrent()
    const assertCurrent = source.assertCurrent.bind(source),
      remainingMs = source.remainingMs.bind(source)
    this.#guards.push({ assertCurrent, remainingMs })
    this.remainingMs()
  }
  async beforeSql(tx: Pick<Database, 'execute'>) {
    const timeout = `${this.remainingMs()}ms`
    await tx.execute(
      sql`select set_config('statement_timeout',${timeout},true),set_config('lock_timeout',${timeout},true)`,
    )
    this.assertCurrent()
  }
  private async transaction<T>(
    db: Database,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
    write: boolean,
  ) {
    this.assertCurrent()
    try {
      const result = await db.transaction(
        async (tx) => {
          const budget = () => this.beforeSql(tx)
          await budget()
          const result = await work(tx, budget)
          await budget()
          if (write) await tx.execute(sql`set constraints all immediate`)
          await budget()
          return result
        },
        {
          isolationLevel: write ? 'read committed' : 'repeatable read',
          accessMode: write ? 'read write' : 'read only',
        },
      )
      this.assertCurrent()
      return result
    } catch (error) {
      this.assertCurrent()
      if (
        error instanceof FamilyAccountAuthorityDeniedError ||
        error instanceof FamilyAccountAuthorityUnavailableError ||
        error instanceof FamilyAccountReauthenticationRequiredError ||
        error instanceof FamilyOrderConflictError ||
        error instanceof FamilyOrderInventoryUnavailableError ||
        error instanceof FamilyOrderNotFoundError ||
        error instanceof FamilyOrderValidationError
      )
        throw error
      throw new FamilyAccountAuthorityUnavailableError()
    }
  }
  read<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    return this.transaction(db, work, false)
  }
  write<T>(db: Database, work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>) {
    return this.transaction(db, work, true)
  }
}
export interface FamilyAccountSessionAuthority {
  capture(
    actor: FamilyAccountActor,
    action: string,
    body: unknown,
    assurance?: FamilyAccountAssurance,
  ): Promise<CurrentFamilyAccountAuthority>
}
