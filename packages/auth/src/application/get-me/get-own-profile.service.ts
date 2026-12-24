import type { ConsentRepository } from '../../domain/ports/consent-repository.port'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import type { StudyAccessRepository } from '../../domain/ports/study-access-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'
import { type ProfileView, toProfileView } from '../mappers/profile-view'

/**
 * `GET /auth/me` numa sessão de PERFIL: devolve só o PRÓPRIO perfil (nome, avatar,
 * telefone, nascimento e a flag pública). ⚠️ Nunca a ficha da conta: no perfil-padrão o
 * `sub` é o id da CONTA, e o `/me` antigo entregava e-mail, telefone e nome do responsável
 * a quem estivesse na sessão da criança. Perfil de outra conta ou arquivado → `null` (401).
 */
export class GetOwnProfileService {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly study: Pick<StudyAccessRepository, 'validateSession'>,
    private readonly consents: Pick<ConsentRepository, 'current'>,
  ) {}

  async execute(
    claims: AccessTokenClaims,
  ): Promise<(ProfileView & { voiceMessagesEnabled?: boolean }) | null> {
    if (!claims.pfl) return null
    const profile = await this.profiles.findById(claims.sub)
    if (!profile?.isSelectable) return null
    if (claims.kids) {
      if (
        claims.act ||
        claims.kids.kind !== 'student' ||
        !(await this.study.validateSession(
          claims.kids,
          claims.pfl.accountId,
          claims.sub,
          new Date(),
        ))
      )
        return null

      // Um perfil convertido pode conservar o campo antigo. Só o perfil ainda
      // legado usa essa escolha. O aceite de recados não libera ditado nas ferramentas.
      const view = toProfileView(profile, false)
      const legacyVoice =
        view.voiceInputEnabled &&
        (await this.profiles
          .canUseLegacySession({
            profileId: claims.sub,
            accountUserId: claims.pfl.accountId,
          })
          .catch(() => false))
      return {
        ...view,
        voiceInputEnabled: legacyVoice,
        voiceMessagesEnabled: legacyVoice || (await this.voiceMessagesAllowed(claims.sub)),
      }
    } else if (
      !(await this.profiles.canUseLegacySession({
        profileId: claims.sub,
        accountUserId: claims.pfl.accountId,
      }))
    )
      return null
    return toProfileView(profile, false)
  }

  private async voiceMessagesAllowed(profileId: string) {
    try {
      const consent = await this.consents.current({
        profileId,
        purpose: 'voice_messages',
        context: { kind: 'platform' },
      })
      return (
        consent.state === 'allowed' &&
        consent.selection.profileId === profileId &&
        consent.selection.purpose === 'voice_messages' &&
        consent.selection.context.kind === 'platform' &&
        Date.parse(consent.validUntil) > Date.now()
      )
    } catch {
      // A indisponibilidade da autorização só desliga o microfone.
      return false
    }
  }
}
