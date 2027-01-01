import { randomUUID } from 'node:crypto'
import { parseKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { compileSavedMultiplayerProject } from '@sistemazero/studio/multiplayer-saved-project'
import { createServerPythonParser } from '@sistemazero/studio/server-python-parser'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { z } from 'zod'
import { RequestBudgets } from './application/abuse/request-budgets'
import { AdminRoomsService } from './application/admin/admin-rooms.service'
import { InvitationService } from './application/invitations/invitation.service'
import {
  acceptRequestId,
  REQUEST_ID_HEADER,
  requestIdHeaders,
  withRequestId,
  withRequestIdField,
} from './application/observability/request-context'
import { type CapacityAlert, CapacityMonitor } from './application/operations/capacity-monitor'
import {
  type ActiveCapacity,
  type CapacityNode,
  CapacityPolicy,
  CERTIFIED_CAPACITY,
  resolveActiveCapacity,
} from './application/operations/capacity-policy'
import { CapacityReportService } from './application/operations/capacity-report.service'
import { CLOCK_SKEW_CHECK_INTERVAL_MS, ClockSkewWatch } from './application/operations/clock-skew'
import {
  type DrainingRoom,
  type DrainReport,
  HandOffRefused,
  NodeDrainService,
} from './application/operations/drain-node.service'
import { NodeRoutingService } from './application/operations/node-routing.service'
import { redactingLog } from './application/privacy/log-redaction'
import { SubjectPurgeService } from './application/privacy/purge.service'
import { PrivacyRetentionService } from './application/privacy/retention.service'
import {
  CHECKPOINT_FORMAT_VERSION,
  JOURNAL_STORAGE_VERSION,
} from './application/recovery/checkpoint.service'
import { JournalRetentionService } from './application/recovery/journal-retention.service'
import { RoomRecoveryService } from './application/recovery/recover-room.service'
import { ArtifactLeaseService } from './application/rooms/artifact-lease.service'
import { PublicationWithdrawalService } from './application/rooms/publication-withdrawal.service'
import { RevocationService } from './application/rooms/revocation.service'
import { RoomService } from './application/rooms/room.service'
import { RoomRightsService } from './application/rooms/room-rights.service'
import { RoomRuntimeStore } from './application/rooms/room-runtime.store'
import { SchoolRoomsService } from './application/school/school-rooms.service'
import { GuardianRoomsService } from './application/supervision/guardian-rooms.service'
import { type CheckpointBlobStore, canListBlobs } from './domain/ports/checkpoint-blob-store.port'
import type { HostingPolicy } from './domain/ports/hosting-policy.port'
import type { HostingRightsReader } from './domain/ports/hosting-rights.port'
import type { PlayPeople } from './domain/ports/play-people.port'
import type { PresenceStore } from './domain/ports/presence-store.port'
import type { PublicationVisibility } from './domain/ports/publication-visibility.port'
import type { RoomArtifactLeases } from './domain/ports/room-artifact-lease.port'
import type { RoomArtifactSource } from './domain/ports/room-artifact-source.port'
import type { RoomOriginResolver } from './domain/ports/room-origin-resolver.port'
import type { SchoolPlay } from './domain/ports/school-play.port'
import { RoomRefusal } from './domain/room-refusal'
import type { RoomObserver } from './infrastructure/colyseus/authoritative-room'
import {
  type RoomRecoveryStorage,
  RoomRuntimeFactory,
} from './infrastructure/colyseus/room-runtime-factory'
import { createRoomsServer, type RoomGateway } from './infrastructure/colyseus/server'
import type { Env } from './infrastructure/config/env'
import { errorLogFields } from './infrastructure/observability/error-fields'
import { MultiplayerMetrics } from './infrastructure/observability/metrics'
import { containerResources, type ResourceSample } from './infrastructure/observability/resources'
import { Tracer } from './infrastructure/observability/tracing'
import { UsageLedger } from './infrastructure/observability/usage-ledger'
import { DurableRoomArtifacts } from './infrastructure/origin/durable-room-artifacts'
import { PublicationOriginSource } from './infrastructure/origin/publication.resolver'
import { RoomOriginRouter } from './infrastructure/origin/room-origin.router'
import { SavedProjectResolver } from './infrastructure/origin/saved-project.resolver'
import { SavedProjectArtifacts } from './infrastructure/origin/saved-project-artifacts'
import { SchoolLessonDraftResolver } from './infrastructure/origin/school-lesson-draft.resolver'
import { StudioRuntimeRoomLeases } from './infrastructure/origin/studio-runtime-room-leases'
import { roomOriginKey } from './infrastructure/persistence/drizzle/room-origin'
import {
  type MultiplayerDatabase,
  watchClosedRoomsWithLease,
  watchRoomLockTimeouts,
} from './infrastructure/persistence/drizzle/transaction'
import { ConstructionTeamPolicy } from './infrastructure/policy/construction-team.policy'
import { InstitutionsSchoolPlay } from './infrastructure/policy/institutions-school-play'
import {
  HostOrTeamSeats,
  MembersHostingPolicy,
} from './infrastructure/policy/members-hosting.policy'
import { MembersHostingRights } from './infrastructure/policy/members-hosting-rights'
import { MembersPlayPeople } from './infrastructure/policy/members-play-people'
import { SchoolHostingPolicy } from './infrastructure/policy/school-hosting.policy'
import { NodeHeartbeat } from './infrastructure/presence/node-heartbeat'
import {
  advertisedNodeAddress,
  type NodeAnnouncement,
  NodeRegistry,
  type NodeState,
  type TrustedNodeRoute,
} from './infrastructure/presence/node-registry'
import { RedisPresenceStore } from './infrastructure/presence/redis'
import { loadCommittedKernel } from './infrastructure/simulation/committed-kernel'
import { type KernelPoolOptions, KernelProcessPool } from './infrastructure/simulation/process-pool'
import { SocketAdmission } from './infrastructure/socket/socket-admission'
import { countingCheckpointStore } from './infrastructure/storage/counting-checkpoint-store'
import { FileCheckpointStore } from './infrastructure/storage/file-checkpoint-store'
import { JournalCipher, parseJournalKeys } from './infrastructure/storage/journal-cipher'
import { R2CheckpointStore } from './infrastructure/storage/r2-checkpoint-store'
import { StudioRuntimeWorldMapClient } from './infrastructure/world3d/studio-runtime-world-map.client'
import { World3dMapPreparation } from './infrastructure/world3d/world3d-map-preparation'
import { createHttpApi, FORWARDED_HEADER } from './interfaces/http/api'
import { createSchoolApi } from './interfaces/http/school-api'
import { createSupervisionApi } from './interfaces/http/supervision-api'

/** A varredura devolve slots de salas reservadas cujo processo dono nunca chegou. */
const SWEEP_INTERVAL_MS = 5_000
/** A cada quanto as regras de projetos salvos sem sala aberta saem da memória. */
const ARTIFACT_SWEEP_INTERVAL_MS = 30_000
/** MP-27: a cada quanto os pins das revisões são soltos (salas fechadas) e renovados (abertas). */
const ARTIFACT_LEASE_SWEEP_INTERVAL_MS = 30_000
/** A retenção do diário (6.5): salas fechadas há mais de um dia e compactação das abertas. */
const RETENTION_SWEEP_INTERVAL_MS = 10 * 60_000
/**
 * MP-55: a fila da exclusão (lápide sem primeiro apagamento, segunda varredura vencida, cópia fora
 * do banco) a cada minuto; a guarda dos registros por prazo a cada hora; a volta das lápides
 * copiadas (depois de restaurar um backup) na subida e a cada 6 h.
 */
const PURGE_SWEEP_INTERVAL_MS = 60_000
const PRIVACY_RETENTION_INTERVAL_MS = 60 * 60_000
const TOMBSTONE_RECONCILE_INTERVAL_MS = 6 * 60 * 60_000
/** MP-54: a cada quanto o consumo do contêiner é lido (CPU e memória integrada no tempo). */
const USAGE_SAMPLE_INTERVAL_MS = 10_000
/** MP-58: o relógio que mede o atraso do laço de eventos (chegou tarde = laço ocupado). */
const EVENT_LOOP_PROBE_MS = 50
/** MP-54: a cada quanto o consumo medido vai para a linha da hora. */
const USAGE_FLUSH_INTERVAL_MS = 60_000
/** MP-54: a cada quanto a capacidade global é contada (os alertas de 70/85/95%). */
const CAPACITY_CHECK_INTERVAL_MS = 30_000
/** MP-54: a cada quanto o custo do mês é comparado ao orçamento. */
const BUDGET_CHECK_INTERVAL_MS = 10 * 60_000
/** Prazo de um pedido entre os nós (repasse ao dono, retomada pedida, aviso de fim). */
const PEER_TIMEOUT_MS = 5_000
/** A retomada pedida a outro nó lê o diário inteiro: prazo maior que o repasse comum. */
const HANDOFF_TIMEOUT_MS = 30_000
/** O que o nó que retoma a sala responde (o `RecoveryResult` da MP-23). */
const HandOffResultSchema = z.object({
  status: z.enum(['restored', 'closed']),
  generation: z.number().int().min(1),
})
/** A recusa do par, como o HTTP interno responde (só o código do contrato vai ao log). */
const HandOffRefusalSchema = z.object({
  error: z.object({ code: z.string().regex(/^[A-Z_]{1,64}$/) }),
})
const PRIVATE_JSON = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }

export interface MultiplayerApplication {
  readonly processId: string
  /** O `nodeBinding` deste processo (o `processId` do Colyseus); existe depois de `start()`. */
  readonly binding: string | undefined
  readonly rooms: RoomService
  readonly runtime: RoomRuntimeStore
  /** A sala do Colyseus e a troca de reservas; existe depois de `start()`. */
  readonly gateway: RoomGateway | undefined
  readonly pool: KernelProcessPool | undefined
  /** A retomada (6.5); `undefined` sem armazenamento privado (nada durável). */
  readonly recovery: RoomRecoveryService | undefined
  start(): Promise<void>
  /**
   * Drenagem deste nó (6.6, MP-24): para de aceitar salas e admissões e passa as salas adiante
   * pelo diário (ou deixa acabar). O desligamento comum (SIGTERM) drena antes de parar.
   */
  drain(): Promise<DrainReport>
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
  /** Só testes: a presença dos nós (a de produção é o Redis de `MP_REDIS_URL`). */
  presence?: PresenceStore
  /** Só testes: o apelido e a guarda (a de produção pergunta ao Members). */
  people?: PlayPeople
  /** Só testes: o direito de abrir salas resolvido (o de produção pergunta ao Members). */
  hostingRights?: HostingRightsReader
  /** Só testes: a turma de agora do aluno da escola (a de produção pergunta ao serviço das escolas). */
  school?: SchoolPlay
  /** Só testes: o lease do pin da revisão (o de produção fala com o studio-runtime). */
  artifactLeases?: RoomArtifactLeases
  /**
   * Só testes: os orçamentos por conta e sala (MP-55). `null` desliga, para os ensaios de ciclo e
   * de carga que abrem centenas de salas da mesma conta em segundos; o orçamento tem prova própria.
   */
  budgets?: RequestBudgets | null
  /** Só testes: o consumo do contêiner (o de produção lê o cgroup). */
  resources?: { sample(): ResourceSample }
  /**
   * Só testes: o nó como a admissão por capacidade o vê (MP-54). Serve para provar as defesas de
   * baixo (o kernel cheio no começo da partida), que a admissão normalmente não deixa acontecer.
   */
  capacityNode?: (node: CapacityNode) => CapacityNode
  /**
   * Só a certificação de carga (MP-58, `packages/multiplayer/load/`): a capacidade ativa do ensaio.
   * A carga precisa passar do teto provisório para ACHAR o limite; o serviço de verdade nunca
   * recebe isto (o teto vem do certificado no código e de `MP_MAX_ACTIVE_ROOMS`).
   */
  capacity?: ActiveCapacity
  /** Só testes: o relógio de parede dos direitos da sala aberta (MP-25: o corte exato em T). */
  wallClock?: () => number
  /**
   * Só testes: se a publicação da sala continua no ar (MP-25). A de produção é a fonte da
   * publicação (o Members pergunta ao Hub).
   */
  publicationVisibility?: PublicationVisibility
  /**
   * Só testes: o relógio monotônico dos prazos de sala vazia e lobby parado (MP-19), para provar
   * 120 s e 300 s sem esperar. A posse, o tick e o diário seguem o relógio do processo.
   */
  deadlineClock?: () => number
}

/** Pedido entre os nós: só o token interno; a identidade da borda vai quando é repasse. */
async function peerRequest(
  route: TrustedNodeRoute,
  input: {
    method: string
    path: string
    token: string | undefined
    headers?: Headers
    body?: unknown
    timeoutMs?: number
  },
): Promise<Response> {
  // MP-63: o id do pedido da borda segue para o outro nó (os registros dos dois se ligam por ele).
  const headers: Record<string, string> = { [FORWARDED_HEADER]: '1', ...requestIdHeaders() }
  if (input.token) headers['x-internal-token'] = input.token
  for (const [name, value] of input.headers ?? [])
    if (name.toLowerCase().startsWith('x-auth-')) headers[name.toLowerCase()] = value
  if (input.body !== undefined) headers['content-type'] = 'application/json'
  return fetch(`${route.address}${input.path}`, {
    method: input.method,
    headers,
    body: input.body === undefined ? undefined : JSON.stringify(input.body),
    redirect: 'error',
    signal: AbortSignal.timeout(input.timeoutMs ?? PEER_TIMEOUT_MS),
  })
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

/** A regra de quem abre sala (Etapa 5.1): a da construção, ou a do editor pelo Members. */
function hostingPolicyOf(
  env: Env,
  log: (event: string, details?: Record<string, unknown>) => void,
): HostingPolicy {
  const construction = new ConstructionTeamPolicy()
  if (env.MP_HOSTING_POLICY !== 'members' || !env.MP_MEMBERS_URL || !env.MP_MEMBERS_HOSTING_TOKEN)
    return construction
  return new MembersHostingPolicy({
    membersUrl: new URL(env.MP_MEMBERS_URL),
    token: env.MP_MEMBERS_HOSTING_TOKEN,
    seats: new HostOrTeamSeats(construction),
    onUnavailable: (name) => log('policy.members_unavailable', { name }),
  })
}

/**
 * Pessoas de outra família (5.3b): o apelido público e a guarda, pelo Members, só com a regra de
 * direitos do Members ligada. Sem ela, outra família não pede (a construção é só a equipe).
 */
/**
 * MP-47/48: o direito de abrir salas resolvido pelo Members (prazo, fonte e carências), para o
 * cartão das salas da criança e o Admin. Sem a regra de direitos do Members, não há direito a ler.
 */
function hostingRightsOf(env: Env): MembersHostingRights | undefined {
  if (env.MP_HOSTING_POLICY !== 'members' || !env.MP_MEMBERS_URL || !env.MP_MEMBERS_HOSTING_TOKEN)
    return undefined
  return new MembersHostingRights({
    membersUrl: new URL(env.MP_MEMBERS_URL),
    token: env.MP_MEMBERS_HOSTING_TOKEN,
  })
}

function playPeopleOf(env: Env): MembersPlayPeople | undefined {
  if (env.MP_HOSTING_POLICY !== 'members' || !env.MP_MEMBERS_URL || !env.MP_MEMBERS_HOSTING_TOKEN)
    return undefined
  return new MembersPlayPeople({
    membersUrl: new URL(env.MP_MEMBERS_URL),
    token: env.MP_MEMBERS_HOSTING_TOKEN,
  })
}

export function createApplication(
  env: Env,
  overrides: MultiplayerOverrides = {},
): MultiplayerApplication {
  // MP-55: todo registro do serviço sai redigido (sem segredo, bilhete, código, nome nem
  // contato); o MP-54 conta os bytes por cima.
  // MP-63: o registro feito durante um pedido leva o id que a borda deu a ele (`requestId`).
  const baseLog = withRequestIdField(redactingLog(overrides.log ?? (() => {})))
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
  const clock = overrides.clock ?? (() => new Date())
  // MP-54: métricas, consumo medido e rastros. O log conta os próprios bytes (o custo de log é
  // medido à parte, mesmo sem tarifa hoje).
  const resources = overrides.resources ?? containerResources()
  const ledger = new UsageLedger({ db, resources, clock })
  let lastSample: ResourceSample | null = null
  let localLoad = { rooms: 0, clients: 0 }
  const log = (event: string, details?: Record<string, unknown>) => {
    baseLog(event, details)
    let bytes: number
    try {
      bytes = Buffer.byteLength(JSON.stringify({ event, ...details }))
    } catch {
      // Detalhe que não vira JSON (o logger cuida dele): conta só o nome do evento.
      bytes = Buffer.byteLength(event)
    }
    metrics.logBytes.inc(undefined, bytes)
    ledger.log(bytes)
  }
  const tracer = new Tracer({ emit: (event, details) => log(event, details) })
  const activeCapacity =
    overrides.capacity ??
    resolveActiveCapacity({
      configured: env.MP_MAX_ACTIVE_ROOMS,
      certificate: CERTIFIED_CAPACITY,
    })
  const capacityPolicy = new CapacityPolicy(activeCapacity)
  // A origem "projeto salvo" (Etapa 6.4): a cópia selada lida nos endereços que o BFF assinou,
  // conferida e compilada aqui. Sem a base do armazenamento, o tipo fica recusado. A publicação
  // (MP-27) usa o mesmo lugar para as regras e o mesmo compilador.
  const savedArtifacts = new SavedProjectArtifacts()
  // MP-22: o analisador Python confiável (só a árvore do programa); sem ele, Python é recusado.
  const pythonParser = env.MP_PYTHON_EXECUTABLE
    ? createServerPythonParser({ executable: env.MP_PYTHON_EXECUTABLE })
    : undefined
  // Mundo 3D (23/12/2026): o mapa do mundo montado no studio-runtime, assinado e conferido aqui.
  // O serviço nunca roda o código da criança; sem o runtime e o segredo, o Mundo 3D é recusado.
  const worldMaps =
    env.MP_WORLD_MAP_RUNTIME_URL && env.MP_WORLD_MAP_SECRET
      ? new World3dMapPreparation({
          source: new StudioRuntimeWorldMapClient({
            baseUrl: new URL(env.MP_WORLD_MAP_RUNTIME_URL),
            secret: env.MP_WORLD_MAP_SECRET,
          }),
          onFailure: (detail) => log('origin.world_map_unavailable', { detail }),
        })
      : undefined
  const captureWorld3dCollisionMap = worldMaps?.port()
  const compileProject = (raw: unknown, kernelHash: string, signal: AbortSignal) =>
    compileSavedMultiplayerProject(raw, kernelHash, signal, {
      pythonParser,
      ...(captureWorld3dCollisionMap ? { captureWorld3dCollisionMap } : {}),
    })
  // A origem "publicação" (MP-27): o autor pelo Members (o mesmo endereço e token da regra de
  // hospedagem) e a fonte da revisão presa no studio-runtime do ambiente. A base do runtime é a
  // MESMA de `MP_WORLD_MAP_RUNTIME_URL` (um studio-runtime por ambiente; vale a origem). Sem os
  // três, a publicação fica recusada.
  const runtimeBase = env.MP_WORLD_MAP_RUNTIME_URL ? new URL(env.MP_WORLD_MAP_RUNTIME_URL) : null
  const publication =
    runtimeBase && env.MP_MEMBERS_URL && env.MP_MEMBERS_HOSTING_TOKEN
      ? new PublicationOriginSource({
          membersUrl: new URL(env.MP_MEMBERS_URL),
          membersToken: env.MP_MEMBERS_HOSTING_TOKEN,
          runtimeBase,
          allowLoopbackHttp: env.NODE_ENV !== 'production',
          kernelHash: COMMITTED_KERNEL_HASH,
          compile: compileProject,
          artifacts: savedArtifacts,
          onUnavailable: (name) => log('origin.publication_unavailable', { name }),
        })
      : undefined
  // Multiplayer na escola (23/12/2026): a regra da escola por cima da da família. A turma de agora do
  // aluno do crachá vem do serviço das escolas (token do par); sem ele, o aluno da escola não joga.
  const schoolPlay =
    overrides.school ??
    (env.MP_INSTITUTIONS_URL && env.MP_SCHOOL_TOKEN
      ? new InstitutionsSchoolPlay({
          institutionsUrl: new URL(env.MP_INSTITUTIONS_URL),
          token: env.MP_SCHOOL_TOKEN,
          onUnavailable: (name) => log('policy.institutions_unavailable', { name }),
        })
      : undefined)
  const sealedSource = env.MP_SAVED_PROJECT_STORAGE_BASE_URL
    ? {
        storageBase: new URL(env.MP_SAVED_PROJECT_STORAGE_BASE_URL),
        allowLoopbackHttp: env.NODE_ENV !== 'production',
        kernelHash: COMMITTED_KERNEL_HASH,
        compile: compileProject,
        artifacts: savedArtifacts,
      }
    : undefined
  const savedProject = sealedSource
    ? new SavedProjectResolver({
        ...sealedSource,
        onUnavailable: (name) => log('origin.saved_project_unavailable', { name }),
      })
    : undefined
  // Multiplayer na escola: o rascunho do bloco do Estúdio da aula, no mesmo armazenamento (o dos
  // rascunhos é o mesmo bucket das criações) e com a mesma compilação.
  const schoolLessonDraft = sealedSource
    ? new SchoolLessonDraftResolver({
        ...sealedSource,
        ...(schoolPlay ? { school: schoolPlay } : {}),
        onUnavailable: (name) => log('origin.school_lesson_draft_unavailable', { name }),
      })
    : undefined
  const schoolPolicy = new SchoolHostingPolicy({
    base: overrides.policy ?? hostingPolicyOf(env, log),
    ...(schoolPlay ? { school: schoolPlay } : {}),
  })
  const policy: HostingPolicy = schoolPolicy
  const rooms = new RoomService({
    db,
    policy,
    origins:
      overrides.origins ?? new RoomOriginRouter({ savedProject, schoolLessonDraft, publication }),
    clock: overrides.clock ?? (() => new Date()),
    processId,
    // MP-54: a capacidade global. O nó diz se drena, quantos lugares o pool tem e a memória do
    // contêiner AGORA (lida na hora da decisão).
    capacity: {
      policy: capacityPolicy,
      node: () => {
        const sample = resources.sample()
        const node: CapacityNode = {
          state: draining ? 'draining' : 'ready',
          roomSlots: pool?.capacity ?? 0,
          memory: { usedBytes: sample.memoryUsedBytes, limitBytes: sample.memoryLimitBytes },
        }
        return overrides.capacityNode ? overrides.capacityNode(node) : node
      },
    },
    observe: (observation) => {
      metrics.roomCreateMs.observe(observation.durationMs, { outcome: observation.outcome })
      if (observation.code)
        metrics.refusals.inc({ code: observation.code, cause: observation.capacityCause ?? 'none' })
      if (observation.utilization !== undefined) monitor.observe(observation.utilization)
      if (observation.capacityCause) {
        const cause = observation.capacityCause
        log('capacity.refused', { cause, utilization: observation.utilization ?? null })
        void ledger.refused(cause).catch((error) =>
          log('capacity.refusal_record_failed', {
            ...errorLogFields(error),
          }),
        )
      }
      tracer.record('room.create', {
        ids: { roomId: observation.roomId },
        durationMs: observation.durationMs,
        outcome: observation.outcome,
        attributes: {
          code: observation.code ?? null,
          cause: observation.capacityCause ?? null,
        },
      })
    },
  })
  const baseRuntime = new RoomRuntimeStore({
    stagingRenewal: env.APP_ENV === 'staging',
    db,
    clock: overrides.clock ?? (() => new Date()),
    processId,
  })
  const runtime = overrides.wrapRuntimeStore?.(baseRuntime) ?? baseRuntime
  // MP-27: o pin da revisão segue a sala (renovado aberta, solto fechada). Sem o runtime
  // configurado não há pin novo; o que sobrou vence sozinho no Worker.
  const leaseClient =
    overrides.artifactLeases ??
    (runtimeBase
      ? new StudioRuntimeRoomLeases({
          runtimeBase,
          allowLoopbackHttp: env.NODE_ENV !== 'production',
          onUnavailable: (name) => log('rooms.artifact_lease_unavailable', { name }),
        })
      : undefined)
  const artifactLeases = leaseClient
    ? new ArtifactLeaseService({
        db,
        leases: leaseClient,
        clock: overrides.clock ?? (() => new Date()),
        log,
      })
    : undefined
  const stopClosedRoomWatch = artifactLeases
    ? watchClosedRoomsWithLease(db, (roomId) => {
        void artifactLeases.releaseRoom(roomId).catch((error) =>
          log('rooms.artifact_lease_release_failed', {
            ...errorLogFields(error),
          }),
        )
      })
    : undefined
  // Falha de 30/12/2026 (MP-23): a transação de sala que desiste da trava (55P03) registra quem a
  // segurava: o estado da sessão no Postgres, no que ela esperava, há quanto tempo e o comando
  // (sem valores). Um registro por sessão que segurava.
  const stopLockTimeoutWatch = watchRoomLockTimeouts(db, (report) => {
    if (report.kind === 'unavailable') {
      log('room.lock_holders_unavailable', { name: report.name })
      return
    }
    if (!report.holders.length) log('room.lock_holder', { holders: 0 })
    for (const holder of report.holders)
      log('room.lock_holder', {
        lock: holder.lock,
        holderState: holder.state,
        holderWaitType: holder.waitEventType,
        holderWait: holder.waitEvent,
        holderTransactionMs: holder.transactionMs,
        holderStateMs: holder.stateMs,
        holderStatement: holder.statement,
      })
  })
  // A retomada (6.5): objetos cifrados com o anel de chaves próprio do diário (a primeira cifra, as
  // anteriores decifram). Sem armazenamento ou sem chaves, nada é durável e a sala sem dono fecha.
  const plainBlobs = checkpointStore(env, overrides.checkpoints)
  // MP-54: cada gravação no armazenamento privado conta (o provedor cobra escrita e GB guardado).
  const blobs = plainBlobs
    ? countingCheckpointStore(plainBlobs, (bytes) => {
        metrics.journalBytes.inc(undefined, bytes)
        metrics.journalWrites.inc()
        ledger.journal(bytes)
      })
    : null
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
  // Várias réplicas (6.6, MP-24): presença dos nós no Redis, anúncios assinados. Sem Redis, este
  // processo é a única rota (como até a 6.5).
  const allowLoopback = env.NODE_ENV !== 'production'
  const presence =
    overrides.presence ??
    (env.MP_REDIS_URL ? new RedisPresenceStore(env.MP_REDIS_URL, env.MP_REDIS_NAMESPACE) : null)
  // MP-59: o anel dos anúncios (`MP_NODE_REGISTRY_KEYS`; sem ele, só o `MP_NODE_REGISTRY_KEY`).
  const registryKeys = parseKeyRing(env.MP_NODE_REGISTRY_KEYS, env.MP_NODE_REGISTRY_KEY)
  const registry =
    presence && registryKeys
      ? new NodeRegistry({ store: presence, keys: registryKeys, allowLoopback })
      : null
  const release = env.MP_RELEASE ?? env.RAILWAY_DEPLOYMENT_ID ?? 'local'
  // MP-59: o commit deste contêiner, para a verificação do deploy conferir o código que roda.
  const commit = env.RAILWAY_GIT_COMMIT_SHA ?? null
  let binding: (() => string) | undefined
  let heartbeat: NodeHeartbeat | undefined
  let started = false
  let draining = false
  let drained: Promise<DrainReport> | undefined
  // MP-55: depois de restaurar um backup, o nó só fica pronto com as lápides de volta no banco.
  let tombstonesReady = false
  // MP-25: o fim do direito é decidido no relógio do processo; fora do relógio do banco, o nó
  // não fica pronto (sem salas novas nem admissões) até realinhar.
  const clockWatch = new ClockSkewWatch({
    databaseNow: async () => {
      const [row] = await client<{ ms: number }[]>`
        select (extract(epoch from clock_timestamp()) * 1000)::float8 as ms`
      return Number(row?.ms)
    },
    log,
  })
  let clockCheck: ReturnType<typeof setInterval> | undefined
  const accepting = () =>
    started && tombstonesReady && !draining && clockWatch.ok && (!heartbeat || heartbeat.fresh)
  const routing = new NodeRoutingService({
    store: baseRuntime,
    registry,
    self: {
      node: processId,
      binding: () => binding?.() ?? '',
    },
    clock: overrides.clock ?? (() => new Date()),
  })
  let recovery: RoomRecoveryService | undefined
  let gateway: RoomGateway | undefined
  let pool: KernelProcessPool | undefined
  // MP-54: as métricas leem o que o processo já sabe (a última amostra, a última contagem).
  const metrics = new MultiplayerMetrics({
    localRooms: () => (started ? localLoad.rooms : null),
    playersConnected: () => (started ? localLoad.clients : null),
    kernelProcesses: () => pool?.stats().processes ?? null,
    kernelInFlight: () => pool?.stats().inFlight ?? null,
    memoryUsedBytes: () => lastSample?.memoryUsedBytes ?? null,
    memoryLimitBytes: () => lastSample?.memoryLimitBytes ?? null,
    cpuSeconds: () => lastSample?.cpuSeconds ?? null,
    activeRooms: () => activeCapacity.activeRooms,
    globalOpenRooms: () => monitor.openRooms,
  })
  const capacityReport = new CapacityReportService({
    db,
    clock,
    capacity: activeCapacity,
    self: async () => ({
      node: processId,
      state: draining ? 'draining' : 'ready',
      rooms: (await gateway?.localRooms())?.length ?? 0,
      slots: pool?.capacity ?? 0,
    }),
    peers: registry
      ? async () =>
          (await registry.live()).map((peer) => ({
            node: peer.node,
            state: peer.state,
            rooms: peer.rooms,
            slots: peer.capacity,
          }))
      : null,
    budgetBrl: env.MP_MONTHLY_BUDGET_BRL ?? null,
  })
  // O destinatário do alerta é quem opera: `capacity.alert` sai em nível de aviso nos logs do
  // provedor (`index.ts`) e o painel mostra o mesmo nível com a ação. Nada fecha sala.
  const monitor = new CapacityMonitor({
    activeRooms: activeCapacity.activeRooms,
    openRooms: () => capacityReport.openRooms(),
    status: () => capacityReport.status(),
    alert: (alert: CapacityAlert) => {
      metrics.capacityAlerts.inc({ level: alert.level })
      log('capacity.alert', { ...alert })
    },
  })
  const roomObserver: RoomObserver = {
    tickStep: (ms) => metrics.tickStepMs.observe(ms),
    kernelWork: (ms, dimension) => metrics.kernelWorkMs.observe(ms, { dimension }),
    kernelCpu: (ms, dimension) => metrics.kernelCpuMs.observe(ms, { dimension }),
    ack: (ms) => metrics.ackLatencyMs.observe(ms),
    reconnect: (ms) => metrics.reconnectMs.observe(ms),
    noticeClosed: (ms) => metrics.noticeCloseMs.observe(ms),
    snapshotSent: (bytes) => {
      metrics.outputBytes.inc({ kind: 'snapshot' }, bytes)
      ledger.egress('snapshot', bytes)
    },
  }
  let roomsServer: Awaited<ReturnType<typeof createRoomsServer>> | undefined
  // MP-20: o bilhete curto de upgrade sai daqui; o socket só entra com ele e a prova da borda.
  // MP-59: o anel do bilhete e da prova (`MP_SOCKET_TICKET_KEYS`; sem ele, só a chave de antes,
  // derivada do `INTERNAL_API_TOKEN`).
  const admission = new SocketAdmission(
    parseKeyRing(env.MP_SOCKET_TICKET_KEYS, env.INTERNAL_API_TOKEN),
  )
  const people = overrides.people ?? playPeopleOf(env)
  // `revocations` vem logo abaixo: desfazer um vínculo de confiança manda reconferir os lugares.
  const invitations = new InvitationService({
    db,
    policy,
    clock: overrides.clock ?? (() => new Date()),
    ...(people ? { people } : {}),
    recheck: (notice) => revocations.notify(notice),
    school: schoolPolicy,
  })
  // Aviso imediato (5.5c): o Members e o Auth avisam; a sala dona reconfere na hora.
  const revocations = new RevocationService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    owner: async (roomId) => {
      const decision = await routing.owner(roomId)
      return decision.ok ? decision.owner : null
    },
    recheck: async (roomId, owner, notice) => {
      if (owner === 'self') return gateway?.recheck(roomId, notice)
      const response = await peerRequest(owner, {
        method: 'POST',
        path: `/internal/v1/rooms/${roomId.toLowerCase()}/recheck`,
        token: env.INTERNAL_API_TOKEN,
        body: notice,
      })
      // Nó antigo sem a operação, ou token divergente: não conta como avisada (fica no registro).
      if (!response.ok) throw new Error(`O nó dono respondeu ${response.status}.`)
    },
    log,
  })
  // MP-25: a publicação retirada (o Hub avisa): as salas dela conferem já, aqui ou no nó dono.
  const publicationWithdrawals = new PublicationWithdrawalService({
    db,
    owner: async (roomId) => {
      const decision = await routing.owner(roomId)
      return decision.ok ? decision.owner : null
    },
    check: async (roomId, owner) => {
      if (owner === 'self') return gateway?.checkPublication(roomId)
      const response = await peerRequest(owner, {
        method: 'POST',
        path: `/internal/v1/rooms/${roomId.toLowerCase()}/publication-check`,
        token: env.INTERNAL_API_TOKEN,
        body: {},
      })
      if (!response.ok) throw new Error(`O nó dono respondeu ${response.status}.`)
    },
    log,
  })
  /** Avisa a sala aberta que ela fechou: aqui, ou no nó dono (conferido antes de fechar). */
  const onRoomClosed = async (roomId: string, owner: 'self' | TrustedNodeRoute) => {
    if (owner === 'self') return gateway?.shutdown(roomId, 'host-closed')
    // O dono é outro nó: o aviso vai a ele (a sala de lá também perceberia na renovação).
    await peerRequest(owner, {
      method: 'POST',
      path: `/internal/v1/rooms/${roomId.toLowerCase()}/shutdown`,
      token: env.INTERNAL_API_TOKEN,
      body: {},
    })
  }
  /** Avisa a sala aberta (aqui ou no nó dono) que uma pessoa saiu por decisão de outra. */
  const onParticipantRemoved = async (
    roomId: string,
    profileId: string,
    owner: 'self' | TrustedNodeRoute,
  ) => {
    if (owner === 'self') return gateway?.remove(roomId, profileId)
    // A sala é de outro nó: o aviso vai a ele (o lugar já saiu no banco e a varredura confirma).
    await peerRequest(owner, {
      method: 'POST',
      path: `/internal/v1/rooms/${roomId.toLowerCase()}/remove`,
      token: env.INTERNAL_API_TOKEN,
      body: { profileId },
    })
  }
  // MP-55: a exclusão pedida pelo Members (lápide, revogação, apagamento e segunda varredura). A
  // cópia da lápide fora do banco usa o armazenamento privado da retomada, quando ele lista.
  const listableBlobs = blobs && canListBlobs(blobs) ? blobs : null
  const purges = new SubjectPurgeService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    blobs: listableBlobs,
    notify: {
      locate: async (roomId) => {
        const decision = await routing.owner(roomId)
        const owner = decision.ok ? decision.owner : 'self'
        return {
          closed: () => onRoomClosed(roomId, owner),
          removed: (profileId) => onParticipantRemoved(roomId, profileId, owner),
        }
      },
    },
    recheck: (notice) => revocations.notify(notice),
    log,
  })
  const reconcileTombstones = async () => {
    try {
      await purges.reconcileTombstones()
      tombstonesReady = true
    } catch (error) {
      log('privacy.reconcile_failed', { ...errorLogFields(error) })
    }
  }
  // MP-47: as salas da criança para o responsável dela (a guarda pelo Members, como os pedidos de
  // outra família). Encerrar e tirar avisam a sala aberta pelo mesmo caminho de quem hospeda.
  const hostingRights = overrides.hostingRights ?? hostingRightsOf(env)
  const guardianRooms = new GuardianRoomsService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    ...(people ? { people } : {}),
    ...(hostingRights ? { rights: hostingRights } : {}),
    notify: {
      locate: async (roomId) => {
        const decision = await routing.owner(roomId)
        const owner = decision.ok ? decision.owner : 'self'
        return {
          closed: () => onRoomClosed(roomId, owner),
          removed: (profileId) => onParticipantRemoved(roomId, profileId, owner),
        }
      },
    },
    onNotifyFailed: (error) => log('supervision.notify_failed', { ...errorLogFields(error) }),
  })
  // MP-48: o Admin › Conteúdo › Multiplayer (a borda confere o papel; o serviço, de novo).
  const adminRooms = new AdminRoomsService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    ...(hostingRights ? { rights: hostingRights } : {}),
    notify: {
      locate: async (roomId) => {
        const decision = await routing.owner(roomId)
        const owner = decision.ok ? decision.owner : 'self'
        return { closed: () => onRoomClosed(roomId, owner) }
      },
    },
    onNotifyFailed: (error) => log('admin.notify_failed', { ...errorLogFields(error) }),
  })
  // Multiplayer na escola: a sala da turma para o aluno (pela borda) e para a equipe da escola (só
  // pelo serviço das escolas, token do par). Encerrar e tirar avisam a sala aberta como o responsável.
  const schoolRooms = new SchoolRoomsService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    school: schoolPolicy,
    notify: {
      locate: async (roomId) => {
        const decision = await routing.owner(roomId)
        const owner = decision.ok ? decision.owner : 'self'
        return {
          closed: () => onRoomClosed(roomId, owner),
          removed: (profileId) => onParticipantRemoved(roomId, profileId, owner),
        }
      },
    },
    onNotifyFailed: (error) => log('school.notify_failed', { ...errorLogFields(error) }),
  })
  const school = createSchoolApi({
    internalToken: env.INTERNAL_API_TOKEN,
    schoolToken: schoolPlay ? env.MP_SCHOOL_TOKEN : undefined,
    school: schoolRooms,
    invitations,
    onError: (error) => log('school.failed', { ...errorLogFields(error) }),
  })
  const supervision = createSupervisionApi({
    internalToken: env.INTERNAL_API_TOKEN,
    guardianRooms,
    adminRooms,
    capacity: capacityReport,
    onError: (error) => log('supervision.failed', { ...errorLogFields(error) }),
  })
  const roomsHttp = createHttpApi({
    rooms,
    invitations,
    revocations: {
      token: env.MP_REVOCATION_TOKEN,
      service: revocations,
      publications: publicationWithdrawals,
    },
    purge: purges,
    ...(overrides.budgets === null ? {} : { budgets: overrides.budgets ?? new RequestBudgets() }),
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
    onRoomClosed,
    onParticipantRemoved,
    routing: {
      owner: (roomId) => routing.owner(roomId),
      socketRoute: (input) => routing.socketRoute(input),
      forward: async (owner, input) => {
        try {
          const response = await peerRequest(owner, {
            method: input.method,
            path: input.path,
            token: env.INTERNAL_API_TOKEN,
            headers: input.headers,
            body: input.body,
          })
          return new Response(await response.arrayBuffer(), {
            status: response.status,
            headers: PRIVATE_JSON,
          })
        } catch (error) {
          log('rooms.forward_failed', { ...errorLogFields(error) })
          return new Response(JSON.stringify({ error: { code: 'SERVICE_UNAVAILABLE' } }), {
            status: 503,
            headers: PRIVATE_JSON,
          })
        }
      },
    },
    accepting,
    internal: {
      recover: async (roomId, generation) => {
        if (!recovery || draining) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return recovery.recoverRoom(roomId, generation)
      },
      shutdown: async (roomId) => {
        await gateway?.shutdown(roomId, 'host-closed')
      },
      remove: async (roomId, profileId) => {
        await gateway?.remove(roomId, profileId)
      },
      recheck: async (roomId, notice) => {
        await gateway?.recheck(roomId, notice)
      },
      checkPublication: async (roomId) => {
        await gateway?.checkPublication(roomId)
      },
      drain: (nodeId) => {
        if (nodeId !== processId) throw new RoomRefusal('STALE_GENERATION')
        return drainNode()
      },
      status: async () => ({
        node: processId,
        // MP-63: o mesmo nome do registro `app.started` (a conferência do deploy junta os dois).
        processId,
        binding: binding?.() ?? null,
        release,
        commit,
        state: draining ? 'draining' : 'ready',
        ready: accepting(),
        rooms: (await gateway?.localRooms()) ?? [],
        capacity: pool?.capacity ?? 0,
        kernelHash: pool?.kernelHash ?? null,
      }),
      metrics: () => metrics.prometheus(),
    },
    onArtifactSent: (bytes) => {
      metrics.outputBytes.inc({ kind: 'artifact' }, bytes)
      ledger.egress('artifact', bytes)
    },
    // O jogo da sala (projeto salvo ou publicação), só para quem tem lugar (o projeto e as regras
    // conferidos).
    artifact: async (actor, roomId) => {
      const { origin, generation } = await rooms.seatedRoom(actor, roomId)
      const artifact = savedArtifacts.artifact(origin)
      if (!artifact) throw new RoomRefusal('OWNERSHIP_UNRESOLVED')
      return {
        // MP-45: a geração da sala; a página de quem entra a confere antes do ambiente Python.
        generation,
        project: artifact.project,
        rules: artifact.rules,
        declarationRules: artifact.declarationRules,
        // Mundo 3D: o mapa publicado que cada tela confere contra o próprio mundo.
        ...(artifact.engineData === undefined ? {} : { engineData: artifact.engineData }),
      }
    },
    internalToken: env.INTERNAL_API_TOKEN,
    // Pronto = banco respondendo, versão (kernel) carregada e, com várias réplicas, o anúncio
    // aceito no registro; drenando, não está pronto.
    ready: async () => {
      await client`select 1`
      return accepting()
    },
    onError: (error) =>
      log('http.unexpected_error', {
        ...errorLogFields(error),
      }),
  }) /** As rotas da supervisão primeiro; o resto é o HTTP das salas. */
  // MP-63: o pedido inteiro corre com o `x-request-id` da borda (só a forma aceita; ver
  // `application/observability/request-context.ts`).
  const handle = (request: Request): Promise<Response> =>
    withRequestId(
      acceptRequestId(request.headers.get(REQUEST_ID_HEADER)),
      async () => (await supervision(request)) ?? (await school(request)) ?? roomsHttp(request),
    )

  /** O que este nó anuncia, relido a cada batida (capacidade livre reconstruída do que existe). */
  async function describe(state: NodeState): Promise<NodeAnnouncement> {
    if (!pool || !gateway || !binding || !env.MP_NODE_ADDRESS)
      throw new Error('O nó ainda não subiu.')
    return {
      node: processId,
      binding: binding(),
      address: advertisedNodeAddress(env.MP_NODE_ADDRESS, env.PORT, allowLoopback),
      release,
      kernelHash: pool.kernelHash,
      formats: { checkpoint: CHECKPOINT_FORMAT_VERSION, journal: JOURNAL_STORAGE_VERSION },
      state,
      rooms: (await gateway.localRooms()).length,
      capacity: pool.capacity,
    }
  }

  /** As salas abertas no Colyseus deste processo que o banco ainda diz serem dele. */
  async function ownedRooms(): Promise<DrainingRoom[]> {
    const ids = (await gateway?.localRooms()) ?? []
    const owned: DrainingRoom[] = []
    for (const roomId of ids) {
      const room = await baseRuntime.ownership(roomId)
      if (
        room &&
        room.processId === processId &&
        (room.status === 'lobby' || room.status === 'running')
      )
        owned.push({
          roomId: room.roomId,
          generation: room.generation,
          kernelHash: room.kernelHash,
        })
    }
    return owned
  }

  function drainNode(): Promise<DrainReport> {
    drained ??= new NodeDrainService({
      nodeId: processId,
      stopAdmissions: async () => {
        draining = true
        await heartbeat?.drain()
      },
      rooms: ownedRooms,
      durable: Boolean(recoveryStorage),
      release: async (roomId) => (gateway ? gateway.transfer(roomId) : false),
      peers: async () => (registry ? registry.live() : []),
      handOff: async (peer, room) => {
        const response = await peerRequest(peer, {
          method: 'POST',
          path: `/internal/v1/rooms/${room.roomId}/recover`,
          token: env.INTERNAL_API_TOKEN,
          body: { generation: room.generation },
          timeoutMs: HANDOFF_TIMEOUT_MS,
        })
        const body: unknown = await response.json().catch(() => null)
        const result = HandOffResultSchema.safeParse(body)
        if (!response.ok || !result.success) {
          const refused = HandOffRefusalSchema.safeParse(body)
          throw new HandOffRefused(
            response.status,
            refused.success ? refused.data.error.code : null,
          )
        }
        return { status: result.data.status, generation: result.data.generation }
      },
      close: async (roomId) => {
        await gateway?.shutdown(roomId, 'node-drained')
      },
      formats: { checkpoint: CHECKPOINT_FORMAT_VERSION, journal: JOURNAL_STORAGE_VERSION },
      graceMs: env.MP_DRAIN_GRACE_MS,
      log,
    }).drainNode(processId)
    return drained
  }

  let sweep: ReturnType<typeof setInterval> | undefined
  let artifactSweep: ReturnType<typeof setInterval> | undefined
  let retentionSweep: ReturnType<typeof setInterval> | undefined
  let leaseSweep: ReturnType<typeof setInterval> | undefined
  let leasing: Promise<unknown> | undefined
  // Retenção do diário (6.5): só com o armazenamento que lista por prefixo (R2 ou diretório local).
  const retention =
    blobs && canListBlobs(blobs)
      ? new JournalRetentionService({
          db,
          blobs,
          clock: overrides.clock ?? (() => new Date()),
          log,
        })
      : null
  let retaining: Promise<unknown> | undefined
  let sweeping: Promise<void> | undefined
  // MP-55: a guarda por prazo (o diário cifrado sai antes pelo `JournalRetentionService`).
  const privacyRetention = new PrivacyRetentionService({
    db,
    clock: overrides.clock ?? (() => new Date()),
    journalStored: Boolean(retention),
  })
  let purgeSweep: ReturnType<typeof setInterval> | undefined
  let privacySweep: ReturnType<typeof setInterval> | undefined
  let tombstoneSweep: ReturnType<typeof setInterval> | undefined
  let purging: Promise<unknown> | undefined
  let guarding: Promise<unknown> | undefined
  let usageSample: ReturnType<typeof setInterval> | undefined
  let loopProbe: ReturnType<typeof setInterval> | undefined
  let usageFlush: ReturnType<typeof setInterval> | undefined
  let capacityCheck: ReturnType<typeof setInterval> | undefined
  let budgetCheck: ReturnType<typeof setInterval> | undefined
  let checkingCapacity = false
  let checkingBudget = false
  /** MP-54: lê o contêiner e as salas deste processo (as métricas e o consumo medido). */
  const sampleUsage = () => {
    try {
      ledger.sample()
      lastSample = resources.sample()
    } catch (error) {
      log('usage.sample_failed', { ...errorLogFields(error) })
    }
    void gateway
      ?.localLoad()
      .then((load) => {
        localLoad = load
      })
      .catch(() => undefined)
  }
  const flushUsage = () =>
    ledger.flush().catch((error) => log('usage.flush_failed', { ...errorLogFields(error) }))
  return {
    processId,
    get binding() {
      return binding?.()
    },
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
        // Retenção (6.5b): a sala compacta o próprio diário logo depois de cada checkpoint.
        ...(retention
          ? {
              afterCheckpoint: (roomId: string) => {
                void retention.compactRoom(roomId).catch((error) =>
                  log('retention.compact_failed', {
                    roomId,
                    ...errorLogFields(error),
                  }),
                )
              },
            }
          : {}),
      })
      const publicationVisibility = overrides.publicationVisibility ?? publication
      const roomRights = new RoomRightsService({
        policy,
        store: runtime,
        participants: invitations,
        ...(publicationVisibility ? { publications: publicationVisibility } : {}),
        clock: overrides.clock ?? (() => new Date()),
      })
      roomsServer = await createRoomsServer({
        store: runtime,
        factory,
        http: handle,
        admission,
        rights: roomRights,
        log,
        observe: roomObserver,
        ...(overrides.wallClock ? { wallClock: overrides.wallClock } : {}),
        ...(overrides.deadlineClock ? { deadlineClock: overrides.deadlineClock } : {}),
      })
      gateway = roomsServer.gateway
      const opened = roomsServer.gateway
      if (recoveryStorage)
        recovery = new RoomRecoveryService({
          store: runtime,
          factory,
          kernelHash: pool.kernelHash,
          blobs: recoveryStorage.blobs,
          cipher: recoveryStorage.cipher,
          adopt: (recovered) => opened.adopt(recovered),
          rights: roomRights,
          ...(overrides.wallClock ? { wallClock: overrides.wallClock } : {}),
          clock: overrides.clock ?? (() => new Date()),
          log,
        })
      await roomsServer.listen(env.PORT, env.HOST)
      binding = roomsServer.binding
      // MP-55: as lápides copiadas fora do banco voltam antes de o nó ficar pronto. Falhou: o nó
      // segue não pronto e a fila da exclusão tenta de novo a cada minuto.
      if (listableBlobs) await reconcileTombstones()
      else tombstonesReady = true
      await clockWatch.check()
      clockCheck = setInterval(() => void clockWatch.check(), CLOCK_SKEW_CHECK_INTERVAL_MS)
      started = true
      if (registry) heartbeat = new NodeHeartbeat({ registry, describe, log })
      // O primeiro anúncio antes de dizer "pronto"; falhou, o nó segue não pronto e tenta de novo.
      await heartbeat?.start()
      sweep = setInterval(() => {
        // Drenando, o nó não pega nem fecha sala de ninguém: os outros nós varrem.
        if (sweeping || draining) return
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
          .catch((error) => log('rooms.sweep_failed', { ...errorLogFields(error) }))
          .finally(() => {
            sweeping = undefined
          })
      }, SWEEP_INTERVAL_MS)
      artifactSweep = setInterval(() => {
        void rooms
          .openArtifactOrigins()
          .then((origins) =>
            savedArtifacts.retainOnly(
              origins.map(roomOriginKey),
              (overrides.clock ?? (() => new Date()))(),
            ),
          )
          .catch((error) =>
            log('rooms.artifact_sweep_failed', {
              ...errorLogFields(error),
            }),
          )
      }, ARTIFACT_SWEEP_INTERVAL_MS)
      if (artifactLeases)
        leaseSweep = setInterval(() => {
          // Drenando, o nó não varre: os outros nós soltam e renovam.
          if (leasing || draining) return
          leasing = artifactLeases
            .sweep()
            .then(({ released, renewed, failed }) => {
              if (released || renewed || failed)
                log('rooms.artifact_leases_swept', { released, renewed, failed })
            })
            .catch((error) =>
              log('rooms.artifact_lease_sweep_failed', {
                ...errorLogFields(error),
              }),
            )
            .finally(() => {
              leasing = undefined
            })
        }, ARTIFACT_LEASE_SWEEP_INTERVAL_MS)
      if (retention)
        retentionSweep = setInterval(() => {
          if (retaining || draining) return
          retaining = retention
            .sweep()
            .then(({ purged, compacted }) => {
              if (purged || compacted) log('retention.swept', { purged, compacted })
            })
            .catch((error) =>
              log('retention.sweep_failed', {
                ...errorLogFields(error),
              }),
            )
            .finally(() => {
              retaining = undefined
            })
        }, RETENTION_SWEEP_INTERVAL_MS)
      // MP-54: o consumo medido, a contagem global e o orçamento (só avisam; nada fecha sala).
      sampleUsage()
      usageSample = setInterval(sampleUsage, USAGE_SAMPLE_INTERVAL_MS)
      // MP-58: o atraso do laço de eventos (o orçamento é p99 ≤ 20 ms sob carga).
      let expected = performance.now() + EVENT_LOOP_PROBE_MS
      loopProbe = setInterval(() => {
        const at = performance.now()
        metrics.eventLoopLagMs.observe(Math.max(0, at - expected))
        expected = at + EVENT_LOOP_PROBE_MS
      }, EVENT_LOOP_PROBE_MS)
      usageFlush = setInterval(() => void flushUsage(), USAGE_FLUSH_INTERVAL_MS)
      capacityCheck = setInterval(() => {
        if (checkingCapacity) return
        checkingCapacity = true
        void monitor
          .checkCapacity()
          .catch((error) => log('capacity.check_failed', { ...errorLogFields(error) }))
          .finally(() => {
            checkingCapacity = false
          })
      }, CAPACITY_CHECK_INTERVAL_MS)
      budgetCheck = setInterval(() => {
        if (checkingBudget || env.MP_MONTHLY_BUDGET_BRL === undefined) return
        checkingBudget = true
        void monitor
          .checkBudget()
          .catch((error) =>
            log('capacity.budget_check_failed', {
              ...errorLogFields(error),
            }),
          )
          .finally(() => {
            checkingBudget = false
          })
      }, BUDGET_CHECK_INTERVAL_MS)
      purgeSweep = setInterval(() => {
        if (purging || draining) return
        purging = (async () => {
          if (!tombstonesReady) await reconcileTombstones()
          const { first, second, mirrored } = await purges.sweep()
          if (first || second || mirrored) log('privacy.purge_swept', { first, second, mirrored })
        })()
          .catch((error) =>
            log('privacy.purge_sweep_failed', {
              ...errorLogFields(error),
            }),
          )
          .finally(() => {
            purging = undefined
          })
      }, PURGE_SWEEP_INTERVAL_MS)
      privacySweep = setInterval(() => {
        if (guarding || draining) return
        guarding = privacyRetention
          .sweep()
          .then((report) => {
            if (Object.values(report).some(Boolean)) log('privacy.retention_swept', { ...report })
          })
          .catch((error) =>
            log('privacy.retention_failed', {
              ...errorLogFields(error),
            }),
          )
          .finally(() => {
            guarding = undefined
          })
      }, PRIVACY_RETENTION_INTERVAL_MS)
      if (listableBlobs)
        tombstoneSweep = setInterval(() => {
          if (draining) return
          void reconcileTombstones()
        }, TOMBSTONE_RECONCILE_INTERVAL_MS)
      log('app.started', {
        port: env.PORT,
        processId,
        release,
        commit,
        activeRooms: activeCapacity.activeRooms,
        capacityBasis: activeCapacity.basis,
      })
    },
    drain: drainNode,
    async stop() {
      draining = true
      const identity = binding ? { node: processId, binding: binding() } : null
      if (heartbeat && identity) await heartbeat.stop(identity)
      if (sweep) clearInterval(sweep)
      if (artifactSweep) clearInterval(artifactSweep)
      if (retentionSweep) clearInterval(retentionSweep)
      if (leaseSweep) clearInterval(leaseSweep)
      if (purgeSweep) clearInterval(purgeSweep)
      if (privacySweep) clearInterval(privacySweep)
      if (tombstoneSweep) clearInterval(tombstoneSweep)
      if (clockCheck) clearInterval(clockCheck)
      for (const timer of [usageSample, loopProbe, usageFlush, capacityCheck, budgetCheck])
        if (timer) clearInterval(timer)
      stopClosedRoomWatch?.()
      stopLockTimeoutWatch()
      if (leasing)
        await Promise.race([leasing, new Promise((resolve) => setTimeout(resolve, 5_000))])
      if (retaining)
        await Promise.race([retaining, new Promise((resolve) => setTimeout(resolve, 5_000))])
      for (const running of [purging, guarding])
        if (running)
          await Promise.race([running, new Promise((resolve) => setTimeout(resolve, 5_000))])
      await roomsServer?.stop()
      await pool?.dispose()
      // A varredura em curso termina antes de o banco fechar; prazo para não travar o desligamento.
      if (sweeping)
        await Promise.race([sweeping, new Promise((resolve) => setTimeout(resolve, 5_000))])
      // O consumo medido até aqui vai para a linha da hora antes de o banco fechar.
      ledger.sample()
      await Promise.race([flushUsage(), new Promise((resolve) => setTimeout(resolve, 5_000))])
      await client.end({ timeout: 5 })
      if (presence instanceof RedisPresenceStore) presence.close()
    },
  }
}
