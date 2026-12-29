import { expect, test } from 'bun:test'
import { pensaCanonicalJson } from '@sistemazero/core/pensa'
import {
  PensaHashedCommandSchema,
  PensaSubjectSnapshotSchema,
} from '@sistemazero/core/pensa-execution'
import { sha256Hex } from '@sistemazero/core/security'
import { projectFixture } from '../../../pensa/src/components/pensa.fixture'
import { PensaExecutionConflictError } from '../../src/domain/pensa/pensa-execution-errors'
import {
  pensaCommandSha256,
  verifyPensaHashedCommand,
  verifyPensaLegacyRevision,
} from '../../src/domain/pensa/pensa-immutable-records'
import { pensaRequestHash } from '../../src/infrastructure/persistence/drizzle/pensa-project.repository'

const id = '11111111-1111-4111-8111-111111111111',
  origin = '22222222-2222-4222-8222-222222222222'
const actor = { profileId: id, accountId: origin, privileged: false },
  kind = 'message',
  input = { requestId: id, message: 'Minha ideia', nested: { complete: true } }
test('fórmula histórica permanece idêntica ao writer V1 e não reatribui hash paraB', () => {
  const sha256 = pensaRequestHash(actor, kind, input),
    command = verifyPensaHashedCommand({
      hashVersion: 'legacy_actor_v1',
      actor,
      kind,
      input,
      sha256,
    })
  expect(command.sha256).toBe(sha256)
  expect(pensaCommandSha256(command)).toBe(sha256)
  expect(() =>
    verifyPensaHashedCommand({ ...command, actor: { ...actor, accountId: id } }),
  ).toThrow(PensaExecutionConflictError)
  expect(Object.isFrozen(command.input.nested)).toBe(true)
  expect(Object.isFrozen(input.nested)).toBe(false)
})
test('hash nativo distingue kind e geração, sem alterar o algoritmo legado', () => {
  const author = PensaSubjectSnapshotSchema.parse({
    identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: origin },
    generationCreatedAt: '2020-01-01T00:00:00.123456Z',
  })
  const child = PensaHashedCommandSchema.parse({
    hashVersion: 'subject_v1',
    author,
    kind,
    input,
    sha256: '0'.repeat(64),
  })
  const adult = PensaHashedCommandSchema.parse({
    ...child,
    author: { ...author, identity: { kind: 'adult_account', accountId: id } },
  })
  const next = PensaHashedCommandSchema.parse({
    ...child,
    author: { ...author, generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
  })
  expect(pensaCommandSha256(child)).not.toBe(pensaCommandSha256(adult))
  expect(pensaCommandSha256(child)).not.toBe(pensaCommandSha256(next))
  expect(pensaCommandSha256(child)).not.toBe(pensaRequestHash(actor, kind, input))
})
test('snapshot V1 é verificado e congelado sem normalizar conteúdo, IDs ou hash', () => {
  const payload = projectFixture().revision
  if (!payload) throw new Error('Revisão ausente')
  const before = pensaCanonicalJson(payload),
    source = {
      version: 'pensa_revision_legacy_v1',
      payload,
      payloadHashVersion: 'pensa_canonical_json_v1',
      payloadSha256: sha256Hex(before),
      captureSha256: 'a'.repeat(64),
      decisionId: id,
    }
  const verified = verifyPensaLegacyRevision(source)
  expect(pensaCanonicalJson(verified.payload)).toBe(before)
  expect(verified.payloadSha256).toBe(source.payloadSha256)
  expect(Object.isFrozen(verified.payload.plan.missions)).toBe(true)
  expect(Object.isFrozen(payload.plan.missions)).toBe(false)
  expect(() =>
    verifyPensaLegacyRevision({ ...source, payload: { ...payload, number: payload.number + 1 } }),
  ).toThrow(PensaExecutionConflictError)
})
