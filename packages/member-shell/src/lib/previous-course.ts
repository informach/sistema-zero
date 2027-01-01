/** A autorização é do Members. A entrada é local ao perfil que saiu da compra. */
export function matchesPurchaseEntry(
  viewerId: string | null,
  reference: string | undefined,
  value: string | undefined,
) {
  return !!viewerId && !!reference && !!value && value === `${viewerId}.${reference}`
}

export function purchaseWindow(expiresAt?: string | null, now = Date.now()) {
  const seconds = expiresAt ? Math.floor((Date.parse(expiresAt) - now) / 1000) : Infinity
  return seconds > 0 ? Math.min(seconds, 4 * 60 * 60) : 0
}
