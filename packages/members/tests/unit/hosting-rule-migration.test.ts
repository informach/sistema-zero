import { describe, expect, test } from 'bun:test'
import {
  applyHostingRuleMigrationBatch,
  hostingRuleActivationReadiness,
  hostingRuleMigrationPlanMarkdown,
  memoryHostingRuleMigrationLedger,
  planHostingRuleMigration,
  previewRevalidation,
} from '../../src/application/studio/hosting-rule-migration'
import {
  type PreviewPublication,
  previewHostingRule,
} from '../../src/application/studio/hosting-rule-preview'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'

// MP-61: o plano da virada da regra de hospedagem dos jogos INDIVIDUAIS do Mural (T + 12 meses)
// tem hash; o lote só é conferido se a leitura de agora bate com o plano. Nada é escrito no banco.
const NOW = new Date('2027-06-01T00:00:00.000Z')
const family = '33333333-3333-4333-8333-333333333333'
const otherFamily = '33333333-3333-4333-8333-444444444444'
const covered = '11111111-1111-4111-8111-000000000001'
const tail = '11111111-1111-4111-8111-000000000002'
const asleep = '11111111-1111-4111-8111-000000000003'
const hidden = '11111111-1111-4111-8111-000000000004'
const orphan = '11111111-1111-4111-8111-000000000005'
const noSource = '11111111-1111-4111-8111-000000000006'
const childA = '22222222-2222-4222-8222-00000000000a'
const childB = '22222222-2222-4222-8222-00000000000b'
const childC = '22222222-2222-4222-8222-00000000000c'
const adultCovered = '44444444-4444-4444-8444-000000000001'
const adultAsleep = '44444444-4444-4444-8444-000000000002'
const emptyFamily = '33333333-3333-4333-8333-555555555555'

function entitlement(userId: string, expiresAt: string | null, audience: 'kids' | 'adult') {
  const state = {
    accessType: 'course',
    courseRef: audience === 'adult' ? 'adult-estudio-completo' : 'estudio-completo',
    id: `${userId}:${expiresAt ?? 'sem-fim'}`,
    version: 1,
    userId,
    status: 'active',
    snapshot: {},
    grantedAt: new Date('2025-01-01T00:00:00.000Z'),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    revokedAt: null,
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
  } as unknown as EntitlementState
  return { toSnapshot: () => ({ ...state }) }
}

/** A cópia em memória: o Mural, o registro dos perfis e as matrículas, que o teste muda. */
function world() {
  const publications: PreviewPublication[] = [
    {
      playId: covered,
      audience: 'kids',
      status: 'visible',
      authorId: childA,
      authorAccountId: null,
    },
    { playId: hidden, audience: 'kids', status: 'hidden', authorId: childA, authorAccountId: null },
    {
      playId: orphan,
      audience: 'kids',
      status: 'visible',
      authorId: childC,
      authorAccountId: null,
    },
    {
      playId: noSource,
      audience: 'kids',
      status: 'visible',
      authorId: childB,
      authorAccountId: emptyFamily,
    },
    {
      playId: tail,
      audience: 'adult',
      status: 'visible',
      authorId: adultCovered,
      authorAccountId: null,
    },
    {
      playId: asleep,
      audience: 'adult',
      status: 'visible',
      authorId: adultAsleep,
      authorAccountId: adultAsleep,
    },
  ]
  const owners = new Map<string, string>([
    [childA, family],
    [childB, emptyFamily],
  ])
  const sources = new Map<string, ReturnType<typeof entitlement>[]>([
    [family, [entitlement(family, null, 'kids')]],
    [adultCovered, [entitlement(adultCovered, '2027-01-01T00:00:00.000Z', 'adult')]],
    [adultAsleep, [entitlement(adultAsleep, '2026-01-01T00:00:00.000Z', 'adult')]],
  ])
  const deps = {
    now: NOW,
    kidsRegistry: {
      async owners(ids: readonly string[]) {
        return ids.flatMap((userId) => {
          const accountId = owners.get(userId)
          return accountId ? [{ userId, accountId }] : []
        })
      },
    },
    entitlements: {
      async listByUserId(userId: string) {
        return sources.get(userId) ?? []
      },
    },
    profileEvidence: async () => [],
  }
  const revalidate = previewRevalidation({
    ...deps,
    // Relê do "Mural" de agora só os jogos do lote (um post apagado some da leitura).
    publications: async (keys) =>
      publications.filter((p) =>
        keys.some((key) => key.playId === p.playId && key.audience === p.audience),
      ),
  })
  return {
    publications,
    owners,
    sources,
    revalidate,
    preview: () => previewHostingRule({ ...deps, publications }),
  }
}

async function migrationPlanFixture() {
  const w = world()
  const plan = await planHostingRuleMigration(await w.preview(), { batchSize: 2 })
  const ledger = memoryHostingRuleMigrationLedger()
  const batchOf = (playId: string) =>
    plan.batches.find((batch) => batch.entries.some((entry) => entry.playId === playId))!.index
  return {
    ...w,
    plan,
    ledger,
    batchOf,
    /** A criança do jogo coberto passa para outra família DEPOIS do plano. */
    async changeOwnershipAfterPlan() {
      w.owners.set(childA, otherFamily)
    },
    apply(batch = batchOf(covered)) {
      return applyHostingRuleMigrationBatch({
        plan,
        batch,
        revalidate: w.revalidate,
        ledger,
        now: NOW,
      })
    },
  }
}

describe('plano da virada da regra de hospedagem (MP-61)', () => {
  test('hash diferente exige novo plano, não aplica lote antigo', async () => {
    const f = await migrationPlanFixture()
    await f.changeOwnershipAfterPlan()
    expect(await f.apply()).toMatchObject({ applied: false, code: 'PLAN_STALE' })
    // O lote antigo não deixou recibo; o plano novo, sobre a leitura de agora, tem outro hash.
    expect(await f.ledger.read(f.plan.sha256, f.batchOf(covered))).toBeNull()
    const fresh = await planHostingRuleMigration(await f.preview(), { batchSize: 2 })
    expect(fresh.sha256).not.toBe(f.plan.sha256)
    // O mesmo lote, conferido pelo plano novo, passa.
    const batch = fresh.batches.find((b) => b.entries.some((e) => e.playId === covered))!.index
    expect(
      await applyHostingRuleMigrationBatch({
        plan: fresh,
        batch,
        revalidate: f.revalidate,
        ledger: f.ledger,
        now: NOW,
      }),
    ).toMatchObject({ applied: true, alreadyApplied: false })
  })

  test('a mudança que aparece depois do recibo também barra o lote (a conferência final relê)', async () => {
    const f = await migrationPlanFixture()
    expect(await f.apply()).toMatchObject({ applied: true })
    f.publications.find((p) => p.playId === covered)!.status = 'hidden'
    const result = await f.apply()
    expect(result).toMatchObject({ applied: false, code: 'PLAN_STALE' })
    if (!result.applied && result.code === 'PLAN_STALE')
      expect(result.changed).toEqual([{ playId: covered, audience: 'kids' }])
  })

  test('classifica fontes conhecidas, órfãos, ambíguos e fora do Mural, sem prazo inventado', async () => {
    const f = await migrationPlanFixture()
    expect(f.plan.classes).toEqual({
      'fonte-conhecida': 3,
      orfao: 1,
      ambiguo: 1,
      'fora-do-mural': 1,
    })
    const entries = f.plan.batches.flatMap((batch) => batch.entries)
    expect(entries.find((e) => e.playId === orphan)).toMatchObject({
      class: 'orfao',
      state: 'ambiguo',
    })
    expect(entries.find((e) => e.playId === noSource)).toMatchObject({
      class: 'ambiguo',
      state: 'ambiguo',
    })
    expect(entries.find((e) => e.playId === asleep)).toMatchObject({
      class: 'fonte-conhecida',
      state: 'adormeceria',
    })
    expect(f.plan.batches.map((b) => b.entries.length)).toEqual([2, 2, 2])
    expect(f.plan.previewSha256).toMatch(/^[a-f0-9]{64}$/)
    const markdown = hostingRuleMigrationPlanMarkdown(f.plan)
    expect(markdown).toContain(f.plan.sha256)
    expect(markdown).toContain('| Órfão (dono não comprovado) | 1 |')
  })

  test('todos os lotes conferidos liberam a virada; a segunda passagem não muda nada', async () => {
    const f = await migrationPlanFixture()
    expect(hostingRuleActivationReadiness(f.plan, await f.ledger.list(f.plan.sha256), NOW)).toEqual(
      { ready: false, missing: [0, 1, 2], expired: [] },
    )
    const first = []
    for (const batch of f.plan.batches) first.push(await f.apply(batch.index))
    expect(first.every((r) => r.applied && !r.alreadyApplied)).toBe(true)
    const second = []
    for (const batch of f.plan.batches) second.push(await f.apply(batch.index))
    expect(second.every((r) => r.applied && r.alreadyApplied)).toBe(true)
    expect(second.map((r) => (r.applied ? r.receipt.sha256 : null))).toEqual(
      first.map((r) => (r.applied ? r.receipt.sha256 : null)),
    )
    expect(await f.ledger.list(f.plan.sha256)).toHaveLength(3)
    expect(hostingRuleActivationReadiness(f.plan, await f.ledger.list(f.plan.sha256), NOW)).toEqual(
      { ready: true, missing: [], expired: [] },
    )
    // Conferência velha não libera a virada: a última precisa ser de pouco antes.
    const later = new Date(NOW.getTime() + 2 * 60 * 60 * 1000)
    expect(
      hostingRuleActivationReadiness(f.plan, await f.ledger.list(f.plan.sha256), later),
    ).toEqual({ ready: false, missing: [], expired: [0, 1, 2] })
  })

  test('voltar atrás um lote tira o recibo; conferir de novo dá o mesmo recibo', async () => {
    const f = await migrationPlanFixture()
    const first = await f.apply(0)
    expect(await f.ledger.discard(f.plan.sha256, 0)).toBe(true)
    expect(await f.ledger.read(f.plan.sha256, 0)).toBeNull()
    const again = await f.apply(0)
    expect(again).toMatchObject({ applied: true, alreadyApplied: false })
    expect(again.applied && first.applied && again.receipt.sha256 === first.receipt.sha256).toBe(
      true,
    )
  })

  test('plano adulterado ou lote inexistente não aplica', async () => {
    const f = await migrationPlanFixture()
    const tampered = structuredClone(f.plan)
    tampered.batches[0]!.entries[0]!.state = 'no-ar'
    tampered.batches[0]!.entries[0]!.fingerprint = 'f'.repeat(64)
    expect(
      await applyHostingRuleMigrationBatch({
        plan: tampered,
        batch: 0,
        revalidate: f.revalidate,
        ledger: f.ledger,
        now: NOW,
      }),
    ).toMatchObject({ applied: false, code: 'PLAN_INVALID' })
    expect(await f.apply(9)).toMatchObject({ applied: false, code: 'BATCH_UNKNOWN' })
    expect(await f.ledger.list(f.plan.sha256)).toHaveLength(0)
  })
})
