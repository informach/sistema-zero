export type ParentReportFailure =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'pending'
  | 'unavailable'

/** Missing route, corrupt response and dependency outage are never an empty report. */
export function parentReportFailure(result: {
  status: number
  body: unknown
}): ParentReportFailure {
  if (result.status === 401) return 'unauthorized'
  if (result.status === 403) return 'forbidden'
  const body = result.body
  const code =
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'object' &&
    body.error !== null &&
    'code' in body.error
      ? body.error.code
      : null
  if (result.status === 404 && (code === 'CONTENT_NOT_FOUND' || code === 'COURSE_NOT_FOUND'))
    return 'not_found'
  if (result.status === 409 && code === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED') return 'pending'
  return 'unavailable'
}
