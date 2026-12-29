import {
  type ProfileAffiliationsRequest,
  type ProfileAffiliationsSnapshot,
  ProfileAffiliationsSnapshotSchema,
} from '@sistemazero/core/support-routing'
import { helpErrors } from './support-route'

export function captureProfileAffiliations(
  input: ProfileAffiliationsSnapshot,
  request: ProfileAffiliationsRequest,
  clock: () => Date,
) {
  const snapshot = ProfileAffiliationsSnapshotSchema.parse(input),
    started = clock().getTime(),
    deadline = Date.parse(snapshot.validUntil)
  if (
    snapshot.request.purpose !== request.purpose ||
    snapshot.request.profileId !== request.profileId ||
    !Number.isFinite(started) ||
    Date.parse(snapshot.checkedAt) > started ||
    started >= deadline
  )
    throw helpErrors.unavailable()
  let last = started,
    closed = false
  const assertCurrent = () => {
    const now = clock().getTime()
    if (closed || !Number.isFinite(now) || now < last || now >= deadline) {
      closed = true
      throw helpErrors.unavailable()
    }
    last = now
  }
  return { snapshot, deadline, assertCurrent }
}
