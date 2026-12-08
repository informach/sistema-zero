import type { PublicationBinding } from '@sistemazero/core/multiplayer'

/**
 * Fonte confiável das regras compiladas de uma revisão publicada. A sala pede pelas regras do
 * hash gravado na reserva; quem chama confere o hash canônico antes de usar. O cliente nunca
 * manda regras. Até a 6.4 a fonte de produção recusa tudo; os testes cadastram as suas.
 */
export interface RoomArtifactSource {
  rules(input: {
    readonly binding: PublicationBinding
    readonly rulesHash: string
  }): Promise<{ readonly ok: true; readonly rules: unknown } | { readonly ok: false }>
}
