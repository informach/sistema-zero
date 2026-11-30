import type { OfferAggregate } from '../../domain/offer/offer.aggregate'
import type { ResolvedEntitlement } from '../../domain/services/resolve-entitlements'
import { toEntitlementView } from './entitlement-view'

/** One definition for resolved delivery and the immutable private purchase quote. */
export function materializeOfferFulfillment(
  offer: OfferAggregate,
  resolved: ResolvedEntitlement[],
) {
  const maxProfiles = offer.content?.maxProfiles,
    extraProfiles = offer.content?.extraProfiles,
    studioHosting = offer.content?.studioHosting
  let applied = false,
    extraApplied = false,
    hostingApplied = false
  const items = resolved.map(toEntitlementView).map((item) => {
    if (!item.fulfillment) return item
    const { maxProfiles: _legacy, extraProfiles: _legacyExtra, ...fulfillment } = item.fulfillment
    if (item.isPrimary && (maxProfiles || extraProfiles || studioHosting)) {
      if (maxProfiles) applied = true
      if (extraProfiles) extraApplied = true
      if (studioHosting) hostingApplied = true
      return {
        ...item,
        fulfillment: {
          ...fulfillment,
          ...(maxProfiles ? { maxProfiles } : {}),
          ...(extraProfiles ? { extraProfiles } : {}),
          ...(studioHosting ? { studioHosting } : {}),
        },
      }
    }
    return { ...item, fulfillment }
  })
  return { items, applied, extraApplied, hostingApplied }
}
