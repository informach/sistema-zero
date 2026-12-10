/**
 * "Confirme a sua identidade" (`POST /api/session/step-up`): as recusas da PROVA, a senha ou o
 * código errado. O Auth responde 401 a elas, mas a sessão segue viva: o BFF devolve 401 com um
 * destes códigos, e o painel mostra o recado em vez de mandar ao login. Qualquer outro 401 da
 * confirmação é a sessão que caiu: o BFF devolve `UNAUTHENTICATED`, e o cliente vai ao login.
 * Puro (sem `server-only`): o BFF e o cliente leem a mesma lista.
 */
export const STEP_UP_PROOF_REFUSAL_CODES = ['INVALID_CREDENTIALS', 'INVALID_OTP'] as const
export type StepUpProofRefusalCode = (typeof STEP_UP_PROOF_REFUSAL_CODES)[number]

export function isStepUpProofRefusal(code: unknown): code is StepUpProofRefusalCode {
  return (
    typeof code === 'string' && (STEP_UP_PROOF_REFUSAL_CODES as readonly string[]).includes(code)
  )
}

export const STEP_UP_PROOF_REFUSAL_MESSAGES: Readonly<Record<StepUpProofRefusalCode, string>> = {
  INVALID_CREDENTIALS: 'A senha não confere. Confira e tente de novo.',
  INVALID_OTP: 'O código não confere ou já venceu. Confira ou peça um código novo.',
}
