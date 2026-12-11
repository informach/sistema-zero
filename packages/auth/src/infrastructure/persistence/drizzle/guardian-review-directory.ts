import type { GuardianReviewLookupQuery } from '@sistemazero/core/family-identity/guardian-review'
import {
  GuardianReviewLookupPageSchema,
  GuardianReviewLookupQuerySchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { and, asc, eq, gt, ilike, inArray, sql } from 'drizzle-orm'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { requireReviewStaff, reviewStaffConflict } from './guardian-review-state'
import { readForOwnRegularSession } from './own-regular-read'
import { profiles, users } from './schema'

/** Leitura factual da equipe no mesmo snapshot; índices trigram existentes atendem o texto literal. */
export function lookupGuardianReviewSubjects(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: GuardianReviewLookupQuery,
) {
  const query = GuardianReviewLookupQuerySchema.parse(input),
    literal = query.q.replace(/[\\%_]/g, '\\$&'),
    pattern =
      query.q.length < 3 ? (query.kind === 'profile' ? literal : `${literal} %`) : `%${literal}%`
  return readForOwnRegularSession(db, clock, actor, async (tx, window) => {
    await requireReviewStaff(
      tx,
      {
        now: () => {
          window.validUntil()
          return window.now
        },
        narrow: window.narrow,
        budget: window.budget,
      },
      actor,
    )
    await window.budget()
    const rows =
      query.kind === 'profile'
        ? await tx
            .select({ id: profiles.id, label: profiles.name, birthDate: profiles.birthDate })
            .from(profiles)
            .where(
              and(
                eq(profiles.status, 'active'),
                inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
                ilike(profiles.name, pattern),
                query.after ? gt(profiles.id, query.after) : undefined,
                // Qualificação explícita: Drizzle remove o nome da tabela na seleção simples;
                // a subconsulta de vínculos precisa referir o perfil externo, não sua própria coluna.
                sql`not (${reviewStaffConflict(actor.userId, sql`auth.profiles.id`, sql`auth.profiles.family_id`, sql`auth.profiles.account_user_id`)})`,
              ),
            )
            .orderBy(asc(profiles.id))
            .limit(query.limit + 1)
            .then((values) =>
              values.map(({ id, label, birthDate }) => ({
                id,
                label,
                hint: birthDate
                  ? `Nascimento: ${birthDate.split('-').reverse().join('/')}`
                  : 'Nascimento a regularizar',
              })),
            )
        : await tx
            .select({
              id: users.id,
              label: sql<string>`coalesce(nullif(trim(${users.firstName} || ' ' || ${users.lastName}),''),'Conta sem nome informado')`,
              hint: users.email,
            })
            .from(users)
            .where(
              and(
                activeAccountPredicate(),
                ilike(
                  sql`(${users.firstName} || ' ' || ${users.lastName} || ' ' || ${users.email})`,
                  pattern,
                ),
                query.after ? gt(users.id, query.after) : undefined,
              ),
            )
            .orderBy(asc(users.id))
            .limit(query.limit + 1)
    window.validUntil()
    const items = rows.slice(0, query.limit)
    return GuardianReviewLookupPageSchema.parse({
      kind: query.kind,
      q: query.q,
      items,
      nextCursor: rows.length > query.limit ? (items.at(-1)?.id ?? null) : null,
    })
  })
}
