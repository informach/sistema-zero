import { describe, expect, it } from 'bun:test'
import { loadEnv } from '../../src/infrastructure/config/env'

const BASE = { DATABASE_URL: 'postgres://localhost:5433/test' }

describe('loadEnv (fail-fast de produção)', () => {
  it('comércio familiar começa fechado; ativação exige termos e token, com validade limitada', () => {
    expect(loadEnv(BASE).FAMILY_COMMERCE_ENABLED).toBe(false)
    expect(loadEnv(BASE).FAMILY_QUOTE_TTL_SECONDS).toBe(900)
    expect(() => loadEnv({ ...BASE, FAMILY_COMMERCE_ENABLED: 'true' })).toThrow(
      'termos de checkout',
    )
    expect(
      loadEnv({
        ...BASE,
        FAMILY_COMMERCE_ENABLED: 'true',
        FAMILY_CHECKOUT_TERMS_VERSION: 'family-test-v1',
        INTERNAL_API_TOKEN: 'synthetic-token-family-tests',
      }).FAMILY_COMMERCE_ENABLED,
    ).toBe(true)
    expect(() => loadEnv({ ...BASE, FAMILY_QUOTE_TTL_SECONDS: '3601' })).toThrow()
  })
  it('dev/test: INTERNAL_API_TOKEN opcional e REQUIRE_ADMIN desligável', () => {
    const env = loadEnv({ ...BASE, NODE_ENV: 'test', REQUIRE_ADMIN: 'false' })
    expect(env.INTERNAL_API_TOKEN).toBeUndefined()
    expect(env.REQUIRE_ADMIN).toBe(false)
    expect(env.HOST).toBe('::')
  })

  it('produção SEM INTERNAL_API_TOKEN → boot falha', () => {
    expect(() => loadEnv({ ...BASE, NODE_ENV: 'production' })).toThrow(/INTERNAL_API_TOKEN/)
  })

  it('produção com REQUIRE_ADMIN=false → boot falha (fail-closed)', () => {
    expect(() =>
      loadEnv({
        ...BASE,
        NODE_ENV: 'production',
        INTERNAL_API_TOKEN: 'token-de-producao-bem-longo',
        REQUIRE_ADMIN: 'false',
      }),
    ).toThrow(/REQUIRE_ADMIN/)
  })

  it('produção com token (≥16) e REQUIRE_ADMIN default → ok', () => {
    const env = loadEnv({
      ...BASE,
      NODE_ENV: 'production',
      INTERNAL_API_TOKEN: 'token-de-producao-bem-longo',
    })
    expect(env.REQUIRE_ADMIN).toBe(true)
    expect(env.INTERNAL_API_TOKEN).toBe('token-de-producao-bem-longo')
  })

  it('token curto (<16) → boot falha', () => {
    expect(() => loadEnv({ ...BASE, NODE_ENV: 'test', INTERNAL_API_TOKEN: 'curto' })).toThrow(
      /16 caracteres/,
    )
  })

  it('PUBLIC_CACHE_TTL_MS: opcional, coage número, rejeita negativo', () => {
    expect(loadEnv({ ...BASE, NODE_ENV: 'test' }).PUBLIC_CACHE_TTL_MS).toBeUndefined()
    expect(
      loadEnv({ ...BASE, NODE_ENV: 'test', PUBLIC_CACHE_TTL_MS: '30000' }).PUBLIC_CACHE_TTL_MS,
    ).toBe(30000)
    expect(() => loadEnv({ ...BASE, NODE_ENV: 'test', PUBLIC_CACHE_TTL_MS: '-1' })).toThrow()
  })
})
