import { describe, expect, test } from 'bun:test'
import { loadEnv } from '../../src/infrastructure/config/env'

const SECRET = 'x'.repeat(32)

/** Base VÁLIDA de produção; cada teste muda UM campo para provar uma regra. */
function prodEnv(overrides: Record<string, string | undefined> = {}) {
  return {
    NODE_ENV: 'production',
    APP_ENV: 'staging',
    DATABASE_URL: 'postgres://postgres:postgres@postgres.railway.internal:5432/sistemazero',
    INTERNAL_API_TOKEN: SECRET,
    REQUIRE_ADMIN: undefined,
    METRICS_TOKEN: undefined,
    ...overrides,
  }
}

describe('env', () => {
  test('a base de produção sobe com a porta 3016', () => {
    const env = loadEnv(prodEnv())
    expect(env.PORT).toBe(3016)
    expect(env.REQUIRE_ADMIN).toBe(true)
  })

  test('produção exige APP_ENV, token interno e a conferência dos papéis', () => {
    expect(() => loadEnv(prodEnv({ APP_ENV: undefined }))).toThrow(/APP_ENV/)
    expect(() => loadEnv(prodEnv({ INTERNAL_API_TOKEN: undefined }))).toThrow(/INTERNAL_API_TOKEN/)
    expect(() => loadEnv(prodEnv({ REQUIRE_ADMIN: 'false' }))).toThrow(/REQUIRE_ADMIN/)
  })

  test('dev sobe sem token', () => {
    const env = loadEnv({
      NODE_ENV: 'development',
      APP_ENV: undefined,
      DATABASE_URL: 'postgres://localhost/x',
      INTERNAL_API_TOKEN: undefined,
    })
    expect(env.INTERNAL_API_TOKEN).toBeUndefined()
  })

  test('sem DATABASE_URL não sobe', () => {
    expect(() => loadEnv(prodEnv({ DATABASE_URL: '' }))).toThrow(/DATABASE_URL/)
  })
})
