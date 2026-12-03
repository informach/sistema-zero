import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { isFamilyPlanOptionsView } from '../lib/family-plans'
import { commerceActorOf } from '../routes/commerce'
import type { AuthClient } from './clients'
import type { GatewayModule } from './gateway'
import type { SessionModule } from './session'

/**
 * A leitura do SERVIDOR para a Conta e a tela Planos do Kids (29/11/2026, Famílias e Escolas, lote
 * 15; contrato em `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 8.9 e 11.3): a
 * ação `plan-options` do funil, por HMAC, com a conta do responsável. Só leitura (Server Component):
 * nada aqui renova o token nem grava cookie (o `/auth/me` é o somente leitura, e a chamada assinada
 * não usa cookie). A sessão de suporte lê (a tela só olha). Falha de leitura nunca vira "sem plano":
 * quem chama mostra "Não conseguimos conferir os planos da sua conta agora".
 */
export interface FamilyPlanReadsDeps {
  session: Pick<SessionModule, 'getSession'>
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>
  auth: Pick<AuthClient, 'getMeReadonly'>
  audience: 'kids' | 'adult'
}

export type ServiceRead<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }

export type FamilyPlanReads = ReturnType<typeof createFamilyPlanReads>

export function createFamilyPlanReads(deps: FamilyPlanReadsDeps) {
  /**
   * Os planos da conta (`FamilyPlanOptionsView`). `not-found`: no app adulto ou fora da sessão do
   * responsável (a página nem deveria pedir). `unavailable`: o `/auth/me`, o funil ou a forma da
   * resposta falharam (inclusive o funil antigo, sem a ação, que responde 404).
   */
  async function readFamilyPlanOptions(): Promise<ServiceRead<FamilyPlanOptionsView>> {
    if (deps.audience !== 'kids') return { kind: 'not-found' }
    const user = await deps.session.getSession()
    if (user?.kids?.kind !== 'parent' || user.activeProfile) return { kind: 'not-found' }
    const me = await deps.auth.getMeReadonly()
    const account = me.body?.user
    if (me.status !== 200 || !account || account.id !== user.id || account.status !== 'active')
      return { kind: 'unavailable' }
    const response = await deps.gateway.gatewayFetchHmac<unknown>(
      '/funnel/internal/commerce/plan-options',
      { method: 'POST', body: { account: commerceActorOf(account, 'kids') } },
    )
    return response.status === 200 && isFamilyPlanOptionsView(response.body)
      ? { kind: 'ok', value: response.body }
      : { kind: 'unavailable' }
  }

  return { readFamilyPlanOptions }
}
