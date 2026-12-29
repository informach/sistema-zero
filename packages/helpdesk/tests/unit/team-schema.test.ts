import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TEAM_QUEUE_KEYS } from '@sistemazero/core/team-operations'
import { TEAM_QUEUE_SQL_VALUES } from '../../src/infrastructure/persistence/drizzle/schema'

const MIGRATIONS = join(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations')

test('o CHECK das filas no banco sai da mesma lista do core', () => {
  expect(TEAM_QUEUE_SQL_VALUES).toBe(`(${TEAM_QUEUE_KEYS.map((key) => `'${key}'`).join(', ')})`)
})

test('a migration que criou as filas tem exatamente as filas do core', () => {
  const file = readdirSync(MIGRATIONS).find((name) =>
    readFileSync(join(MIGRATIONS, name), 'utf8').includes('CREATE TABLE "helpdesk"."team_queues"'),
  )
  expect(file).toBeDefined()
  const sql = readFileSync(join(MIGRATIONS, file as string), 'utf8')
  expect(sql).toContain(`"queue" in ${TEAM_QUEUE_SQL_VALUES}`)
  expect(sql).toContain(`"key" in ${TEAM_QUEUE_SQL_VALUES}`)
})
