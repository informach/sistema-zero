import { expect, test } from 'bun:test'
import {
  familySaleTerms,
  inFamilySale,
  inFamilyStaging,
  stagingTerms,
} from '../../src/infrastructure/persistence/drizzle/family-staging-activation'

test('venda exige ambiente e serviço de produção e a versão exata dos termos', () => {
  const env = {
    RAILWAY_ENVIRONMENT_NAME: 'production',
    RAILWAY_ENVIRONMENT_ID: '19c212a5-85c0-493c-9630-a7a0569e8412',
    RAILWAY_PROJECT_ID: '415d5a1c-5f75-432c-8445-b395d0977ce3',
    RAILWAY_SERVICE_ID: '0e59f903-6bd8-4c3e-8792-34ea7479c13c',
    FAMILY_CHECKOUT_TERMS_VERSION: familySaleTerms.version,
  }
  expect(inFamilySale(env)).toBe(true)
  expect(inFamilyStaging(env)).toBe(false)
  for (const key of Object.keys(env)) expect(inFamilySale({ ...env, [key]: '' })).toBe(false)
  expect(inFamilySale({ ...env, FAMILY_CHECKOUT_TERMS_VERSION: stagingTerms.version })).toBe(false)
  expect(inFamilySale({ ...env, RAILWAY_ENVIRONMENT_NAME: 'staging' })).toBe(false)
})

test('o texto servido pelo Funil tem o hash informado no contrato de compra', async () => {
  const terms = Bun.file(
    new URL('../../../funnel/public/familia/termos-2026-12-v1.txt', import.meta.url),
  )
  expect(new Bun.CryptoHasher('sha256').update(await terms.arrayBuffer()).digest('hex')).toBe(
    familySaleTerms.sha256,
  )
})
