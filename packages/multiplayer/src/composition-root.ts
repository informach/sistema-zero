import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { RoomService } from './application/rooms/room.service'
import { RoomRuntimeStore } from './application/rooms/room-runtime.store'
import type { HostingPolicy } from './domain/ports/hosting-policy.port'
import type { PublicationResolver } from './domain/ports/publication-resolver.port'
import type { RoomArtifactSource } from './domain/ports/room-artifact-source.port'
import { RoomRuntimeFactory } from './infrastructure/colyseus/room-runtime-factory'
import { createRoomsServer, type RoomGateway } from './infrastructure/colyseus/server'
import type { Env } from './infrastructure/config/env'
import type { MultiplayerDatabase } from './infrastructure/persistence/drizzle/transaction'
import { ConstructionTeamPolicy } from './infrastructure/policy/construction-team.policy'
import { UnavailablePublicationResolver } from './infrastructure/publication/unavailable.resolver'
import { UnavailableArtifactSource } from './infrastructure/publication/unavailable-artifacts'
import { loadCommittedKernel } from './infrastructure/simulation/committed-kernel'
import { type KernelPoolOptions, KernelProcessPool } from './infrastructure/simulation/process-pool'
import { SocketAdmission } from './infrastructure/socket/socket-admission'
import { createHttpApi } from './interfaces/http/api'

/** A varredura devolve slots de salas reservadas cujo processo dono nunca chegou. */
const SWEEP_INTERVAL_MS = 5_000

export interface MultiplayerApplication {
  readonly processId: string
  readonly rooms: RoomService
  readonly runtime: RoomRuntimeStore
  /** A sala do Colyseus e a troca de reservas; existe depois de `start()`. */
  readonly gateway: RoomGateway | undefined
  readonly pool: KernelProcessPool | undefined
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(
  env: Env,
  overrides: {
    policy?: HostingPolicy
    publications?: PublicationResolver
    artifacts?: RoomArtifactSource
    kernel?: Partial<Pick<KernelPoolOptions, 'entry' | 'maxProcesses' | 'maxRoomsPerProcess'>>
    /** Só testes: envolve o que a sala grava (banco pendurado ou recusando, por exemplo). */
    wrapRuntimeStore?: (store: RoomRuntimeStore) => RoomRuntimeStore
    clock?: () => Date
    log?: (event: string, details?: Record<string, unknown>) => void
  } = {},
): MultiplayerApplication {
  const log = overrides.log ?? (() => {})
  const client = postgres(env.MP_DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
    onnotice() {},
    // Prazos do lado do banco; o banco que nem responde é coberto pela posse da sala (LeaseGuard),
    // que para de confirmar sem esperar a resposta.
    connect_timeout: 5,
    connection: {
      application_name: 'multiplayer',
      statement_timeout: 5_000,
      idle_in_transaction_session_timeout: 10_000,
    },
  })
  const db: MultiplayerDatabase = drizzle(client)
  const processId = randomUUID()
  const rooms = new RoomService({
    db,
    policy: overrides.policy ?? new ConstructionTeamPolicy(),
    publications: overrides.publications ?? new UnavailablePublicationResolver(),
    clock: overrides.clock ?? (() => new Date()),
    processId,
  })
  const baseRuntime = new RoomRuntimeStore({
    db,
    clock: overrides.clock ?? (() => new Date()),
    processId,
  })
  const runtime = overrides.wrapRuntimeStore?.(baseRuntime) ?? baseRuntime
  let gateway: RoomGateway | undefined
  let pool: KernelProcessPool | undefined
  let roomsServer: Awaited<ReturnType<typeof createRoomsServer>> | undefined
  // MP-20: o bilhete curto de upgrade sai daqui; o socket só entra com ele e a prova da borda.
  const admission = new SocketAdmission(env.INTERNAL_API_TOKEN)
  const handle = createHttpApi({
    rooms,
    connect: async (actor, input) => {
      if (!gateway) throw new Error('Sala ainda não está pronta.')
      const seat = await gateway.connect(actor, input)
      return {
        seat,
        upgradeTicket: admission.issue({
          jti: randomUUID(),
          sub: actor.subjectId.toLowerCase(),
          room: seat.roomId,
          gen: input.generation,
          node: seat.processId,
          sid: seat.sessionId,
        }),
      }
    },
    onRoomClosed: async (roomId) => {
      await gateway?.shutdown(roomId, 'host-closed')
    },
    internalToken: env.INTERNAL_API_TOKEN,
    ready: async () => {
      await client`select 1`
      return true
    },
    onError: (error) =>
      log('http.unexpected_error', {
        name: error instanceof Error ? error.name : 'unknown',
      }),
  })
  let sweep: ReturnType<typeof setInterval> | undefined
  let sweeping: Promise<void> | undefined
  return {
    processId,
    rooms,
    runtime,
    get gateway() {
      return gateway
    },
    get pool() {
      return pool
    },
    async start() {
      const kernel = await loadCommittedKernel()
      pool = new KernelProcessPool({
        kernelPath: kernel.path,
        kernelHash: kernel.hash,
        ...overrides.kernel,
        onEvent: (event) => log(`kernel.${event.type}`, { ...event }),
      })
      roomsServer = await createRoomsServer({
        store: runtime,
        factory: new RoomRuntimeFactory({
          store: runtime,
          artifacts: overrides.artifacts ?? new UnavailableArtifactSource(),
          pool,
        }),
        http: handle,
        admission,
        log,
      })
      gateway = roomsServer.gateway
      await roomsServer.listen(env.PORT, env.HOST)
      sweep = setInterval(() => {
        if (sweeping) return
        sweeping = rooms
          .sweepAbandoned()
          .then(({ closed, failed }) => {
            if (closed) log('rooms.reservations_expired', { closed })
            if (failed) log('rooms.sweep_room_failed', { failed })
          })
          .catch((error) =>
            log('rooms.sweep_failed', { name: error instanceof Error ? error.name : 'unknown' }),
          )
          .finally(() => {
            sweeping = undefined
          })
      }, SWEEP_INTERVAL_MS)
      log('app.started', { port: env.PORT, processId })
    },
    async stop() {
      if (sweep) clearInterval(sweep)
      await roomsServer?.stop()
      await pool?.dispose()
      // A varredura em curso termina antes de o banco fechar; prazo para não travar o desligamento.
      if (sweeping)
        await Promise.race([sweeping, new Promise((resolve) => setTimeout(resolve, 5_000))])
      await client.end({ timeout: 5 })
    },
  }
}
