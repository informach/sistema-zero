import { describe, expect, test } from 'bun:test'
import { loadEnv } from '../../src/infrastructure/config/env'

/**
 * MP-59: num ambiente implantado (`APP_ENV`), o serviço só sobe com tudo de que uma sala precisa
 * para não se perder: o token interno (de onde saem as chaves do bilhete e da prova da borda), o
 * Redis dos nós (sem ele cada réplica é a única rota e a sala aberta numa não é achada pela outra) e
 * o bucket privado dos checkpoints (sem ele a drenagem fecha a sala em vez de retomá-la).
 */
const journalKey = `k1:${Buffer.alloc(32, 7).toString('base64')}`
const validDeployedEnv = Object.freeze({
  NODE_ENV: 'production',
  APP_ENV: 'staging',
  MP_DATABASE_URL: 'postgres://mp@postgres.railway.internal:5432/railway',
  INTERNAL_API_TOKEN: 't'.repeat(32),
  MP_REDIS_URL: 'redis://default:segredo@redis.railway.internal:6379',
  MP_NODE_REGISTRY_KEY: 'r'.repeat(32),
  MP_NODE_ADDRESS: 'auto',
  MP_CHECKPOINT_R2_BUCKET: 'sz-multiplayer-checkpoints-staging',
  R2_ACCOUNT_ID: 'conta',
  R2_ACCESS_KEY_ID: 'chave',
  R2_SECRET_ACCESS_KEY: 'segredo',
  MP_JOURNAL_KEYS: journalKey,
})

describe('configuração do ambiente implantado (MP-59)', () => {
  test('a configuração completa sobe', () => {
    const env = loadEnv({ ...validDeployedEnv })
    expect(env.APP_ENV).toBe('staging')
    expect(env.MP_REDIS_URL).toBeDefined()
    expect(env.MP_CHECKPOINT_R2_BUCKET).toBe('sz-multiplayer-checkpoints-staging')
  })

  test('configuração incompleta não inicia serviço que aceitaria clientes', () => {
    for (const missing of [
      'INTERNAL_API_TOKEN',
      'MP_REDIS_URL',
      'MP_CHECKPOINT_R2_BUCKET',
    ] as const) {
      expect(() => loadEnv({ ...validDeployedEnv, [missing]: '' })).toThrow(missing)
      // `pendente` é o valor que o painel tem antes do real: conta como ausente.
      expect(() => loadEnv({ ...validDeployedEnv, [missing]: 'pendente' })).toThrow(missing)
    }
    for (const appEnv of ['staging', 'production'] as const) {
      expect(() =>
        loadEnv({ ...validDeployedEnv, APP_ENV: appEnv, MP_REDIS_URL: undefined }),
      ).toThrow('MP_REDIS_URL')
    }
  })

  test('fora de um ambiente implantado, réplica única sem retomada continua permitida', () => {
    const env = loadEnv({ MP_DATABASE_URL: 'postgres://localhost/mp' })
    expect(env.MP_REDIS_URL).toBeUndefined()
    expect(env.MP_CHECKPOINT_R2_BUCKET).toBeUndefined()
  })

  test('o commit do deploy é um SHA completo; outro valor recusa o boot', () => {
    const sha = 'a1b2c3d4e5'.repeat(4)
    expect(
      loadEnv({ ...validDeployedEnv, RAILWAY_GIT_COMMIT_SHA: sha }).RAILWAY_GIT_COMMIT_SHA,
    ).toBe(sha)
    expect(loadEnv({ ...validDeployedEnv }).RAILWAY_GIT_COMMIT_SHA).toBeUndefined()
    for (const wrong of ['a1b2c3d', 'G'.repeat(40), `${sha} `.repeat(2)])
      expect(() => loadEnv({ ...validDeployedEnv, RAILWAY_GIT_COMMIT_SHA: wrong })).toThrow(
        'RAILWAY_GIT_COMMIT_SHA',
      )
  })
})

describe('MP-59: os anéis com kid no boot', () => {
  const k1 = `k1:${Buffer.alloc(32, 1).toString('base64')}`
  test('anel válido sobe; ausente, vazio ou `pendente` é só a chave de antes', () => {
    const env = loadEnv({
      ...validDeployedEnv,
      MP_SOCKET_TICKET_KEYS: `${k1},legado`,
      MP_NODE_REGISTRY_KEYS: `legado,${k1}`,
    })
    expect(env.MP_SOCKET_TICKET_KEYS).toBe(`${k1},legado`)
    expect(env.MP_NODE_REGISTRY_KEYS).toBe(`legado,${k1}`)
    for (const absent of ['', 'pendente']) {
      const plain = loadEnv({
        ...validDeployedEnv,
        MP_SOCKET_TICKET_KEYS: absent,
        MP_NODE_REGISTRY_KEYS: absent,
      })
      expect(plain.MP_SOCKET_TICKET_KEYS).toBeUndefined()
      expect(plain.MP_NODE_REGISTRY_KEYS).toBeUndefined()
    }
    // O anel do registro sozinho, sem o segredo de antes, também serve ao Redis dos nós.
    expect(
      loadEnv({ ...validDeployedEnv, MP_NODE_REGISTRY_KEY: '', MP_NODE_REGISTRY_KEYS: k1 })
        .MP_NODE_REGISTRY_KEYS,
    ).toBe(k1)
  })

  test('anel inválido recusa o boot, sem repetir o valor na mensagem', () => {
    const short = `k1:${Buffer.alloc(16, 1).toString('base64')}`
    for (const [name, value] of [
      ['MP_SOCKET_TICKET_KEYS', short],
      ['MP_SOCKET_TICKET_KEYS', `${k1},${k1}`],
      ['MP_NODE_REGISTRY_KEYS', 'k1:nao base64'],
    ] as const) {
      let message = ''
      try {
        loadEnv({ ...validDeployedEnv, [name]: value })
      } catch (error) {
        message = String(error)
      }
      expect(message).toContain(name)
      expect(message.includes(value)).toBe(false)
    }
    // `legado` sem o segredo de antes não vale.
    expect(() =>
      loadEnv({
        ...validDeployedEnv,
        MP_NODE_REGISTRY_KEY: '',
        MP_NODE_REGISTRY_KEYS: `legado,${k1}`,
      }),
    ).toThrow('MP_NODE_REGISTRY_KEYS')
  })
})
