import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { ManifestPublications, manifestFor, RegisteredArtifacts } from '../helpers/rooms-app'

/**
 * Um nó de verdade do serviço de salas, num processo próprio (6.6): o Colyseus é um por processo,
 * então dois nós são dois processos, como duas réplicas no Railway. Mesmo banco, mesmo Redis, mesmo
 * armazenamento privado (diretório) e anel de chaves, vindos do ambiente. A única coisa de teste é
 * a fonte da origem: a publicação `MP_TEST_PUBLICATION_ID` com a corrida 2D (a fonte real das
 * publicações chega na MP-27), do autor `MP_TEST_PUBLICATION_AUTHOR` quando o teste fixa um (o
 * mesmo nos dois nós). SIGTERM drena e para, como o `src/index.ts`.
 */
const env = loadEnv(process.env)
const publicationId = process.env.MP_TEST_PUBLICATION_ID
if (!publicationId) throw new Error('MP_TEST_PUBLICATION_ID ausente')
const kernel = await loadCommittedKernel()
const publications = new ManifestPublications()
const artifacts = new RegisteredArtifacts()
const manifest = manifestFor(race2d, kernel.hash)
artifacts.register(manifest.rulesHash, race2d)
// MP-17: o mesmo autor nos dois nós (a cota de três salas é por autor), quando o teste pede.
const author = process.env.MP_TEST_PUBLICATION_AUTHOR
publications.register(manifest, {
  publicationId,
  ...(author ? { profileId: author, accountId: author } : {}),
})

// MP-24: o relógio deste nó atrás do dos outros (como réplicas em máquinas diferentes), dentro do
// desvio que o nó tolera para ficar pronto. Só muda o relógio das decisões de posse e prazo.
const clockOffsetMs = Number(process.env.MP_TEST_CLOCK_OFFSET_MS ?? '0')
if (!Number.isSafeInteger(clockOffsetMs)) throw new Error('MP_TEST_CLOCK_OFFSET_MS inválido')
const app = createApplication(env, {
  ...(clockOffsetMs ? { clock: () => new Date(Date.now() + clockOffsetMs) } : {}),
  origins: publications,
  artifacts,
  kernel: { maxProcesses: 2 },
  log: (event, details) => {
    if (/failed|refused|drain|recover|transfer/.test(event))
      process.stderr.write(`${JSON.stringify({ event, ...details })}\n`)
  },
})

let stopping = false
process.on('SIGTERM', () => {
  if (stopping) return
  stopping = true
  void (async () => {
    const report = await app.drain()
    process.stderr.write(`${JSON.stringify({ event: 'test.drained', report })}\n`)
    await app.stop()
    process.exit(0)
  })().catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`)
    process.exit(1)
  })
})

await app.start()
