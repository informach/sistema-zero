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
  ) {}

  async execute(claims: AccessTokenClaims): Promise<ProfileView | null> {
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
    } else if (
      !(await this.profiles.canUseLegacySession({
        profileId: claims.sub,
        accountUserId: claims.pfl.accountId,
      }))
    )
      return null
    return toProfileView(profile, false)
  }
}
