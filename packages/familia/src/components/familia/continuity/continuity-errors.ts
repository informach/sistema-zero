/** Frases do fluxo; nenhum erro técnico ou contato privado é apresentado como identidade. */
export function continuityFailure(cause: unknown): { message: string; reauthenticate: boolean } {
  const error = cause as { code?: unknown; message?: unknown } | null
  switch (error?.code) {
    case 'PARENT_REAUTH_REQUIRED':
      return { message: 'Confirme seu acesso para continuar.', reauthenticate: true }
    case 'SESSION_CHANGED':
      return {
        message: 'A conta mudou em outra aba. Abra esta página de novo para continuar.',
        reauthenticate: false,
      }
    case 'UNAUTHORIZED':
    case 'UNAUTHENTICATED':
      return { message: 'Sua sessão terminou. Entre de novo na sua conta.', reauthenticate: false }
    case 'INVALID_OTP':
      return { message: 'O código não confere ou já venceu. Peça um novo.', reauthenticate: false }
    case 'TOO_MANY_REQUESTS':
      return {
        message: 'Muitas tentativas seguidas. Espere um pouco antes de tentar de novo.',
        reauthenticate: false,
      }
    case 'VALIDATION_ERROR':
      if (typeof error.message === 'string' && error.message.trim())
        return { message: error.message.slice(0, 300), reauthenticate: false }
  }
  return {
    message: 'Não foi possível concluir agora. Confira a conexão e tente de novo.',
    reauthenticate: false,
  }
}
