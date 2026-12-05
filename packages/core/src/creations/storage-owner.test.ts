import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { InstitutionalLearnerStorageIdentitySchema } from '../learning-identity/institutional-provenance'
import { STUDIO_PROJECT_FORMAT_VERSION } from '../studio/project-format'
import { canonicalJson } from './content-fingerprint'
import { PintaCausalViewerSchema } from './pinta-causal'
import { CanonicalCreationViewerSchema, canonicalCreationViewerForIdentity } from './storage-owner'
import { StudioSealedTicketSchema } from './studio-sealed-writer'

test('o dono canônico sem conta exige proveniência institucional e geração exata', () => {
  const school = {
    userId: randomUUID(),
    accountId: null,
    audience: 'kids',
    provenance: { kind: 'institution', institutionId: randomUUID(), registrationId: randomUUID() },
    authCreatedAtUTC6: '2026-12-05T12:00:00.123456Z',
  }
  expect(canonicalJson(CanonicalCreationViewerSchema.parse(school))).toBe(canonicalJson(school))
  const identity = InstitutionalLearnerStorageIdentitySchema.parse({
    kind: 'learner_profile',
    profileId: school.userId,
    creatorAccountSnapshotId: null,
    provenance: school.provenance,
  })
  expect(
    canonicalJson(canonicalCreationViewerForIdentity(identity, school.authCreatedAtUTC6)),
  ).toBe(canonicalJson(school))
  expect(() => canonicalCreationViewerForIdentity(identity)).toThrow()
  expect(PintaCausalViewerSchema.safeParse(school).success).toBe(false)
  for (const changed of [
    { ...school, provenance: undefined },
    { ...school, authCreatedAtUTC6: undefined },
    { ...school, authCreatedAtUTC6: '2026-12-05T12:00:00.123Z' },
    { ...school, audience: 'adult' },
    { ...school, accountId: randomUUID() },
  ])
    expect(CanonicalCreationViewerSchema.safeParse(changed).success).toBe(false)
  const old = { userId: randomUUID(), accountId: randomUUID(), audience: 'kids' }
  expect(canonicalJson(CanonicalCreationViewerSchema.parse(old))).toBe(canonicalJson(old))
})

test('o ticket selado conserva o formato antigo e inclui a origem somente quando não existe conta criadora', () => {
  const scope = {
    audience: 'kids',
    accountId: randomUUID(),
    userId: randomUUID(),
    itemId: 'meu-jogo',
  }
  const ticket = {
    protocol: 'studio-sealed-v1',
    scope,
    nonce: randomUUID(),
    baseGeneration: null,
    baseRevision: 0,
    revision: 1,
    bytes: 128,
    name: 'Meu jogo',
    kind: 'classic',
    itemUpdatedAt: '2026-12-05T13:00:00.000Z',
    expiresAt: '2026-12-05T13:10:00.000Z',
    requirements: {
      envelopeVersion: 2,
      projectFormat: STUDIO_PROJECT_FORMAT_VERSION,
      materials: 'legacy',
    },
    parts: [],
  }
  expect(canonicalJson(StudioSealedTicketSchema.parse(ticket))).toBe(canonicalJson(ticket))
  const schoolScope = {
    ...scope,
    accountId: null,
    provenance: { kind: 'institution', institutionId: randomUUID(), registrationId: randomUUID() },
    authCreatedAtUTC6: '2026-12-05T12:00:00.123456Z',
  }
  expect(
    canonicalJson(StudioSealedTicketSchema.parse({ ...ticket, scope: schoolScope }).scope),
  ).toBe(canonicalJson(schoolScope))
  expect(
    StudioSealedTicketSchema.safeParse({ ...ticket, scope: { ...scope, accountId: null } }).success,
  ).toBe(false)
  expect(
    StudioSealedTicketSchema.safeParse({
      ...ticket,
      scope: { ...schoolScope, accountId: randomUUID() },
    }).success,
  ).toBe(false)
})
