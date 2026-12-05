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
    ESCOLA_URL: undefined,
    KIDS_COMMUNITY_URL: undefined,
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

  test('A2: a ESCOLA_URL é opcional e, em produção, nunca aponta para localhost', () => {
    expect(loadEnv(prodEnv()).ESCOLA_URL).toBeUndefined()
    expect(loadEnv(prodEnv({ ESCOLA_URL: 'https://escola.sistemazero.com.br' })).ESCOLA_URL).toBe(
      'https://escola.sistemazero.com.br',
    )
    expect(() => loadEnv(prodEnv({ ESCOLA_URL: 'http://localhost:3018' }))).toThrow(
      /ESCOLA_URL não pode/,
    )
    expect(() => loadEnv(prodEnv({ ESCOLA_URL: 'não é endereço' }))).toThrow(/ESCOLA_URL/)
  })

  test('revisão da A2: a ESCOLA_URL vazia no painel vale como ausente, sem derrubar o boot', () => {
    // A variável criada vazia (ou só com espaços) antes do domínio do Escola existir: o link do
    // convite segue na COMMUNITY_URL, como sem ela.
    for (const vazia of ['', '   ']) {
      const env = loadEnv(prodEnv({ ESCOLA_URL: vazia }))
      expect(env.ESCOLA_URL).toBeUndefined()
    }
    // Com espaço colado no painel, o endereço vale aparado.
    expect(loadEnv(prodEnv({ ESCOLA_URL: ' https://escola.exemplo.com.br ' })).ESCOLA_URL).toBe(
      'https://escola.exemplo.com.br',
    )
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

  test('E1: a KIDS_COMMUNITY_URL e o ciclo da cortesia saíram; a variável que sobrar é ignorada', () => {
    // Produção sobe sem ela (a cortesia, que mandava os e-mails com o link do Kids, saiu).
    const env = loadEnv(prodEnv())
    expect('KIDS_COMMUNITY_URL' in env).toBe(false)
    expect('COURTESY_CYCLE_INTERVAL_MS' in env).toBe(false)
    // A que ficou no painel (mesmo com localhost ou um número torto) não derruba o boot.
    const sobra = loadEnv(
      prodEnv({ KIDS_COMMUNITY_URL: 'http://localhost:3011', COURTESY_CYCLE_INTERVAL_MS: '-1' }),
    )
    expect('KIDS_COMMUNITY_URL' in sobra).toBe(false)
    expect('COURTESY_CYCLE_INTERVAL_MS' in sobra).toBe(false)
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

  test('revisão da E3: o teto do corpo é 16 KB sem dizer (só a prévia da planilha tem os 512 KB)', () => {
    expect(loadEnv(prodEnv({ MAX_REQUEST_BODY_BYTES: undefined })).MAX_REQUEST_BODY_BYTES).toBe(
      16 * 1024,
    )
    expect(loadEnv(prodEnv({ MAX_REQUEST_BODY_BYTES: '32768' })).MAX_REQUEST_BODY_BYTES).toBe(
      32_768,
    )
    expect(() => loadEnv(prodEnv({ MAX_REQUEST_BODY_BYTES: '0' }))).toThrow(
      /MAX_REQUEST_BODY_BYTES/,
    )
  })

  test('sem DATABASE_URL não sobe', () => {
    expect(() => loadEnv(prodEnv({ DATABASE_URL: '' }))).toThrow(/DATABASE_URL/)
  })
  test('E4: o teto da aula em sala tem padrão no código (120) e fica entre 15 e 240 minutos', () => {
    expect(loadEnv(prodEnv()).CLASS_SESSION_MAX_MINUTES).toBe(120)
    expect(loadEnv(prodEnv({ CLASS_SESSION_MAX_MINUTES: '90' })).CLASS_SESSION_MAX_MINUTES).toBe(90)
    expect(() => loadEnv(prodEnv({ CLASS_SESSION_MAX_MINUTES: '241' }))).toThrow(
      /CLASS_SESSION_MAX_MINUTES/,
    )
    expect(() => loadEnv(prodEnv({ CLASS_SESSION_MAX_MINUTES: '10' }))).toThrow(
      /CLASS_SESSION_MAX_MINUTES/,
    )
  })
})
