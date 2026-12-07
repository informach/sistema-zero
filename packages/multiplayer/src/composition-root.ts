import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { RoomService } from './application/rooms/room.service'
import type { HostingPolicy } from './domain/ports/hosting-policy.port'
import type { PublicationResolver } from './domain/ports/publication-resolver.port'
import type { Env } from './infrastructure/config/env'
import type { MultiplayerDatabase } from './infrastructure/persistence/drizzle/transaction'
import { ConstructionTeamPolicy } from './infrastructure/policy/construction-team.policy'
import { UnavailablePublicationResolver } from './infrastructure/publication/unavailable.resolver'
import { createHttpApi } from './interfaces/http/api'

/** A varredura devolve slots de salas reservadas cujo processo dono nunca chegou. */
const SWEEP_INTERVAL_MS = 5_000

export interface MultiplayerApplication {
  readonly processId: string
  readonly rooms: RoomService
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(
  env: Env,
  overrides: {
    policy?: HostingPolicy
    publications?: PublicationResolver
    clock?: () => Date
    log?: (event: string, details?: Record<string, unknown>) => void
  } = {},
): MultiplayerApplication {
  const log = overrides.log ?? (() => {})
  const client = postgres(env.MP_DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
    onnotice() {},
    connection: { application_name: 'multiplayer' },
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
  const handle = createHttpApi({
    rooms,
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
  let server: ReturnType<typeof Bun.serve> | undefined
  let sweep: ReturnType<typeof setInterval> | undefined
  let sweeping: Promise<void> | undefined
  return {
    processId,
    rooms,
    async start() {
      server = Bun.serve({
        hostname: env.HOST,
        port: env.PORT,
        maxRequestBodySize: 8 * 1024,
        fetch: handle,
      })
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
      log('app.started', { port: server.port, processId })
    },
    async stop() {
      if (sweep) clearInterval(sweep)
      await server?.stop(true)
      // A varredura em curso termina antes de o banco fechar; prazo para não travar o desligamento.
      if (sweeping)
        await Promise.race([sweeping, new Promise((resolve) => setTimeout(resolve, 5_000))])
      await client.end({ timeout: 5 })
    },
  }
}
