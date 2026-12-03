const reviewCodes = new Set([
  'ADULT_REMOVAL_DESTINATION_REVIEW_REQUIRED',
  'ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED',
  'ADULT_REMOVAL_CASE_REVIEW_REQUIRED',
  'ADULT_REMOVAL_CASE_CONFLICT',
  'ADULT_REMOVAL_CASE_NOT_FOUND',
])
export const adultRemovalNeedsReview = (code: string) => reviewCodes.has(code)
export function adultRemovalFailureCode(error: unknown) {
  return error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    typeof error.code === 'string' &&
    /^[A-Z][A-Z0-9_]{0,95}$/.test(error.code)
    ? error.code
    : 'UNKNOWN'
}
