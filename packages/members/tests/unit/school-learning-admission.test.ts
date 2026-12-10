import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { SchoolLearningAdmissionStore } from '../../src/domain/ports/school-learning-admission.port'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'

test('o registro exige crachá atual e vaga da mesma escola, sem inventar conta ou parentesco', async () => {
  const f = schoolExecutionRequestFixture(),
    request = createSchoolLearningExecutionRequest(f.options)
  let calls = 0,
    covered = false
  const store: SchoolLearningAdmissionStore = {
    initialize: async (source) => {
      calls++
      expect(source.identity.creatorAccountSnapshotId).toBeNull()
      expect(source.school.institutionId).toBe(request.actor.school.institutionId)
      return {
        profileId: source.identity.profileId,
        generationCreatedAt: source.generationCreatedAt,
        creationSource: 'canonical',
      }
    },
  }
  const service = new SchoolLearningAdmissionService({
    store,
    seats: {
      covers: async (input) => {
        expect(input).toMatchObject({
          profileId: f.profileId,
          institutionId: request.actor.school.institutionId,
          action: 'continue',
        })
        return covered ? { grantIds: [randomUUID()], validUntil: null } : null
      },
    },
  })
  await expect(service.prepare(request)).rejects.toBeInstanceOf(SchoolSeatRequiredError)
  expect(calls).toBe(0)
  covered = true
  expect((await service.prepare(request)).profileId).toBe(f.profileId)
  expect(calls).toBe(1)
  await expect(
    service.prepare({ ...request, actor: { ...request.actor, userId: randomUUID() } }),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(calls).toBe(1)
})

test('a vaga não renova a janela Auth; o prazo comercial também limita a transação', async () => {
  const f = schoolExecutionRequestFixture(),
    request = createSchoolLearningExecutionRequest(f.options)
  const service = new SchoolLearningAdmissionService({
    seats: {
      covers: async () => ({ grantIds: [randomUUID()], validUntil: new Date(f.base + 500) }),
    },
    store: {
      initialize: async (source) => {
        const receipt = {
          profileId: source.identity.profileId,
          generationCreatedAt: source.generationCreatedAt,
          creationSource: 'canonical' as const,
        }
        f.advance(600)
        source.assertCurrent()
        return receipt
      },
    },
  })
  await expect(service.prepare(request)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
