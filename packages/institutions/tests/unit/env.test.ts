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
    GATEWAY_URL: 'http://api-gateway.railway.internal:8080',
    INSTITUTIONS_HMAC_SECRET: SECRET,
    COMMUNITY_URL: 'https://comunidade.sistemazero.com.br',
    KIDS_COMMUNITY_URL: 'https://kids.sistemazero.com.br',
    COURTESY_CYCLE_INTERVAL_MS: undefined,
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

  test('produção exige a borda e o link do e-mail, sem localhost (lote 11)', () => {
    for (const key of ['GATEWAY_URL', 'INSTITUTIONS_HMAC_SECRET', 'COMMUNITY_URL']) {
      expect(() => loadEnv(prodEnv({ [key]: undefined }))).toThrow(new RegExp(key))
    }
    expect(() => loadEnv(prodEnv({ INSTITUTIONS_HMAC_SECRET: 'curto' }))).toThrow(
      /INSTITUTIONS_HMAC_SECRET/,
    )
    expect(() => loadEnv(prodEnv({ GATEWAY_URL: 'http://localhost:8080' }))).toThrow(
      /GATEWAY_URL não pode/,
    )
    expect(() => loadEnv(prodEnv({ COMMUNITY_URL: 'http://127.0.0.1:3005' }))).toThrow(
      /COMMUNITY_URL não pode/,
    )
    const env = loadEnv(prodEnv({ INSTITUTIONS_HMAC_SECRET: ` ${SECRET} ` }))
    expect(env.INSTITUTIONS_HMAC_SECRET).toBe(SECRET)
    expect(env.S2S_TIMEOUT_MS).toBe(5_000)
  })

  test('dev sobe sem a borda (o cliente fica nulo)', () => {
    const env = loadEnv({
      NODE_ENV: 'development',
      APP_ENV: undefined,
      DATABASE_URL: 'postgres://localhost/x',
      GATEWAY_URL: undefined,
      INSTITUTIONS_HMAC_SECRET: undefined,
      COMMUNITY_URL: 'http://localhost:3005',
    })
    expect(env.GATEWAY_URL).toBeUndefined()
    expect(env.COMMUNITY_URL).toBe('http://localhost:3005')
  })

  test('produção exige a KIDS_COMMUNITY_URL, sem localhost; o ciclo tem padrão (lote 16)', () => {
    expect(() => loadEnv(prodEnv({ KIDS_COMMUNITY_URL: undefined }))).toThrow(/KIDS_COMMUNITY_URL/)
    expect(() => loadEnv(prodEnv({ KIDS_COMMUNITY_URL: 'http://localhost:3011' }))).toThrow(
      /KIDS_COMMUNITY_URL não pode/,
    )
    const env = loadEnv(prodEnv())
    expect(env.KIDS_COMMUNITY_URL).toBe('https://kids.sistemazero.com.br')
    expect(env.COURTESY_CYCLE_INTERVAL_MS).toBe(900_000)
    expect(loadEnv(prodEnv({ COURTESY_CYCLE_INTERVAL_MS: '0' })).COURTESY_CYCLE_INTERVAL_MS).toBe(0)
    expect(() => loadEnv(prodEnv({ COURTESY_CYCLE_INTERVAL_MS: '-1' }))).toThrow(
      /COURTESY_CYCLE_INTERVAL_MS/,
    )
    // Fora de produção, sem ela o serviço sobe (a indicação sai sem e-mail).
    const dev = loadEnv({
      NODE_ENV: 'development',
      APP_ENV: undefined,
      DATABASE_URL: 'postgres://localhost/x',
      KIDS_COMMUNITY_URL: undefined,
    })
    expect(dev.KIDS_COMMUNITY_URL).toBeUndefined()
  })

  test('o ciclo do mural tem padrão de 5 min; 0 desliga; negativo não sobe (lote 17)', () => {
    expect(loadEnv(prodEnv()).MURAL_SYNC_INTERVAL_MS).toBe(300_000)
    expect(loadEnv(prodEnv({ MURAL_SYNC_INTERVAL_MS: '0' })).MURAL_SYNC_INTERVAL_MS).toBe(0)
    expect(() => loadEnv(prodEnv({ MURAL_SYNC_INTERVAL_MS: '-1' }))).toThrow(
      /MURAL_SYNC_INTERVAL_MS/,
    )
  })

  test('o ciclo da tarefa tem padrão de 5 min; 0 desliga; negativo não sobe (lote 18)', () => {
    expect(loadEnv(prodEnv()).ASSIGNMENT_CYCLE_INTERVAL_MS).toBe(300_000)
    const off = loadEnv(prodEnv({ ASSIGNMENT_CYCLE_INTERVAL_MS: '0' }))
    expect(off.ASSIGNMENT_CYCLE_INTERVAL_MS).toBe(0)
    expect(() => loadEnv(prodEnv({ ASSIGNMENT_CYCLE_INTERVAL_MS: '-1' }))).toThrow(
      /ASSIGNMENT_CYCLE_INTERVAL_MS/,
    )
  })

  test('sem DATABASE_URL não sobe', () => {
    expect(() => loadEnv(prodEnv({ DATABASE_URL: '' }))).toThrow(/DATABASE_URL/)
  })
})
