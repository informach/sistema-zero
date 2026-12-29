import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError, TooManyRequestsError } from '@sistemazero/core/http'
import {
  formatSchoolBadgeCode,
  formatSchoolBadgeQr,
  formatSchoolDeviceCode,
  formatSchoolTicketCode,
  isSchoolBirthDate,
  normalizeSchoolBadgeCode,
  normalizeSchoolDeviceCode,
  normalizeSchoolTicketCode,
  parseSchoolBadgeQr,
  SCHOOL_ACCESS_BATCH_MAX,
  SCHOOL_BADGE_CODE_LENGTH,
  SCHOOL_DEVICE_CODE_LENGTH,
  SCHOOL_DEVICE_LABEL_MAX,
  SCHOOL_DEVICE_LABEL_MIN,
  SCHOOL_DEVICE_LOCATION_MAX,
  SCHOOL_DEVICE_STATUS_LABELS,
  SCHOOL_PROFILE_RESOLVE_MAX,
  SCHOOL_TICKET_CODE_LENGTH,
  type SchoolBadgeIssued,
  type SchoolDeviceView,
  type SchoolLearnerProfileReceipt,
  type SchoolProfileLink,
  type SchoolTicketIssued,
  type SchoolTicketRedemptionMode,
  schoolBadgeNickname,
  schoolDeviceStatus,
} from '@sistemazero/core/institutions'
import {
  type SchoolPlaySession,
  SchoolPlaySessionRequestSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import type { SchoolSessionClaim } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { guardianSessionFromClaims } from '../../domain/guardian-session/guardian-session-carrier'
import type { GuardianAuthorizationRepository } from '../../domain/ports/guardian-authorization-repository.port'
import type {
  SchoolAccessRepository,
  SchoolBadgeSecret,
  SchoolDeviceRecord,
} from '../../domain/ports/school-access-repository.port'
import type { SchoolProvisionalWorkReader } from '../../domain/ports/school-provisional-work.port'
import type { AccessTokenClaims, TokenIssuer } from '../../domain/ports/token-issuer.port'
import {
  SchoolAccessUnavailableError,
  SchoolBadgeInvalidError,
  SchoolDeviceCodeInvalidError,
  SchoolDeviceRequiredError,
  SchoolLinkConflictError,
  SchoolLinkProfileUnavailableError,
  SchoolProvisionalHasWorkError,
  SchoolSessionInvalidError,
  SchoolTicketInvalidError,
  SchoolTicketLockedError,
  SchoolTicketUsedError,
} from '../../domain/school-access/errors'
import {
  createSchoolBadgeQrToken,
  createSchoolCode,
  createSchoolDeviceToken,
  isSchoolDeviceToken,
  normalizeSchoolLearnerName,
  SCHOOL_DEVICE_CODE_TTL_MS,
  SCHOOL_DEVICE_TTL_MS,
  SCHOOL_SESSION_IDLE_MS,
  SCHOOL_SESSION_MAX_MS,
  SCHOOL_TICKET_TTL_MS,
  schoolAttemptKey,
  schoolBadgeValidUntil,
  schoolLearnerRequestHash,
  schoolSecretHash,
} from '../../domain/school-access/policy'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Até 3 tentativas quando um código novo bate com um que já existe (o banco recusa o repetido). */
const CODE_RETRIES = 3

export interface SchoolAccessServiceDeps {
  repository: SchoolAccessRepository
  tokens: Pick<TokenIssuer, 'issueSchoolAccessToken'>
  /** A sessão do responsável relida no banco (`GuardianService.resolveParentSession`). */
  guardians: {
    resolveParentSession(
      userId: string,
      sessionId: string,
    ): Promise<{ actor: { actorId: string; sessionId: string }; recentAuthentication: boolean }>
  }
  guardianAuthority: GuardianAuthorizationRepository
  /** Revisão final: o trabalho da escola do provisório (Members), perguntado no ligar. */
  provisionalWork: SchoolProvisionalWorkReader
  clock?: () => Date
}

/**
 * E5 (Sistema Zero Escola): o acesso do aluno da escola. Três portas:
 * - o serviço das escolas (rotas internas, HMAC do `institutions`): o perfil provisório pela
 *   matrícula, os bilhetes, os crachás, o código do tablet, a lista e o desligar dos tablets;
 * - o tablet da escola (sem conta): preparar, reconhecer, desligar, o "É você?" do crachá, entrar,
 *   renovar a sessão parada e sair;
 * - o responsável no Família: conferir o bilhete e resgatar (ligar o perfil que já tem ou assumir o
 *   provisório).
 * ⚠️ Nunca grava nem registra no log um código, um token, o nascimento ou um e-mail.
 */
/** Lote M: quem começa a junção pelo bilhete (o `ProfileMergeService` do Auth). */
export interface ProfileMergeStarter {
  startFromTicket(
    actor: { actorId: string; sessionId: string },
    input: { ticketId: string; targetProfileId: string },
  ): Promise<ProfileMergeView>
}

export class SchoolAccessService {
  private readonly clock: () => Date
  private merges: ProfileMergeStarter | null = null

  constructor(private readonly deps: SchoolAccessServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  private get repo() {
    return this.deps.repository
  }

  // ── O serviço das escolas ──────────────────────────────────────────────────────────────────

  async ensureLearnerProfile(input: {
    requestId: string
    institutionId: string
    registrationId: string
    fullName: string
    birthDate: string
  }): Promise<SchoolLearnerProfileReceipt> {
    if (input.requestId.toLowerCase() !== input.registrationId.toLowerCase())
      throw new ValidationError('O pedido do perfil usa o cadastro do aluno como chave.')
    const data = this.learnerData(input)
    const result = await this.repo.ensureLearnerProfile({
      institutionId: input.institutionId.toLowerCase(),
      registrationId: input.registrationId.toLowerCase(),
      ...data,
      now: this.clock(),
    })
    return {
      profileId: result.link.profileId,
      provisional: result.link.provisional,
      created: result.outcome === 'created',
    }
  }

  async resolve(
    input:
      | { institutionId: string; registrationIds: string[] }
      | { profileId: string; institutionId?: string },
  ): Promise<{ links: SchoolProfileLink[] }> {
    if ('registrationIds' in input) {
      const ids = [...new Set(input.registrationIds.map((id) => id.toLowerCase()))]
      if (ids.length === 0 || ids.length > SCHOOL_PROFILE_RESOLVE_MAX)
        throw new ValidationError(`Peça de 1 a ${SCHOOL_PROFILE_RESOLVE_MAX} alunos.`)
      return {
        links: await this.repo.resolveByRegistrations(input.institutionId.toLowerCase(), ids),
      }
    }
    return {
      links: await this.repo.resolveByProfile(
        input.profileId.toLowerCase(),
        input.institutionId?.toLowerCase(),
      ),
    }
  }

  async issueTickets(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    items: { registrationId: string; className: string; fullName: string; birthDate: string }[]
  }): Promise<{ tickets: SchoolTicketIssued[] }> {
    const items = uniqueItems(input.items).map((item) => ({
      ...item,
      ...this.learnerData(item),
    }))
    const institutionName = textOf(input.institutionName, 1, 160, 'Informe o nome da escola.')
    const now = this.clock()
    const expiresAt = new Date(now.getTime() + SCHOOL_TICKET_TTL_MS)
    return this.retryCodes(async () => {
      const codes = new Map(
        items.map((item) => [item.registrationId, createSchoolCode(SCHOOL_TICKET_CODE_LENGTH)]),
      )
      const outcomes = await this.repo.issueTickets({
        institutionId: input.institutionId.toLowerCase(),
        institutionName,
        issuedBy: input.issuedBy.toLowerCase(),
        items: items.map((item) => ({
          registrationId: item.registrationId,
          className: item.className,
          fullName: item.fullName,
          birthDate: item.birthDate,
          requestHash: item.requestHash,
          codeHash: schoolSecretHash('ticket', codes.get(item.registrationId) ?? ''),
        })),
        expiresAt,
        now,
      })
      return {
        tickets: outcomes.map((outcome): SchoolTicketIssued => {
          if (outcome.outcome !== 'issued') return outcome
          return {
            registrationId: outcome.registrationId,
            outcome: 'issued',
            code: formatSchoolTicketCode(codes.get(outcome.registrationId) ?? ''),
            expiresAt: outcome.expiresAt.toISOString(),
          }
        }),
      }
    })
  }

  async issueBadges(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    validThrough: string
    items: { registrationId: string; className: string; fullName: string }[]
  }): Promise<{ badges: SchoolBadgeIssued[] }> {
    const items = uniqueItems(input.items).map((item) => ({
      ...item,
      nickname: schoolBadgeNickname(normalizeSchoolLearnerName(item.fullName)),
    }))
    if (items.some((item) => item.nickname.length === 0))
      throw new ValidationError('Informe o nome de cada aluno.')
    const institutionName = textOf(input.institutionName, 1, 160, 'Informe o nome da escola.')
    const now = this.clock()
    if (!isSchoolBirthDate(input.validThrough) || input.validThrough < saoPauloDayKey(now))
      throw new ValidationError('O ano letivo do crachá já terminou.')
    const validUntil = schoolBadgeValidUntil(input.validThrough)
    return this.retryCodes(async () => {
      const secrets = new Map(
        items.map((item) => [
          item.registrationId,
          {
            badgeId: randomUUID(),
            code: createSchoolCode(SCHOOL_BADGE_CODE_LENGTH),
            qr: createSchoolBadgeQrToken(),
          },
        ]),
      )
      const secretOf = (registrationId: string) => {
        const secret = secrets.get(registrationId)
        if (!secret) throw new Error('Crachá sem segredo.')
        return secret
      }
      const outcomes = await this.repo.issueBadges({
        institutionId: input.institutionId.toLowerCase(),
        institutionName,
        issuedBy: input.issuedBy.toLowerCase(),
        validUntil,
        items: items.map((item) => {
          const secret = secretOf(item.registrationId)
          return {
            registrationId: item.registrationId,
            className: item.className,
            nickname: item.nickname,
            badgeId: secret.badgeId,
            codeHash: schoolSecretHash('badge', secret.code),
            qrHash: schoolSecretHash('qr', secret.qr),
          }
        }),
        now,
      })
      const nicknames = new Map(items.map((item) => [item.registrationId, item.nickname]))
      return {
        badges: outcomes.map((outcome): SchoolBadgeIssued => {
          if (outcome.outcome !== 'issued') return outcome
          const secret = secretOf(outcome.registrationId)
          return {
            registrationId: outcome.registrationId,
            outcome: 'issued',
            badgeId: outcome.badgeId,
            nickname: nicknames.get(outcome.registrationId) ?? '',
            code: formatSchoolBadgeCode(secret.code),
            qr: formatSchoolBadgeQr(secret.qr),
            validThrough: input.validThrough,
          }
        }),
      }
    })
  }

  async revokeLearner(input: { institutionId: string; registrationId: string }) {
    await this.repo.revokeLearner({
      institutionId: input.institutionId.toLowerCase(),
      registrationId: input.registrationId.toLowerCase(),
      now: this.clock(),
    })
    return { ok: true as const }
  }

  async createDeviceCode(input: {
    institutionId: string
    institutionName: string
    createdBy: string
    label: string
    location: string | null
  }): Promise<{ code: string; expiresAt: string }> {
    const label = textOf(
      input.label,
      SCHOOL_DEVICE_LABEL_MIN,
      SCHOOL_DEVICE_LABEL_MAX,
      `Dê um nome de ${SCHOOL_DEVICE_LABEL_MIN} a ${SCHOOL_DEVICE_LABEL_MAX} letras ao tablet.`,
    )
    const location =
      input.location === null || input.location.trim() === ''
        ? null
        : textOf(
            input.location,
            1,
            SCHOOL_DEVICE_LOCATION_MAX,
            `Diga onde fica o tablet em até ${SCHOOL_DEVICE_LOCATION_MAX} letras.`,
          )
    const institutionName = textOf(input.institutionName, 1, 160, 'Informe o nome da escola.')
    const now = this.clock()
    const expiresAt = new Date(now.getTime() + SCHOOL_DEVICE_CODE_TTL_MS)
    return this.retryCodes(async () => {
      const code = createSchoolCode(SCHOOL_DEVICE_CODE_LENGTH)
      await this.repo.createDeviceCode({
        id: randomUUID(),
        institutionId: input.institutionId.toLowerCase(),
        institutionName,
        codeHash: schoolSecretHash('device-code', code),
        label,
        location,
        createdBy: input.createdBy.toLowerCase(),
        expiresAt,
        now,
      })
      return { code: formatSchoolDeviceCode(code), expiresAt: expiresAt.toISOString() }
    })
  }

  async listDevices(institutionId: string): Promise<{ devices: SchoolDeviceView[] }> {
    const now = this.clock()
    const rows = await this.repo.listDevices(institutionId.toLowerCase())
    return { devices: rows.map((row) => deviceView(row, now)) }
  }

  async revokeDevice(input: { institutionId: string; deviceId: string; revokedBy: string }) {
    const revoked = await this.repo.revokeDevice({
      institutionId: input.institutionId.toLowerCase(),
      deviceId: input.deviceId.toLowerCase(),
      revokedBy: input.revokedBy.toLowerCase(),
      now: this.clock(),
    })
    return { revoked }
  }

  // ── O tablet da escola ─────────────────────────────────────────────────────────────────────

  async registerDevice(input: { code: string; ip: string }) {
    const now = this.clock()
    // IP confiável vem da borda HTTP. Só a falha conta (a sala inteira usa a mesma internet).
    return this.limited(schoolAttemptKey.deviceCode(input.ip), now, async () => {
      const code = normalizeSchoolDeviceCode(input.code)
      const deviceToken = createSchoolDeviceToken()
      const device = code
        ? await this.repo.registerDevice({
            codeHash: schoolSecretHash('device-code', code),
            deviceId: randomUUID(),
            tokenHash: schoolSecretHash('device', deviceToken),
            expiresAt: new Date(now.getTime() + SCHOOL_DEVICE_TTL_MS),
            now,
          })
        : null
      if (!device) throw new SchoolDeviceCodeInvalidError()
      return { deviceToken, device: tabletView(device) }
    })
  }

  async recognizeDevice(deviceToken: string) {
    const device = await this.liveDevice(deviceToken)
    return { device: tabletView(device) }
  }

  async disconnectDevice(deviceToken: string) {
    if (!isSchoolDeviceToken(deviceToken)) throw new SchoolDeviceRequiredError()
    await this.repo.disconnectDevice(schoolSecretHash('device', deviceToken), this.clock())
    return { ok: true as const }
  }

  /** O "É você?": o crachá deste tablet, sem abrir a sessão. */
  async previewBadge(input: { deviceToken: string; code?: string; qr?: string }) {
    const device = await this.liveDevice(input.deviceToken)
    const now = this.clock()
    return this.limited(schoolAttemptKey.badge(device.id), now, async () => {
      const secret = badgeSecret(input)
      const badge = secret
        ? await this.repo.findBadge({ institutionId: device.institutionId, secret, now })
        : null
      if (!badge) throw new SchoolBadgeInvalidError()
      return {
        badge: {
          nickname: badge.nickname,
          className: badge.className,
          institutionName: badge.institutionName,
        },
      }
    })
  }

  /** "Sou eu, entrar": abre a sessão do crachá neste tablet (a anterior do tablet acaba). */
  async enter(input: { deviceToken: string; code?: string; qr?: string }) {
    const device = await this.liveDevice(input.deviceToken)
    const now = this.clock()
    const opened = await this.limited(schoolAttemptKey.badge(device.id), now, async () => {
      const secret = badgeSecret(input)
      const session = secret
        ? await this.repo.openSession({
            deviceTokenHash: schoolSecretHash('device', input.deviceToken),
            secret,
            sessionId: randomUUID(),
            idleExpiresAt: new Date(now.getTime() + SCHOOL_SESSION_IDLE_MS),
            expiresAt: new Date(now.getTime() + SCHOOL_SESSION_MAX_MS),
            now,
          })
        : null
      if (!session) throw new SchoolBadgeInvalidError()
      return session
    })
    const claim: SchoolSessionClaim = {
      kind: 'school',
      sessionId: opened.sessionId,
      deviceId: opened.device.id,
      institutionId: opened.device.institutionId,
      badgeId: opened.badge.badgeId,
    }
    return {
      tokens: await this.token(opened.badge.profileId, claim, opened.idleExpiresAt, now),
      profile: { id: opened.badge.profileId, nickname: opened.badge.nickname },
      session: sessionView(opened.idleExpiresAt, opened.expiresAt),
    }
  }

  /** Atividade no tablet: a sessão ganha mais 10 minutos parada (até as 4 horas) e um token novo. */
  async renew(claims: AccessTokenClaims, deviceToken: string) {
    const claim = claims.kids
    if (claim?.kind !== 'school' || !isSchoolDeviceToken(deviceToken))
      throw new SchoolSessionInvalidError()
    const now = this.clock()
    const renewed = await this.repo.renewSession({
      claim,
      profileId: claims.sub,
      deviceTokenHash: schoolSecretHash('device', deviceToken),
      idleMs: SCHOOL_SESSION_IDLE_MS,
      now,
    })
    if (!renewed) throw new SchoolSessionInvalidError()
    return {
      tokens: await this.token(claims.sub, claim, renewed.idleExpiresAt, now),
      session: sessionView(renewed.idleExpiresAt, renewed.expiresAt),
    }
  }

  /** Sair (K6): encerra a sessão aberta no tablet. Repetir não faz nada. */
  async exit(deviceToken: string) {
    if (!isSchoolDeviceToken(deviceToken)) throw new SchoolDeviceRequiredError()
    await this.repo.endSessionOfDevice(schoolSecretHash('device', deviceToken), this.clock())
    return { ok: true as const }
  }

  validateSession(claim: SchoolSessionClaim, profileId: string) {
    return this.repo.validateSession(claim, profileId, this.clock())
  }

  /**
   * Multiplayer na escola (23/12/2026): o serviço das escolas pergunta se a sessão do crachá de um
   * aluno ainda está aberta e até quando vai o tempo do tablet (a sala de jogo da turma tira o aluno
   * e fecha a sala dele quando a sessão acaba). Sessão de outra escola ou de outro perfil: fechada.
   */
  async schoolPlaySession(raw: unknown): Promise<SchoolPlaySession> {
    const input = SchoolPlaySessionRequestSchema.safeParse(raw)
    if (!input.success) throw new ValidationError('Pedido inválido.')
    const open = await this.repo.schoolPlaySession(input.data, this.clock())
    return open ? { open: true, endsAt: open.endsAt.toISOString() } : { open: false }
  }

  // ── O responsável no Família ───────────────────────────────────────────────────────────────

  /** Confere o código e o nascimento; só então mostra o nome do aluno, a turma e a escola. */
  async checkTicket(claims: AccessTokenClaims, input: { code: string; birthDate: string }) {
    const { actorId } = await this.parent(claims, false)
    const now = this.clock()
    const result = await this.limited(schoolAttemptKey.ticket(actorId), now, async () => {
      const code = normalizeSchoolTicketCode(input.code)
      const checked =
        code && isSchoolBirthDate(input.birthDate)
          ? await this.repo.checkTicket({
              codeHash: schoolSecretHash('ticket', code),
              birthDate: input.birthDate,
              actorId,
              now,
            })
          : ({ outcome: 'invalid' } as const)
      if (checked.outcome !== 'ok' && checked.outcome !== 'redeemed') {
        if (checked.outcome === 'locked') throw new SchoolTicketLockedError()
        if (checked.outcome === 'used') throw new SchoolTicketUsedError()
        throw new SchoolTicketInvalidError()
      }
      return checked
    })
    if (result.outcome === 'redeemed')
      return {
        status: 'redeemed' as const,
        mode: result.mode,
        profileId: result.profileId,
        student: { className: result.className, institutionName: result.institutionName },
      }
    return {
      status: 'ok' as const,
      student: {
        name: result.fullName,
        className: result.className,
        institutionName: result.institutionName,
      },
      expiresAt: result.expiresAt.toISOString(),
      // Lote M: com a junção ligada, a tela diz que o perfil da escola com trabalho abre a prévia
      // (desligada, o campo não vem e a tela fica como antes).
      ...(this.merges ? { profileMergeAvailable: true as const } : {}),
    }
  }

  /**
   * O resgate: a família liga o perfil que já tem (a matrícula passa para ele e o provisório é
   * arquivado, sem somar) ou assume o provisório como filho. Atômico no banco; repetir pelo mesmo
   * adulto devolve o mesmo resultado.
   */
  async redeemTicket(
    claims: AccessTokenClaims,
    input: {
      code: string
      birthDate: string
      mode: SchoolTicketRedemptionMode
      profileId?: string
    },
  ) {
    const parent = await this.parent(claims, true)
    const now = this.clock()
    const result = await this.limited(schoolAttemptKey.ticket(parent.actorId), now, async () => {
      const code = normalizeSchoolTicketCode(input.code)
      if (!code || !isSchoolBirthDate(input.birthDate)) throw new SchoolTicketInvalidError()
      // A guarda do adulto sobre o perfil escolhido vale até 2 segundos e é conferida de novo no
      // fim do SQL (pelo relógio do serviço). Assumir o provisório não escolhe perfil: sem prazo.
      let authorizationCurrent: (() => boolean) | null = null
      let targetProfileId: string | null = null
      let provisionalHasWork: ((profileId: string) => Promise<boolean>) | null = null
      if (input.mode === 'link_existing') {
        // A falha da leitura no Members nunca vira "sem trabalho": o resgate recusa e pode repetir.
        provisionalHasWork = async (profileId) => {
          try {
            return await this.deps.provisionalWork.hasWork(profileId)
          } catch {
            throw new SchoolAccessUnavailableError()
          }
        }
        if (!input.profileId || !UUID.test(input.profileId))
          throw new SchoolLinkProfileUnavailableError()
        targetProfileId = input.profileId.toLowerCase()
        const validUntil = await this.authorizeTarget(parent, targetProfileId, now)
        authorizationCurrent = () => validUntil.getTime() > this.clock().getTime()
      }
      const redeemed = await this.repo.redeemTicket({
        codeHash: schoolSecretHash('ticket', code),
        birthDate: input.birthDate,
        actorId: parent.actorId,
        mode: input.mode,
        targetProfileId,
        authorizationCurrent,
        provisionalHasWork,
        now,
      })
      switch (redeemed.outcome) {
        case 'redeemed':
          return redeemed
        case 'invalid':
          throw new SchoolTicketInvalidError()
        case 'locked':
          throw new SchoolTicketLockedError()
        case 'used':
          throw new SchoolTicketUsedError()
        case 'link_conflict':
          throw new SchoolLinkConflictError()
        case 'provisional_has_work':
          // Lote M: com a junção ligada, o perfil da escola com trabalho não recusa mais o ligar:
          // a junção começa com a prévia (fora desta transação), e o bilhete só é resgatado no
          // passo do vínculo. Desligada (ou sem o bilhete), a recusa de antes.
          if (this.merges && redeemed.ticketId && targetProfileId)
            return { outcome: 'merge' as const, ticketId: redeemed.ticketId, targetProfileId }
          throw new SchoolProvisionalHasWorkError()
        default:
          throw new SchoolLinkProfileUnavailableError()
      }
    })
    if (result.outcome === 'merge') {
      const merges = this.merges
      if (!merges) throw new SchoolProvisionalHasWorkError()
      const merge = await merges.startFromTicket(parent, {
        ticketId: result.ticketId,
        targetProfileId: result.targetProfileId,
      })
      return {
        mode: 'link_existing' as const,
        profileId: result.targetProfileId,
        replay: false,
        merge,
      }
    }
    return { mode: result.mode, profileId: result.profileId, replay: result.replay }
  }

  /**
   * Lote M: a junção do perfil da escola no da família, ligada depois da construção (o coordenador
   * nasce depois do acesso da escola na composição). Sem ela, o ligar com trabalho recusa como antes.
   */
  useProfileMerges(merges: ProfileMergeStarter | null) {
    this.merges = merges
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  /** O nome (3 a 120 letras) e o nascimento (no passado) do cadastro, com o hash do pedido. */
  private learnerData(input: { fullName: string; birthDate: string }) {
    const fullName = normalizeSchoolLearnerName(input.fullName)
    if ([...fullName].length < 3 || [...fullName].length > 120)
      throw new ValidationError('O nome do aluno precisa ter de 3 a 120 letras.')
    if (!isSchoolBirthDate(input.birthDate) || input.birthDate > saoPauloDayKey(this.clock()))
      throw new ValidationError('Confira a data de nascimento do aluno.')
    return {
      fullName,
      birthDate: input.birthDate,
      requestHash: schoolLearnerRequestHash(fullName, input.birthDate),
    }
  }

  private async liveDevice(deviceToken: string): Promise<SchoolDeviceRecord> {
    if (!isSchoolDeviceToken(deviceToken)) throw new SchoolDeviceRequiredError()
    const device = await this.repo.findDevice(schoolSecretHash('device', deviceToken), this.clock())
    if (!device) throw new SchoolDeviceRequiredError()
    return device
  }

  private async token(
    profileId: string,
    claim: SchoolSessionClaim,
    idleExpiresAt: Date,
    now: Date,
  ) {
    const seconds = Math.max(1, Math.floor((idleExpiresAt.getTime() - now.getTime()) / 1000))
    const issued = await this.deps.tokens.issueSchoolAccessToken({
      profileId,
      kids: claim,
      expiresInSeconds: seconds,
    })
    return {
      accessToken: issued.token,
      tokenType: 'Bearer' as const,
      expiresIn: issued.expiresInSeconds,
    }
  }

  /**
   * O responsável do token (a sessão adulta do Kids ou a regular própria; perfil, suporte, aluno e
   * tablet nunca passam), relido no banco. O resgate pede login recente (15 minutos).
   */
  private async parent(claims: AccessTokenClaims, recent: boolean) {
    // O resgate é do Família: a sessão regular própria do adulto (app Família, ou token antigo
    // sem app). A adulta do Kids, a do Escola, perfil, suporte, aluno e tablet não passam.
    const carrier = guardianSessionFromClaims(claims)
    if (carrier?.carrier !== 'regular' || claims.app === 'escola')
      throw new ForbiddenError('Use o bilhete na sua conta do Família.')
    const resolved = await this.deps.guardians.resolveParentSession(claims.sub, carrier.sessionId)
    if (resolved.actor.actorId.toLowerCase() !== claims.sub.toLowerCase())
      throw new SchoolAccessUnavailableError()
    if (recent && !resolved.recentAuthentication) throw new ParentReauthenticationRequiredError()
    return { actorId: claims.sub.toLowerCase(), sessionId: carrier.sessionId }
  }

  /** O adulto organiza as atividades do perfil escolhido (a guarda de agora, até 2 segundos). */
  private async authorizeTarget(
    parent: { actorId: string; sessionId: string },
    profileId: string,
    now: Date,
  ): Promise<Date> {
    const request = GuardianAuthorizationRequestSchema.parse({
      actor: { userId: parent.actorId, sessionId: parent.sessionId },
      profileId,
      permission: 'organize_activities',
    })
    const answer = GuardianAuthorizationDecisionSchema.parse(
      await this.deps.guardianAuthority.authorize(request, now),
    )
    const validUntil = Date.parse(answer.validUntil)
    if (
      answer.actor.userId !== request.actor.userId ||
      answer.actor.sessionId !== request.actor.sessionId ||
      answer.profileId !== request.profileId ||
      answer.permission !== request.permission ||
      validUntil > now.getTime() + 2_000 ||
      validUntil <= this.clock().getTime()
    )
      throw new SchoolAccessUnavailableError()
    if (!answer.allowed) throw new SchoolLinkProfileUnavailableError()
    return new Date(validUntil)
  }

  /**
   * Uma tentativa limitada (crachá por tablet, bilhete por adulto, código do tablet por IP). A vaga
   * é reservada no banco ANTES de conferir o código: contar e ler o total é uma instrução só, então
   * pedidos ao mesmo tempo nunca conferem mais que o limite. Só a falha conta: a conferência que
   * não terminou em código errado (acerto, bilhete já usado, perfil indisponível, erro) devolve a
   * vaga.
   */
  private async limited<T>(key: string, now: Date, check: () => Promise<T>): Promise<T> {
    const slot = await this.repo.reserveAttempt(key, now)
    if (!slot) throw new TooManyRequestsError(600)
    let value: T
    try {
      value = await check()
    } catch (error) {
      if (!countsAsFailedAttempt(error)) await this.repo.releaseAttempt(slot)
      throw error
    }
    await this.repo.releaseAttempt(slot)
    return value
  }

  /** Um código novo que bate com um que já existe: o banco recusa; tenta de novo com outro. */
  private async retryCodes<T>(work: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await work()
      } catch (error) {
        if (attempt >= CODE_RETRIES || !isCodeCollision(error)) throw error
      }
    }
  }
}

/** O código errado (ou o bilhete travado por ele): a única coisa que gasta uma tentativa. */
function countsAsFailedAttempt(error: unknown): boolean {
  return (
    error instanceof SchoolBadgeInvalidError ||
    error instanceof SchoolDeviceCodeInvalidError ||
    error instanceof SchoolTicketInvalidError ||
    error instanceof SchoolTicketLockedError
  )
}

function uniqueItems<T extends { registrationId: string; className: string }>(items: T[]): T[] {
  if (items.length === 0 || items.length > SCHOOL_ACCESS_BATCH_MAX)
    throw new ValidationError(`Peça de 1 a ${SCHOOL_ACCESS_BATCH_MAX} alunos por vez.`)
  const seen = new Set<string>()
  return items.map((item) => {
    const registrationId = item.registrationId.toLowerCase()
    if (!UUID.test(registrationId) || seen.has(registrationId))
      throw new ValidationError('Cada aluno aparece uma vez só no pedido.')
    seen.add(registrationId)
    return {
      ...item,
      registrationId,
      className: textOf(item.className, 1, 40, 'Informe a turma de cada aluno.'),
    }
  })
}

/** Texto aparado, sem caractere de controle, dentro da régua (contado como o `char_length`). */
function textOf(value: string, min: number, max: number, message: string): string {
  const text = value
    .normalize('NFC')
    .replace(/\p{Cc}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  const length = [...text].length
  if (length < min || length > max) throw new ValidationError(message)
  return text
}

function badgeSecret(input: { code?: string; qr?: string }): SchoolBadgeSecret | null {
  if (input.qr !== undefined) {
    const token = parseSchoolBadgeQr(input.qr)
    return token ? { kind: 'qr', hash: schoolSecretHash('qr', token) } : null
  }
  const code = normalizeSchoolBadgeCode(input.code)
  return code ? { kind: 'code', hash: schoolSecretHash('badge', code) } : null
}

function tabletView(device: SchoolDeviceRecord) {
  return {
    label: device.label,
    location: device.location,
    institutionName: device.institutionName,
  }
}

function deviceView(device: SchoolDeviceRecord, now: Date): SchoolDeviceView {
  const status = schoolDeviceStatus(
    {
      revokedAt: device.revokedAt?.toISOString() ?? null,
      lastEntryAt: device.lastEntryAt?.toISOString() ?? null,
      createdAt: device.createdAt.toISOString(),
      expiresAt: device.expiresAt.toISOString(),
    },
    now,
  )
  return {
    id: device.id,
    label: device.label,
    location: device.location,
    status,
    statusLabel: SCHOOL_DEVICE_STATUS_LABELS[status],
    lastEntryAt: device.lastEntryAt?.toISOString() ?? null,
    lastClassName: device.lastClassName,
    revokedAt: device.revokedAt?.toISOString() ?? null,
    createdAt: device.createdAt.toISOString(),
  }
}

function sessionView(idleExpiresAt: Date, expiresAt: Date) {
  return { idleExpiresAt: idleExpiresAt.toISOString(), expiresAt: expiresAt.toISOString() }
}

/** O único que o banco recusa por código repetido (os índices únicos dos hashes). */
function isCodeCollision(error: unknown): boolean {
  const cause = (error as { cause?: unknown })?.cause ?? error
  const code = (cause as { code?: unknown })?.code
  const constraint = String(
    (cause as { constraint_name?: unknown; constraint?: unknown })?.constraint_name ??
      (cause as { constraint?: unknown })?.constraint ??
      '',
  )
  return (
    code === '23505' &&
    [
      'institution_access_tickets_code_uq',
      'institution_badges_code_uq',
      'institution_badges_qr_uq',
      'institution_device_codes_code_uq',
    ].includes(constraint)
  )
}
