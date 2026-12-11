import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ConfirmProfileMergeStaffCaseSchema,
  PROFILE_MERGE_PEERS,
  PROFILE_MERGE_STAFF_CASE_POLICY,
  PROFILE_MERGE_STEPS,
  PrepareProfileMergeStaffCaseSchema,
  type ProfileMergeStaffCaseView,
  ProfileMergeStaffCaseViewSchema,
  type ProfileMergeStaffSummary,
} from '../src/profile-merge'

function fixture(): ProfileMergeStaffCaseView {
  const summary: ProfileMergeStaffSummary = {
    runId: randomUUID(),
    origin: 'taken_provisional',
    state: 'failed',
    source: { profileId: randomUUID(), name: 'Perfil da escola' },
    target: { profileId: randomUUID(), name: 'Perfil da família' },
    institutionName: 'Escola de teste',
    inventory: PROFILE_MERGE_PEERS.map((peer) => ({ peer, moves: {}, kept: {} })),
    steps: PROFILE_MERGE_STEPS.map((step) => ({ step, state: 'pending' })),
    createdAt: '2026-12-11T10:00:00.000Z',
    consentedAt: null,
    finishedAt: null,
  }
  return {
    policy: PROFILE_MERGE_STAFF_CASE_POLICY,
    caseId: randomUUID(),
    requestId: randomUUID(),
    operator: { userId: randomUUID(), sessionId: randomUUID() },
    state: 'prepared',
    reason: 'dispute',
    note: 'Rever o vínculo dos dois perfis.',
    reviewed: summary,
    current: summary,
    nonce: randomUUID(),
    inspectionHash: 'a'.repeat(64),
    preparedAt: '2026-12-11T12:00:00.000Z',
    expiresAt: '2026-12-11T12:15:00.000Z',
    confirmedAt: null,
    window: { checkedAt: '2026-12-11T12:00:00.000Z', validUntil: '2026-12-11T12:00:02.000Z' },
  }
}

test('preparo exige disputa/recuperação e justificativa; não recebe a identidade da equipe', () => {
  const command = {
    requestId: randomUUID(),
    reason: 'recovery',
    note: 'Recuperar a junção conferida.',
  }
  expect(PrepareProfileMergeStaffCaseSchema.safeParse(command).success).toBe(true)
  for (const changed of [
    { ...command, reason: 'routine' },
    { ...command, note: 'sim' },
    { ...command, userId: randomUUID() },
    { ...command, sessionId: randomUUID() },
  ])
    expect(PrepareProfileMergeStaffCaseSchema.safeParse(changed).success).toBe(false)
})
test('confirmação pede caso, nonce, hash e manifestação explícita', () => {
  const command = {
    caseId: randomUUID(),
    nonce: randomUUID(),
    inspectionHash: 'a'.repeat(64),
    acknowledged: true,
  }
  expect(ConfirmProfileMergeStaffCaseSchema.safeParse(command).success).toBe(true)
  expect(
    ConfirmProfileMergeStaffCaseSchema.safeParse({ ...command, acknowledged: false }).success,
  ).toBe(false)
  expect(
    ConfirmProfileMergeStaffCaseSchema.safeParse({ ...command, staffId: randomUUID() }).success,
  ).toBe(false)
})
test('a validade comercial do caso não amplia os dois segundos factuais', () => {
  const view = fixture()
  expect(ProfileMergeStaffCaseViewSchema.safeParse(view).success).toBe(true)
  expect(
    ProfileMergeStaffCaseViewSchema.safeParse({ ...view, expiresAt: '2026-12-11T12:15:00.001Z' })
      .success,
  ).toBe(false)
  expect(
    ProfileMergeStaffCaseViewSchema.safeParse({
      ...view,
      window: { ...view.window, validUntil: view.expiresAt },
    }).success,
  ).toBe(false)
})
test('o resumo não pode trocar o par/run nem omitir um serviço ou passo', () => {
  const view = fixture()
  for (const current of [
    { ...view.current, runId: randomUUID() },
    { ...view.current, source: { ...view.current.source, profileId: randomUUID() } },
    { ...view.current, inventory: view.current.inventory.slice(1) },
    { ...view.current, steps: view.current.steps.slice(1) },
  ])
    expect(ProfileMergeStaffCaseViewSchema.safeParse({ ...view, current }).success).toBe(false)
})
test('confirmado exige a data real dentro do prazo; preparado não afirma confirmação', () => {
  const view = fixture()
  expect(ProfileMergeStaffCaseViewSchema.safeParse({ ...view, state: 'confirmed' }).success).toBe(
    false,
  )
  expect(
    ProfileMergeStaffCaseViewSchema.safeParse({ ...view, confirmedAt: view.preparedAt }).success,
  ).toBe(false)
  expect(
    ProfileMergeStaffCaseViewSchema.safeParse({
      ...view,
      state: 'confirmed',
      confirmedAt: view.preparedAt,
    }).success,
  ).toBe(true)
})
