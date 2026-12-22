import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Pergunta S2S do Members ao Auth (Etapa 5.5): o autor de uma sala multiplayer aberta continua em
 * condição de hospedá-la? Sem sessão: a sala não depende de o autor seguir logado (sair da conta ou
 * outra criança entrar no mesmo tablet não fecham a sala dos outros). Confere só o que tira o
 * direito de vez:
 * - adulto: a conta ativa, sem exclusão em preparo ou em andamento;
 * - criança: a conta do responsável ativa, o perfil ativo e pronto, a custódia da família e a
 *   guarda vigente do responsável sobre o perfil;
 * - convidado gratuito (5.4, `guest`, `profileId` = o convidado): o convidado existe, não foi
 *   apagado, é desta conta e a conta está ativa.
 * Não é licença, permissão dos pais nem prova de sessão.
 */
export const SubjectStandingRequestSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult', 'guest']),
})
export type SubjectStandingRequest = z.infer<typeof SubjectStandingRequestSchema>

export const SubjectStandingSchema = z.strictObject({
  request: SubjectStandingRequestSchema,
  /** `inactive`: suspensa, excluída, perfil arquivado ou guarda retirada (o motivo não sai daqui). */
  state: z.enum(['active', 'inactive']),
  checkedAt: z.iso.datetime({ offset: true }),
})
export type SubjectStanding = z.infer<typeof SubjectStandingSchema>

/** Rota privada do Auth (sem rota no gateway), com o token interno do Auth. */
export const SUBJECT_STANDING_PATH = '/auth/internal/multiplayer/subject-standing'
