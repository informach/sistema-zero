/**
 * Estado físico da matrícula, usado pelo agregado de escrita e pelo CAS. A
 * permissão de leitura exige a projeção comprovada e sua janela efetiva; status
 * e prazo físicos não são fallback de autorização. `pending` é
 * FORWARD-LOOKING (reservado p/ drip/`fulfillment.release` — acesso concedido mas
 * ainda não liberado): hoje o grant sempre cria `active`, então `pending` não é
 * atribuído por nenhum fluxo. Mantido no enum para não exigir migração quando o
 * drip entrar (fatia seguinte).
 */
export const ENTITLEMENT_STATUSES = ['active', 'revoked', 'expired', 'pending'] as const
export type EntitlementStatus = (typeof ENTITLEMENT_STATUSES)[number]

/** Origem do direito de acesso: compra única, assinatura, ou concessão manual (admin). */
export const ENTITLEMENT_SOURCE_KINDS = ['payment', 'subscription', 'manual'] as const
export type EntitlementSourceKind = (typeof ENTITLEMENT_SOURCE_KINDS)[number]
