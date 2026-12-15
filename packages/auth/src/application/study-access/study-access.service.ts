import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError, TooManyRequestsError, UnauthorizedError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { guardianSessionFromClaims } from '../../domain/guardian-session/guardian-session-carrier'
import type { GuardianAuthorizationRepository } from '../../domain/ports/guardian-authorization-repository.port'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import type {
  StudyAccessRepository,
  StudyGrant,
} from '../../domain/ports/study-access-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import {
  DeviceOtherFamilyError,
  ParentReauthenticationRequiredError,
  StudyAccessRequiredError,
  StudyAuthorityUnavailableError,
} from '../../domain/study-access/errors'
import {
  CONTINUOUS_STUDY_DAYS,
  createStudyCode,
  isRecentParentAuth,
  normalizeStudyCode,
  STUDY_CODE_TTL_MS,
  studyAccessExpiresAt,
} from '../../domain/study-access/policy'
import type { AuthTokenService } from '../tokens/auth-token.service'

export {
  DeviceOtherFamilyError,
  ParentReauthenticationRequiredError,
  StudyAccessRequiredError,
} from '../../domain/study-access/errors'

export class StudyAccessService {
  constructor(
    private readonly repository: StudyAccessRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserRepository,
    private readonly tokens: AuthTokenService,
    private readonly guardianAuthority: GuardianAuthorizationRepository,
  ) {}

  async list(claims: AccessTokenClaims, profileId: string, deviceToken?: string) {
    const scope = await this.requireProfile(claims, profileId, false)
    const device = deviceToken
      ? await this.repository.getDevice(deviceHash(deviceToken), new Date())
      : null
    const [grants, pinRequired] = await Promise.all([
      this.repository.listProfileGrants(scope.profile.id),
      this.repository.hasPin(scope.profile.id),
    ])
    assertCurrent(scope.validUntil)
    return {
      pinRequired,
      grants: grants.map((grant) => ({
        ...grantView(grant),
        isCurrentDevice: grant.deviceId === device?.id,
      })),
    }
  }

  async setPin(claims: AccessTokenClaims, profileId: string, pin: string | null) {
    if (pin !== null && !/^(?:[0-9]{4}|[0-9]{6})$/.test(pin))
      throw new ValidationError('Use 4 ou 6 números.')
    const scope = await this.requireProfile(claims, profileId)
    await this.repository.setPinAsParent(scope.authority, pin)
    return { ok: true }
  }

  async create(
    claims: AccessTokenClaims,
    input: {
      profileId: string
      label: string
      durationDays: number
      deviceToken?: string
      mode: 'code' | 'current'
    },
  ) {
    const scope = await this.requireProfile(claims, input.profileId)
    const accountUserId = scope.accountUserId
    const label = input.label.trim()
    if (label.length < 2 || label.length > 60)
      throw new ValidationError('Dê um nome de 2 a 60 letras para o aparelho.')
    const now = new Date()
    const expiresAt = studyAccessExpiresAt(input.durationDays, now)
    if (input.mode === 'current') {
      const grant = await this.repository.createAsParent(scope.authority, {
        kind: 'current',
        accountUserId,
        profileId: scope.profile.id,
        deviceHash: deviceHash(input.deviceToken ?? ''),
        label,
        continuous: input.durationDays === CONTINUOUS_STUDY_DAYS,
        expiresAt,
        now,
      })
      if (!grant) throw new StudyAccessRequiredError()
      return { grant: grantView(grant) }
    }
    // Limita emissão por conta também em múltiplas réplicas.
    if (!(await this.repository.takeAttempt(sha256Hex(`issue:${accountUserId}`), now)))
      throw new TooManyRequestsError(600)
    const code = createStudyCode()
    const codeExpiresAt = new Date(now.getTime() + STUDY_CODE_TTL_MS)
    await this.repository.createAsParent(scope.authority, {
      kind: 'code',
      code: {
        id: randomUUID(),
        codeHash: sha256Hex(code),
        accountUserId,
        profileId: scope.profile.id,
        label,
        durationDays: input.durationDays,
        expiresAt: codeExpiresAt,
      },
    })
    return {
      code: `${code.slice(0, 5)}-${code.slice(5)}`,
      codeExpiresAt: codeExpiresAt.toISOString(),
      durationDays: input.durationDays,
    }
  }

  async redeem(input: {
    code: string
    deviceToken: string
    expectedProfileId?: string
    ip: string
  }) {
    const now = new Date()
    const hash = deviceHash(input.deviceToken)
    // IP confiável vem da borda HTTP, nunca do corpo enviado pelo navegador.
    // ⚠️ Só a FALHA conta: o resgate certo e a repetição da mesma tentativa (resposta que se
    // perdeu) nunca podem esgotar o limite de uma escola inteira atrás do mesmo IP.
    const attemptsKey = sha256Hex(`redeem:${input.ip}`)
    if (await this.repository.attemptsExhausted(attemptsKey, now))
      throw new TooManyRequestsError(600)
    try {
      const normalized = normalizeStudyCode(input.code)
      if (!normalized) throw new StudyAccessRequiredError()
      const grant = await this.repository.redeemCode({
        codeHash: sha256Hex(normalized),
        deviceHash: hash,
        expectedProfileId: input.expectedProfileId,
        now,
      })
      if (!grant) throw new StudyAccessRequiredError()
      return { profileId: grant.profileId }
    } catch (error) {
      if (error instanceof StudyAccessRequiredError || error instanceof DeviceOtherFamilyError)
        await this.repository.takeAttempt(attemptsKey, now)
      throw error
    }
  }

  async recognize(deviceToken: string) {
    return {
      profiles: await this.repository.recognizedProfiles(deviceHash(deviceToken), new Date()),
    }
  }

  async enter(input: {
    deviceToken: string
    profileId: string
    pin?: string
    userAgent?: string | null
    ip?: string | null
  }) {
    const now = new Date()
    const sessionId = randomUUID()
    const grant = await this.repository.activate(
      deviceHash(input.deviceToken),
      input.profileId,
      sessionId,
      now,
      input.pin,
    )
    if (!grant) throw new StudyAccessRequiredError()
    const [account, profile] = await Promise.all([
      this.users.findById(grant.accountUserId),
      this.profiles.findById(grant.profileId),
    ])
    // activate resolved this exact current delegation in the owning repository.
    if (!account?.isActive() || !profile?.isSelectable) throw new StudyAccessRequiredError()
    const tokens = await this.tokens.issueForUser(account, {
      kids: { kind: 'student', sessionId, deviceId: grant.deviceId, grantId: grant.id },
      familyExpiresAt: grant.expiresAt,
      profile: {
        profileId: profile.id,
        claim: {
          accountId: account.id,
          name: profile.displayName,
          nickname: profile.publicNickname ?? undefined,
          pub: profile.publicProfileEnabled,
        },
      },
      userAgent: input.userAgent,
      ip: input.ip,
    })
    return { tokens, profile: { id: profile.id, name: profile.displayName } }
  }

  async suspend(deviceToken: string) {
    await this.repository.suspend(deviceHash(deviceToken), new Date())
  }

  /**
   * Esquece o navegador INTEIRO (todos os perfis da família nele). ⚠️ Só o responsável
   * autenticado há pouco: com o cookie do aparelho uma criança apagava o acesso dos irmãos.
   */
  async forgetDevice(claims: AccessTokenClaims, deviceToken: string) {
    const parent = requireParent(claims)
    await this.repository.forgetAsParent(
      { userId: parent.userId, sessionId: parent.sessionId },
      deviceHash(deviceToken),
    )
  }

  async disconnect(deviceToken: string, profileId: string) {
    await this.repository.revokeOnDevice(deviceHash(deviceToken), profileId, new Date())
  }

  async update(
    claims: AccessTokenClaims,
    grantId: string,
    input: { action: 'renew' | 'revoke' | 'rename'; durationDays?: number; label?: string },
  ) {
    requireParent(claims)
    const now = new Date()
    const target = await this.repository.findGrant(grantId)
    if (!target) throw new StudyAccessRequiredError()
    const scope = await this.requireProfile(claims, target.profileId)
    let changed = false
    if (input.action === 'renew')
      changed = await this.repository.updateAsParent(scope.authority, grantId, {
        action: 'renew',
        continuous: input.durationDays === CONTINUOUS_STUDY_DAYS,
        expiresAt: studyAccessExpiresAt(input.durationDays ?? -1, now),
      })
    if (input.action === 'revoke')
      changed = await this.repository.updateAsParent(scope.authority, grantId, { action: 'revoke' })
    if (input.action === 'rename') {
      const label = input.label?.trim() ?? ''
      if (label.length < 2 || label.length > 60)
        throw new ValidationError('Dê um nome de 2 a 60 letras para o aparelho.')
      changed = await this.repository.updateAsParent(scope.authority, grantId, {
        action: 'rename',
        label,
      })
    }
    if (!changed) throw new StudyAccessRequiredError()
    return { ok: true }
  }

  private async requireProfile(claims: AccessTokenClaims, profileId: string, recent = true) {
    const parent = requireParent(claims, recent)
    const request = GuardianAuthorizationRequestSchema.parse({
      actor: { userId: parent.userId, sessionId: parent.sessionId },
      profileId,
      permission: 'organize_activities',
    })
    const now = new Date()
    const answer = GuardianAuthorizationDecisionSchema.parse(
      await this.guardianAuthority.authorize(request, now),
    )
    if (
      answer.actor.userId !== request.actor.userId ||
      answer.actor.sessionId !== request.actor.sessionId ||
      answer.profileId !== request.profileId ||
      answer.permission !== request.permission ||
      Date.parse(answer.validUntil) > now.getTime() + 2000
    )
      throw new StudyAuthorityUnavailableError()
    assertCurrent(answer.validUntil)
    if (!answer.allowed) throw new StudyAccessRequiredError()
    const profile = await this.profiles.findById(request.profileId)
    if (!profile?.isSelectable) throw new StudyAccessRequiredError()
    assertCurrent(answer.validUntil)
    return {
      accountUserId: request.actor.userId,
      profile,
      validUntil: answer.validUntil,
      authority: answer,
    }
  }
}

function assertCurrent(validUntil: string) {
  if (Date.parse(validUntil) <= Date.now()) throw new StudyAuthorityUnavailableError()
}

/**
 * O responsável do token: a sessão adulta do Kids ou a sessão regular própria (o portador
 * único de `guardianSessionFromClaims`). Perfil, suporte, aluno e desktop nunca passam. A
 * hora do token é só o primeiro filtro: o repositório relê a sessão e a recência no banco.
 */
function requireParent(claims: AccessTokenClaims, recent = true) {
  const session = guardianSessionFromClaims(claims)
  if (!session) throw new ForbiddenError('Entre como responsável.')
  if (recent && !isRecentParentAuth(session.authenticatedAt))
    throw new ParentReauthenticationRequiredError()
  return { userId: claims.sub, sessionId: session.sessionId }
}

function deviceHash(token: string): string {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new UnauthorizedError('Aparelho não reconhecido.')
  return sha256Hex(token)
}

function grantView(grant: StudyGrant) {
  return {
    id: grant.id,
    profileId: grant.profileId,
    label: grant.label,
    continuous: grant.continuous ?? false,
    expiresAt: grant.expiresAt.toISOString(),
    revokedAt: grant.revokedAt?.toISOString() ?? null,
    lastUsedAt: grant.lastUsedAt?.toISOString() ?? null,
    // A área dos pais compara o prazo escolhido com o que falta: "Somente hoje" não pede renovação.
    createdAt: grant.createdAt.toISOString(),
  }
}
