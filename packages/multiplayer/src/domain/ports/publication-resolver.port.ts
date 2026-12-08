import type {
  MultiplayerErrorCode,
  MultiplayerManifest,
  PublicationBinding,
} from '@sistemazero/core/multiplayer'
import type { MultiplayerActor } from '../actor'

export interface ResolvedPublication {
  /** Vínculo comprovado pela fonte confiável; a revisão é a ATIVA, nunca a que o cliente pediu. */
  readonly binding: PublicationBinding
  readonly ownershipReceiptHash: string
  readonly manifest: MultiplayerManifest
}

export type PublicationResolution =
  | { readonly ok: true; readonly publication: ResolvedPublication }
  | { readonly ok: false; readonly reason: MultiplayerErrorCode }

/**
 * Fonte confiável da publicação e da revisão ativa. O cliente só escolhe o id; autoria, revisão,
 * público, espaço, regras e kernel vêm daqui.
 */
export interface PublicationResolver {
  resolve(input: {
    readonly actor: MultiplayerActor
    readonly publicationId: string
    readonly now: Date
  }): Promise<PublicationResolution>
}
