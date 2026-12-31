import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { RoomRefusal } from '../../../domain/room-refusal'
import { isLockTimeout } from '../../observability/error-fields'
import { authorRoomSlots, rooms } from './schema'
import { isSubjectPurgedError } from './subject-fence'

export type MultiplayerDatabase = PostgresJsDatabase<Record<string, never>>
type Transaction = Parameters<Parameters<MultiplayerDatabase['transaction']>[0]>[0]
export interface RoomLockScope {
  /**
   * MP-09 (Passo 2): o tipo do autor, pelo público da sala (`adult` = `adult_account`, `kids` =
   * `learner_profile`). A trava, os slots e a sala são do autor TIPADO: o mesmo UUID nos dois
   * públicos são dois autores, cada um com as suas três salas.
   */
  authorAudience: 'kids' | 'adult'
  authorProfileId: string
  hostProfileIds: readonly string[]
}

/** O escopo do autor de uma sala gravada (o público dela diz o tipo do autor). */
export function roomAuthorScope(
  room: { audience: 'kids' | 'adult'; authorProfileId: string },
  hostProfileIds: readonly string[],
): RoomLockScope {
  return { authorAudience: room.audience, authorProfileId: room.authorProfileId, hostProfileIds }
}
export function normalizedUuid(value: string): string {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value))
    throw new Error('Identificador de lock inválido.')
  return value.toLowerCase()
}

type ClosedRoomListener = (roomId: string) => void
/** Quem quer saber, depois do commit, das salas que fecharam (por banco: cada app tem o seu). */
const closedRoomListeners = new WeakMap<object, Set<ClosedRoomListener>>()

/**
 * MP-27: avisa, DEPOIS do commit, cada sala com pin de revisão que fechou numa transação de sala
 * (`closeLockedRoom`), para soltar o pin fora da transação. O aviso é só um atalho: a varredura
 * acha as salas fechadas com o pin preso de qualquer jeito. Devolve quem desliga.
 */
export function watchClosedRoomsWithLease(
  db: MultiplayerDatabase,
  listener: ClosedRoomListener,
): () => void {
  const listeners = closedRoomListeners.get(db) ?? new Set<ClosedRoomListener>()
  closedRoomListeners.set(db, listeners)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Quem segurava uma trava de sala quando outra transação desistiu de esperar por ela. */
export interface RoomLockHolder {
  /** Qual das travas da transação: a do autor ou a de um anfitrião. */
  lock: 'author' | 'host'
  /** `pg_stat_activity.state` da sessão que segura (`active`, `idle in transaction`...). */
  state: string | null
  /** No que a sessão que segura está esperando (`IO`/`WalSync`, `Client`/`ClientRead`...). */
  waitEventType: string | null
  waitEvent: string | null
  /** Há quanto tempo a transação que segura está aberta e está no estado de agora (ms). */
  transactionMs: number | null
  stateMs: number | null
  /** O comando em curso (ou o último), com parâmetros (`$1`), cortado: nunca leva valores. */
  statement: string | null
}

/** O que a transação que desistiu (55P03) viu de quem segurava a trava. */
export type RoomLockTimeoutReport =
  | { kind: 'holders'; holders: RoomLockHolder[] }
  | { kind: 'unavailable'; name: string }

type LockTimeoutListener = (report: RoomLockTimeoutReport) => void
const lockTimeoutListeners = new WeakMap<object, Set<LockTimeoutListener>>()

/**
 * Falha de 30/12/2026 (MP-23): a transação de sala que desiste da trava (55P03) não diz quem a
 * segurava; os registros só tinham o nome do erro. Quem assina recebe, logo depois da desistência,
 * o estado no Postgres de cada sessão que segura a trava do autor ou do anfitrião (no que espera,
 * há quanto tempo e o comando, sem valores). O aviso nunca muda o erro de quem desistiu.
 */
export function watchRoomLockTimeouts(
  db: MultiplayerDatabase,
  listener: LockTimeoutListener,
): () => void {
  const listeners = lockTimeoutListeners.get(db) ?? new Set<LockTimeoutListener>()
  lockTimeoutListeners.set(db, listeners)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const authorLockKey = (scope: { authorAudience: string; authorProfileId: string }) =>
  `mp.author:${scope.authorAudience}:${scope.authorProfileId}`
const hostLockKey = (host: string) => `mp.host:${host}`

/**
 * As sessões que seguram as travas consultivas destas chaves agora. A chave `bigint` de
 * `pg_advisory_xact_lock` aparece em `pg_locks` partida em `classid` (32 bits de cima) e `objid`
 * (32 de baixo), com `objsubid = 1`.
 */
async function roomLockHolders(
  db: MultiplayerDatabase,
  keys: readonly { lock: RoomLockHolder['lock']; key: string }[],
): Promise<RoomLockHolder[]> {
  const rows = await db.execute<{
    lock: RoomLockHolder['lock']
    state: string | null
    wait_event_type: string | null
    wait_event: string | null
    transaction_ms: number | null
    state_ms: number | null
    statement: string | null
  }>(sql`
    select k.lock_kind as lock, a.state, a.wait_event_type, a.wait_event,
      (extract(epoch from clock_timestamp() - a.xact_start) * 1000)::integer as transaction_ms,
      (extract(epoch from clock_timestamp() - a.state_change) * 1000)::integer as state_ms,
      left(a.query, 120) as statement
    from unnest(
      array[${sql.join(
        keys.map(({ lock }) => sql`${lock}`),
        sql`, `,
      )}]::text[],
      array[${sql.join(
        keys.map(({ key }) => sql`${key}`),
        sql`, `,
      )}]::text[]
    ) as k(lock_kind, lock_key)
    join pg_locks l on l.locktype = 'advisory' and l.granted and l.objsubid = 1
      and l.classid = ((hashtextextended(k.lock_key, 0) >> 32) & 4294967295)::oid
      and l.objid = (hashtextextended(k.lock_key, 0) & 4294967295)::oid
    join pg_stat_activity a on a.pid = l.pid
    where a.pid <> pg_backend_pid()
    order by a.xact_start
  `)
  return [...rows].map((row) => ({
    lock: row.lock,
    state: row.state,
    waitEventType: row.wait_event_type,
    waitEvent: row.wait_event,
    transactionMs: row.transaction_ms,
    stateMs: row.state_ms,
    statement: row.statement,
  }))
}

/** Internal unit of work, not authorization. Services must prove ownership and rights first. */
export class RoomTransaction {
  private active = true
  private readonly lockedRooms = new Set<string>()
  private lastRoomLock = ''
  /** As salas com pin de revisão fechadas nesta transação (avisadas só depois do commit). */
  readonly closedWithArtifactLease = new Set<string>()
  constructor(
    readonly db: Transaction,
    readonly scope: RoomLockScope,
    readonly slots: readonly (typeof authorRoomSlots.$inferSelect)[],
  ) {}
  assertActive() {
    if (!this.active) throw new Error('A transação de sala já terminou.')
  }
  finish() {
    this.active = false
  }
  assertHost(hostProfileId: string) {
    this.assertActive()
    if (!this.scope.hostProfileIds.includes(normalizedUuid(hostProfileId)))
      throw new Error('Anfitrião fora do escopo de locks.')
  }
  async lockRoom(roomId: string) {
    this.assertActive()
    roomId = normalizedUuid(roomId)
    if (!this.lockedRooms.has(roomId) && roomId < this.lastRoomLock)
      throw new Error('Bloqueie salas distintas em ordem de identificador.')
    const [room] = await this.db
      .select()
      .from(rooms)
      .where(
        and(
          eq(rooms.id, roomId),
          eq(rooms.audience, this.scope.authorAudience),
          eq(rooms.authorProfileId, this.scope.authorProfileId),
          inArray(rooms.hostProfileId, this.scope.hostProfileIds),
        ),
      )
      .for('update')
    if (!room) return null
    if (
      room.authorProfileId !== this.scope.authorProfileId ||
      room.audience !== this.scope.authorAudience
    )
      throw new Error('Autor fora do escopo de locks.')
    this.assertHost(room.hostProfileId)
    this.lockedRooms.add(roomId)
    this.lastRoomLock = roomId > this.lastRoomLock ? roomId : this.lastRoomLock
    return room
  }
  rememberInsertedRoom(roomId: string) {
    this.assertActive()
    this.lockedRooms.add(normalizedUuid(roomId))
  }
  assertRoom(roomId: string) {
    this.assertActive()
    if (!this.lockedRooms.has(normalizedUuid(roomId)))
      throw new Error('A sala precisa ser bloqueada antes da escrita.')
  }
}

/**
 * A transação do Drizzle; se o banco cancelou um comando dela por falta da trava (55P03), quem
 * assina `watchRoomLockTimeouts` recebe quem segurava as travas do escopo, lido logo depois (as
 * sessões que seguram continuam segurando). O erro sobe como veio.
 */
async function roomTransaction<T>(
  db: MultiplayerDatabase,
  scope: Readonly<RoomLockScope>,
  work: (transaction: Transaction) => Promise<T>,
): Promise<T> {
  try {
    return await db.transaction(work)
  } catch (error) {
    const listeners = lockTimeoutListeners.get(db)
    if (listeners?.size && isLockTimeout(error)) {
      const keys = [
        { lock: 'author' as const, key: authorLockKey(scope) },
        ...scope.hostProfileIds.map((host) => ({ lock: 'host' as const, key: hostLockKey(host) })),
      ]
      void roomLockHolders(db, keys)
        .then(
          (holders): RoomLockTimeoutReport => ({ kind: 'holders', holders }),
          (failure): RoomLockTimeoutReport => ({
            kind: 'unavailable',
            name: failure instanceof Error ? failure.name : 'unknown',
          }),
        )
        .then((report) => {
          for (const listener of listeners)
            try {
              listener(report)
            } catch {
              // O diagnóstico nunca troca o erro de quem desistiu.
            }
        })
    }
    throw error
  }
}

export async function withRoomTransaction<T>(
  db: MultiplayerDatabase,
  input: RoomLockScope,
  work: (context: RoomTransaction) => Promise<T>,
  renewal?: 'staging-renewal',
): Promise<T> {
  // Snapshot before awaiting. Hash collisions only serialize unrelated owners, never bypass locks.
  if (input.authorAudience !== 'kids' && input.authorAudience !== 'adult')
    throw new Error('Tipo de autor inválido.')
  const scope = Object.freeze({
    authorAudience: input.authorAudience,
    authorProfileId: normalizedUuid(input.authorProfileId),
    hostProfileIds: Object.freeze([...new Set(input.hostProfileIds.map(normalizedUuid))].sort()),
  })
  if (!scope.hostProfileIds.length || scope.hostProfileIds.length > 4)
    throw new Error('Escopo de anfitriões inválido.')
  let closed = new Set<string>()
  const result = await roomTransaction(db, scope, async (transaction) => {
    // Em staging o commit do diário pode reter a trava do autor por mais de 3 s.
    // A tolerância só vale na primeira espera da renovação, nunca por trava ou por tentativa.
    const extended = renewal === 'staging-renewal'
    const normal = sql`set local lock_timeout='1500ms'`
    await transaction.execute(extended ? sql`set local lock_timeout='3500ms'` : normal)
    await transaction.execute(sql`set local statement_timeout='5000ms'`)
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${authorLockKey(scope)},0))`,
    )
    if (extended) await transaction.execute(normal)
    for (const host of scope.hostProfileIds)
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${hostLockKey(host)},0))`,
      )
    await transaction
      .insert(authorRoomSlots)
      .values(
        [1, 2, 3].map((slot) => ({
          authorAudience: scope.authorAudience,
          profileId: scope.authorProfileId,
          slot,
        })),
      )
      .onConflictDoNothing()
    const slots = await transaction
      .select()
      .from(authorRoomSlots)
      .where(
        and(
          eq(authorRoomSlots.authorAudience, scope.authorAudience),
          eq(authorRoomSlots.profileId, scope.authorProfileId),
        ),
      )
      .orderBy(asc(authorRoomSlots.slot))
      .for('update')
    if (slots.length !== 3) throw new Error('Registro de slots do autor incompleto.')
    const context = new RoomTransaction(transaction, scope, slots)
    // As salas com pin fechadas aqui; avisadas só se a transação der commit (erro não avisa).
    closed = context.closedWithArtifactLease
    try {
      return await work(context)
    } catch (error) {
      // MP-55: o gatilho recusou quem foi excluído (lápide); para quem pediu, é espaço proibido.
      if (isSubjectPurgedError(error)) throw new RoomRefusal('SPACE_FORBIDDEN')
      throw error
    } finally {
      context.finish()
    }
  })
  const listeners = closedRoomListeners.get(db)
  if (listeners?.size && closed.size)
    for (const roomId of closed)
      for (const listener of listeners)
        try {
          listener(roomId)
        } catch {
          // O aviso nunca desfaz o que já foi gravado; a varredura cobre.
        }
  return result
}

/** Quantas vezes a transação de uma sala relê o escopo quando a vez de anfitrião passa no meio. */
const CURRENT_SCOPE_ATTEMPTS = 3

/**
 * A transação de uma sala que já existe, no escopo de travas que o banco tem AGORA (o público e o
 * autor, que não mudam, e o anfitrião de agora). O escopo é lido sem trava, e a vez de anfitrião
 * pode passar adiante (`transferHost`) entre a leitura e as travas: aí a sala sai do escopo lido
 * (`lockRoom` volta `null`) sem ter sumido. Em vez de tratar a sala como inexistente, a leitura e a
 * transação repetem com o anfitrião novo.
 *
 * Antes, a posse que a sala renova a cada 3 s, começada no meio de uma troca, voltava "não é mais
 * sua" e a sala acabava (`lease-lost`) com quem ficou nela (run 52898618997 do CI, a sala online do
 * Turtle no WebKit; `docs/qa/multiplayer/TURTLE-WEBKIT-20261231.md`).
 *
 * - `missing`: a sala não existe;
 * - `moving`: a vez de anfitrião passou adiante em todas as tentativas (passageiro).
 */
export async function withCurrentRoomScope<T>(
  db: MultiplayerDatabase,
  roomId: string,
  work: (context: RoomTransaction, room: typeof rooms.$inferSelect) => Promise<T>,
  renewal?: 'staging-renewal',
): Promise<
  { readonly kind: 'locked'; readonly value: T } | { readonly kind: 'missing' | 'moving' }
> {
  const id = roomId.toLowerCase()
  const read = async () => {
    const [scope] = await db
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(rooms)
      .where(eq(rooms.id, id))
    return scope ?? null
  }
  let scope = await read()
  for (let attempt = 0; attempt < CURRENT_SCOPE_ATTEMPTS; attempt++) {
    if (!scope) return { kind: 'missing' }
    const known = scope
    const result = await withRoomTransaction(
      db,
      roomAuthorScope(known, [known.hostProfileId]),
      async (context) => {
        const room = await context.lockRoom(id)
        return room ? { value: await work(context, room) } : null
      },
      attempt === 0 ? renewal : undefined,
    )
    if (result) return { kind: 'locked', value: result.value }
    scope = await read()
  }
  return scope ? { kind: 'moving' } : { kind: 'missing' }
}
