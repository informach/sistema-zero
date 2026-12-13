export function readObservationBatch<T extends { kind: string }, R>(
  targets: readonly T[],
  readOne: (target: T) => Promise<R>,
  readValues: (targets: readonly T[]) => Promise<readonly R[]>,
): Promise<R[]>
