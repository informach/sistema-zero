import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { guardianSessionFromGatewayHeaders } from '@sistemazero/core/security'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { resolveUserId } from './auth'

/**
 * A sessão do RESPONSÁVEL que o Gateway declarou: a regular própria (`x-auth-regular-session-id`,
 * a do app Família), nunca com contexto Kids, perfil, suporte ou desktop
 * (`guardianSessionFromGatewayHeaders`, a mesma regra do Auth). A adulta do Kids saiu na camada 3
 * do corte da área dos pais. O `sessionId` é o id da família de refresh. Isto só LÊ a identidade: o Auth
 * autoriza cada ação (guarda, permissão e sessão atuais no banco).
 */
export function resolveParentActor(headers: Record<string, string | undefined>) {
  const carrier =
    headers['x-auth-impersonation-mode'] === undefined
      ? guardianSessionFromGatewayHeaders(headers)
      : null
  if (!carrier) throw new AccessDeniedError('Use a sessão do responsável na área dos pais.')
  const actor = ParentProfileActorSchema.safeParse({
    userId: resolveUserId(headers),
    sessionId: carrier.sessionId,
  })
  if (!actor.success) throw new AccessDeniedError('Entre novamente na área dos responsáveis.')
  return actor.data
}
