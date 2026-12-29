import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../db/client'
import { FamilyOrderConflictError, FamilyOrderValidationError } from './ports'

// A porta só captura ações registradas; toda ação nova recebe a MESMA guarda. O serviço
// valida seu DTO próprio, enquanto esta capacidade vincula o corpo JSON exato recebido.
const ActionSchema = z.string().regex(/^[a-z][a-z0-9-]{0,79}$/)
export type FamilyAccountActionName = z.infer<typeof ActionSchema>
export type FamilyAccountActor = Readonly<{
  userId: string
  sessionId: string
  sessionExpiresAt: string
}>
/** Validade de cada conferência da sessão; o `validUntil` do Auth também é de no máximo 2 s. */
export const FAMILY_ACCOUNT_SESSION_WINDOW_MS = 2000
type SessionReader = (request: OwnRegularSessionRequest, remainingMs: number) => Promise<unknown>
/** Outra fonte atual que estreita a sessão (hoje, a família lida no Auth pelo `buyerFamily`). */
export type FamilyAccountRestriction = { assertCurrent(): void; remainingMs(): number }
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
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Settled<V> = { ok: true; value: V } | { ok: false; error: unknown }
/** Espera a leitura sem perder a outra: a sessão e a família são lidas juntas. */
const settle = <V>(read: () => Promise<V>): Promise<Settled<V>> =>
  new Promise<V>((resolve) => resolve(read())).then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  )

/**
 * Sessão própria atual, sem privilégio TEAM; esta capacidade nunca sai do servidor.
 *
 * Cada conferência vale no máximo 2 s (e nunca além do JWT). Um pedido que passa por várias
 * etapas (Auth, Catalog, Members, banco, Payments) não cabe numa conferência só: antes de cada
 * etapa que lê dado privado ou grava, `renew` relê a MESMA sessão no Auth (mesmo ator; a ação e o
 * hash do comando continuam os da captura) e abre uma janela nova a partir dali. Cada etapa
 * continua tendo de terminar dentro da sua janela (`assertCurrent` no fim dela), e nada renova
 * uma capacidade já fechada.
 */
export class CurrentFamilyAccountAuthority {
  #closed = false
  #denied = false
  #last: number
  #lastMono: number
  #started: number
  #startedMono: number
  #deadline: number
  /** A prova atual do Auth (`validUntil`); ausente só durante a primeira leitura. */
  #session: FamilyAccountRestriction | null = null
  #guards: FamilyAccountRestriction[] = []
  private constructor(
    readonly accountId: string,
    private readonly sessionId: string,
    private readonly action: FamilyAccountActionName,
    private readonly hash: string,
    private readonly request: OwnRegularSessionRequest,
    private readonly sessionExpiresAt: number,
    private readonly reader: SessionReader,
    started: number,
    startedMono: number,
    private readonly clock: () => Date,
  ) {
    this.#started = started
    this.#startedMono = startedMono
    this.#deadline = Math.min(started + FAMILY_ACCOUNT_SESSION_WINDOW_MS, sessionExpiresAt)
    this.#last = started
    this.#lastMono = startedMono
  }

  static async capture(input: {
    actor: FamilyAccountActor
    action: string
    body: unknown
    clock: () => Date
    read: SessionReader
  }) {
    const mono = performance.now(),
      started = input.clock().getTime()
    const request = OwnRegularSessionRequestSchema.parse({
      purpose: 'own_regular_session',
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
    })
    const action = ActionSchema.parse(input.action),
      hash = commandHash(action, input.body)
    const current = new CurrentFamilyAccountAuthority(
      request.actor.userId,
      request.actor.sessionId,
      action,
      hash,
      request,
      Date.parse(InstantSchema.parse(input.actor.sessionExpiresAt)),
      input.read,
      started,
      mono,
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
    // Não adota o papel para conceder privilégios; o schema já correlaciona conta e SID.
    current.#session = current.#proof(raw, started, mono)
    current.remainingMs()
    return current
  }

  /** A resposta do Auth para ESTA sessão, presa à janela que começou em `started`/`mono`. */
  #proof(raw: unknown, started: number, mono: number): FamilyAccountRestriction {
    const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!parsed.success || JSON.stringify(parsed.data.request) !== JSON.stringify(this.request))
      throw new FamilyAccountAuthorityUnavailableError()
    if (parsed.data.state !== 'resolved') throw new FamilyAccountAuthorityDeniedError()
    if (Date.parse(parsed.data.checkedAt) > this.#last)
      throw new FamilyAccountAuthorityUnavailableError()
    const until = Date.parse(parsed.data.validUntil)
    return {
      assertCurrent: () => {
        if (this.#last >= until || this.#lastMono - mono >= until - started)
          throw new FamilyAccountAuthorityUnavailableError()
      },
      remainingMs: () => Math.min(until - this.#last, until - started - (this.#lastMono - mono)),
    }
  }

  /** Fecha para sempre; a sessão recusada pelo Auth continua recusa nas conferências seguintes. */
  #fail(error: unknown = new FamilyAccountAuthorityUnavailableError()): never {
    this.#closed = true
    if (error instanceof FamilyAccountAuthorityDeniedError) this.#denied = true
    throw error
  }

  #assertOpen() {
    if (this.#closed)
      throw this.#denied
        ? new FamilyAccountAuthorityDeniedError()
        : new FamilyAccountAuthorityUnavailableError()
  }

  /** Relógio civil e monotônico só andam para a frente; retrocesso fecha para sempre. */
  #advance(at: number, mono: number) {
    this.#assertOpen()
    if (!Number.isFinite(at) || !Number.isFinite(mono) || at < this.#last || mono < this.#lastMono)
      this.#fail()
    this.#last = at
    this.#lastMono = mono
  }

  assertCurrent() {
    const at = this.clock().getTime(),
      mono = performance.now()
    this.#assertOpen()
    if (
      !Number.isFinite(this.#started) ||
      !Number.isFinite(this.#startedMono) ||
      at >= this.#deadline ||
      mono - this.#startedMono >= this.#deadline - this.#started
    )
      this.#fail()
    this.#advance(at, mono)
    try {
      this.#session?.assertCurrent()
      for (const guard of this.#guards) guard.assertCurrent()
    } catch (error) {
      this.#fail(error)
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
      this.#deadline - this.#last,
      this.#deadline - this.#started - (this.#lastMono - this.#startedMono),
    )
    try {
      if (this.#session) remaining = Math.min(remaining, this.#session.remainingMs())
      for (const guard of this.#guards) remaining = Math.min(remaining, guard.remainingMs())
    } catch (error) {
      this.#fail(error)
    }
    if (!Number.isFinite(remaining) || remaining <= 0) this.#fail()
    return Math.max(1, Math.floor(remaining))
  }
  /** Só estreita a sessão original com outra fonte atual; captura os métodos, não um guard substituível. */
  restrictBy(source: FamilyAccountRestriction) {
    this.assertCurrent()
    const assertCurrent = source.assertCurrent.bind(source),
      remainingMs = source.remainingMs.bind(source)
    this.#guards.push({ assertCurrent, remainingMs })
    this.remainingMs()
  }

  /**
   * Nova conferência da MESMA sessão para a próxima etapa, com janela própria de 2 s (nunca além
   * do JWT). A leitura do Auth e a releitura da outra fonte (`refresh`, hoje o `buyerFamily` da
   * mesma família) correm juntas. As restrições anteriores são trocadas pela releitura: quem já
   * estreitou a sessão precisa passar `refresh`, senão a capacidade fecha.
   *
   * Sessão recusada, resposta de outro ator, relógio voltando ou leitura além da nova janela
   * fecham a capacidade. A releitura que falha (família trocada, por exemplo) devolve o erro dela
   * e deixa a janela anterior como estava.
   */
  renew(): Promise<void>
  renew<T extends FamilyAccountRestriction>(refresh: () => Promise<T>): Promise<T>
  async renew<T extends FamilyAccountRestriction>(
    refresh?: () => Promise<T>,
  ): Promise<T | undefined> {
    this.#assertOpen()
    if (this.#guards.length && !refresh) this.#fail()
    const at = this.clock().getTime(),
      mono = performance.now()
    this.#advance(at, mono)
    if (at >= this.sessionExpiresAt) this.#fail()
    const deadline = Math.min(at + FAMILY_ACCOUNT_SESSION_WINDOW_MS, this.sessionExpiresAt)
    const [session, restriction] = await Promise.all([
      settle(() => this.reader(this.request, Math.max(1, Math.floor(deadline - at)))),
      refresh ? settle(refresh) : null,
    ])
    const after = this.clock().getTime(),
      afterMono = performance.now()
    this.#advance(after, afterMono)
    if (after >= deadline || afterMono - mono >= deadline - at || !session.ok) return this.#fail()
    let proof: FamilyAccountRestriction
    try {
      proof = this.#proof(session.value, at, mono)
      proof.assertCurrent()
    } catch (error) {
      return this.#fail(error)
    }
    if (restriction && !restriction.ok) throw restriction.error
    this.#started = at
    this.#startedMono = mono
    this.#deadline = deadline
    this.#session = proof
    this.#guards = []
    if (!restriction) {
      this.remainingMs()
      return undefined
    }
    this.restrictBy(restriction.value)
    return restriction.value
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
          if (write) {
            await budget()
            await tx.execute(sql`set constraints all immediate`)
          }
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
        error instanceof FamilyOrderConflictError ||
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
  ): Promise<CurrentFamilyAccountAuthority>
}
