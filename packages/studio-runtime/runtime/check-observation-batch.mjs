/** Host-only observation dispatch; no expected answer is passed to the learner realm. */
export async function readObservationBatch(targets, readOne, readValues) {
  const values = (target) => ['value', 'moduleValue', 'game'].includes(target.kind)
  const readIndividual = async (target) => [await readOne(target)]
  const readBatch = async (batch) => {
    const observed = await readValues(batch)
    if (!Array.isArray(observed) || observed.length !== batch.length)
      throw new Error('Observação em lote incompleta.')
    return observed
  }
  const reads = []
  for (let index = 0; index < targets.length; ) {
    if (!values(targets[index])) {
      reads.push(readIndividual(targets[index++]))
      continue
    }
    // Keep the existing per-call bound of readTargetInPage; no larger payload enters CDP.
    const batch = []
    while (index < targets.length && batch.length < 6 && values(targets[index]))
      batch.push(targets[index++])
    reads.push(readBatch(batch))
  }
  // Preserve concurrent independent DOM reads and bound value payloads separately.
  // Promise.all retains input order and handles every rejection, including in-flight reads.
  return (await Promise.all(reads)).flat()
}
