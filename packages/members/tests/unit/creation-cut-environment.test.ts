/**
 * Virada das criações: a régua única do ambiente da página e do CLI (revisão de segurança,
 * 08/12/2026). Falha fechada: sem Railway, só o banco e o Auth em loopback e fora de produção viram
 * `local`; `staging` só com a variável exatamente `staging`; o resto recusa.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CreationCutAdminEnvironmentError } from '../../src/application/creations/creation-cut-admin.service'
import { resolveCreationCutEnvironment } from '../../src/application/creations/creation-cut-environment'
import { createCreationCutAdmin } from '../../src/creation-cut-admin.composition'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'

const local = {
  DATABASE_URL: 'postgres://u:segredo@127.0.0.1:15491/descartavel',
  AUTH_BASE_URL: 'http://127.0.0.1:4100',
}
const remote = {
  DATABASE_URL: 'postgres://u:p@postgres.railway.internal:5432/railway',
  AUTH_BASE_URL: 'http://auth.railway.internal:8080',
}

describe('virada das criações: o ambiente (página e CLI)', () => {
  test('local: sem Railway, com o banco e o Auth em loopback, fora de produção', () => {
    for (const NODE_ENV of [undefined, 'development', 'test'])
      expect(resolveCreationCutEnvironment({ ...local, NODE_ENV })).toBe('local')
    // A variável vazia (ou só espaços) conta como ausente.
    for (const RAILWAY_ENVIRONMENT_NAME of ['', '   '])
      expect(resolveCreationCutEnvironment({ ...local, RAILWAY_ENVIRONMENT_NAME })).toBe('local')
    for (const host of ['localhost', '127.0.0.1', '[::1]'])
      expect(
        resolveCreationCutEnvironment({
          DATABASE_URL: `postgresql://u:p@${host}:5432/db`,
          AUTH_BASE_URL: `http://${host}:4100`,
        }),
      ).toBe('local')
  })

  test('sem Railway, recusa em produção, com banco ou Auth remoto, ausente ou inválido', () => {
    expect(resolveCreationCutEnvironment({ ...local, NODE_ENV: 'production' })).toBeNull()
    expect(
      resolveCreationCutEnvironment({ ...local, DATABASE_URL: remote.DATABASE_URL }),
    ).toBeNull()
    expect(
      resolveCreationCutEnvironment({ ...local, AUTH_BASE_URL: remote.AUTH_BASE_URL }),
    ).toBeNull()
    expect(resolveCreationCutEnvironment(remote)).toBeNull()
    expect(resolveCreationCutEnvironment({ AUTH_BASE_URL: local.AUTH_BASE_URL })).toBeNull()
    expect(resolveCreationCutEnvironment({ DATABASE_URL: local.DATABASE_URL })).toBeNull()
    expect(resolveCreationCutEnvironment({ ...local, DATABASE_URL: '   ' })).toBeNull()
    expect(resolveCreationCutEnvironment({ ...local, AUTH_BASE_URL: 'nao-e-url' })).toBeNull()
    // Um nome que só começa com localhost não é loopback.
    expect(
      resolveCreationCutEnvironment({ ...local, AUTH_BASE_URL: 'http://localhost.exemplo.com' }),
    ).toBeNull()
    expect(resolveCreationCutEnvironment({})).toBeNull()
  })

  test('staging só com RAILWAY_ENVIRONMENT_NAME exatamente staging; o resto do Railway recusa', () => {
    expect(
      resolveCreationCutEnvironment({
        ...remote,
        NODE_ENV: 'production',
        RAILWAY_ENVIRONMENT_NAME: 'staging',
      }),
    ).toBe('staging')
    for (const RAILWAY_ENVIRONMENT_NAME of ['production', 'Staging', ' staging', 'pr-42'])
      expect(
        resolveCreationCutEnvironment({
          ...remote,
          RAILWAY_ENVIRONMENT_NAME,
          NODE_ENV: 'production',
        }),
      ).toBeNull()
    // O Railway presente nunca vira local, nem com o banco e o Auth em loopback.
    expect(
      resolveCreationCutEnvironment({ ...local, RAILWAY_ENVIRONMENT_NAME: 'production' }),
    ).toBeNull()
  })

  test('a composição da página usa a mesma régua: sem Railway e com banco remoto, recusa', async () => {
    const compose = (
      railwayEnvironment: string | undefined,
      env: { DATABASE_URL: string; AUTH_BASE_URL: string; NODE_ENV: string },
    ) => {
      const { httpDeps } = createCreationCutAdmin({
        db: {} as Database,
        env: {
          ...env,
          AUTH_INTERNAL_TOKEN: 'segredo-do-auth',
          INTERNAL_API_TOKEN: 'segredo-interno',
          REQUIRE_ADMIN: true,
        },
        clock: () => new Date(),
        railwayEnvironment,
      })
      const service = httpDeps.creationCutAdmin?.service
      if (!service) throw new Error('a página não foi montada')
      return service
    }
    // O serviço montado sai tipado como o recorte das rotas; o ambiente fica nas dependências dele.
    const environmentOf = (service: unknown) =>
      (service as { deps: { environment: string | null } }).deps.environment
    const actor = { userId: randomUUID(), sessionId: randomUUID() }

    // Antes: a variável ausente virava `local` mesmo com o banco do Railway e NODE_ENV=production.
    for (const railway of [undefined, '', '  ']) {
      const service = compose(railway, { ...remote, NODE_ENV: 'production' })
      expect(environmentOf(service)).toBeNull()
      let refused: unknown = null
      try {
        await service.inventory(actor)
      } catch (error) {
        refused = error
      }
      expect(refused instanceof CreationCutAdminEnvironmentError).toBe(true)
    }
    expect(environmentOf(compose(undefined, { ...local, NODE_ENV: 'production' }))).toBeNull()
    expect(environmentOf(compose('production', { ...remote, NODE_ENV: 'production' }))).toBeNull()
    expect(environmentOf(compose(undefined, { ...local, NODE_ENV: 'development' }))).toBe('local')
    expect(environmentOf(compose('staging', { ...remote, NODE_ENV: 'production' }))).toBe('staging')
  })
})
