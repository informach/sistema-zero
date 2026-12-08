import { openKidsJourneyTestDatabase } from './kids-journey-database'

const database = process.env.STUDIO_SEALED_JOURNEY_DATABASE_URL
if (process.env.NODE_ENV !== 'test' || !database || process.env.DATABASE_URL !== database)
  throw new Error('Use only the isolated LG04 QA database.')
// Migra o banco isolado (lote FC2: a admissão Kids não precisa mais da política publicada).
const db = await openKidsJourneyTestDatabase(database)
await db.close()
// Real service startup/shutdown; fixture bootstrap does not enter frontend compilation.
await import('../../src/index')
