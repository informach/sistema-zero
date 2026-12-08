import type {
  PublicationRoomRequest,
  SavedProjectRoomRequest,
} from '@sistemazero/multiplayer-client/room-protocol'
import type { MultiplayerActor } from '../../domain/actor'
import type {
  RoomOriginResolution,
  RoomOriginResolver,
} from '../../domain/ports/room-origin-resolver.port'

interface OriginSource<Request> {
  resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: Request
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution>
}

/**
 * Cada tipo de origem vai à sua fonte. Sem a fonte configurada, a resposta é fechada
 * (`OWNERSHIP_UNRESOLVED`): nenhuma sala abre com o que o cliente mandou. A publicação fica sem
 * fonte até a MP-27; o projeto salvo só existe com o armazenamento configurado.
 */
export class RoomOriginRouter implements RoomOriginResolver {
  constructor(
    private readonly sources: {
      savedProject?: OriginSource<SavedProjectRoomRequest>
      publication?: OriginSource<PublicationRoomRequest>
    },
  ) {}

  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: SavedProjectRoomRequest | PublicationRoomRequest
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution> {
    const { origin } = input
    if (origin.kind === 'saved-project') {
      const source = this.sources.savedProject
      return source
        ? source.resolve({ ...input, origin })
        : { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
    }
    const source = this.sources.publication
    return source
      ? source.resolve({ ...input, origin })
      : { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
  }
}
