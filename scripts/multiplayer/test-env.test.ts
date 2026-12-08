import { expect, test } from 'bun:test'
import {
  assertDisposableEnvironment,
  buildVerifiedChildEnvironment,
  parseTestCommand,
} from './test-env'

test('o runner aceita a CLI do Bun com ou sem o separador que ele remove', () => {
  expect(parseTestCommand(['--', 'bun', 'test', 'example.test.ts'])).toEqual([
    'bun',
    'test',
    'example.test.ts',
  ])
  expect(parseTestCommand(['bun', 'test', 'example.test.ts'])).toEqual([
    'bun',
    'test',
    'example.test.ts',
  ])
  expect(() => parseTestCommand(['bun', 'run', 'db:migrate'])).toThrow()
  expect(() => parseTestCommand(['powershell', '-Command', 'exit'])).toThrow()
})

const valid = {
  MP_TEST_DATABASE_URL: 'postgres://mp_test:local-only@127.0.0.1:49152/mp_test_1234567890abcdef',
  MP_TEST_REDIS_URL: 'redis://127.0.0.1:49153/0',
  MP_TEST_NAMESPACE: 'mp_test_1234567890abcdef',
}

test('aceita somente alvos locais descartáveis com identidade de execução', () => {
  expect(assertDisposableEnvironment(valid).namespace).toBe(valid.MP_TEST_NAMESPACE)
})

for (const invalid of [
  {},
  {
    ...valid,
    MP_TEST_DATABASE_URL: 'postgres://user:secret@production.example/mp_test_1234567890abcdef',
  },
  { ...valid, MP_TEST_DATABASE_URL: 'postgres://user:secret@localhost:49152/members' },
  { ...valid, MP_TEST_REDIS_URL: 'redis://production.example:6379/0' },
  { ...valid, MP_TEST_NAMESPACE: '' },
  { ...valid, MP_TEST_DATABASE_URL: 'postgres://user:secret@127.0.0.1:49152/mp_test_another' },
  { ...valid, MP_TEST_DATABASE_URL: `${valid.MP_TEST_DATABASE_URL}?host=production.example` },
]) {
  test('recusa alvo inseguro sem revelar credenciais', () => {
    expect(() => assertDisposableEnvironment(invalid)).toThrow('Ambiente descartável')
    try {
      assertDisposableEnvironment(invalid)
    } catch (error) {
      expect(String(error)).not.toContain('secret')
      expect(String(error)).not.toContain('local-only')
    }
  })
}

test('não herda URLs ou credenciais de serviços para o processo de teste', () => {
  const child = buildVerifiedChildEnvironment({
    ...valid,
    DATABASE_URL: 'production-secret',
    PAYMENTS_API_KEY: 'secret',
    REDIS_URL: 'redis://production.example',
    PATH: 'tools',
  })
  expect(child.DATABASE_URL).toBe(valid.MP_TEST_DATABASE_URL)
  expect(child.TEST_DATABASE_URL).toBe(valid.MP_TEST_DATABASE_URL)
  expect(child.REDIS_URL).toBe(valid.MP_TEST_REDIS_URL)
  expect(child.PAYMENTS_API_KEY).toBeUndefined()
  expect(child.PATH).toBe('tools')
})
