import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  GuardianPensaIdeaDownloadSchema,
  pensaIdeaFileName,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { z } from 'zod'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { GuardianCreationNotFoundError } from '../../domain/guardians/guardian-creations.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { GuardianPensaIdeasReader } from '../../domain/ports/guardian-creations.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

const nameOf = (name: string) => name.trim().slice(0, 200) || 'Sem nome'

/**
 * A baixa de uma ideia do Pensa pelo responsável (galeria do Pensa da Faísca, 19/12/2026). O
 * Pensa não guarda arquivo: a resposta traz o documento do quadro e o nome do `.pensa.json` (o
 * arquivo que o "Abrir cópia" do Pensa lê), e o Família monta o arquivo. `read_progress` atual
 * no Auth, como a baixa das criações; perfil cercado ou excluído e ideia que não existe = 404.
 * A ideia tirada (ainda nos 30 dias) também baixa: ela continua guardada.
 */
export class GuardianPensaIdeasService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      ideas: Pick<GuardianPensaIdeasReader, 'document'>
      clock: () => Date
    },
  ) {}

  async download(actor: ParentProfileActor, profileId: string, ideaId: string) {
    const id = z.uuid().safeParse(ideaId)
    if (!id.success) throw new GuardianCreationNotFoundError()
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const perfil = current.authorization.profileId
    const idea = await this.deps.ideas.document(perfil, id.data.toLowerCase())
    if (!idea) throw new GuardianCreationNotFoundError()
    const result = GuardianPensaIdeaDownloadSchema.safeParse({
      profileId: perfil,
      id: idea.id,
      name: nameOf(idea.title),
      updatedAt: idea.updatedAt.toISOString(),
      fileName: pensaIdeaFileName(idea.title),
      document: idea.document,
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }
}
