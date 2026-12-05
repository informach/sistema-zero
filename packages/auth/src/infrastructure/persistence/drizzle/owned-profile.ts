import { isNotNull, type SQL } from 'drizzle-orm'
import { profiles } from './schema'

/**
 * E5 (Sistema Zero Escola): o perfil provisório da escola nasce sem conta dona
 * (`profiles.account_user_id` NULL, só com `custody_kind = 'institutional_provisional'`). Os leitores
 * de perfil da família filtram por este predicado; quem lê o perfil da escola é o acesso da escola.
 */
export function ownedProfilePredicate(): SQL {
  return isNotNull(profiles.accountUserId)
}

/** A conta dona de um perfil lido com `ownedProfilePredicate()`: nula aqui é erro de programa. */
export function requireProfileOwner(accountUserId: string | null): string {
  if (accountUserId === null)
    throw new Error('O perfil provisório da escola não pertence a uma conta.')
  return accountUserId
}
