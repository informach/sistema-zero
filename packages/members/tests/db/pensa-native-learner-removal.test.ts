import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import {
  pensaDeletionJobs,
  pensaProjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { nativePensa } from './pensa-native-fixture'

/**
 * Exclusão definitiva do perfil da criança: o Pensa antigo dela sai pelo caminho da limpeza da
 * conta (projeto com `deleteData`, retirada dos arquivos agendada), no PostgreSQL real.
 */
const enabled = Boolean(process.env.PENSA_TEST_DATABASE_URL)

test.skipIf(!enabled)(
  'exclusão da criança: o projeto do Pensa dela sai e a retirada dos arquivos fica agendada',
  async () => {
    const f = await nativePensa('pensa_native_learner_removal_test')
    try {
      const at = Date.now()
      const receipt = await new DrizzleLearnerRemovalPeerRepository(f.conn.db).purge(
        {
          purpose: 'learner_removal_peer_v1',
          namespace: 'members',
          operationId: randomUUID(),
          target: { kind: 'learner_profile', profileId: f.actor.profileId },
          expectedPurposeHash: 'a'.repeat(64),
        },
        {
          validUntil: at + 60_000,
          assertCurrent: () => Date.now(),
          requestedBy: f.actor.accountId,
        },
      )
      expect(receipt.deleted.pensa_projects).toBe(1)
      expect(
        await f.conn.db.select().from(pensaProjects).where(eq(pensaProjects.id, f.projectId)),
      ).toEqual([])
      const [job] = await f.conn.db
        .select()
        .from(pensaDeletionJobs)
        .where(eq(pensaDeletionJobs.id, f.projectId))
      expect(job?.prefixes).toContain(`creations/${f.actor.profileId}/pensa/${f.projectId}/`)
    } finally {
      await f.conn.close()
    }
  },
  120_000,
)
