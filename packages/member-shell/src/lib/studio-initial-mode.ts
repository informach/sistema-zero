/**
 * O modo em que o Estúdio da aula abre. O Inventor que respondeu "Já escrevi código" (proposta
 * visual de 11/12/2026, prancha P2) abre na Ponte, quando a parte deixa: nunca numa parte só de
 * blocos (a Cena Viva), nunca no Pro e só se a Ponte estiver entre os modos da parte (sem lista,
 * todos valem). Fora disso, `undefined`: o projeto abre no modo salvo.
 */
export function modoInicialDaAula(input: {
  ponteAberta: boolean
  soBlocos: boolean
  pro: boolean
  allowedModes: readonly string[] | undefined
}): 'bridge' | undefined {
  if (!input.ponteAberta || input.soBlocos || input.pro) return undefined
  return (input.allowedModes?.includes('bridge') ?? true) ? 'bridge' : undefined
}
