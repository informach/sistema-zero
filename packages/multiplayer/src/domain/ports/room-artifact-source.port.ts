import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'

/**
 * Fonte confiável das regras compiladas da origem de uma sala. A sala pede pelas regras do hash
 * gravado na reserva; quem chama confere o hash canônico antes de usar. O cliente nunca manda
 * regras: no projeto salvo, são as que o serviço compilou da cópia que ele mesmo leu.
 */
export interface RoomArtifactSource {
  rules(input: {
    readonly origin: RoomOrigin
    readonly rulesHash: string
  }): Promise<{ readonly ok: true; readonly rules: unknown } | { readonly ok: false }>
}
