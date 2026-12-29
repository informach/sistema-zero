import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  canonicalLearningEventDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  JourneyHistoryReviewContext,
  JourneyHistoryReviewError,
  JourneyHistorySnapshotRefusedError,
} from '../../src/domain/gamification/journey-history-review'
import { journeyHistoryReviewFixture } from '../support/journey-history-review-fixture'

test('a revisão usa geração factual UTC6 e preserva a distinção entre conta e perfil', () => {
  const adult = journeyHistoryReviewFixture()
  expect(adult.context().identity).toEqual({ kind: 'adult_account', accountId: adult.id })
  const child = journeyHistoryReviewFixture({ profile: true, creator: randomUUID() })
  expect(child.context().identity).toEqual({
    kind: 'learner_profile',
    profileId: child.id,
    creatorAccountSnapshotId: child.creator,
  })
  expect(child.context().authCreatedAtUTC6).toBe(child.birth)
})

test('UUID que identifica simultaneamente conta e perfil permanece em revisão', () => {
  const f = journeyHistoryReviewFixture()
  const inspection = structuredClone(f.inspection)
  inspection.records[0]!.profile = {
    id: f.id,
    recordCreatorAccountId: f.id,
    createdAt: f.birth,
    status: 'active',
    detailsVersion: 1,
  }
  expect(() =>
    JourneyHistoryReviewContext.capture({
      ...f,
      inspection: {
        ...inspection,
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(inspection.records)),
      },
      request: inspection.request,
      clock: f.clock,
    }),
  ).toThrow(JourneyHistoryReviewError)
})

test('origem contraditória ou geração alterada não são regularizadas pelo papel da equipe', () => {
  const f = journeyHistoryReviewFixture({ profile: true, creator: randomUUID() })
  const lifecycle = structuredClone(f.lifecycle)
  const first = lifecycle.records[0]!
  if (first.kind !== 'learner_profile' || !first.profile) throw Error('Fixture do perfil ausente')
  first.profile.creatorAccountSnapshotId = randomUUID()
  expect(() =>
    JourneyHistoryReviewContext.capture({
      ...f,
      lifecycle: {
        ...lifecycle,
        snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(lifecycle)),
      },
      request: f.inspection.request,
    }),
  ).toThrow(JourneyHistoryReviewError)
})

test('prazo original vencido não é renovado no consumidor', () => {
  const f = journeyHistoryReviewFixture()
  const context = f.context()
  f.advance(2001)
  expect(() => context.assertCurrent()).toThrow()
  expect(() => f.context()).toThrow()
})

test('snapshot com outra origem é recusado mesmo sem colisão no Auth', () => {
  const f = journeyHistoryReviewFixture()
  const context = f.context()
  const snapshot = {
    inventoryVersion: 'subject-domain-inventory-v1',
    key: context.key('gamification'),
    tables: [
      {
        table: 'members.gamification_profiles',
        rowCount: 1,
        rowsDigest: 'a'.repeat(64),
        origins: [
          {
            namespace: 'unclassified',
            subjectId: f.id,
            creatorAccountSnapshotId: randomUUID(),
            authCreatedAtUTC6: null,
            rowCount: 1,
            rowsDigest: 'a'.repeat(64),
          },
        ],
      },
    ],
  }
  expect(() => context.checkSnapshot(snapshot, false)).toThrow(JourneyHistoryReviewError)
})

/** O inventário de gamificação sem o perfil: a liga da semana e um marco do ledger (XP zero). */
function gamificationWithoutProfile(context: JourneyHistoryReviewContext, id: string) {
  const table = (name: string, creatorAccountSnapshotId: string | null) => ({
    table: name,
    rowCount: 1,
    rowsDigest: 'b'.repeat(64),
    origins: [
      {
        namespace: 'unclassified',
        subjectId: id,
        creatorAccountSnapshotId,
        authCreatedAtUTC6: null,
        rowCount: 1,
        rowsDigest: 'b'.repeat(64),
      },
    ],
  })
  return {
    inventoryVersion: 'subject-domain-inventory-v1',
    key: context.key('gamification'),
    tables: [
      {
        table: 'members.gamification_profiles',
        rowCount: 0,
        rowsDigest: 'c'.repeat(64),
        origins: [],
      },
      table('members.xp_events', null),
      table('members.league_membership', context.creatorAccountId),
    ],
  }
}

test('sem o perfil de gamificação: liga e marco de XP zero passam; XP com valor, moeda ou missão é orphan_ledger', () => {
  for (const f of [
    journeyHistoryReviewFixture(),
    journeyHistoryReviewFixture({ profile: true, creator: randomUUID() }),
  ]) {
    const context = f.context()
    const snapshot = gamificationWithoutProfile(context, f.id)
    expect(context.checkSnapshot(snapshot, false).tables).toHaveLength(3)
    let refused: unknown = null
    try {
      context.checkSnapshot(snapshot, true)
    } catch (error) {
      refused = error
    }
    expect(refused).toBeInstanceOf(JourneyHistorySnapshotRefusedError)
    expect((refused as JourneyHistorySnapshotRefusedError).problem).toBe('orphan_ledger')
  }
})

test('o domínio gamification sem a leitura do valor é recusado; os outros domínios não a pedem', () => {
  const f = journeyHistoryReviewFixture()
  const context = f.context()
  let refused: unknown = null
  try {
    context.checkSnapshot(gamificationWithoutProfile(context, f.id))
  } catch (error) {
    refused = error
  }
  expect(refused).toBeInstanceOf(JourneyHistoryReviewError)
  expect(refused).not.toBeInstanceOf(JourneyHistorySnapshotRefusedError)
  const persona = {
    inventoryVersion: 'subject-domain-inventory-v1',
    key: context.key('persona'),
    tables: [
      { table: 'members.avatar_configs', rowCount: 0, rowsDigest: 'c'.repeat(64), origins: [] },
    ],
  }
  expect(context.checkSnapshot(persona).key.domain).toBe('persona')
})
