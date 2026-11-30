import { sql } from 'drizzle-orm'
import { profileGuardians, profiles } from './schema'

/** Qualquer relação explícita impede a ponte pelo dono antigo, inclusive revogada ou restrita. */
export function profileHasGuardianHistory() {
  return sql<boolean>`exists (select 1 from ${profileGuardians} where ${profileGuardians.profileId} = ${profiles.id})`
}
