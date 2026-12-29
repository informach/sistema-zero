import { type SQL, sql } from 'drizzle-orm'

/**
 * Um saldo exige o perfil criado na mesma transação. Marcos de XP zero, medalhas e participação
 * na liga existem legitimamente sem esse perfil. A revisão histórica e o acesso nativo precisam
 * usar a mesma regra, no mesmo sujeito e público.
 */
export function hasGamificationValueSql(userId: string, audience: 'kids' | 'adult'): SQL<boolean> {
  return sql<boolean>`(
    exists(select 1 from members.xp_events where user_id=${userId}::uuid and audience=${audience} and amount<>0)
    or exists(select 1 from members.coin_events where user_id=${userId}::uuid and audience=${audience})
    or exists(select 1 from members.mission_claims where user_id=${userId}::uuid and audience=${audience})
  )`
}
