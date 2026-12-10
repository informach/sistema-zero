import { randomUUID } from 'node:crypto'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { compileSavedMultiplayerProject } from '@sistemazero/studio/multiplayer-saved-project'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { RoomRecoveryService } from './application/recovery/recover-room.service'
import { RoomService } from './application/rooms/room.service'
import { RoomRuntimeStore } from './application/rooms/room-runtime.store'
import type { CheckpointBlobStore } from './domain/ports/checkpoint-blob-store.port'
import type { HostingPolicy } from './domain/ports/hosting-policy.port'
import type { RoomArtifactSource } from './domain/ports/room-artifact-source.port'
import type { RoomOriginResolver } from './domain/ports/room-origin-resolver.port'
import { RoomRefusal } from './domain/room-refusal'
import {
  type RoomRecoveryStorage,
  RoomRuntimeFactory,
} from './infrastructure/colyseus/room-runtime-factory'
import { createRoomsServer, type RoomGateway } from './infrastructure/colyseus/server'
import type { Env } from './infrastructure/config/env'
import { DurableRoomArtifacts } from './infrastructure/origin/durable-room-artifacts'
import { RoomOriginRouter } from './infrastructure/origin/room-origin.router'
import { SavedProjectResolver } from './infrastructure/origin/saved-project.resolver'
import { SavedProjectArtifacts } from './infrastructure/origin/saved-project-artifacts'
import { roomOriginKey } from './infrastructure/persistence/drizzle/room-origin'
import type { MultiplayerDatabase } from './infrastructure/persistence/drizzle/transaction'
import { ConstructionTeamPolicy } from './infrastructure/policy/construction-team.policy'
import { loadCommittedKernel } from './infrastructure/simulation/committed-kernel'
import { type KernelPoolOptions, KernelProcessPool } from './infrastructure/simulation/process-pool'
import { SocketAdmission } from './infrastructure/socket/socket-admission'
import { FileCheckpointStore } from './infrastructure/storage/file-checkpoint-store'
import { JournalCipher, parseJournalKeys } from './infrastructure/storage/journal-cipher'
import { R2CheckpointStore } from './infrastructure/storage/r2-checkpoint-store'
import { createHttpApi } from './interfaces/http/api'

/** A varredura devolve slots de salas reservadas cujo processo dono nunca chegou. */
const SWEEP_INTERVAL_MS = 5_000
/** A cada quanto as regras de projetos salvos sem sala aberta saem da memória. */
const ARTIFACT_SWEEP_INTERVAL_MS = 30_000

export interface MultiplayerApplication {
  readonly processId: string
  readonly rooms: RoomService
  readonly runtime: RoomRuntimeStore
  /** A sala do Colyseus e a troca de reservas; existe depois de `start()`. */
  readonly gateway: RoomGateway | undefined
  readonly pool: KernelProcessPool | undefined
  /** A retomada (6.5); `undefined` sem armazenamento privado (nada durável). */
  readonly recovery: RoomRecoveryService | undefined
  start(): Promise<void>
  stop(): Promise<void>
}

export interface MultiplayerOverrides {
  policy?: HostingPolicy
  /** Só testes: a fonte da origem (a de produção é o roteador por tipo). */
  origins?: RoomOriginResolver
  artifacts?: RoomArtifactSource
  kernel?: Partial<Pick<KernelPoolOptions, 'entry' | 'maxProcesses' | 'maxRoomsPerProcess'>>
  /** Só testes: envolve o que a sala grava (banco pendurado ou recusando, por exemplo). */
  wrapRuntimeStore?: (store: RoomRuntimeStore) => RoomRuntimeStore
  clock?: () => Date
  log?: (event: string, details?: Record<string, unknown>) => void
  /** Só testes: o armazenamento privado da retomada (o de produção é o bucket do R2). */
  checkpoints?: CheckpointBlobStore
}

/** O armazenamento dos objetos da retomada: R2 privado, diretório local fora da produção, ou nada. */
function checkpointStore(env: Env, override?: CheckpointBlobStore): CheckpointBlobStore | null {
  if (override) return override
  if (
    env.MP_CHECKPOINT_R2_BUCKET &&
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY
  )
    return new R2CheckpointStore({
      bucket: env.MP_CHECKPOINT_R2_BUCKET,
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    })
  if (env.MP_CHECKPOINT_DIR && env.NODE_ENV !== 'production')
    return new FileCheckpointStore(env.MP_CHECKPOINT_DIR)
  return null
}

export function createApplication(
  env: Env,
  overrides: MultiplayerOverrides = {},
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
  // A origem "projeto salvo" (Etapa 6.4): a cópia selada lida nos endereços que o BFF assinou,
  // conferida e compilada aqui. Sem a base do armazenamento, o tipo fica recusado. A publicação
  // não tem fonte até a MP-27.
  const savedArtifacts = new SavedProjectArtifacts()
  const savedProject = env.MP_SAVED_PROJECT_STORAGE_BASE_URL
    ? new SavedProjectResolver({
        storageBase: new URL(env.MP_SAVED_PROJECT_STORAGE_BASE_URL),
        allowLoopbackHttp: env.NODE_ENV !== 'production',
        kernelHash: COMMITTED_KERNEL_HASH,
        compile: compileSavedMultiplayerProject,
        artifacts: savedArtifacts,
        onUnavailable: (name) => log('origin.saved_project_unavailable', { name }),
      })
    : undefined
  const rooms = new RoomService({
    db,
    policy: overrides.policy ?? new ConstructionTeamPolicy(),
    origins: overrides.origins ?? new RoomOriginRouter({ savedProject }),
    clock: overrides.clock ?? (() => new Date()),
    processId,
  })
  const baseRuntime = new RoomRuntimeStore({
    db,
    clock: overrides.clock ?? (() => new Date()),
    processId,
  })
  const runtime = overrides.wrapRuntimeStore?.(baseRuntime) ?? baseRuntime
  // A retomada (6.5): objetos cifrados com o anel de chaves próprio do diário (a primeira cifra, as
  // anteriores decifram). Sem armazenamento ou sem chaves, nada é durável e a sala sem dono fecha.
  const blobs = checkpointStore(env, overrides.checkpoints)
  const cipher = env.MP_JOURNAL_KEYS
    ? new JournalCipher(parseJournalKeys(env.MP_JOURNAL_KEYS))
    : null
  const recoveryStorage: RoomRecoveryStorage | undefined =
    blobs && cipher
      ? {
          blobs,
          cipher,
          artifacts: new DurableRoomArtifacts({ blobs, cipher, saved: savedArtifacts }),
        }
      : undefined
  let recovery: RoomRecoveryService | undefined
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
    // O jogo da sala do projeto salvo, só para quem tem lugar (o projeto e as regras conferidos).
    artifact: async (actor, roomId) => {
      const origin = await rooms.seatedOrigin(actor, roomId)
      const artifact = savedArtifacts.artifact(origin)
      if (!artifact) throw new RoomRefusal('OWNERSHIP_UNRESOLVED')
      return {
        project: artifact.project,
        rules: artifact.rules,
        declarationRules: artifact.declarationRules,
      }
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
  let artifactSweep: ReturnType<typeof setInterval> | undefined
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
    get recovery() {
      return recovery
    },
    async start() {
      const kernel = await loadCommittedKernel()
      pool = new KernelProcessPool({
        kernelPath: kernel.path,
        kernelHash: kernel.hash,
        ...overrides.kernel,
        onEvent: (event) => log(`kernel.${event.type}`, { ...event }),
      })
      const factory = new RoomRuntimeFactory({
        store: runtime,
        artifacts: overrides.artifacts ?? savedArtifacts,
        pool,
        recovery: recoveryStorage,
        clock: overrides.clock,
      })
      roomsServer = await createRoomsServer({
        store: runtime,
        factory,
        http: handle,
        admission,
        log,
      })
      gateway = roomsServer.gateway
      const opened = roomsServer.gateway
      if (recoveryStorage)
        recovery = new RoomRecoveryService({
          store: runtime,
          factory,
          blobs: recoveryStorage.blobs,
          cipher: recoveryStorage.cipher,
          adopt: (recovered) => opened.adopt(recovered),
          log,
        })
      await roomsServer.listen(env.PORT, env.HOST)
      sweep = setInterval(() => {
        if (sweeping) return
        const recover = recovery
        sweeping = rooms
          .sweepAbandoned(
            recover ? (roomId, generation) => recover.recoverRoom(roomId, generation) : undefined,
          )
          .then(({ closed, failed, recovered }) => {
            if (closed) log('rooms.reservations_expired', { closed })
            if (recovered) log('rooms.recovered', { recovered })
            if (failed) log('rooms.sweep_room_failed', { failed })
          })
          .catch((error) =>
            log('rooms.sweep_failed', { name: error instanceof Error ? error.name : 'unknown' }),
          )
          .finally(() => {
            sweeping = undefined
          })
      }, SWEEP_INTERVAL_MS)
      artifactSweep = setInterval(() => {
        void rooms
          .openSavedProjectOrigins()
          .then((origins) =>
            savedArtifacts.retainOnly(
              origins.map(roomOriginKey),
              (overrides.clock ?? (() => new Date()))(),
            ),
          )
          .catch((error) =>
            log('rooms.artifact_sweep_failed', {
              name: error instanceof Error ? error.name : 'unknown',
            }),
          )
      }, ARTIFACT_SWEEP_INTERVAL_MS)
      log('app.started', { port: env.PORT, processId })
    },
    async stop() {
      if (sweep) clearInterval(sweep)
      if (artifactSweep) clearInterval(artifactSweep)
      await roomsServer?.stop()
      await pool?.dispose()
      // A varredura em curso termina antes de o banco fechar; prazo para não travar o desligamento.
      if (sweeping)
        await Promise.race([sweeping, new Promise((resolve) => setTimeout(resolve, 5_000))])
      await client.end({ timeout: 5 })
    },
  }
}
