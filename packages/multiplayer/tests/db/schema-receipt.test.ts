import { expect, test } from 'bun:test'
import { readMultiplayerSchemaReport } from '../../src/infrastructure/persistence/drizzle/schema-report'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

test('recibo da integração Família corresponde aos objetos e journals reais, sem dados de contas', async () => {
  const rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const report = await readMultiplayerSchemaReport(rig.db.sql)
    const multiplayer = await rig.db.sql`
      select hash,created_at from drizzle.multiplayer_migrations order by created_at`
    const members = await rig.db.sql`
      select hash,created_at from drizzle.members_migrations order by created_at`
    const receipt: unknown = await Bun.file(
      new URL('../../../../docs/qa/multiplayer/MP-09-banco-familia-20261203.json', import.meta.url),
    ).json()
    expect(receipt).toEqual({
      ...report,
      journals: { multiplayer: [...multiplayer], members: [...members] },
    })
  } finally {
    await rig.dispose()
  }
}, 60_000)
