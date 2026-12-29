import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'

const url = process.env.TEST_DATABASE_URL

test.skipIf(!url)(
  'migração dos essenciais preserva o curso antigo e impõe origens exclusivas',
  async () => {
    const database = postgres(url!, { max: 1, onnotice: () => {} })
    const schema = `studio_grant_upgrade_${randomUUID().replaceAll('-', '')}`
    try {
      await database.begin(async (tx) => {
        await tx.unsafe(`create schema "${schema}"`)
        await tx.unsafe(`create type "${schema}"."course_audience" as enum ('kids','adult')`)
        for (const file of [
          '0062_tiresome_gladiator.sql',
          '0315_studio_essential_band_grants.sql',
        ]) {
          const source = await Bun.file(
            new URL(
              `../../src/infrastructure/persistence/drizzle/migrations/${file}`,
              import.meta.url,
            ),
          ).text()
          for (const statement of source.split('--> statement-breakpoint'))
            if (statement.trim())
              await tx.unsafe(statement.replaceAll('"members".', `"${schema}".`))
          if (file.startsWith('0062'))
            await tx.unsafe(
              `insert into "${schema}".studio_block_grants(id,user_id,course_id,blocks,granted_at) values ($1,$2,$3,'["old"]',now())`,
              [randomUUID(), randomUUID(), randomUUID()],
            )
        }
        const [old] = await tx.unsafe(
          `select course_id,source_band,source_version,blocks from "${schema}".studio_block_grants`,
        )
        expect(old?.course_id).not.toBeNull()
        expect(old?.source_band).toBeNull()
        expect(old?.source_version).toBe(1)
        expect(old?.blocks).toEqual(['old'])
        await tx.unsafe(
          `insert into "${schema}".studio_block_grants(id,user_id,source_band,blocks,granted_at) values ($1,$2,'faisca','["essential"]',now())`,
          [randomUUID(), randomUUID()],
        )
        expect((await tx.unsafe(`select id from "${schema}".studio_block_grants`)).length).toBe(2)
      })
      let refused = false
      try {
        await database.unsafe(
          `insert into "${schema}".studio_block_grants(id,user_id,blocks,granted_at) values ($1,$2,'[]',now())`,
          [randomUUID(), randomUUID()],
        )
      } catch (cause) {
        refused =
          (cause as { constraint_name?: string }).constraint_name ===
          'studio_block_grants_origin_check'
      }
      expect(refused).toBe(true)
    } finally {
      await database.unsafe(`drop schema if exists "${schema}" cascade`)
      await database.end()
    }
  },
)
