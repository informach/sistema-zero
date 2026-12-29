import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { sql } from 'drizzle-orm'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { HubAccessReadPort } from '../../../application/access-check/hub-access-read.port'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { DrizzleAccessRightsRepository } from './access-rights.repository'
import { adultFamilyPackageUntilOn, learnerFamilyPackageUntilOn } from './adult-family-package'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { readActiveEntitlements } from './entitlement.repository'
import { readParentControls } from './parent-controls.repository'

export function createHubAccessReader(db: Database, clock: () => Date): HubAccessReadPort {
  return {
    async read(window, work) {
      try {
        window.assertCurrent()
        const result = await db.transaction(
          async (tx) => {
            const budget = async () => {
              const at = window.assertCurrent(),
                remaining = Math.ceil(Date.parse(window.validUntil) - at)
              if (!Number.isFinite(remaining) || remaining <= 0)
                throw new LearningIdentityUnavailableError()
              await tx.execute(
                sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
              )
              window.assertCurrent()
            }
            const controls = {
              async forChild(profileId: string) {
                await budget()
                const answer = (await readParentControls(tx, profileId)) ?? DEFAULT_PARENT_CONTROLS
                window.assertCurrent()
                return answer
              },
            }
            const access = new AccessCheckService(
              {
                async listActiveByUser(accountId, at) {
                  await budget()
                  const answer = await readActiveEntitlements(tx, accountId, at)
                  window.assertCurrent()
                  return answer
                },
              },
              clock,
              controls,
            )
            const rights = new DrizzleAccessRightsRepository(tx),
              courses = new DrizzleCourseRepository(tx)
            const positive = {
              async profileEvidence(profileId: string) {
                await budget()
                const facts = await rights.profileEvidence(profileId)
                window.assertCurrent()
                return facts
              },
              async coursesBySlugs(slugs: readonly string[]) {
                await budget()
                const facts = await courses.findCoursesBySlugs([...slugs])
                window.assertCurrent()
                return facts
              },
            }
            const adultCommunityUntil = async (familyIds: readonly string[]) => {
              if (!familyIds.length) return null
              await budget()
              const at = new Date(window.assertCurrent()).toISOString()
              const until = await adultFamilyPackageUntilOn(tx, familyIds, at)
              window.assertCurrent()
              return until
            }
            const learnerCommunityUntil = async (familyId: string, profileId: string) => {
              await budget()
              const until = await learnerFamilyPackageUntilOn(
                tx,
                familyId,
                profileId,
                new Date(window.assertCurrent()).toISOString(),
              )
              window.assertCurrent()
              return until
            }
            const result = await work({
              access,
              controls,
              positive,
              adultCommunityUntil,
              learnerCommunityUntil,
            })
            window.assertCurrent()
            return result
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        window.assertCurrent()
        return result
      } catch {
        // No SQL error/cause, statement or profile data escapes the private authority reader.
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
