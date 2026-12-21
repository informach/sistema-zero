import { openKidsJourneyTestDatabase } from './kids-journey-database'

const database = process.env.STUDIO_SEALED_JOURNEY_DATABASE_URL
if (process.env.NODE_ENV !== 'test' || !database || process.env.DATABASE_URL !== database)
  throw new Error('Use only the isolated LG04 QA database.')
// Migra o banco isolado (lote FC2: a admissão Kids não precisa mais da política publicada).
const db = await openKidsJourneyTestDatabase(database)
try {
  // O perfil infantil da prova precisa da faixa que dá acesso ao Estúdio.
  // O papel da equipe da conta não concede as ferramentas ao perfil.
  const profileId = process.env.LG04_PROFILE_ID
  if (!profileId) throw new Error('Missing LG04 test profile.')
  await db.sql`insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on)
    values (${profileId}::uuid, 'visionario', 'age', 'visionario', (now() at time zone 'America/Sao_Paulo')::date)`
} finally {
  await db.close()
}
// Real service startup/shutdown; fixture bootstrap does not enter frontend compilation.
await import('../../src/index')
