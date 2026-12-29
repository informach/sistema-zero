import { resolve } from 'node:path'

type Environment = Readonly<Record<string, string | undefined>>
export interface VerifiedTestEnvironment {
  databaseUrl: string
  redisUrl: string
  namespace: string
}

function refuse(): never {
  throw new Error('Ambiente descartável inválido. Use serviços locais exclusivos desta execução.')
}

function localUrl(value: string | undefined, protocols: readonly string[]): URL {
  if (!value) return refuse()
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return refuse()
  }
  if (
    !protocols.includes(parsed.protocol) ||
    !['127.0.0.1', '[::1]', 'localhost'].includes(parsed.hostname) ||
    !parsed.port ||
    parsed.search ||
    parsed.hash
  )
    return refuse()
  return parsed
}

export function assertDisposableEnvironment(env: Environment): VerifiedTestEnvironment {
  const namespace = env.MP_TEST_NAMESPACE
  if (!namespace || !/^mp_test_[a-f0-9]{16,32}$/.test(namespace)) return refuse()
  const database = localUrl(env.MP_TEST_DATABASE_URL, ['postgres:', 'postgresql:'])
  const redis = localUrl(env.MP_TEST_REDIS_URL, ['redis:'])
  if (database.pathname !== `/${namespace}` || !/^\/(?:[0-9]|1[0-5])$/.test(redis.pathname)) {
    return refuse()
  }
  return { databaseUrl: database.href, redisUrl: redis.href, namespace }
}

export function buildVerifiedChildEnvironment(env: Environment): Record<string, string> {
  const verified = assertDisposableEnvironment(env)
  const child: Record<string, string> = {}
  for (const name of [
    'PATH',
    'Path',
    'PATHEXT',
    'SystemRoot',
    'SYSTEMROOT',
    'COMSPEC',
    'TEMP',
    'TMP',
    'TMPDIR',
    'USERPROFILE',
    'HOME',
    'LANG',
  ]) {
    const value = env[name]
    if (value) child[name] = value
  }
  return {
    ...child,
    MP_TEST_DATABASE_URL: verified.databaseUrl,
    MP_TEST_REDIS_URL: verified.redisUrl,
    MP_TEST_NAMESPACE: verified.namespace,
    DATABASE_URL: verified.databaseUrl,
    TEST_DATABASE_URL: verified.databaseUrl,
    MEMBERS_TEST_DATABASE_URL: verified.databaseUrl,
    AUTH_TEST_DATABASE_URL: verified.databaseUrl,
    PAYMENTS_TEST_DATABASE_URL: verified.databaseUrl,
    HUB_TEST_DATABASE_URL: verified.databaseUrl,
    REDIS_URL: verified.redisUrl,
    NODE_ENV: 'test',
  }
}

export function parseTestCommand(args: readonly string[]): string[] {
  const command = args[0] === '--' ? args.slice(1) : args.slice()
  if (command[0] !== 'bun' || command[1] !== 'test') {
    throw new Error('Use test-env.ts -- bun test <arquivos de teste>.')
  }
  return command
}

if (import.meta.main) {
  const command = parseTestCommand(process.argv.slice(2))
  const env = buildVerifiedChildEnvironment(process.env)
  const executable = process.execPath
  const child = Bun.spawn([executable, '--no-env-file', ...command.slice(1)], {
    cwd: resolve(import.meta.dir, '../..'),
    env,
    stdout: 'inherit',
    stderr: 'inherit',
  })
  process.exitCode = await child.exited
}
