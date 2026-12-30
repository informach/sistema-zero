/**
 * MP-58: a pilha da certificação de carga, montada do zero em cada execução (só no Linux do CI):
 * Postgres e Redis descartáveis em contêineres, um R2 falso local (`fake-r2.ts`, falado pelo mesmo
 * `R2CheckpointStore` que fala com o R2), dois ou mais nós do serviço em processos próprios e uma borda de verdade
 * (`api-gateway`) na frente de cada nó. Nada fala com a staging, o Railway ou o R2 de verdade.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createDisposableServices } from '../../../scripts/multiplayer/disposable-services'
import { chunks } from '../src/infrastructure/simulation/ipc-protocol'
import { qualificationDocker as docker } from '../src/qualification/docker'
import { availablePort, type GatewayProcess, startGateway } from '../tests/helpers/gateway-process'
import { journalRing } from '../tests/helpers/journal-keys'
import { createMultiplayerRig, type MultiplayerRig } from '../tests/helpers/rig'
import { INTERNAL_TOKEN } from '../tests/helpers/rooms-app'
import { type FakeR2, startFakeR2 } from './fake-r2'
import type { HistogramSnapshot, MemorySample } from './report'
import type { ScenarioName } from './scenarios'

const NODE_SCRIPT = resolve(import.meta.dir, 'node.ts')
/** Autores por jogo: 64 × 3 salas cobrem a etapa de cem salas de um jogo só. */
const PUBLICATIONS_PER_SCENARIO = 64

export interface LoadPublication {
  publicationId: string
  accountId: string
  profileId: string
}

function publicationsFor(count: number): LoadPublication[] {
  return Array.from({ length: count }, () => ({
    publicationId: randomUUID(),
    accountId: randomUUID(),
    profileId: randomUUID(),
  }))
}
const REGISTRY_KEY = randomBytes(24).toString('hex')

export interface LoadNode {
  name: string
  url: string
  port: number
  controlUrl: string
  release: string
  child: ReturnType<typeof Bun.spawn>
  stderr: string[]
}

export interface NodeOptions {
  release?: string
  clockSkewMs?: number
  /** Só o ensaio do rollback: um diretório no lugar do S3 (o nó N-1 só fala com diretório). */
  checkpointDir?: string
  kernelProcesses?: number
  env?: Record<string, string>
  /** O programa do nó (o N-1 usa o próprio, de outra árvore). */
  script?: string
  cwd?: string
  /** A mesma porta de antes (o nó que volta depois do kill -9: a borda dele continua apontando). */
  port?: number
  /** Outro banco e outro espaço no Redis (o ensaio do rollback não se mistura com a carga). */
  databaseUrl?: string
  namespace?: string
}

export class LoadStack {
  readonly nodes = new Map<string, LoadNode>()
  readonly gateways = new Map<string, GatewayProcess>()
  /**
   * As publicações de cada jogo, cada uma com o próprio autor: o limite de três salas por autor mora
   * no banco, e cem salas do mesmo jogo precisam de autores diferentes (como famílias diferentes
   * publicando o mesmo modelo). Os nós registram a mesma lista (o mesmo autor em todos).
   */
  readonly publications: Record<ScenarioName, LoadPublication[]> = {
    'coop-2d': publicationsFor(PUBLICATIONS_PER_SCENARIO),
    'turnos-privados': publicationsFor(PUBLICATIONS_PER_SCENARIO),
    'acao-3d-limite': publicationsFor(PUBLICATIONS_PER_SCENARIO),
  }
  /** A primeira publicação de cada jogo (o caos e o rollback abrem salas avulsas). */
  get publicationIds(): Record<ScenarioName, string> {
    return {
      'coop-2d': this.publications['coop-2d'][0]!.publicationId,
      'turnos-privados': this.publications['turnos-privados'][0]!.publicationId,
      'acao-3d-limite': this.publications['acao-3d-limite'][0]!.publicationId,
    }
  }
  readonly namespace = `mp_carga_${randomBytes(6).toString('hex')}`

  private constructor(
    readonly rig: MultiplayerRig,
    readonly redisUrl: string,
    readonly s3: FakeR2,
    private readonly services: Awaited<ReturnType<typeof createDisposableServices>>,
  ) {}

  static async create(): Promise<LoadStack> {
    if (process.platform !== 'linux') throw new Error('A carga roda só no Linux do CI.')
    const services = await createDisposableServices()
    process.env.MP_TEST_DATABASE_URL = services.databaseUrl
    process.env.MP_TEST_REDIS_URL = services.redisUrl
    process.env.MP_TEST_NAMESPACE = services.namespace
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s3 = startFakeR2()
    return new LoadStack(rig, services.redisUrl, s3, services)
  }

  get databaseUrl(): string {
    return this.rig.db.databaseUrl
  }

  /** O contêiner do Redis desta execução (o caos o pausa e o esvazia). */
  async redisContainer(): Promise<string> {
    const id = await docker([
      'ps',
      '--quiet',
      '--filter',
      `label=sistemazero.multiplayer.qualification=${this.services.namespace}`,
    ])
    if (!/^[a-f0-9]{12,64}$/.test(id)) throw new Error('Contêiner do Redis não encontrado.')
    return id
  }

  async startNode(name: string, options: NodeOptions = {}): Promise<LoadNode> {
    const port = options.port ?? (await availablePort())
    const control = await availablePort()
    const release = options.release ?? 'n'
    const child = Bun.spawn([process.execPath, '--no-env-file', options.script ?? NODE_SCRIPT], {
      cwd: options.cwd ?? resolve(import.meta.dir, '..'),
      env: {
        NODE_ENV: 'test',
        PORT: String(port),
        HOST: '127.0.0.1',
        MP_DATABASE_URL: options.databaseUrl ?? this.databaseUrl,
        DATABASE_POOL_MAX: '8',
        INTERNAL_API_TOKEN: INTERNAL_TOKEN,
        MP_JOURNAL_KEYS: journalRing('k-carga'),
        MP_REDIS_URL: this.redisUrl,
        MP_REDIS_NAMESPACE: options.namespace ?? this.namespace,
        MP_NODE_REGISTRY_KEY: REGISTRY_KEY,
        MP_NODE_ADDRESS: `http://127.0.0.1:${port}`,
        MP_RELEASE: release,
        MP_DRAIN_GRACE_MS: '5000',
        LOAD_CONTROL_PORT: String(control),
        LOAD_PUBLICATIONS: JSON.stringify(this.publications),
        LOAD_KERNEL_PROCESSES: String(options.kernelProcesses ?? 4),
        ...(options.clockSkewMs ? { LOAD_CLOCK_SKEW_MS: String(options.clockSkewMs) } : {}),
        ...(options.checkpointDir
          ? { MP_CHECKPOINT_DIR: options.checkpointDir }
          : {
              LOAD_S3_ENDPOINT: this.s3.endpoint,
              LOAD_S3_BUCKET: this.s3.bucket,
              LOAD_S3_ACCESS_KEY_ID: this.s3.accessKeyId,
              LOAD_S3_SECRET_ACCESS_KEY: this.s3.secretAccessKey,
            }),
        PATH: process.env.PATH ?? '',
        ...options.env,
      },
      stdout: 'ignore',
      stderr: 'pipe',
    })
    const node: LoadNode = {
      name,
      url: `http://127.0.0.1:${port}`,
      port,
      controlUrl: `http://127.0.0.1:${control}`,
      release,
      child,
      stderr: [],
    }
    void (async () => {
      const decoder = new TextDecoder()
      let buffer = ''
      for await (const chunk of chunks(child.stderr as ReadableStream<Uint8Array>)) {
        buffer += decoder.decode(chunk)
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          node.stderr.push(line)
          if (node.stderr.length > 5_000) node.stderr.splice(0, 1_000)
        }
      }
    })()
    const deadline = Date.now() + 90_000
    while (Date.now() < deadline) {
      if (child.exitCode !== null)
        throw new Error(
          `o nó ${name} não subiu (${child.exitCode}): ${node.stderr.slice(-20).join('\n')}`,
        )
      const ready = await fetch(`${node.url}/readyz`).then(
        (response) => response.ok,
        () => false,
      )
      if (ready) {
        this.nodes.set(name, node)
        return node
      }
      await Bun.sleep(200)
    }
    child.kill('SIGKILL')
    throw new Error(`o nó ${name} não ficou pronto: ${node.stderr.slice(-20).join('\n')}`)
  }

  /** Uma borda de verdade na frente do nó (cada jogador manda o próprio `x-forwarded-for`). */
  async startGateway(name: string, node: LoadNode): Promise<GatewayProcess> {
    const gateway = await startGateway(node.url, {
      env: { TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' },
    })
    this.gateways.set(name, gateway)
    return gateway
  }

  /**
   * O nó saiu sozinho (o processo morreu)? Volta na mesma porta, como o Railway reinicia uma réplica
   * que caiu. `true`: precisou voltar.
   */
  async ensureAlive(name: string): Promise<boolean> {
    const node = this.nodes.get(name)
    if (!node || node.child.exitCode === null) return false
    this.nodes.delete(name)
    await this.startNode(name, { port: node.port, release: node.release })
    return true
  }

  async stopNode(name: string, signal: 'SIGTERM' | 'SIGKILL'): Promise<void> {
    const node = this.nodes.get(name)
    if (!node) return
    this.nodes.delete(name)
    node.child.kill(signal)
    await node.child.exited
  }

  async signal(name: string, signal: 'SIGSTOP' | 'SIGCONT'): Promise<void> {
    const node = this.nodes.get(name)
    if (node) process.kill(node.child.pid, signal)
  }

  async faults(name: string, faults: Record<string, unknown>): Promise<void> {
    const node = this.nodes.get(name)
    if (!node) return
    const response = await fetch(`${node.controlUrl}/faults`, {
      method: 'POST',
      body: JSON.stringify(faults),
    })
    if (!response.ok) throw new Error(`falha do caos recusada no nó ${name}`)
  }

  async counters(name: string): Promise<NodeCounters | null> {
    const node = this.nodes.get(name)
    if (!node) return null
    return fetch(`${node.controlUrl}/counters`).then(
      (response) => response.json() as Promise<NodeCounters>,
      () => null,
    )
  }

  /** O diagnóstico de memória do nó (só o ensaio): depois de um coletor completo. */
  async heap(name: string): Promise<unknown> {
    const node = this.nodes.get(name)
    if (!node) return null
    return fetch(`${node.controlUrl}/heap`).then(
      (response) => response.json() as Promise<unknown>,
      () => null,
    )
  }

  async status(name: string): Promise<{ rooms: string[]; binding: string | null } | null> {
    const node = this.nodes.get(name)
    if (!node) return null
    return fetch(`${node.url}/internal/v1/node`, {
      headers: { 'x-internal-token': INTERNAL_TOKEN },
      signal: AbortSignal.timeout(3_000),
    }).then(
      (response) =>
        response.ok
          ? (response.json() as Promise<{ rooms: string[]; binding: string | null }>)
          : null,
      () => null,
    )
  }

  async metrics(name: string): Promise<string | null> {
    const node = this.nodes.get(name)
    if (!node) return null
    return fetch(`${node.url}/internal/v1/metrics`, {
      headers: { 'x-internal-token': INTERNAL_TOKEN },
      signal: AbortSignal.timeout(5_000),
    }).then(
      (response) => (response.ok ? response.text() : null),
      () => null,
    )
  }

  /** Os processos do nó: ele e os filhos (os processos do kernel), lidos do `/proc`. */
  async processTree(name: string): Promise<number[]> {
    const node = this.nodes.get(name)
    if (!node) return []
    const pids = [node.child.pid]
    for (let index = 0; index < pids.length; index++) {
      const pid = pids[index]!
      const children = await readFile(`/proc/${pid}/task/${pid}/children`, 'utf8').catch(() => '')
      for (const child of children.trim().split(/\s+/).filter(Boolean)) pids.push(Number(child))
    }
    return pids
  }

  /**
   * Memória residente e CPU somadas dos processos de todos os nós. `serviceRssBytes` é a do processo
   * de cada nó (o serviço) e `childRssBytes` a dos processos que ele abriu (o kernel): o soak separa
   * as duas para saber de onde vem um crescimento.
   */
  async usage(): Promise<{
    rssBytes: number
    serviceRssBytes: number
    childRssBytes: number
    cpuSeconds: number
  }> {
    let rssBytes = 0
    let serviceRssBytes = 0
    let cpuSeconds = 0
    for (const name of this.nodes.keys())
      for (const [index, pid] of (await this.processTree(name)).entries()) {
        const status = await readFile(`/proc/${pid}/status`, 'utf8').catch(() => '')
        const rss = status.split('\n').find((line) => line.startsWith('VmRSS:'))
        const bytes = Number(rss?.replace(/\D+/g, '') ?? 0) * 1024
        rssBytes += bytes
        if (index === 0) serviceRssBytes += bytes
        const stat = await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => '')
        if (stat) {
          const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
          cpuSeconds += (Number(fields[11]) + Number(fields[12])) / 100
        }
      }
    return { rssBytes, serviceRssBytes, childRssBytes: rssBytes - serviceRssBytes, cpuSeconds }
  }

  async walBytes(): Promise<number> {
    const [row] = await this.rig.db.sql<{ bytes: string }[]>`
      select pg_wal_lsn_diff(pg_current_wal_lsn(), '0/0')::text as bytes`
    return Number(row?.bytes ?? 0)
  }

  async tailInserts(): Promise<number> {
    const [row] = await this.rig.db.sql<{ n: string }[]>`
      select coalesce(sum(n_tup_ins), 0)::text as n from pg_stat_user_tables
      where schemaname = 'multiplayer' and relname = 'room_input_batches'`
    return Number(row?.n ?? 0)
  }

  /** As ações com ACK que NÃO estão no diário da sala (tem de ser zero). */
  async missingConfirmed(rooms: { roomId: string; acked: string[] }[]): Promise<number> {
    let missing = 0
    for (const room of rooms) {
      if (!room.acked.length) continue
      const rows = await this.rig.db.sql<{ operation_id: string }[]>`
        select operation_id from multiplayer.room_commands where room_id = ${room.roomId}`
      const stored = new Set(rows.map((row) => row.operation_id.toLowerCase()))
      for (const operationId of room.acked) if (!stored.has(operationId.toLowerCase())) missing++
    }
    return missing
  }

  /** Slot duplo e cota passada (os limites que moram no banco). */
  async quotaViolations(): Promise<{ doubleSlots: number; quota: number }> {
    const [row] = await this.rig.db.sql<{ double_slots: number; quota: number }[]>`
      select
        (select count(*)::int from (select room_id from multiplayer.author_room_slots
          where room_id is not null group by room_id having count(*) > 1) d) as double_slots,
        ((select count(*)::int from (select author_audience, profile_id
          from multiplayer.author_room_slots where room_id is not null
          group by author_audience, profile_id having count(*) > 3) a)
         + (select count(*)::int from (select room_id from multiplayer.room_participants
          where status <> 'left' group by room_id having count(*) > 4) p)) as quota`
    return { doubleSlots: row?.double_slots ?? 0, quota: row?.quota ?? 0 }
  }

  /** Como cada sala terminou (para o encerramento claro no caos). */
  async closeReasons(roomIds: string[]): Promise<Map<string, string | null>> {
    if (!roomIds.length) return new Map()
    const rows = await this.rig.db.sql<
      { id: string; status: string; close_reason: string | null }[]
    >`
      select id, status, close_reason from multiplayer.rooms where id in ${this.rig.db.sql(roomIds)}`
    return new Map(rows.map((row) => [row.id, row.status === 'closed' ? row.close_reason : null]))
  }

  async dispose(): Promise<void> {
    for (const gateway of this.gateways.values()) await gateway.stop().catch(() => undefined)
    for (const name of [...this.nodes.keys()]) await this.stopNode(name, 'SIGKILL')
    this.s3.stop()
    await this.rig.dispose().catch(() => undefined)
    await this.services.dispose().catch(() => undefined)
  }
}

export interface NodeCounters {
  r2Puts: number
  r2Gets: number
  r2PutBytes: number
  dbCalls: number
  pool: { processes: number; rooms: number; roomsPerProcess: number[]; pids: number[] } | null
}

/** Um histograma do texto do Prometheus (`<nome>_bucket{...,le="x"}`), filtrado pelos rótulos. */
export function parseHistogram(
  text: string,
  name: string,
  labels: Record<string, string> = {},
): HistogramSnapshot | null {
  const bounds: number[] = []
  const cumulative: number[] = []
  let count = 0
  const want = Object.entries(labels).map(([key, value]) => `${key}="${value}"`)
  for (const line of text.split('\n')) {
    if (!line.startsWith(`${name}_bucket{`) && !line.startsWith(`${name}_count`)) continue
    if (!want.every((label) => line.includes(label))) continue
    const value = Number(line.slice(line.lastIndexOf(' ') + 1))
    if (line.startsWith(`${name}_count`)) {
      count = value
      continue
    }
    const le = /le="([^"]+)"/.exec(line)?.[1]
    if (!le || le === '+Inf') continue
    bounds.push(Number(le))
    cumulative.push(value)
  }
  return bounds.length ? { bounds, cumulative, count } : null
}

/** O que aconteceu entre duas leituras do mesmo histograma. */
export function histogramDelta(
  after: HistogramSnapshot | null,
  before: HistogramSnapshot | null,
): HistogramSnapshot | null {
  if (!after) return null
  if (!before) return after
  return {
    bounds: after.bounds,
    cumulative: after.cumulative.map((value, index) => value - (before.cumulative[index] ?? 0)),
    count: after.count - before.count,
  }
}

export function counterValue(
  text: string,
  name: string,
  labels: Record<string, string> = {},
): number {
  const want = Object.entries(labels).map(([key, value]) => `${key}="${value}"`)
  let total = 0
  for (const line of text.split('\n')) {
    if (!line.startsWith(name) || line.startsWith('#')) continue
    const head = line.slice(0, line.lastIndexOf(' '))
    if (head !== name && !head.startsWith(`${name}{`)) continue
    if (!want.every((label) => head.includes(label))) continue
    total += Number(line.slice(line.lastIndexOf(' ') + 1))
  }
  return total
}

export type { MemorySample }
