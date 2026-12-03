import { randomUUID } from 'node:crypto'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { activityLibraryFixture } from './activity-library-fixture'

/** Reutiliza a publicação editorial real compartilhada com os probes P1-05/P1-10. */
export async function publishedScholarshipLibrary(db: Database, clock: () => Date) {
  const repo = new DrizzleActivityLibraryRepository(db, clock)
  const fixture = activityLibraryFixture(repo, { author: randomUUID(), reviewer: randomUUID() })
  return (await fixture.publishedLibrary()).library
}
