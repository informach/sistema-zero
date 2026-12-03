import { createHash } from 'node:crypto'
import {
  type PurchasedOfferSnapshotV2,
  PurchasedOfferSnapshotV2Schema,
} from '@sistemazero/core/family-commerce'

/** JSON com chaves ordenadas: o `jsonb` do Postgres não preserva a ordem original das chaves. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, item]) => [key, canonical(item)]),
    )
  return value
}

export function snapshotSha256(snapshot: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonical(snapshot)))
    .digest('hex')
}

export type OrderSnapshot =
  | Readonly<{ ok: true; snapshot: PurchasedOfferSnapshotV2 }>
  | Readonly<{ ok: false; reason: string }>

/** Lê o snapshot gravado conferindo contrato e hash. Nunca relê o catálogo. */
export function readOrderSnapshot(
  order: Readonly<{ id: string; snapshot: unknown; snapshotSha256: string }>,
): OrderSnapshot {
  const parsed = PurchasedOfferSnapshotV2Schema.safeParse(order.snapshot)
  if (!parsed.success || parsed.data.orderId !== order.id)
    return { ok: false, reason: 'Snapshot V2 inválido; entrega parada sem reler o catálogo.' }
  // O contrato pode normalizar texto; essa projeção não é o JSON aceito e
  // congelado. Conferir o valor persistido, preservando só a ordem canônica.
  if (snapshotSha256(order.snapshot) !== order.snapshotSha256)
    return { ok: false, reason: 'Snapshot V2 diferente do aceito na compra; entrega parada.' }
  return { ok: true, snapshot: parsed.data }
}
