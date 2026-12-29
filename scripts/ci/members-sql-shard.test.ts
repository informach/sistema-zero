import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { membersSqlFiles, membersSqlShard } from './members-sql-selection.mjs'

test('cada prova SQL canônica entra exatamente uma vez e a divisão conserva sua ordem', () => {
  const files = membersSqlFiles(resolve(import.meta.dirname, '../..'))
  expect(files).toContain('tests/db/access-rights.repository.test.ts')
  expect(files).toContain('tests/proposta/p1-03.test.ts')
  expect(files).toContain('tests/integration/activity-guardian-auth-postgres.test.ts')
  for (const total of [2, 3, 4]) {
    const groups = Array.from({ length: total }, (_, shard) => membersSqlShard(files, shard, total))
    const combined = groups.flat()
    expect(combined.length).toBe(files.length)
    expect(new Set(combined).size).toBe(files.length)
    expect(combined.toSorted()).toEqual(files.toSorted())
    for (const group of groups) {
      const indexes = group.map((file) => files.indexOf(file))
      expect(indexes).toEqual(indexes.toSorted((a, b) => a - b))
    }
  }
  for (const [shard, total] of [
    [-1, 2],
    [2, 2],
    [0, 0],
    [0.5, 2],
    [0, Number.NaN],
  ])
    expect(() => membersSqlShard(files, shard, total)).toThrow()
})
