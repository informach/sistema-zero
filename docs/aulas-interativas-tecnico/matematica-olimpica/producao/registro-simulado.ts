import { AGE_BAND_DEFINITIONS, type AgeBand } from '../../../../packages/core/src/age-bands'

// A edição adaptada pode usar o molde de outra faixa. A ficha é da faixa de destino.
export function registroDoSimulado(record: Record<string, unknown>, band: AgeBand) {
  if (record.ageBand !== band) throw new Error('Molde de outra faixa')
  const { minAge, maxAge } = AGE_BAND_DEFINITIONS[band]
  return { ...record, suggestedAges: maxAge == null ? null : { from: minAge, to: maxAge } }
}
