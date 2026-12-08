import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { PublicationBindingSchema } from './publication-binding'

/**
 * De onde vem o jogo de uma sala online: dois tipos explícitos, nunca um disfarçado do outro
 * (decisão de 08/12/2026).
 *
 * - `saved-project`: a cópia selada do projeto salvo na conta do autor ("Guardado na sua conta"),
 *   numa revisão exata e com o SHA-256 do manifesto selado. É o laboratório online da equipe.
 * - `publication`: o vínculo da publicação, inteiro e sem mudança (`PublicationBinding`), para a
 *   revisão retida da MP-27.
 *
 * Contrato estrutural: a forma não prova autoria nem concede hospedagem. Quem confere a cópia, o
 * dono e o direito é o serviço de salas.
 */
const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
/** O id do projeto como o armazenamento da conta guarda (`item_id`): o mesmo do documento. */
const projectId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)

export const SavedProjectRoomOriginSchema = z.strictObject({
  kind: z.literal('saved-project'),
  projectId,
  revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  sourceHash: sha256,
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
})

export const PublicationRoomOriginSchema = z.strictObject({
  kind: z.literal('publication'),
  binding: PublicationBindingSchema,
})

export const RoomOriginSchema = z.discriminatedUnion('kind', [
  SavedProjectRoomOriginSchema,
  PublicationRoomOriginSchema,
])

export type SavedProjectRoomOrigin = z.infer<typeof SavedProjectRoomOriginSchema>
export type PublicationRoomOrigin = z.infer<typeof PublicationRoomOriginSchema>
export type RoomOrigin = z.infer<typeof RoomOriginSchema>

/** O autor da origem: quem ocupa o slot de autor, nos dois tipos. */
export function roomOriginAuthor(origin: RoomOrigin): {
  accountId: string
  profileId: string
  audience: 'kids' | 'adult'
} {
  const source = origin.kind === 'publication' ? origin.binding : origin
  return { accountId: source.accountId, profileId: source.profileId, audience: source.audience }
}
