import { canonicalJson } from '@sistemazero/core/creations'
import {
  SchoolLearningScopeRequestSchema,
  SchoolLearningScopeSchema,
} from '@sistemazero/core/learning-identity'
import type { SchoolLearningScopeRepository } from '../../domain/ports/school-learning-scope.port'
import { StudyAuthorityUnavailableError } from '../../domain/study-access/errors'

export class ReadSchoolLearningScopeService {
  constructor(
    private readonly repository: SchoolLearningScopeRepository,
    private readonly clock: () => Date,
  ) {}
  async read(input: unknown) {
    const request = SchoolLearningScopeRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new StudyAuthorityUnavailableError()
    let result: ReturnType<typeof SchoolLearningScopeSchema.parse>
    try {
      result = SchoolLearningScopeSchema.parse(await this.repository.read(request))
    } catch {
      throw new StudyAuthorityUnavailableError()
    }
    const now = this.clock().getTime()
    if (
      !Number.isFinite(now) ||
      now < started ||
      now >= started + 2000 ||
      canonicalJson(result.request) !== canonicalJson(request)
    )
      throw new StudyAuthorityUnavailableError()
    if (result.state === 'denied') return result
    if (
      Date.parse(result.checkedAt) < started ||
      Date.parse(result.checkedAt) > now ||
      now >= Date.parse(result.validUntil)
    )
      throw new StudyAuthorityUnavailableError()
    return SchoolLearningScopeSchema.parse({
      ...result,
      validUntil: new Date(Math.min(started + 2000, Date.parse(result.validUntil))).toISOString(),
    })
  }
}
