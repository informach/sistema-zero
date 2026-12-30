import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  type MultiplayerManifest,
  type PublicationBinding,
  parseMultiplayerManifest,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { KeyRing } from '@sistemazero/core/multiplayer/key-ring'
import { SnapshotDeltaReceiver } from '@sistemazero/core/multiplayer/snapshot-delta'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_DELTA_PROTOCOL_VERSION,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
  type RoomRefusedMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import { createTransportClient } from '@sistemazero/multiplayer-client/transport'
import {
  signUpgradeProof,
  type TicketKeys,
  verifyUpgradeTicket,
} from '../../../api-gateway/src/application/multiplayer/upgrade-ticket'
import type { RequestBudgets } from '../../src/application/abuse/request-budgets'
import type { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import {
  createApplication,
  type MultiplayerApplication,
  type MultiplayerOverrides,
} from '../../src/composition-root'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
import type { HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import type { HostingRightsReader } from '../../src/domain/ports/hosting-rights.port'
import type { PlayPeople } from '../../src/domain/ports/play-people.port'
import type {
  PublicationVisibility,
  PublicationVisibilityVerdict,
} from '../../src/domain/ports/publication-visibility.port'
import type { RoomArtifactSource } from '../../src/domain/ports/room-artifact-source.port'
import type {
  RoomOriginResolution,
  RoomOriginResolver,
} from '../../src/domain/ports/room-origin-resolver.port'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { UPGRADE_PROOF_HEADERS } from '../../src/infrastructure/socket/socket-admission'
import { journalRing } from './journal-keys'
import { createMultiplayerRig, type MultiplayerRig } from './rig'
import { publicationBinding, teamActor } from './room-service'

export const INTERNAL_TOKEN = 'token-interno-de-teste-sala-0001'
/** O token do aviso imediato (5.5c), diferente do interno entre os nós. */
export const REVOCATION_TOKEN = 'r'.repeat(48)
export const TEST_ORIGIN = 'https://kids.staging.sistemazero.test'

/**
 * Os cabeçalhos que a borda põe no upgrade (MP-20), assinados com a função da própria borda. Os
 * testes da sala falam direto com o serviço fazendo o papel da borda; a passagem pela borda de
 * verdade está em `tests/integration/gateway-wss.test.ts`.
 */
export function gatewayProofHeaders(
  ticket: string,
  at = Date.now(),
  /**
   * MP-63: o token interno da borda que assina (o padrão é o dos testes). MP-59: ou o anel da
   * borda (`MULTIPLAYER_SOCKET_TICKET_KEYS`), cuja primeira chave assina a prova.
   */
  token: TicketKeys = INTERNAL_TOKEN,
): Record<string, string> {
  const { jti } = ticketClaims(ticket)
  return {
    [UPGRADE_PROOF_HEADERS.ticket]: ticket,
    [UPGRADE_PROOF_HEADERS.origin]: TEST_ORIGIN,
    [UPGRADE_PROOF_HEADERS.at]: String(at),
    [UPGRADE_PROOF_HEADERS.proof]: signUpgradeProof({ jti, origin: TEST_ORIGIN, at }, token),
  }
}

/** As claims do bilhete, sem conferir a assinatura (o `kid` da MP-59 vem antes do payload). */
export function ticketClaims(ticket: string): {
  jti: string
  sub: string
  room: string
  gen: number
  node: string
  sid: string
} {
  const parts = ticket.split('.')
  const payload = (parts.length === 3 ? parts[1] : parts[0]) ?? ''
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
}

type SdkRoom = Awaited<
  ReturnType<ReturnType<typeof createTransportClient>['consumeSeatReservation']>
>

export function rulesHashOf(rules: unknown): string {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
}

export function manifestFor(
  rules: unknown,
  kernelHash: string,
  minimumPlayers = 2,
): MultiplayerManifest {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  const manifest = parseMultiplayerManifest({
    formatVersion: 1,
    mode: parsed.value.mode,
    enabledModes: [parsed.value.mode],
    minimumPlayers,
    engine: {
      engineId: parsed.value.dimension === '3d' ? 'game-3d' : 'game-2d',
      language: 'javascript',
      engineVersion: '1.0.0',
      adapterVersion: '1.0.0',
      engineHash: 'c'.repeat(64),
      protocolVersion: 1,
    },
    rulesHash: rulesHashOf(rules),
    kernelHash,
    protocolVersion: 1,
    limitsVersion: 1,
  })
  if (!manifest.ok) throw new Error('manifesto de teste inválido')
  return manifest.value
}

/** Publicações de TESTE com manifesto próprio (a fonte confiável de verdade chega na 6.4). */
export class ManifestPublications implements RoomOriginResolver, PublicationVisibility {
  readonly #items = new Map<
    string,
    { binding: PublicationBinding; manifest: MultiplayerManifest; title?: string }
  >()
  /** MP-25: as publicações que saíram do ar (o autor retirou ou a moderação escondeu). */
  readonly #withdrawn = new Set<string>()
  /** MP-25: a fonte da visibilidade fora do ar (a conferência não tem resposta). */
  unavailable = false
  /** Quantas vezes a sala perguntou se a publicação continua no ar. */
  visibilityChecks = 0

  /** MP-25: a publicação sai do ar (não abre sala nova e a aberta fecha ao conferir). */
  withdraw(publicationId: string) {
    this.#withdrawn.add(publicationId.toLowerCase())
  }

  async visibility(binding: PublicationBinding): Promise<PublicationVisibilityVerdict> {
    this.visibilityChecks++
    if (this.unavailable) return 'unavailable'
    return this.#withdrawn.has(binding.publicationId.toLowerCase()) ? 'hidden' : 'visible'
  }
  /** `title`: o nome do jogo que a fonte conferiu (MP-48; a sala o guarda na criação). */
  register(
    manifest: MultiplayerManifest,
    overrides: Partial<PublicationBinding> = {},
    title?: string,
  ) {
    const binding = publicationBinding(overrides)
    this.#items.set(binding.publicationId, { binding, manifest, ...(title ? { title } : {}) })
    return binding
  }
  async resolve(input: {
    origin: { kind: string; publicationId?: string }
  }): Promise<RoomOriginResolution> {
    const item =
      input.origin.kind === 'publication' && input.origin.publicationId
        ? this.#items.get(input.origin.publicationId)
        : undefined
    if (!item || this.#withdrawn.has(item.binding.publicationId.toLowerCase()))
      return { ok: false, reason: 'PUBLICATION_HIDDEN' }
    return {
      ok: true,
      room: {
        origin: { kind: 'publication', binding: item.binding },
        ownershipReceiptHash: 'd'.repeat(64),
        manifest: item.manifest,
        ...(item.title ? { title: item.title } : {}),
      },
    }
  }
}

/** Regras de TESTE por hash: o serviço confere o hash canônico antes de usar. */
export class RegisteredArtifacts implements RoomArtifactSource {
  readonly #byHash = new Map<string, unknown>()
  register(hash: string, rules: unknown) {
    this.#byHash.set(hash, rules)
  }
  async rules(input: { rulesHash: string }) {
    return this.#byHash.has(input.rulesHash)
      ? { ok: true as const, rules: this.#byHash.get(input.rulesHash) }
      : { ok: false as const }
  }
}

async function availablePort(): Promise<number> {
  const listener = createServer()
  await new Promise<void>((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', () => resolve())
  })
  const address = listener.address()
  await new Promise<void>((resolve) => listener.close(() => resolve()))
  if (!address || typeof address === 'string') throw new Error('Sem porta de teste.')
  return address.port
}

export interface RoomsHarness {
  rig: MultiplayerRig
  app: MultiplayerApplication
  endpoint: string
  kernelHash: string
  publications: ManifestPublications
  artifacts: RegisteredArtifacts
  /** O `INTERNAL_API_TOKEN` deste processo (MP-63: muda numa rotação). */
  internalToken: string
  /**
   * MP-59: o anel da borda que leva os jogadores deste ajudante (`MULTIPLAYER_SOCKET_TICKET_KEYS`).
   * Ausente, a borda é a de sempre (só o `internalToken`) e o bilhete não é conferido aqui. Com
   * ele, `Player.connect` faz o que a borda faz: confere o bilhete com este anel (recusa lança) e
   * assina a prova com a primeira chave. Sempre o anel lido (`parseKeyRing`): um texto cru seria
   * tomado pelo token interno.
   */
  gatewayKeys?: KeyRing
  dispose(): Promise<void>
}

export async function startRooms(
  options: {
    artifacts?: RoomArtifactSource | null
    /** A fonte da origem (o padrão são as publicações de teste deste ajudante). */
    origins?: RoomOriginResolver
    /**
     * Liga a fonte real do projeto salvo (a cópia selada atrás dos endereços assinados), como a
     * composição de produção: sem as publicações e regras de teste deste ajudante.
     */
    savedProjectStorageBaseUrl?: string
    wrapRuntimeStore?: (store: RoomRuntimeStore) => RoomRuntimeStore
    kernel?: { entry?: string; maxProcesses?: number; maxRoomsPerProcess?: number }
    /**
     * O banco de outro harness (retomada, 6.5: dois processos do serviço no mesmo banco). Quem
     * criou o rig é quem o descarta.
     */
    rig?: MultiplayerRig
    /** O armazenamento privado da retomada (o mesmo para os dois processos). */
    checkpoints?: CheckpointBlobStore
    /** O anel de chaves do diário (`MP_JOURNAL_KEYS`); o padrão é uma chave de teste. */
    journalKeys?: string
    /**
     * MP-63: o `INTERNAL_API_TOKEN` do processo (a rotação do bilhete do socket); o padrão é o
     * `INTERNAL_TOKEN` dos testes.
     */
    internalToken?: string
    /** MP-59: o anel do bilhete do processo (`MP_SOCKET_TICKET_KEYS`); o padrão é nenhum (`legado`). */
    ticketKeys?: string
    /** MP-22: o CPython 3.14.2 do analisador Python (`MP_PYTHON_EXECUTABLE`). */
    pythonExecutable?: string
    /** Mundo 3D: o studio-runtime (de mentira, nos testes) e o segredo próprio da foto. */
    worldMap?: { readonly runtimeUrl: string; readonly secret: string }
    /**
     * A regra do editor pelo Members (`MP_HOSTING_POLICY=members`): quem abre e quem joga é
     * perguntado ao Members deste endereço, com o token próprio. Sem isto, a da construção.
     */
    members?: { readonly url: string; readonly token: string }
    /** MP-47: o apelido e a guarda (o Members de mentira dos testes do responsável). */
    people?: PlayPeople
    /** MP-47/48 (28/12): o direito de abrir salas resolvido (o Members de mentira dos ensaios). */
    hostingRights?: HostingRightsReader
    /** MP-54: o nó como a admissão por capacidade o vê (só para provar as defesas de baixo). */
    capacityNode?: MultiplayerOverrides['capacityNode']
    /**
     * Multiplayer na escola: o serviço das escolas (a turma de agora do aluno do crachá) e o token
     * do par (`MP_INSTITUTIONS_URL` e `MP_SCHOOL_TOKEN`, que também abre a API interna da escola).
     */
    school?: { readonly institutionsUrl: string; readonly token: string }
    /** MP-55: os orçamentos por conta e sala (`null` desliga, só nos ensaios de ciclo). */
    budgets?: RequestBudgets | null
    /** MP-25: a regra de quem abre e joga (o padrão é a da construção, sem prazo). */
    policy?: HostingPolicy
    /** MP-25: o relógio de parede dos direitos da sala aberta (o padrão é o do processo). */
    wallClock?: () => number
    /** MP-19: o relógio dos prazos de sala vazia e lobby parado (o padrão é o do processo). */
    deadlineClock?: () => number
    /**
     * O `now` do serviço: posse, reservas, diário e a varredura das origens guardadas, que solta a
     * origem sem sala aberta 2 min depois de guardada. O padrão é o relógio PARADO do banco de
     * teste, que os testes adiantam à mão (`rig.clock.set`). O ensaio no navegador, que roda em
     * tempo real por dezenas de minutos, passa o relógio do processo: parado, a varredura nunca
     * via o tempo passar e a 33ª origem nova era recusada (docs/qa/multiplayer/WEBKIT-CAPACIDADE-20261228.md).
     */
    clock?: () => Date
    /** O registro do serviço (para o teste ver os eventos, como a retomada da rodada da MP-18). */
    log?: (event: string, details?: Record<string, unknown>) => void
  } = {},
): Promise<RoomsHarness> {
  const shared = options.rig
  const rig = shared ?? (await createMultiplayerRig({ isolatedDatabase: true }))
  const kernel = await loadCommittedKernel()
  const publications = new ManifestPublications()
  const artifacts = new RegisteredArtifacts()
  const port = await availablePort()
  const app = createApplication(
    {
      NODE_ENV: 'test',
      PORT: port,
      HOST: '127.0.0.1',
      MP_DATABASE_URL: rig.db.databaseUrl,
      DATABASE_POOL_MAX: 4,
      INTERNAL_API_TOKEN: options.internalToken ?? INTERNAL_TOKEN,
      ...(options.ticketKeys ? { MP_SOCKET_TICKET_KEYS: options.ticketKeys } : {}),
      MP_JOURNAL_KEYS: options.journalKeys ?? journalRing('k-teste'),
      // Réplica única (sem Redis): só os padrões do env das réplicas (6.6).
      MP_REDIS_NAMESPACE: 'mp',
      MP_HOSTING_POLICY: options.members ? 'members' : 'construction',
      ...(options.members
        ? { MP_MEMBERS_URL: options.members.url, MP_MEMBERS_HOSTING_TOKEN: options.members.token }
        : {}),
      MP_DRAIN_GRACE_MS: 20_000,
      MP_REVOCATION_TOKEN: REVOCATION_TOKEN,
      ...(options.savedProjectStorageBaseUrl
        ? { MP_SAVED_PROJECT_STORAGE_BASE_URL: options.savedProjectStorageBaseUrl }
        : {}),
      ...(options.pythonExecutable ? { MP_PYTHON_EXECUTABLE: options.pythonExecutable } : {}),
      ...(options.school
        ? {
            MP_INSTITUTIONS_URL: options.school.institutionsUrl,
            MP_SCHOOL_TOKEN: options.school.token,
          }
        : {}),
      ...(options.worldMap
        ? {
            MP_WORLD_MAP_RUNTIME_URL: options.worldMap.runtimeUrl,
            MP_WORLD_MAP_SECRET: options.worldMap.secret,
          }
        : {}),
    },
    {
      ...(options.savedProjectStorageBaseUrl
        ? {}
        : {
            origins: options.origins ?? publications,
            artifacts: options.artifacts === null ? undefined : (options.artifacts ?? artifacts),
            // MP-25: a sala da publicação de teste confere a visibilidade nas publicações daqui.
            publicationVisibility: publications,
          }),
      clock: options.clock ?? rig.clock.now,
      wrapRuntimeStore: options.wrapRuntimeStore,
      kernel: options.kernel,
      checkpoints: options.checkpoints,
      ...(options.people ? { people: options.people } : {}),
      ...(options.hostingRights ? { hostingRights: options.hostingRights } : {}),
      ...(options.budgets !== undefined ? { budgets: options.budgets } : {}),
      ...(options.capacityNode ? { capacityNode: options.capacityNode } : {}),
      ...(options.policy ? { policy: options.policy } : {}),
      ...(options.wallClock ? { wallClock: options.wallClock } : {}),
      ...(options.deadlineClock ? { deadlineClock: options.deadlineClock } : {}),
      ...(options.log ? { log: options.log } : {}),
    },
  )
  try {
    await app.start()
  } catch (error) {
    if (!shared) await rig.dispose()
    throw error
  }
  return {
    rig,
    app,
    endpoint: `http://127.0.0.1:${port}`,
    kernelHash: kernel.hash,
    publications,
    artifacts,
    internalToken: options.internalToken ?? INTERNAL_TOKEN,
    async dispose() {
      try {
        await app.stop()
      } finally {
        if (!shared) await rig.dispose()
      }
    },
  }
}

export interface HttpResult<T> {
  status: number
  body: T & { error?: { code: string } }
}

export async function post<T = Record<string, unknown>>(
  harness: RoomsHarness,
  path: string,
  actor: MultiplayerActor,
  body: unknown,
  extra: Record<string, string> = {},
): Promise<HttpResult<T>> {
  const response = await fetch(`${harness.endpoint}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-token': harness.internalToken,
      'x-auth-user-id': actor.subjectId,
      'x-auth-user-role': actor.role,
      'x-auth-user-status': 'active',
      ...extra,
    },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as HttpResult<T>['body'] }
}

/**
 * Um jogador de verdade: identidade da borda, reserva, socket do SDK e o que a sala mandou. Por
 * padrão fala o protocolo 1 (nunca pede deltas: a página de antes da atualização); com
 * `{ deltas: true }`, pede o protocolo 2 quando a sala diz que sabe e aplica os deltas (MP-58).
 */
export class Player {
  room: SdkRoom | null = null
  info: RoomInfoMessage | null = null
  snapshots: ConfirmedSnapshot[] = []
  /** MP-58: o que chegou de cada tipo, desde a última conexão (`connect`). */
  received = { snapshot: 0, delta: 0, discarded: 0 }
  /** MP-58: o tipo da primeira mensagem de estado de cada conexão. */
  firstStateKinds: ('snapshot' | 'delta')[] = []
  /** Quando cada estado chegou (relógio do processo do teste). */
  snapshotTimes: number[] = []
  refused: RoomRefusedMessage[] = []
  /** MP-45: as reações que a sala repassou a este jogador. */
  reactions: unknown[] = []
  acks: string[] = []
  closedWith: number | null = null
  slot: number | null = null

  /** O mesmo `actor` em outro harness é a mesma pessoa voltando (retomada, 6.5). */
  constructor(
    private readonly harness: RoomsHarness,
    readonly actor: MultiplayerActor = teamActor(),
    readonly options: { readonly deltas?: boolean } = {},
  ) {}

  async reserve(roomId: string, generation: number) {
    const seat = await post<{ seat: { playerSlot: number; reservationId: string } }>(
      this.harness,
      `/v1/rooms/${roomId}/seats`,
      this.actor,
      { generation },
    )
    return seat
  }

  async join(roomId: string, generation: number) {
    const seat = await this.reserve(roomId, generation)
    if (seat.status !== 201) throw new Error(`reserva recusada: ${seat.body.error?.code}`)
    this.slot = seat.body.seat.playerSlot
    await this.connect(roomId, generation, seat.body.seat.reservationId)
    return this
  }

  async connect(roomId: string, generation: number, reservationId: string) {
    const connected = await post<{ seat: unknown; upgradeTicket: string }>(
      this.harness,
      `/v1/rooms/${roomId}/connect`,
      this.actor,
      { generation, reservationId },
    )
    if (connected.status !== 201) throw new Error(`conexão recusada: ${connected.body.error?.code}`)
    const gateway = this.harness.gatewayKeys
    const at = Date.now()
    // MP-59: com o anel da borda declarado, a borda deste ajudante confere o bilhete como a de
    // verdade (`authorize-upgrade.ts`) antes de assinar a prova.
    if (gateway !== undefined && !verifyUpgradeTicket(connected.body.upgradeTicket, gateway, at))
      throw new Error('a borda recusou o bilhete (TICKET_INVALID)')
    const client = createTransportClient(this.harness.endpoint, {
      headers: gatewayProofHeaders(
        connected.body.upgradeTicket,
        at,
        gateway ?? this.harness.internalToken,
      ),
    })
    const room = await client.consumeSeatReservation(
      connected.body.seat as Parameters<typeof client.consumeSeatReservation>[0],
    )
    room.reconnection.enabled = false
    const deltas = new SnapshotDeltaReceiver()
    let asked = false
    let first = true
    this.received = { snapshot: 0, delta: 0, discarded: 0 }
    const state = (kind: 'snapshot' | 'delta', snapshot: ConfirmedSnapshot | null) => {
      if (first) this.firstStateKinds.push(kind)
      first = false
      this.received[kind]++
      if (!snapshot) {
        this.received.discarded++
        return
      }
      this.snapshots.push(snapshot)
      this.snapshotTimes.push(performance.now())
    }
    room.onMessage(ROOM_SERVER_MESSAGES.room, (info: RoomInfoMessage) => {
      this.info = info
      if (this.options.deltas && !asked && (info.protocol ?? 1) >= ROOM_DELTA_PROTOCOL_VERSION) {
        asked = true
        room.send(ROOM_CLIENT_MESSAGES.protocol, { version: ROOM_DELTA_PROTOCOL_VERSION })
      }
    })
    room.onMessage(ROOM_SERVER_MESSAGES.snapshot, (snapshot: ConfirmedSnapshot) => {
      state('snapshot', deltas.full(snapshot))
    })
    room.onMessage(ROOM_SERVER_MESSAGES.delta, (delta: unknown) => {
      state('delta', deltas.delta(delta))
    })
    room.onMessage(ROOM_SERVER_MESSAGES.reaction, (reaction: unknown) => {
      this.reactions.push(reaction)
    })
    room.onMessage(ROOM_SERVER_MESSAGES.refused, (refused: RoomRefusedMessage) => {
      this.refused.push(refused)
    })
    room.onMessage(ROOM_SERVER_MESSAGES.ack, (ack: { operationId: string }) => {
      this.acks.push(ack.operationId)
    })
    room.onLeave((code: number) => {
      this.closedWith = code
    })
    this.room = room
    this.closedWith = null
    return this
  }

  send(type: string, payload?: unknown) {
    this.room!.send(type, payload ?? {})
  }

  get latest(): ConfirmedSnapshot | null {
    return this.snapshots.at(-1) ?? null
  }
}

export async function until(
  check: () => boolean,
  message: string,
  timeoutMs = 10_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (check()) return
    await Bun.sleep(20)
  }
  throw new Error(`Esperava: ${message}`)
}

/** Espera uma conferência assíncrona (banco, por exemplo) ficar verdadeira. */
export async function untilAsync(
  check: () => Promise<boolean>,
  message: string,
  timeoutMs = 10_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await check()) return
    await Bun.sleep(50)
  }
  throw new Error(`Esperava: ${message}`)
}

export const uuidN = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`
export { randomUUID }
