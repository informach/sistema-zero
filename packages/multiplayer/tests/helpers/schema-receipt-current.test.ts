import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { currentFamilySchemaReceipt } from '../../../../scripts/multiplayer/schema-receipt-file'

// Runs before any database replay or receipt collection can replace the committed evidence.
test('o recibo atual commitado corresponde a cada SQL e horário, sem regenerá-lo', async () => {
  const journals = (directory: string) =>
    readMigrationFiles({
      migrationsFolder: fileURLToPath(new URL(directory, import.meta.url)),
    }).map((migration) => ({ hash: migration.hash, created_at: String(migration.folderMillis) }))
  const receipt: unknown = await Bun.file(currentFamilySchemaReceipt).json()
  if (!receipt || typeof receipt !== 'object' || !('journals' in receipt))
    throw new Error('O recibo atual precisa conter os journals dos donos.')
  expect(receipt.journals).toEqual({
    multiplayer: journals('../../migrations'),
    members: journals('../../../members/src/infrastructure/persistence/drizzle/migrations'),
  })
})
