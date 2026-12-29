import { expect, test } from 'bun:test'
import { inFamilyStaging } from '../src/infrastructure/persistence/drizzle/family-staging-activation'

test('a qualificação de teste só existe no serviço e ambiente designados', () => {
  const env = {
    RAILWAY_ENVIRONMENT_ID: 'f634cff6-aafb-4804-8b69-172fad4e946e',
    RAILWAY_ENVIRONMENT_NAME: 'staging',
    RAILWAY_PROJECT_ID: '415d5a1c-5f75-432c-8445-b395d0977ce3',
    RAILWAY_SERVICE_ID: '0e59f903-6bd8-4c3e-8792-34ea7479c13c',
  }
  expect(inFamilyStaging(env)).toBe(true)
  expect(inFamilyStaging({})).toBe(false)
  for (const key of Object.keys(env))
    expect(inFamilyStaging({ ...env, [key]: 'production' })).toBe(false)
})
