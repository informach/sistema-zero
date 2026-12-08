import type {
  PublicationResolution,
  PublicationResolver,
} from '../../domain/ports/publication-resolver.port'

/**
 * Enquanto a fonte confiável da publicação e da revisão ativa não está ligada (laboratório online,
 * lote 6.4), nenhuma sala abre: a resposta é fechada e explica que a prova de autoria não pôde ser
 * resolvida. Nunca aceita o vínculo que o cliente mandou.
 */
export class UnavailablePublicationResolver implements PublicationResolver {
  async resolve(): Promise<PublicationResolution> {
    return { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
  }
}
