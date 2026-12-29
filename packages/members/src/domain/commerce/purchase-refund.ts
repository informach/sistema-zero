import type { AccessGrant } from '@sistemazero/core/access-rights'
import { familyGraceAccessEnd } from '@sistemazero/core/family-commerce'
import { stableAccessId } from '../access-rights/stable-id'

/**
 * Decisão 5 (24/12/2026): o estorno TOTAL de um pagamento revoga, na hora, só o que a entrega
 * financiada por ele concedeu. A conta pura sobre as concessões vigentes da fonte:
 *
 * - `review`: alguma concessão passa do período estornado mais a carência (outro ciclo pago
 *   depois dele, ou uma concessão sem fim). Cortar ali tiraria o que outro pagamento concedeu;
 *   nada muda e o motivo vai para a conferência.
 * - O corte é no maior entre AGORA e o começo do período estornado: o que já passou não volta, e
 *   os ciclos anteriores (que terminam no começo dele) ficam inteiros.
 * - `unchanged`: nada vai além do corte (o período já terminou, ou a fonte já não vale).
 * - `revoke`: nenhuma concessão começa antes do período estornado (não há ciclo anterior); a fonte
 *   é revogada (vale até a revogação).
 * - `cut`: a revisão nova da fonte, só com as concessões de antes do período estornado, terminando
 *   no corte.
 */
export type PurchaseRefundRevision =
  | Readonly<{ kind: 'review'; reason: string }>
  | Readonly<{ kind: 'unchanged' }>
  | Readonly<{ kind: 'revoke' }>
  | Readonly<{ kind: 'cut'; cutAt: string; grants: AccessGrant[] }>

export function purchaseRefundRevision(
  source: Readonly<{ id: string; version: number }>,
  grants: readonly AccessGrant[],
  period: Readonly<{ startsAt: string; endsAt: string | null }>,
  now: Date,
): PurchaseRefundRevision {
  const start = Date.parse(period.startsAt)
  if (!Number.isFinite(start) || !Number.isFinite(now.getTime()))
    throw new Error('Período ou relógio do estorno inválido.')
  // O ciclo estornado vai até o fim pago mais a carência; uma compra sem fim, até sempre.
  const limit = period.endsAt === null ? null : Date.parse(familyGraceAccessEnd(period.endsAt))
  if (
    limit !== null &&
    grants.some((grant) => grant.endsAt === null || Date.parse(grant.endsAt) > limit)
  )
    return {
      kind: 'review',
      reason:
        'Há acesso pago depois do período estornado (outro ciclo ou compra); revogar só este pagamento precisa de conferência.',
    }
  const cut = Math.max(now.getTime(), start)
  if (!grants.some((grant) => grant.endsAt === null || Date.parse(grant.endsAt) > cut))
    return { kind: 'unchanged' }
  const cutAt = new Date(cut).toISOString()
  const version = source.version + 1
  // Só sobra o que começou ANTES do período estornado (os ciclos anteriores). O uso que o próprio
  // período estornado já teve não vira acesso: sem ciclo anterior, a fonte é revogada.
  const revised = grants
    .filter((grant) => Date.parse(grant.startsAt) < start)
    .map((grant, index) => ({
      ...grant,
      id: stableAccessId('purchase-grant-refund', source.id, String(version), String(index)),
      source: { kind: 'purchase' as const, id: source.id, version },
      actions: [...grant.actions],
      status: 'active' as const,
      endsAt: grant.endsAt !== null && Date.parse(grant.endsAt) <= cut ? grant.endsAt : cutAt,
    }))
  return revised.length ? { kind: 'cut', cutAt, grants: revised } : { kind: 'revoke' }
}
