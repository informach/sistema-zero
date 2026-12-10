import type { ActivityNumericConfig, ActivityNumericSolution } from './question-schemas'

type NumericReading = {
  readonly form: 'integer' | 'decimal' | 'fraction'
  readonly value: number
}

const safe = (value: number) => Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER

/**
 * Matemática adaptada do Missão Saber (e26917c), sem executar expressões.
 * "1.125" admite 1125 (milhar) e 1,125 (decimal); o formato pedido e a
 * solução privada decidem a leitura. Inteiros fora da precisão segura são recusados.
 */
function parseNumeric(raw: string): readonly NumericReading[] {
  const text = raw.replace(/−/g, '-').replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1')
  if (/^[+-]?\d+$/.test(text)) {
    const value = Number(text)
    return Number.isSafeInteger(value) ? [{ form: 'integer', value }] : []
  }
  const grouped = /^([+-]?[1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d+))?$/.exec(text)
  if (grouped?.[1]) {
    const integerPart = grouped[1].replaceAll('.', '')
    if (grouped[2] !== undefined) {
      const value = Number(`${integerPart}.${grouped[2]}`)
      return safe(value) ? [{ form: 'decimal', value }] : []
    }
    const readings: NumericReading[] = []
    const integer = Number(integerPart)
    if (Number.isSafeInteger(integer)) readings.push({ form: 'integer', value: integer })
    if (grouped[1].split('.').length === 2) {
      const decimal = Number(grouped[1])
      if (safe(decimal)) readings.push({ form: 'decimal', value: decimal })
    }
    return readings
  }
  if (/^[+-]?(?:\d+[.,]\d+|[.,]\d+)$/.test(text)) {
    const value = Number(text.replace(',', '.'))
    return safe(value) ? [{ form: 'decimal', value }] : []
  }
  const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(text)
  if (!fraction) return []
  const numerator = Number(fraction[1])
  const denominator = Number(fraction[2])
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || !denominator)
    return []
  const value = numerator / denominator
  return safe(value) ? [{ form: 'fraction', value }] : []
}

export type ActivityNumericReading =
  | { readonly valid: false; readonly message: string }
  | { readonly valid: true; readonly readings: readonly NumericReading[] }

/** A unidade já aparece no campo. Seu sufixo é opcional, mas outra unidade é recusada. */
export function readActivityNumericAnswer(
  config: ActivityNumericConfig,
  solution: ActivityNumericSolution,
  answer: string,
): ActivityNumericReading {
  let valueText = answer.trim().toLowerCase()
  if (config.unit) {
    const aliases = [config.unit.symbol, ...(solution.unitAliases ?? [])].sort(
      (left, right) => right.length - left.length,
    )
    const matched = aliases.find((candidate) => {
      const normalized = candidate.trim().toLowerCase()
      return (
        valueText.endsWith(` ${normalized}`) ||
        (normalized.length === 1 && valueText.endsWith(normalized))
      )
    })
    if (matched) valueText = valueText.slice(0, -matched.trim().length).trim()
    else if (config.unit.symbol.toLowerCase() === 'r$' && valueText.startsWith('r$'))
      valueText = valueText.slice(2).trim()
  }
  const readings = parseNumeric(valueText)
  if (readings.length === 0)
    return {
      valid: false,
      message: 'Digite um inteiro, decimal ou fração simples, sem expressões.',
    }
  const accepted = readings.filter((reading) => config.acceptedForms.includes(reading.form))
  if (accepted.length === 0)
    return { valid: false, message: 'Use um dos formatos pedidos nesta atividade.' }
  return { valid: true, readings: accepted }
}
