import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { STUDIO_PROJECT_FORMAT_VERSION } from '../studio/project-format'
import { PintaCausalViewerSchema } from './pinta-causal'
import { CanonicalCreationViewerSchema } from './storage-owner'
import { StudioSealedTicketSchema } from './studio-sealed-writer'

test('o dono canônico sem conta exige proveniência institucional e geração exata', () => {
  const school = {
    userId: randomUUID(),
    accountId: null,
    audience: 'kids',
    provenance: { kind: 'institution', institutionId: randomUUID(), registrationId: randomUUID() },
    authCreatedAtUTC6: '2026-12-05T12:00:00.123456Z',
  }
  expect(CanonicalCreationViewerSchema.parse(school)).toEqual(school)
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
  expect(CanonicalCreationViewerSchema.parse(old)).toEqual(old)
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
  expect(StudioSealedTicketSchema.parse(ticket)).toEqual(ticket)
  const schoolScope = {
    ...scope,
    accountId: null,
    provenance: { kind: 'institution', institutionId: randomUUID(), registrationId: randomUUID() },
    authCreatedAtUTC6: '2026-12-05T12:00:00.123456Z',
  }
  expect(StudioSealedTicketSchema.parse({ ...ticket, scope: schoolScope }).scope).toEqual(
    schoolScope,
  )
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
