import { expect, test } from 'bun:test'
import { commerceFulfillmentHttpDeps } from '../../src/commerce.composition'
import { loadEnv } from '../../src/infrastructure/config/env'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'

const general = 'generic-only-credential-test-0123456789'
const dedicated = 'commerce-only-credential-test-0123456789'
const base = {
  DATABASE_URL: 'postgres://127.0.0.1:1/not-connected',
  GATEWAY_HMAC_SECRET: 'test-only-gateway-secret',
  INTERNAL_API_TOKEN: general,
}

test('env aceita credencial comercial separada; recusa curta, vazia e reutilizada', () => {
  expect(loadEnv({ ...base, MEMBERS_COMMERCE_DELIVERY_TOKEN: dedicated })).toMatchObject({
    MEMBERS_COMMERCE_DELIVERY_TOKEN: dedicated,
  })
  for (const token of ['', 'short', ' '.repeat(40), general])
    expect(() => loadEnv({ ...base, MEMBERS_COMMERCE_DELIVERY_TOKEN: token })).toThrow()
  for (const key of ['MEMBERS_PROFILE_ADMISSION_TOKEN', 'MEMBERS_ACCESS_RIGHTS_TOKEN'])
    expect(() =>
      loadEnv({ ...base, [key]: dedicated, MEMBERS_COMMERCE_DELIVERY_TOKEN: dedicated }),
    ).toThrow()
})

test('DI comercial nunca usa o token genérico como substituto', async () => {
  // postgres-js é lazy; nenhuma consulta/conexão é feita nesta prova de composição.
  const connection = createDbConnection(base.DATABASE_URL)
  try {
    for (const token of [dedicated, undefined]) {
      const deps = commerceFulfillmentHttpDeps({
        db: connection.db,
        clock: () => new Date(),
        env: loadEnv({ ...base, MEMBERS_COMMERCE_DELIVERY_TOKEN: token }),
      })
      expect(deps.commerceFulfillment.deliveryToken).toBe(token)
    }
  } finally {
    await connection.close()
  }
})
