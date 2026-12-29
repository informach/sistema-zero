export type OperationalFailure =
  | 'timeout'
  | 'authentication'
  | 'permission'
  | 'not_found'
  | 'unclassified'
export function classifyOperationalFailure(
  stdout: unknown,
  stderr: unknown,
  timedOut?: boolean,
): OperationalFailure
