import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { lockPensaAccount } from '../../src/infrastructure/persistence/drizzle/pensa-reservations'
import {
  pensaDeletionJobs,
  pensaOperations,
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

test.skipIf(!enabled)(
  'exclusão da criança sem operação aberta não entra em impasse com a cópia do Pensa',
  async () => {
    // A cópia e a restauração (`protect`) travam o uso da IA da conta, a linha do projeto e só
    // depois a quota da criança; a exclusão precisa travar a mesma conta antes da quota.
    const f = await nativePensa('pensa_native_learner_removal_race_test')
    try {
      // Sem operação aberta: a conta só aparece pelo projeto da criança.
      await f.conn.db
        .update(pensaOperations)
        .set({ status: 'cancelled' })
        .where(eq(pensaOperations.projectId, f.projectId))
      const at = Date.now()
      let removal: Promise<unknown> | undefined
      await f.conn.db.transaction(async (tx) => {
        await lockPensaAccount(tx, f.actor.accountId)
        await tx
          .select({ id: pensaProjects.id })
          .from(pensaProjects)
          .where(eq(pensaProjects.id, f.projectId))
          .for('update')
        removal = new DrizzleLearnerRemovalPeerRepository(f.conn.db).purge(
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
        removal.catch(() => {})
        // Espera a exclusão parar numa trava antes de a cópia pedir a quota da criança.
        for (let i = 0; i < 200; i++) {
          const [row] = await f.conn.db.execute<{ waiting: number }>(
            sql`select count(*)::int as waiting from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`,
          )
          if (Number(row?.waiting) > 0) break
          await Bun.sleep(25)
        }
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${f.actor.profileId}`}, 0))`,
        )
      })
      const receipt = (await removal) as { deleted: Record<string, number> }
      expect(receipt.deleted.pensa_projects).toBe(1)
    } finally {
      await f.conn.close()
    }
  },
  120_000,
)
