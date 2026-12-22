import {
  PlayPeopleRequestSchema,
  type PlayPeopleResponse,
} from '@sistemazero/core/multiplayer/invitation'
import type { SubjectStandingRequest } from '@sistemazero/core/multiplayer/subject-standing'

/** O apelido público tem até 40 caracteres (`ParentProfileDetailsChangesSchema`). */
const NICKNAME_MAX = 40

/**
 * Multiplayer 5.3b: o que o serviço de salas sabe de uma pessoa de OUTRA família.
 * - `public-nicknames`: só o apelido público (do Auth), nunca o nome real, a escola ou o lugar;
 * - `guardianship`: a conta é responsável vigente da criança agora? A mesma condição do
 *   `subject-standing` da criança (conta ativa, perfil ativo e pronto, custódia e guarda dessa
 *   conta sobre o perfil). Não é permissão dos pais nem licença. Na 5.4, o convidado gratuito
 *   também: a conta que o criou é a responsável dele enquanto ele não for apagado.
 * Fora do ar, as dependências lançam: o Multiplayer trata como indisponível (nunca libera).
 */
export class MultiplayerPlayPeopleService {
  constructor(
    private readonly deps: {
      publicNicknames(ids: string[]): Promise<ReadonlyMap<string, string | null>>
      standing(input: SubjectStandingRequest): Promise<boolean>
    },
  ) {}

  async answer(raw: unknown): Promise<PlayPeopleResponse> {
    const request = PlayPeopleRequestSchema.parse(raw)
    if (request.op === 'public-nicknames') {
      const ids = [...new Set(request.profileIds.map((id) => id.toLowerCase()))]
      const names = await this.deps.publicNicknames(ids)
      return {
        op: 'public-nicknames',
        nicknames: ids.map((profileId) => ({
          profileId,
          publicNickname: cleanNickname(names.get(profileId)),
        })),
      }
    }
    const accountId = request.accountId.toLowerCase()
    const profileId = request.profileId.toLowerCase()
    // A própria conta adulta não é criança de ninguém (o perfil-padrão legado tem o id da conta).
    // 5.4: sem ser criança desta conta, pode ser um convidado gratuito que ela criou.
    const guardian =
      accountId !== profileId &&
      ((await this.deps.standing({ accountId, profileId, audience: 'kids' })) ||
        (await this.deps.standing({ accountId, profileId, audience: 'guest' })))
    return { op: 'guardianship', accountId, profileId, guardian }
  }
}

function cleanNickname(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const clean = value
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICKNAME_MAX)
    .trim()
  return clean || null
}
