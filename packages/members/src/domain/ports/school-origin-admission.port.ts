import type { LearningCreationContext } from '../creations/learning-creation-context'

/**
 * C3b (Sistema Zero Escola): o perfil que a família assumiu da escola já foi admitido no Members
 * (o C3 grava o registro canônico com a conta criadora nula, a âncora da geração e o recibo do
 * domínio das criações). Só lê: nunca admite, nunca cria âncora ou recibo, nunca materializa o
 * perfil. Recusa com `SchoolOriginProfileNotAdmittedError` quando falta qualquer peça.
 */
export interface SchoolOriginAdmissionReader {
  assertAdmitted(context: LearningCreationContext): Promise<void>
}
