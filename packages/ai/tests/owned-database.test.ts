import { expect, test } from 'bun:test'
import { aiBootstrapUrl } from './owned-database'

test('PG test bootstrap accepts only the two exact loopback port/base pairs', () => {
  for (const raw of [
    'postgres://qa:qa@127.0.0.1:15480/fase1_auth',
    'postgres://qa:qa@localhost:55432/sistemazero',
  ])
    expect(aiBootstrapUrl(raw).hostname).toBeTruthy()
  for (const raw of [
    'postgres://qa:qa@remote.example:15480/fase1_auth',
    'postgres://qa:qa@localhost:15480/sistemazero',
    'postgres://qa:qa@localhost:55432/fase1_auth',
    'postgres://qa:qa@localhost:5432/fase1_auth',
    'postgres://qa:qa@localhost:15480/postgres',
  ])
    expect(() => aiBootstrapUrl(raw)).toThrow()
})
