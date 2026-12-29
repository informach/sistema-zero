/** Expected temporary failure to verify a session; distinct from an absent or invalid session. */
export class SessionUnavailableError extends Error {
  constructor() {
    super('Não foi possível conferir a sessão agora. Tente novamente.')
  }
}
