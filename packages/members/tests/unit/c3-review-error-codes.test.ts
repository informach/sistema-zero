import { expect, test } from 'bun:test'
import { MasteryAccessUnavailableError } from '../../src/application/mastery/mastery.service'
import { SchoolOriginCreationsClosedError } from '../../src/domain/creations/creation.errors'
import { ProfileAdmissionInstitutionalOriginError } from '../../src/domain/kids-journey/kids-journey.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { silentLogger } from '../fakes/in-memory'

test('revisão do C3: as três recusas novas são 409 com o código tipado, nunca 5xx', () => {
  for (const [error, code] of [
    [new ProfileAdmissionInstitutionalOriginError(), 'PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN'],
    [new MasteryAccessUnavailableError(), 'MASTERY_ACCESS_UNAVAILABLE'],
    [new SchoolOriginCreationsClosedError(), 'CREATION_PROFILE_SCHOOL_ORIGIN'],
  ] as const) {
    const response = buildErrorResponse({ code: 'UNKNOWN', error, logger: silentLogger })
    expect(response.status).toBe(409)
    expect((response.body as { error: { code: string } }).error.code).toBe(code)
  }
})

test('revisão do C3: o grafo causal do Pinta recebe a mesma recusa como `reason` (o BFF só passa `reason`)', () => {
  const response = buildErrorResponse({
    code: 'UNKNOWN',
    error: new SchoolOriginCreationsClosedError(),
    logger: silentLogger,
  })
  expect(response.body).toMatchObject({
    error: { code: 'CREATION_PROFILE_SCHOOL_ORIGIN' },
    reason: 'school-profile',
  })
})
