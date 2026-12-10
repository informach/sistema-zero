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

test('PG test bootstrap uses only the explicit allocated service port with the same local base', () => {
  const allocated = '32791'
  const raw = `postgres://qa:qa@127.0.0.1:${allocated}/sistemazero`
  expect(aiBootstrapUrl(raw, allocated).port).toBe(allocated)
  expect(() => aiBootstrapUrl(raw, undefined)).toThrow()
  for (const port of ['', '0', '65536', '32791\nOTHER=1', '32792'])
    expect(() => aiBootstrapUrl(raw, port)).toThrow()
  for (const invalid of [
    raw.replace('127.0.0.1', 'remote.example'),
    raw.replace('/sistemazero', '/postgres'),
    raw.replace('/sistemazero', '/fase1_auth'),
    raw.replace('postgres:', 'https:'),
  ])
    expect(() => aiBootstrapUrl(invalid, allocated)).toThrow()
})
