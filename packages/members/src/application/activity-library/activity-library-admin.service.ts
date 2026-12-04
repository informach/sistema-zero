import {
  ActivityLibraryCommercialQuerySchema,
  ActivityLibraryCommercialSearchSchema,
  ChangeActivityLibraryStateCommandSchema,
  CreateActivityLibraryCommandSchema,
  type PublishedActivityLibraryAnswer,
  PublishedActivityLibraryQuerySchema,
  UpdateActivityLibraryCommandSchema,
} from '@sistemazero/core/activity-library'
import {
  type EditorialClearance,
  type EditorialPublicationGate,
  NO_EDITORIAL_GATE,
} from '../../domain/ports/editorial-repository.port'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'

type Libraries = Pick<
  DrizzleActivityLibraryRepository,
  | 'listLibraries'
  | 'getLibrary'
  | 'createLibrary'
  | 'updateLibrary'
  | 'changeLibraryState'
  | 'publishedLibraryId'
>

/**
 * Bibliotecas livres da autoria (qualquer assunto, slug imutável). O ator vem da sessão da
 * equipe que a rota já conferiu; o corpo nunca escolhe quem escreve.
 */
export class ActivityLibraryAdminService {
  constructor(
    private readonly repository: Libraries,
    /** Trava da Publicação: biblioteca com item na esteira só publica qualificada. */
    private readonly editorial: EditorialPublicationGate = NO_EDITORIAL_GATE,
  ) {}

  list() {
    return this.repository.listLibraries()
  }
  get(libraryId: string) {
    return this.repository.getLibrary(libraryId)
  }
  create(actorId: string, body: unknown) {
    return this.repository.createLibrary(actorId, CreateActivityLibraryCommandSchema.parse(body))
  }
  update(actorId: string, body: unknown) {
    return this.repository.updateLibrary(actorId, UpdateActivityLibraryCommandSchema.parse(body))
  }
  /** A trava da Publicação roda dentro da operação nova (a repetição devolve o guardado). */
  async changeState(actorId: string, body: unknown) {
    const command = ChangeActivityLibraryStateCommandSchema.parse(body)
    const cleared: { value?: EditorialClearance } = {}
    const changed = await this.repository.changeLibraryState(actorId, command, async () => {
      cleared.value = await this.editorial.assertReady('library', command.libraryId, {
        goingLive: true,
      })
    })
    if (cleared.value) await this.editorial.markPublished(cleared.value)
    return changed
  }
}

/** Consulta da venda (S2S): só biblioteca publicada com atividade vigente devolve id. */
export class ActivityLibraryDirectoryService {
  constructor(
    private readonly repository: Pick<
      DrizzleActivityLibraryRepository,
      'publishedLibraryId' | 'commercialDirectory' | 'commercialSearch'
    >,
  ) {}

  async published(body: unknown): Promise<PublishedActivityLibraryAnswer> {
    const { slug } = PublishedActivityLibraryQuerySchema.parse(body)
    return { slug, libraryId: await this.repository.publishedLibraryId(slug) }
  }
  commercial(body: unknown) {
    return this.repository.commercialDirectory(ActivityLibraryCommercialQuerySchema.parse(body))
  }
  search(body: unknown) {
    return this.repository.commercialSearch(ActivityLibraryCommercialSearchSchema.parse(body))
  }
}
