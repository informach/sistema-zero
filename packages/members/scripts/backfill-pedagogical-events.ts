import { backfillPensaPedagogicalEvents } from '../src/infrastructure/persistence/drizzle/backfill-pedagogical-events'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'

const environment = process.env.RAILWAY_ENVIRONMENT_NAME ?? process.env.NODE_ENV
if (environment !== 'staging' && environment !== 'test')
  throw new Error('Este backfill exige o ambiente staging ou test.')
if (!process.argv.includes('--apply'))
  throw new Error(
    'Use --apply para registrar somente as versões factuais retidas do Pensa. Faixas, sessões e edição históricas permanecem desconhecidas.',
  )
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL ausente.')
const connection = createDbConnection(process.env.DATABASE_URL, { max: 1 })
try {
  let total = 0,
    batch = 0,
    cursor: { boardId: string; revision: number } | undefined
  for (;;) {
    const result = await backfillPensaPedagogicalEvents(connection.db, 20, cursor)
    total += result.written
    console.log(
      JSON.stringify({
        batch,
        examined: result.examined,
        written: result.written,
        unreadable: result.unreadable,
        unavailable: result.unavailable,
        total,
      }),
    )
    if (result.examined === 0 || !result.cursor) break
    cursor = result.cursor
    batch++
  }
} finally {
  await connection.sql.end()
}
