import type {
  PublicationRoomRequest,
  RoomOriginRequest,
  SavedProjectRoomRequest,
  SchoolLessonDraftRoomRequest,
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
 * fonte até a MP-27; o projeto salvo e o rascunho da aula da escola só existem com o armazenamento
 * configurado.
 */
export class RoomOriginRouter implements RoomOriginResolver {
  constructor(
    private readonly sources: {
      savedProject?: OriginSource<SavedProjectRoomRequest>
      publication?: OriginSource<PublicationRoomRequest>
      schoolLessonDraft?: OriginSource<SchoolLessonDraftRoomRequest>
    },
  ) {}

  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: RoomOriginRequest
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution> {
    const { origin } = input
    const closed: RoomOriginResolution = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
    if (origin.kind === 'saved-project') {
      const source = this.sources.savedProject
      return source ? source.resolve({ ...input, origin }) : closed
    }
    if (origin.kind === 'school-lesson-draft') {
      const source = this.sources.schoolLessonDraft
      return source ? source.resolve({ ...input, origin }) : closed
    }
    const source = this.sources.publication
    return source ? source.resolve({ ...input, origin }) : closed
  }
}
