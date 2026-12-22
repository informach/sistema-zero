import { parseInstitutionLinkClaims } from '@sistemazero/core/institutions'
import {
  parseDesktopSessionClaim,
  parseKidsSessionClaim,
  parseRegularSessionAuthTime,
  parseRegularSessionId,
  parseSessionApp,
  resolveSessionApp,
} from '@sistemazero/core/security'
import { type JWTPayload, jwtVerify, SignJWT } from 'jose'
import type {
  AccessTokenClaims,
  ActClaim,
  IssueAccessTokenOptions,
  ProfileClaim,
  SchoolAccessTokenInput,
  TokenIssuer,
} from '../../domain/ports/token-issuer.port'
import type { UserAggregate } from '../../domain/user/user.aggregate'
import { isPrivilegedUserRole } from '../../domain/user/user.role'
import type { SigningMaterial } from './keys'

export interface JoseTokenIssuerOptions {
  validateDesktopSession?: (claims: AccessTokenClaims) => Promise<boolean>
  validateKidsSession?: (claims: AccessTokenClaims) => Promise<boolean>
  signing: SigningMaterial
  issuer: string
  audience: string
  accessTtlSeconds: number
}

/**
 * Emissor de access tokens com `jose`. Embute a identidade nas claims (o gateway
 * resolve o usuário direto do token verificado) e PINA o algoritmo na verificação
 * (anti alg-confusion). HS256 ou RS256 conforme o material de assinatura.
 */
export function createJoseTokenIssuer(opts: JoseTokenIssuerOptions): TokenIssuer {
  const { signing, issuer, audience, accessTtlSeconds } = opts

  return {
    async issueAccessToken(user: UserAggregate, opts?: IssueAccessTokenOptions) {
      const nowSeconds = Math.floor(Date.now() / 1000)
      // O suporte na área da criança leva o token da criança: sem e-mail, nome nem telefone do
      // responsável (a régua do aluno).
      const student = opts?.kids?.kind === 'student' || opts?.kids?.kind === 'support'
      const claims: Record<string, unknown> = {
        // A equipe conserva o papel também como aluno (cria e testa os jogos pelos perfis
        // antes das crianças clientes); o Gateway segue barrando admin/financeiro/área dos
        // pais para QUALQUER aluno, pelo contexto `kids`, não pelo papel.
        role: student && !isPrivilegedUserRole(user.role) ? 'customer' : user.role,
        status: user.status,
        typ: 'access',
      }
      if (opts?.regularSessionId !== undefined) {
        const sid = parseRegularSessionId(opts.regularSessionId)
        if (!sid || opts.kids || opts.desktop || opts.act || opts.profile)
          throw new Error('Sessão regular incompatível com o contexto')
        claims.sid = sid
      }
      // `auth_time` só acompanha o `sid` regular: perfil, suporte, Kids e desktop nunca o levam.
      if (opts?.regularAuthTime !== undefined) {
        const authTime = parseRegularSessionAuthTime(opts.regularAuthTime)
        if (!authTime || claims.sid === undefined)
          throw new Error('Hora de autenticação incompatível com o contexto')
        claims.auth_time = authTime
      }
      // ⚠️ O token do ALUNO não carrega e-mail, telefone nem nome do RESPONSÁVEL: o JWT fica
      // no navegador da criança. Quem precisa do nome dela usa `pfl.name`.
      if (!student) {
        claims.email = user.email
        claims.firstName = user.firstName
        claims.lastName = user.lastName
        if (user.phone) claims.phone = user.phone
        if (user.signupSource) claims.signupSource = user.signupSource
      }
      if (opts?.kids) {
        // E5: a sessão do crachá da escola não tem conta e sai só pelo emissor próprio.
        if (opts.kids.kind === 'school') throw new Error('A sessão da escola tem emissor próprio')
        // Suporte na área da criança: sempre com o perfil e com o ator do suporte em modo leitura.
        if (opts.kids.kind === 'support') {
          if (!opts.profile || !opts.act || opts.act.mode === 'write')
            throw new Error('Suporte na área da criança exige o perfil e o ator em leitura')
        } else if (opts.act || (opts.kids.kind === 'student') !== Boolean(opts.profile))
          throw new Error('Contexto Kids incompatível com o perfil')
        claims.kids = opts.kids
      }
      if (opts?.desktop) {
        if (opts.kids || opts.act || opts.profile || !parseDesktopSessionClaim(opts.desktop))
          throw new Error('Contexto desktop incompatível')
        claims.desktop = opts.desktop
      }
      // Impersonação (RFC 8693): `sub` = alvo; `act.sub` = admin navegando como ele.
      if (opts?.act) {
        claims.act = {
          ...opts.act,
          mode: opts.act.mode === 'write' ? 'write' : 'readonly',
        }
      }
      // Sessão de perfil: `sub` = profileId; `pfl.accountId` = conta (x-auth-account-id).
      // A identidade/role/status seguem do `user` (a CONTA) — o perfil só herda.
      if (opts?.profile) {
        const pfl: ProfileClaim = { accountId: opts.profile.accountId }
        pfl.name = opts.profile.nickname?.trim() || 'Criador(a)'
        if (opts.profile.nickname?.trim()) pfl.nickname = opts.profile.nickname.trim()
        // Sempre booleano numa sessão de perfil → o gateway injeta o header definido.
        pfl.pub = opts.profile.pub === true
        claims.pfl = pfl
      }
      // Vínculos com instituições (claim `inst`): só quando há algum, já no formato e no teto
      // de 10 do core. Vale também para o aluno (o lote 17 usa o vínculo da criança).
      const inst = parseInstitutionLinkClaims(opts?.institutions ?? [])
      if (inst.length > 0) claims.inst = inst
      // Jornada única (J4b): o app tem de bater com o contexto (Kids e perfil são `kids`; só a
      // sessão regular é do Família ou do Escola; o desktop não tem app).
      if (opts?.app !== undefined) {
        const expected = resolveSessionApp({
          claim: opts.app,
          kids: Boolean(opts.kids),
          profile: Boolean(opts.profile),
          desktop: Boolean(opts.desktop),
        })
        if (expected !== opts.app) throw new Error('App da sessão incompatível com o contexto')
        claims.app = opts.app
      }
      const subject = opts?.profile?.profileId ?? user.id

      const header: { alg: string; kid?: string } = { alg: signing.alg }
      if (signing.kid) header.kid = signing.kid

      const token = await new SignJWT(claims)
        .setProtectedHeader(header)
        .setSubject(subject)
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt(nowSeconds)
        .setExpirationTime(nowSeconds + accessTtlSeconds)
        .sign(signing.signKey)

      return { token, expiresInSeconds: accessTtlSeconds }
    },

    async issueSchoolAccessToken(input: SchoolAccessTokenInput) {
      const kids = parseKidsSessionClaim(input.kids)
      if (kids?.kind !== 'school' || !UUID.test(input.profileId))
        throw new Error('Sessão da escola inválida')
      if (!Number.isSafeInteger(input.expiresInSeconds) || input.expiresInSeconds <= 0)
        throw new Error('Prazo da sessão da escola inválido')
      const ttl = Math.min(input.expiresInSeconds, accessTtlSeconds)
      const nowSeconds = Math.floor(Date.now() / 1000)
      const header: { alg: string; kid?: string } = { alg: signing.alg }
      if (signing.kid) header.kid = signing.kid
      // O mínimo: o perfil no `sub`, a sessão da escola e o papel de cliente. Sem e-mail, nome,
      // telefone, `pfl`, `inst` ou `app` (o JWT fica no tablet da escola).
      const token = await new SignJWT({ role: 'customer', status: 'active', typ: 'access', kids })
        .setProtectedHeader(header)
        .setSubject(input.profileId.toLowerCase())
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt(nowSeconds)
        .setExpirationTime(nowSeconds + ttl)
        .sign(signing.signKey)
      return { token, expiresInSeconds: ttl }
    },

    async verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
      let claims: AccessTokenClaims | null
      try {
        const { payload } = await jwtVerify(token, signing.verifyKey, {
          algorithms: [signing.alg],
          issuer,
          audience,
        })
        claims = toClaims(payload)
      } catch {
        return null
      }
      // Falha da infraestrutura não significa revogação. A borda HTTP deve
      // devolver erro retentável, mantendo fechada a autorização desta chamada.
      if (claims?.kids && !(await opts.validateKidsSession?.(claims))) return null
      if (claims?.desktop && !(await opts.validateDesktopSession?.(claims))) return null
      return claims
    },

    jwks() {
      return signing.jwks
    },
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function toClaims(payload: JWTPayload): AccessTokenClaims | null {
  // Pina o TIPO do token: só `typ: 'access'` vale como access token. Hoje é o
  // único JWT emitido, mas qualquer tipo futuro (ex.: verificação de e-mail)
  // assinado pela mesma chave NÃO pode ser replayado como access token.
  if (payload.typ !== 'access') return null
  // 5.4: o token do convidado gratuito tem leitor próprio (`guest-token-issuer.ts`) e nunca vale
  // aqui (nas outras rotas do Auth ele não é ninguém).
  if (payload.guest !== undefined) return null
  const sub = asString(payload.sub)
  const email = asString(payload.email)
  const firstName = asString(payload.firstName)
  const lastName = asString(payload.lastName)
  const role = asString(payload.role)
  const status = asString(payload.status)
  const kids = parseKidsSessionClaim(payload.kids)
  const desktop = parseDesktopSessionClaim(payload.desktop)
  const sid = parseRegularSessionId(payload.sid)
  if (
    payload.sid !== undefined &&
    (!sid ||
      payload.kids !== undefined ||
      payload.desktop !== undefined ||
      payload.act !== undefined ||
      payload.pfl !== undefined)
  )
    return null
  // `auth_time` só vale na sessão regular (junto do `sid`, já isolado acima) e em forma estrita.
  const authTime = parseRegularSessionAuthTime(payload.auth_time)
  if (payload.auth_time !== undefined && (!sid || !authTime)) return null
  if (payload.desktop !== undefined && (!desktop || payload.kids || payload.act || payload.pfl))
    return null
  if (payload.kids !== undefined && !kids) return null
  const pfl = toProfileClaim(payload.pfl)
  // Entrada fora do formato sai; a claim nunca derruba o token (o Auth não autoriza por ela).
  const inst = parseInstitutionLinkClaims(payload.inst)
  // Fora do formato some (o gateway deduz o app pelo contexto); nunca derruba o token.
  const app = parseSessionApp(payload.app)
  // Suporte na área da criança: sempre perfil + ator do suporte em leitura (o inverso do aluno).
  if (kids?.kind === 'support') {
    const act =
      payload.act && typeof payload.act === 'object'
        ? (payload.act as Record<string, unknown>)
        : null
    if (!pfl || !act || act.mode === 'write') return null
  } else if (kids && ((kids.kind === 'student') !== Boolean(pfl) || payload.act)) return null
  // E5: a sessão do crachá da escola não tem conta: nunca `pfl`, `act` nem `inst`, e o `sub` é o
  // perfil (um uuid).
  if (
    kids?.kind === 'school' &&
    (payload.pfl !== undefined ||
      payload.inst !== undefined ||
      !UUID.test(typeof payload.sub === 'string' ? payload.sub : ''))
  )
    return null
  // O aluno (da família ou da escola) não traz a identidade do responsável (ver `issueAccessToken`):
  // os campos ficam vazios aqui e ninguém no Auth os lê numa sessão de aluno.
  const student = kids?.kind === 'student' || kids?.kind === 'school' || kids?.kind === 'support'
  if (!sub || !role || !status || (!student && (!email || !firstName || !lastName))) return null

  return {
    sub,
    ...(sid ? { sid } : {}),
    ...(sid && authTime ? { authTime } : {}),
    email: email ?? '',
    firstName: firstName ?? '',
    lastName: lastName ?? '',
    role,
    status,
    phone: student ? undefined : asString(payload.phone),
    signupSource: student ? undefined : asString(payload.signupSource),
    act: toActClaim(payload.act),
    pfl,
    ...(inst.length > 0 ? { inst } : {}),
    ...(kids ? { kids } : {}),
    ...(desktop ? { desktop } : {}),
    ...(app ? { app } : {}),
  }
}

function toActClaim(value: unknown): ActClaim | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as Record<string, unknown>
  const sub = asString(candidate.sub)
  if (!sub) return undefined
  return {
    sub,
    email: asString(candidate.email),
    name: asString(candidate.name),
    mode: candidate.mode === 'write' ? 'write' : 'readonly',
  }
}

function toProfileClaim(value: unknown): ProfileClaim | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as Record<string, unknown>
  const accountId = asString(candidate.accountId)
  if (!accountId) return undefined
  const nickname = asString(candidate.nickname)
  return {
    accountId,
    name: nickname ?? 'Criador(a)',
    ...(nickname ? { nickname } : {}),
    pub: candidate.pub === true,
  }
}
