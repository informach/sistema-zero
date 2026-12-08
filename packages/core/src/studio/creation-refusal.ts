/**
 * A recusa de criar um projeto novo no Estúdio (C7b-a): o servidor disse que a criança não tem o
 * direito (sem curso de JavaScript, faixa sem o Estúdio), o que é diferente de uma falha de rede
 * ou do servidor. O host lança a recusa ao autorizar a criação; o Estúdio a reconhece para dizer
 * a frase certa (a nova criação da Cena Viva fala as duas para quem ainda não lê).
 *
 * Função pura, sem dependências: o host e o Estúdio podem carregar cópias diferentes do módulo,
 * então o reconhecimento também vale pelo código.
 */
export const STUDIO_CREATION_REFUSED = 'STUDIO_CREATION_REFUSED'

export class StudioCreationRefusedError extends Error {
  readonly code = STUDIO_CREATION_REFUSED

  constructor(message: string) {
    super(message)
    this.name = 'StudioCreationRefusedError'
  }
}

export function isStudioCreationRefusal(error: unknown): boolean {
  return (
    error instanceof StudioCreationRefusedError ||
    (!!error &&
      typeof error === 'object' &&
      (error as { code?: unknown }).code === STUDIO_CREATION_REFUSED)
  )
}
