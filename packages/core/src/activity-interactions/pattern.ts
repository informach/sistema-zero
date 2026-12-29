/** Subconjunto de sequenceTerm do Missão Saber; só regras explícitas, sem executar texto. */
export type ActivityPatternRule =
  | Readonly<{ mode: 'cycle'; symbolIds: readonly string[] }>
  | Readonly<{ mode: 'squares'; fixedPieces: number }>
  | Readonly<{
      mode: 'machine'
      multiplier: number
      addition: number
      multiplyFirst: boolean
    }>

export function activityPatternTerm(rule: ActivityPatternRule, input: number): string | number {
  if (!Number.isInteger(input) || input < -20 || input > 30)
    throw new Error('A posição ou entrada está fora dos limites da atividade.')
  switch (rule.mode) {
    case 'cycle': {
      if (input < 1 || rule.symbolIds.length < 2 || rule.symbolIds.length > 6)
        throw new Error('O bloco do padrão ou a posição é inválido.')
      const symbol = rule.symbolIds[(input - 1) % rule.symbolIds.length]
      if (!symbol) throw new Error('O padrão precisa de uma figura em cada posição do bloco.')
      return symbol
    }
    case 'squares':
      if (
        input < 1 ||
        !Number.isInteger(rule.fixedPieces) ||
        rule.fixedPieces < 0 ||
        rule.fixedPieces > 20
      )
        throw new Error('A regra de figuras que crescem é inválida.')
      return input ** 2 + rule.fixedPieces
    case 'machine':
      if (
        !Number.isInteger(rule.multiplier) ||
        rule.multiplier < 1 ||
        rule.multiplier > 10 ||
        !Number.isInteger(rule.addition) ||
        Math.abs(rule.addition) > 20
      )
        throw new Error('A regra da máquina está fora dos limites da atividade.')
      return rule.multiplyFirst
        ? input * rule.multiplier + rule.addition
        : (input + rule.addition) * rule.multiplier
  }
}
