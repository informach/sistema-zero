import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { qualifyLegacyEntitlement } from '../../src/domain/access-rights/legacy-migration'
import { legacyMigrationFixture } from '../support/legacy-entitlement-fixture'

test('qualificação preserva família histórica mesmo quando o responsável atual é outro', () => {
  const f = legacyMigrationFixture(),
    result = qualifyLegacyEntitlement(f.row, [f.bridge], null)
  expect(result).toEqual({
    state: 'qualified',
    projection: {
      beneficiary: { kind: 'family', familyId: f.familyId },
      profileCapacity: 2,
      profileIds: [f.profileId],
      resource: { kind: 'journey', audience: 'kids' },
      actions: ['start', 'continue', 'read', 'execute'],
      startsAt: f.row.grantedAt.toISOString(),
      endsAt: f.row.expiresAt?.toISOString() ?? null,
    },
  })
  // A classe Kids não vira direito ao jogo ou ferramenta livre.
  if (result.state !== 'qualified') throw new Error('Qualificação ausente.')
  expect(result.projection.resource.kind).toBe('journey')
})

test('ausência de capacidade, período, proprietário ou D3 conclusivo exige revisão', () => {
  const f = legacyMigrationFixture()
  const cases = [
    qualifyLegacyEntitlement(
      { ...f.row, expiresAt: null, subscriptionId: randomUUID() },
      [f.bridge],
      null,
    ),
    qualifyLegacyEntitlement({ ...f.row, expiresAt: null }, [f.bridge], null),
    qualifyLegacyEntitlement(
      { ...f.row, snapshot: { ...f.row.snapshot, fulfillment: null } },
      [f.bridge],
      null,
    ),
    qualifyLegacyEntitlement(f.row, [{ ...f.bridge, legacyAccountUserId: randomUUID() }], null),
    qualifyLegacyEntitlement(f.row, [{ ...f.bridge, backfill: 'needs_review' }], null),
    qualifyLegacyEntitlement(f.row, [{ ...f.bridge, custody: 'institutional_provisional' }], null),
    qualifyLegacyEntitlement({ ...f.row, status: 'pending' }, [f.bridge], null),
    qualifyLegacyEntitlement({ ...f.row, sourceId: 'institution:old' }, [f.bridge], null),
  ]
  expect(cases.map((result) => result.state)).toEqual(Array(8).fill('needs_review'))
})

test('período antecipado e curso específico não recebem calendário ou chave Kids inventados', () => {
  const f = legacyMigrationFixture(),
    courseId = randomUUID()
  const row = {
    ...f.row,
    accessType: 'course' as const,
    courseRef: 'curso-comprado',
    snapshot: {
      ...f.row.snapshot,
      accessType: 'course' as const,
      courseRef: 'curso-comprado',
      accessStartsAt: '2026-12-15T00:00:00.000Z',
      fulfillment: { accessType: 'course' as const, courseRef: 'curso-comprado', maxProfiles: 2 },
    },
  }
  const result = qualifyLegacyEntitlement(row, [f.bridge], courseId)
  expect(result.state).toBe('qualified')
  if (result.state !== 'qualified') throw new Error('Qualificação ausente.')
  expect(result.projection.resource).toEqual({ kind: 'course', courseId })
  expect(result.projection.startsAt).toBe('2026-12-15T00:00:00.000Z')
  expect(qualifyLegacyEntitlement(row, [f.bridge], null).state).toBe('needs_review')
})

test('UUID de adulto igual ao de criança não converte licença familiar em benefício pessoal', () => {
  const f = legacyMigrationFixture(),
    sibling = randomUUID()
  const records = [
    { ...f.bridge, profileId: f.accountId },
    { ...f.bridge, profileId: sibling },
  ]
  for (const selected of [records.slice(0, 1), records]) {
    const result = qualifyLegacyEntitlement(f.row, selected, null)
    expect(result.state).toBe('qualified')
    if (result.state !== 'qualified') throw new Error('A licença familiar perdeu cobertura.')
    expect(result.projection.beneficiary).toEqual({ kind: 'family', familyId: f.familyId })
    expect(result.projection.profileCapacity).toBe(2)
  }
  expect(
    qualifyLegacyEntitlement(
      f.row,
      [{ ...f.bridge, profileId: f.accountId, legacyAccountUserId: randomUUID() }],
      null,
    ).state,
  ).toBe('needs_review')
})

test('família atual comum não prova origem V1 comum entre irmãos', () => {
  const f = legacyMigrationFixture()
  expect(
    qualifyLegacyEntitlement(
      f.row,
      [f.bridge, { ...f.bridge, profileId: randomUUID(), legacyAccountUserId: randomUUID() }],
      null,
    ),
  ).toEqual({ state: 'needs_review', reason: 'mixed_legacy_origin' })
})
