/** Host-only observation dispatch; no expected answer is passed to the learner realm. */
export async function readObservationBatch(targets, readOne, readValues) {
  const values = (target) => ['value', 'moduleValue', 'game'].includes(target.kind)
  const result = []
  for (let index = 0; index < targets.length; ) {
    if (!values(targets[index])) {
      result.push(await readOne(targets[index++]))
      continue
    }
    // Keep the existing per-call bound of readTargetInPage; no larger payload enters CDP.
    const batch = []
    while (index < targets.length && batch.length < 6 && values(targets[index]))
      batch.push(targets[index++])
    const observed = await readValues(batch)
    if (!Array.isArray(observed) || observed.length !== batch.length)
      throw new Error('Observação em lote incompleta.')
    result.push(...observed)
  }
  return result
}
