/**
 * MP-58: um nó de verdade do serviço de salas para a certificação de carga, num processo próprio
 * (o Colyseus é um por processo, como uma réplica no Railway). Tudo é o serviço de produção
 * (`createApplication`), com quatro diferenças, todas do ensaio:
 *
 * - a origem das salas são as publicações dos jogos da carga (`load/scenarios.ts`), registradas na
 *   subida (a fonte real das publicações fala com o studio-runtime, fora do ensaio);
 * - o armazenamento privado é um servidor S3 local (o mesmo cliente do R2, outro endereço) ou um
 *   diretório; nunca o R2 de verdade;
 * - a capacidade ativa vem do ensaio (`LOAD_CAPACITY_ROOMS`): a carga precisa passar do teto
 *   provisório para achar o limite;
 * - uma porta de controle (`LOAD_CONTROL_PORT`, só no loopback) liga as falhas do caos: R2 lento,
 *   upload incompleto, R2 fora, banco lento e banco pendurado (rede dividida). Nada disso existe no
 *   serviço; é um invólucro em volta das mesmas portas.
 *
 * SIGTERM drena e para, como o `src/index.ts`.
 */
import { createApplication } from '../src/composition-root'
import type { CheckpointBlobStore } from '../src/domain/ports/checkpoint-blob-store.port'
import { loadEnv } from '../src/infrastructure/config/env'
import { loadCommittedKernel } from '../src/infrastructure/simulation/committed-kernel'
import { FileCheckpointStore } from '../src/infrastructure/storage/file-checkpoint-store'
import { R2CheckpointStore } from '../src/infrastructure/storage/r2-checkpoint-store'
import { ManifestPublications, manifestFor, RegisteredArtifacts } from '../tests/helpers/rooms-app'
import { loadScenarios, type ScenarioName } from './scenarios'

const env = loadEnv(process.env)
const catalog = JSON.parse(process.env.LOAD_PUBLICATIONS ?? '{}') as Record<
  ScenarioName,
  { publicationId: string; accountId: string; profileId: string }[]
>
const kernel = await loadCommittedKernel()
const publications = new ManifestPublications()
const artifacts = new RegisteredArtifacts()
for (const scenario of Object.values(loadScenarios())) {
  const list = catalog[scenario.name]
  if (!list?.length) throw new Error(`LOAD_PUBLICATIONS sem ${scenario.name}`)
  const manifest = manifestFor(scenario.rules, kernel.hash)
  artifacts.register(manifest.rulesHash, scenario.rules)
  // Cada publicação com o próprio autor (o mesmo em todos os nós).
  for (const item of list) publications.register(manifest, item, scenario.name)
}

/** As falhas ligadas agora (a porta de controle troca). */
const faults = {
  r2DelayMs: 0,
  r2Truncate: false,
  r2Down: false,
  dbDelayMs: 0,
  dbHang: false,
}
const counters = { r2Puts: 0, r2Gets: 0, r2PutBytes: 0, dbCalls: 0 }
let releaseHang: (() => void) | null = null
let hung: Promise<void> | null = null

function baseStore(): CheckpointBlobStore & {
  list?: (prefix: string, limit: number) => Promise<string[]>
} {
  if (process.env.LOAD_S3_ENDPOINT)
    return new R2CheckpointStore({
      endpoint: process.env.LOAD_S3_ENDPOINT,
      accountId: 'ensaio',
      bucket: process.env.LOAD_S3_BUCKET ?? '',
      accessKeyId: process.env.LOAD_S3_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.LOAD_S3_SECRET_ACCESS_KEY ?? '',
    })
  if (!env.MP_CHECKPOINT_DIR) throw new Error('Sem armazenamento privado no ensaio.')
  return new FileCheckpointStore(env.MP_CHECKPOINT_DIR)
}

/** O armazenamento privado com as falhas do caos (lento, incompleto, fora) e a contagem. */
function faultyStore(store: ReturnType<typeof baseStore>): CheckpointBlobStore {
  const wrapped: CheckpointBlobStore & {
    list?: (prefix: string, limit: number) => Promise<string[]>
  } = {
    async put(key, bytes) {
      if (faults.r2DelayMs) await Bun.sleep(faults.r2DelayMs)
      if (faults.r2Down) throw new Error('armazenamento fora (caos)')
      counters.r2Puts++
      counters.r2PutBytes += bytes.byteLength
      // Upload incompleto: o objeto chega cortado (a releitura do diário confere e recusa).
      await store.put(
        key,
        faults.r2Truncate ? bytes.slice(0, Math.max(1, bytes.byteLength >> 1)) : bytes,
      )
    },
    async get(key) {
      if (faults.r2DelayMs) await Bun.sleep(faults.r2DelayMs)
      if (faults.r2Down) throw new Error('armazenamento fora (caos)')
      counters.r2Gets++
      return store.get(key)
    },
    delete: (key) => store.delete(key),
  }
  if (store.list) wrapped.list = (prefix, limit) => store.list!(prefix, limit)
  return wrapped
}

const base = baseStore()
// O armazenamento do ensaio precisa responder antes de qualquer sala (falha aqui é da pilha, não
// do serviço): grava, relê e apaga um objeto de prova.
{
  const probe = `rooms/00000000-0000-4000-8000-000000000000/probe-${process.pid}`
  try {
    await base.put(probe, new Uint8Array([1, 2, 3]))
    const read = await base.get(probe)
    if (read?.byteLength !== 3) throw new Error(`releitura com ${read?.byteLength ?? 'nada'}`)
    await base.delete(probe)
  } catch (error) {
    process.stderr.write(
      `${JSON.stringify({ event: 'load.storage_failed', error: String(error), code: (error as { code?: unknown }).code })}\n`,
    )
    process.exit(5)
  }
}
const blobs = faultyStore(base)
/**
 * A comparação da escolha do diário (MP-58): `r2-por-lote` refaz o caminho de antes (até a MP-54),
 * na mesma fronteira: cada lote vai ao armazenamento, é relido e só então o banco registra (sem os
 * bytes na linha). O padrão é o de agora (`cauda-no-banco`).
 */
const legacyJournal = process.env.LOAD_JOURNAL_MODE === 'r2-por-lote'
const skew = Number(process.env.LOAD_CLOCK_SKEW_MS ?? 0)
const app = createApplication(env, {
  origins: publications,
  artifacts,
  checkpoints: blobs,
  kernel: { maxProcesses: Number(process.env.LOAD_KERNEL_PROCESSES ?? 4) },
  budgets: null,
  capacity: {
    activeRooms: Number(process.env.LOAD_CAPACITY_ROOMS ?? 400),
    basis: 'provisional',
    certifiedRooms: null,
  },
  ...(skew ? { clock: () => new Date(Date.now() + skew) } : {}),
  // O banco lento ou pendurado só na gravação da sala (posse, diário, checkpoint): é o caminho que
  // decide confirmação e cerca.
  wrapRuntimeStore: (store) =>
    new Proxy(store, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver)
        if (typeof value !== 'function') return value
        return async (...args: unknown[]) => {
          counters.dbCalls++
          if (faults.dbDelayMs) await Bun.sleep(faults.dbDelayMs)
          if (hung) await hung
          if (legacyJournal && property === 'appendJournal') {
            const input = args[0] as { blob: { blobRef: string; inline?: Uint8Array | null } }
            const bytes = input.blob.inline
            if (bytes) {
              await blobs.put(input.blob.blobRef, bytes)
              if (!(await blobs.get(input.blob.blobRef))) throw new Error('lote não relido')
              args[0] = { ...input, blob: { ...input.blob, inline: null } }
            }
          }
          return value.apply(target, args)
        }
      },
    }),
  log: (event, details) => {
    if (
      /failed|refused|drain|recover|transfer|lost|exceeded|ended|fenced|capacity|error|artifact|origin|unavailable/.test(
        event,
      )
    )
      process.stderr.write(`${JSON.stringify({ at: Date.now(), event, ...details })}\n`)
  },
})

const controlPort = Number(process.env.LOAD_CONTROL_PORT ?? 0)
if (controlPort)
  Bun.serve({
    hostname: '127.0.0.1',
    port: controlPort,
    async fetch(request) {
      const url = new URL(request.url)
      if (request.method === 'GET' && url.pathname === '/counters')
        return Response.json({ ...counters, faults, pool: app.pool?.stats() ?? null })
      // O diagnóstico de memória do soak (`--heap-every`): um coletor completo e o que sobra vivo,
      // por tipo de objeto, mais a memória do processo (o heap do JS e o que fica fora dele).
      if (request.method === 'GET' && url.pathname === '/heap') {
        Bun.gc(true)
        const { heapStats } = await import('bun:jsc')
        const stats = heapStats()
        return Response.json({
          memory: process.memoryUsage(),
          heapSize: stats.heapSize,
          heapCapacity: stats.heapCapacity,
          extraMemorySize: stats.extraMemorySize,
          objectCount: stats.objectCount,
          protectedObjectCount: stats.protectedObjectCount,
          objectTypeCounts: stats.objectTypeCounts,
        })
      }
      if (request.method === 'POST' && url.pathname === '/faults') {
        const body = (await request.json()) as Partial<typeof faults>
        Object.assign(faults, body)
        if (faults.dbHang && !hung)
          hung = new Promise((resolve) => {
            releaseHang = resolve
          })
        if (!faults.dbHang && hung) {
          releaseHang?.()
          hung = null
          releaseHang = null
        }
        return Response.json({ faults })
      }
      return new Response('não encontrado', { status: 404 })
    },
  })

let stopping = false
process.on('SIGTERM', () => {
  if (stopping) return
  stopping = true
  void (async () => {
    const report = await app.drain()
    process.stderr.write(`${JSON.stringify({ event: 'load.drained', report })}\n`)
    await app.stop()
    process.exit(0)
  })().catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`)
    process.exit(1)
  })
})

await app.start()
process.stderr.write(`${JSON.stringify({ event: 'load.node_ready', pid: process.pid })}\n`)
