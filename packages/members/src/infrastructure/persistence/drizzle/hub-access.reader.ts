import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { sql } from 'drizzle-orm'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { HubAccessReadPort } from '../../../application/access-check/hub-access-read.port'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { DrizzleAccessRightsRepository } from './access-rights.repository'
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
              // O contrato do pacote completo exige globalCommunity e digitalCatalog juntos.
              // A vigência da concessão já inclui a tolerância mensal. Exige a base paga,
              // sem usar a vaga de uma criança, o comprador histórico ou o adicional.
              const [row] = await tx.execute<{ until: string | null }>(sql`
                select floor(extract(epoch from max(g.ends_at))*1000)::text as until
                from members.access_grant_sources s
                join members.access_grants g on g.source_kind=s.kind and g.source_id=s.id
                  and g.beneficiary_kind=s.beneficiary_kind and g.beneficiary_id=s.beneficiary_id
                  and g.source_version=s.version
                where s.beneficiary_kind='family' and s.beneficiary_id in (${sql.join(
                  familyIds.map((id) => sql`${id}::uuid`),
                  sql`,`,
                )})
                  and s.kind='purchase' and s.state='confirmed'
                  and g.status='active' and g.revoked_at is null
                  and g.policy_version=${PURCHASE_FULFILLMENT_POLICY}
                  and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
                  and g.actions @> '["read","start"]'::jsonb
                  and g.starts_at<=${at}::timestamptz and g.ends_at>${at}::timestamptz
                  and exists (select 1 from members.purchase_source_periods p
                    where p.source_kind=s.kind and p.source_id=s.id and p.base_source_id is null
                      and p.period_starts_at<=${at}::timestamptz and p.period_ends_at>g.starts_at)
              `)
              window.assertCurrent()
              return row?.until ? Number(row.until) : null
            }
            const result = await work({ access, controls, positive, adultCommunityUntil })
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
