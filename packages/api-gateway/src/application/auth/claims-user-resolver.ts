import { parseInstitutionLinkClaims } from '@sistemazero/core/institutions'
import {
  parseDesktopSessionClaim,
  parseGuestSessionClaim,
  parseKidsSessionClaim,
  parseRegularSessionAuthTime,
  parseRegularSessionId,
  resolveSessionApp,
} from '@sistemazero/core/security'
import type { AuthenticatedUser, UserResolver } from './authenticated-user'

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Resolver de usuário **baseado em claims** (stateless): lê a identidade direto
 * do token JWT já verificado. Retorna `null` para principals HMAC (sistema-a-
 * sistema, sem usuário) ou quando faltam claims obrigatórias. Mantém o gateway
 * sem estado e sem consultar o serviço de identidade no caminho quente.
 */
export function createClaimsUserResolver(): UserResolver {
  return {
    async resolve(principal) {
      // HMAC = chamada sistema-a-sistema; não há um usuário por trás.
      if (principal.kind === 'hmac') return null

      const claims = principal.claims ?? {}
      const id = principal.subject
      // 5.4: o convidado gratuito do Multiplayer. Sem e-mail nem nome: o `sub` é o convidado, a
      // conta é a do responsável que o criou e o nome de exibição é o apelido montado. Nunca vira
      // sessão regular, Kids, perfil ou desktop (a claim junto de outra recusa o usuário).
      if (claims.guest !== undefined) {
        const guest = parseGuestSessionClaim(claims.guest)
        if (
          !guest ||
          principal.kind !== 'jwt' ||
          !id ||
          claims.kids !== undefined ||
          claims.pfl !== undefined ||
          claims.act !== undefined ||
          claims.desktop !== undefined ||
          claims.sid !== undefined
        )
          return null
        const exp = claims.exp
        const sessionExpiresAt =
          typeof exp === 'number' && Number.isSafeInteger(exp) && exp > 0 && exp <= 253402300799
            ? new Date(exp * 1000).toISOString()
            : undefined
        return {
          ...(sessionExpiresAt ? { sessionExpiresAt } : {}),
          id,
          email: '',
          firstName: '',
          lastName: '',
          role: 'customer',
          status: 'active',
          accountId: guest.accountId,
          profileName: guest.nickname,
          guestSessionId: guest.sessionId,
        }
      }
      const email = str(claims.email)
      const firstName = str(claims.firstName)
      const lastName = str(claims.lastName)
      const role = str(claims.role)
      const status = str(claims.status)
      // ⚠️ O token do ALUNO do Kids não traz e-mail nem nome do responsável (o JWT fica no
      // navegador da criança): a identidade dele é o perfil (`sub` + `pfl`). Sem contexto de
      // aluno, faltar qualquer campo continua não resolvendo o usuário.
      const kids = parseKidsSessionClaim(claims.kids)
      const desktop = parseDesktopSessionClaim(claims.desktop)
      const regularSessionId =
        claims.kids === undefined &&
        claims.desktop === undefined &&
        claims.act === undefined &&
        claims.pfl === undefined
          ? parseRegularSessionId(claims.sid)
          : null
      // Hora da autenticação da sessão REGULAR (claim `auth_time`): só existe junto do SID
      // regular. Perfil, suporte, Kids e desktop nunca a recebem, mesmo que o token a traga.
      const regularSessionAuthTime = regularSessionId
        ? parseRegularSessionAuthTime(claims.auth_time)
        : null
      const student = kids?.kind === 'student'
      // Corte da área dos pais do Kids (proposta Família, fase 2): a claim `kids` ilegível, inclusive
      // a `kids.parent` antiga (que o Core não lê mais), nunca vira sessão de outro produto. O
      // responsável entra pela sessão regular, a do app Família.
      if (claims.kids !== undefined && !kids) return null
      // E5: a sessão do crachá da escola é do aluno sem conta: sem e-mail, nome, `pfl` nem `act`.
      const school = kids?.kind === 'school'
      // Suporte na área da criança: o token é da criança (sem e-mail nem nome do adulto), sempre
      // com `pfl` e com o ator do suporte em modo leitura (conferidos abaixo).
      const support = kids?.kind === 'support'
      if (!id || !role || !status) return null
      if (!student && !school && !support && (!email || !firstName || !lastName)) return null
      if (school && (claims.pfl !== undefined || claims.act !== undefined)) return null

      // Sessão de perfil: `pfl.accountId` = conta do responsável (vira x-auth-account-id);
      // `pfl.name` = nome da criança (vira x-auth-profile-name — nome de exibição confiável).
      const pfl = claims.pfl
      const pflObj = pfl && typeof pfl === 'object' ? (pfl as Record<string, unknown>) : undefined
      const accountId = pflObj ? str(pflObj.accountId) : undefined
      const profileName = pflObj ? (str(pflObj.nickname) ?? 'Criador(a)') : undefined
      // Perfil PÚBLICO (opt-in dos pais — claim `pfl.pub`): vira x-auth-profile-public.
      // Definido (true/false) só em sessão de perfil; o hub o usa p/ decidir o link do autor.
      const profilePublic = pflObj ? pflObj.pub === true : undefined
      if (student && !accountId) return null

      // Sessão de impersonação: `act.sub` = admin navegando como o usuário (vira
      // x-auth-impersonator-id — o upstream preserva o vínculo ao derivar sessões).
      const act = claims.act
      const impersonatorId =
        act && typeof act === 'object' ? str((act as Record<string, unknown>).sub) : undefined
      const impersonationMode =
        impersonatorId && (act as Record<string, unknown>).mode === 'write' ? 'write' : 'readonly'
      if (support && (!accountId || !impersonatorId || impersonationMode !== 'readonly'))
        return null

      // Vínculos com instituições (claim `inst`): só o que está no formato, no máximo 10. O
      // aluno também leva (o mural da escola, no lote 17, usa o vínculo da criança).
      const institutions = parseInstitutionLinkClaims(claims.inst)

      // Jornada única (J4b): o app atestado pelo Auth. O contexto verificado manda sobre a claim
      // (Kids e perfil são do Kids); token antigo sem a claim vale como Família.
      const app = resolveSessionApp({
        claim: claims.app,
        kids: Boolean(kids),
        profile: Boolean(pflObj),
        desktop: Boolean(desktop),
      })

      // Only verified JWT claims supply this transport bound. No clock-derived extension.
      const exp = claims.exp,
        sessionExpiresAt =
          principal.kind === 'jwt' &&
          typeof exp === 'number' &&
          Number.isSafeInteger(exp) &&
          exp > 0 &&
          exp <= 253402300799
            ? new Date(exp * 1000).toISOString()
            : undefined
      const user: AuthenticatedUser = {
        ...(sessionExpiresAt ? { sessionExpiresAt } : {}),
        ...(regularSessionId ? { regularSessionId } : {}),
        ...(regularSessionAuthTime ? { regularSessionAuthTime } : {}),
        ...(desktop ? { desktopDeviceId: desktop.deviceId } : {}),
        id,
        email: email ?? '',
        firstName: firstName ?? '',
        lastName: lastName ?? '',
        role,
        status,
        ...(kids ? { kidsContext: kids.kind } : {}),
        ...(kids ? { kidsSessionId: kids.sessionId } : {}),
        ...(kids?.kind === 'school' ? { kidsInstitutionId: kids.institutionId } : {}),
        ...(str(claims.phone) ? { phone: str(claims.phone) } : {}),
        ...(str(claims.signupSource) ? { signupSource: str(claims.signupSource) } : {}),
        ...(accountId ? { accountId } : {}),
        ...(profileName ? { profileName } : {}),
        ...(profilePublic !== undefined ? { profilePublic } : {}),
        ...(impersonatorId ? { impersonatorId } : {}),
        ...(impersonatorId ? { impersonationMode } : {}),
        ...(institutions.length > 0 ? { institutions } : {}),
        ...(app ? { app } : {}),
      }
      return user
    },
  }
}
