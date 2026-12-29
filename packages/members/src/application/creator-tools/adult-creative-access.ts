import { creativeToolAccessRef } from '@sistemazero/core/creations'
import type { AdultToolGate } from '../../domain/creator-tools/tool-access'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { AccessCheckService } from '../access-check/access-check.service'

/**
 * A ferramenta de criação da conta adulta: as capacidades pela faixa Realizador (lote FA, o
 * `AdultToolGate`) e a licença do produto adulto. A equipe passa pelas duas.
 */
export async function assertAdultCreativeAccess(
  deps: { adultTools?: AdultToolGate; accessCheck: AccessCheckService },
  actor: { userId: string; accountId: string; privileged: boolean },
  tool: 'studio' | 'pensa',
  advanced = true,
  pro = false,
) {
  if (actor.userId !== actor.accountId || !deps.adultTools)
    throw new AccessDeniedError('Use sua conta adulta.')
  await deps.adultTools.assert(actor.userId, tool, actor.privileged)
  if (advanced) await deps.adultTools.assert(actor.userId, 'ai', actor.privileged)
  if (pro) await deps.adultTools.assert(actor.userId, 'pro', actor.privileged)
  if (actor.privileged) return
  const ref = creativeToolAccessRef(tool === 'studio' ? 'estudio-completo' : tool, 'adult')
  const access = await deps.accessCheck.execute(actor.accountId, [ref], undefined, {
    adultTools: true,
  })
  if (!access.grants.includes(ref) && !access.communities.includes(ref))
    throw new AccessDeniedError('Este recurso não está liberado para sua conta.')
}
