import { randomBytes } from 'node:crypto'
import { createQualificationRedis } from '../../packages/multiplayer/src/qualification/redis'
import { assertDisposableEnvironment, type VerifiedTestEnvironment } from './test-env'

// The locally inspected postgres:16 distribution. Tests never share a running database.
const POSTGRES_IMAGE =
  'postgres@sha256:4b7183ac05f8ef417db21fd72d71047a4238340c261d3cc3ddb6d579ab5071ae'
async function docker(args: string[], timeoutMs = 15_000): Promise<string> {
  const child = Bun.spawn(['docker', ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: timeoutMs,
  })
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  if (code !== 0)
    throw new Error(`Falha no container descartável (${args[0]}, saída ${code}): ${err.trim()}`)
  return out.trim()
}
export async function createDisposableServices(): Promise<
  VerifiedTestEnvironment & { dispose(): Promise<void> }
> {
  // Provisionar a imagem é I/O de rede; os15s de run/inspect/exec só medem o comando local.
  // Fazer isso antes do Redis também evita alocar serviços enquanto o download está pendente.
  await docker(['pull', POSTGRES_IMAGE], 120_000)
  const redis = await createQualificationRedis()
  let id: string | undefined
  let disposed = false
  const dispose = async () => {
    if (disposed) return
    const results = await Promise.allSettled([
      (async () => {
        if (!id) return
        const owner = await docker([
          'inspect',
          '--format',
          '{{index .Config.Labels "sistemazero.multiplayer.database"}}',
          id,
        ])
        if (owner !== redis.namespace) throw new Error('O container não pertence a esta execução.')
        await docker(['rm', '--force', id])
        id = undefined
      })(),
      redis.dispose(),
    ])
    disposed = true
    const failures = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    if (failures.length)
      throw new AggregateError(
        failures.map((r) => r.reason),
        'Falha ao remover serviços descartáveis.',
      )
  }
  try {
    const password = randomBytes(24).toString('hex')
    const candidate = await docker([
      'run',
      '--detach',
      '--rm',
      '--label',
      `sistemazero.multiplayer.database=${redis.namespace}`,
      '--publish',
      '127.0.0.1::5432',
      '--env',
      `POSTGRES_DB=${redis.namespace}`,
      '--env',
      'POSTGRES_USER=postgres',
      '--env',
      `POSTGRES_PASSWORD=${password}`,
      POSTGRES_IMAGE,
    ])
    if (!/^[a-f0-9]{64}$/.test(candidate)) throw new Error('Identidade de container inválida.')
    id = candidate
    const address = await docker(['port', id, '5432/tcp'])
    if (!/^127\.0\.0\.1:\d+$/.test(address))
      throw new Error('O Postgres precisa ficar restrito ao loopback.')
    let ready = false
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        await docker([
          'exec',
          id,
          'pg_isready',
          '-h',
          '127.0.0.1',
          '-U',
          'postgres',
          '-d',
          redis.namespace,
        ])
        ready = true
        break
      } catch {
        await Bun.sleep(100)
      }
    }
    if (!ready) throw new Error('O banco descartável não ficou pronto.')
    const environment = assertDisposableEnvironment({
      MP_TEST_DATABASE_URL: `postgres://postgres:${password}@${address}/${redis.namespace}`,
      MP_TEST_REDIS_URL: redis.url,
      MP_TEST_NAMESPACE: redis.namespace,
    })
    return { ...environment, dispose }
  } catch (error) {
    try {
      await dispose()
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        'Falha na preparação e limpeza dos serviços descartáveis.',
      )
    }
    throw error
  }
}
