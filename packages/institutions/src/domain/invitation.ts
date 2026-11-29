import {
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionPersonView,
  type InstitutionStaffRole,
  type InstitutionStatus,
  type InstitutionWallSyncInput,
  type InvitationPublicState,
  institutionReceivesPeople,
  maskInvitationEmail,
} from '@sistemazero/core/institutions'
import type { InvitationRecord } from './institution'

// Convites, pessoas e aceite (Famílias e Escolas, lote 11). Contrato das rotas, tipos e erros em
// `docs/familias-e-escolas/contratos/lote-11-api.md`.

/** Token desconhecido (ou de formato impossível), ou convite de outra instituição. */
export class InvitationNotFoundError extends Error {
  constructor() {
    super('Convite não encontrado')
    this.name = 'InvitationNotFoundError'
  }
}

/** Já existe um convite pendente (no prazo ou vencido) para o mesmo e-mail na instituição. */
export class InvitationExistsError extends Error {
  constructor(expired = false) {
    super(
      expired
        ? 'Já existe um convite vencido para este e-mail. Reenvie o convite pela lista de pessoas.'
        : 'Já existe um convite pendente para este e-mail.',
    )
    this.name = 'InvitationExistsError'
  }
}

/** A pessoa com este e-mail já está ativa na instituição. */
export class PersonAlreadyActiveError extends Error {
  constructor() {
    super('Esta pessoa já faz parte da equipe da instituição.')
    this.name = 'PersonAlreadyActiveError'
  }
}

/** O convite já foi usado ou cancelado (ou, no reenvio, não está mais pendente). */
export class InvitationUnavailableError extends Error {
  constructor(message = 'Este convite já foi usado ou cancelado.') {
    super(message)
    this.name = 'InvitationUnavailableError'
  }
}

export class InvitationExpiredError extends Error {
  constructor() {
    super('Este convite venceu. Peça um convite novo a quem convidou você.')
    this.name = 'InvitationExpiredError'
  }
}

/** A conta que tentou aceitar tem outro e-mail; a mensagem dá a dica do e-mail certo. */
export class InvitationEmailMismatchError extends Error {
  constructor(emailHint: string) {
    super(`Este convite foi enviado para ${emailHint}. Entre com esse e-mail para aceitar.`)
    this.name = 'InvitationEmailMismatchError'
  }
}

/** Instituição pausada ou encerrada: não convida, não reenvia e não aceita (quem é ativo continua). */
export class InstitutionUnavailableError extends Error {
  constructor() {
    super('Esta instituição não está recebendo pessoas agora.')
    this.name = 'InstitutionUnavailableError'
  }
}

/** O auth (pela borda) não respondeu como devia: nada foi marcado, dá para tentar de novo. */
export class UpstreamUnavailableError extends Error {
  constructor(message = 'Não foi possível concluir agora. Tente de novo em instantes.') {
    super(message)
    this.name = 'UpstreamUnavailableError'
  }
}

/** Resultado cru de uma chamada pela borda (status HTTP e corpo JSON). */
export interface GatewayResult {
  status: number
  body: unknown
}

export interface SendEmailInput {
  templateKey: string
  recipient: { name: string; email: string }
  variables: Record<string, string>
}

/**
 * O que o serviço chama pela borda (HMAC de consumidor `institutions`): os vínculos e os perfis do
 * auth e o e-mail do Messaging. Rede e tempo esgotado nunca lançam: viram 502/504 no `status`.
 */
export interface InstitutionsGateway {
  /** `POST /auth/internal/institution-links`: grava (ou regrava) o vínculo ATIVO da conta. */
  saveStaffLink(input: {
    userId: string
    institutionId: string
    institutionKind: InstitutionKind
    role: InstitutionStaffRole
  }): Promise<GatewayResult>
  /** `POST /auth/internal/institution-links/:id/end`: encerra (idempotente; 404 = não existe). */
  endLink(linkId: string): Promise<GatewayResult>
  /** `POST /messaging/send`, sempre e-mail. */
  sendEmail(input: SendEmailInput, idempotencyKey: string): Promise<GatewayResult>
  /**
   * Lote 14. `POST /auth/internal/profiles/ownership`: o perfil ATIVO é da conta ATIVA? 200
   * `{ valid, name?, fullName? }` (`fullName` = o nome do perfil, que os pais cadastraram).
   */
  profileOwnership(input: { accountId: string; profileId: string }): Promise<GatewayResult>
  /**
   * Lote 14. `POST /auth/internal/profiles`: cria o perfil da criança na conta, dentro do teto do
   * plano. 201 `{ profile: { id, name } }`, também na repetição com o mesmo `requestId`.
   */
  createChildProfile(input: {
    requestId: string
    accountId: string
    name: string
    birthDate: string | null
  }): Promise<GatewayResult>
  /**
   * Lote 14. `POST /auth/internal/institution-links`: o vínculo ATIVO do ALUNO (sujeito `profile`,
   * papel `aluno`; o ano escolar só na escola). Idempotente como o da equipe.
   */
  saveStudentLink(input: {
    profileId: string
    institutionId: string
    institutionKind: InstitutionKind
    grade: InstitutionGrade | null
  }): Promise<GatewayResult>
  /**
   * Lote 16. `POST /members/webhooks/grant-manual` (modo `offer`, a oferta do plano pelo código
   * mensal): libera um mês da cortesia na conta. O `x-delivery-id` entra na assinatura. 200
   * `{ok, granted}` ou `{ok, deduped}`; 409 `ENTITLEMENT_CONFLICT` = recusa definitiva do mês.
   */
  grantCourtesy(input: {
    accountId: string
    sourceId: string
    expiresAt: string
    deliveryId: string
  }): Promise<GatewayResult>
  /**
   * Lote 16. `POST /members/internal/families/code-plan-payers` `{accountIds}` (até 500): 200
   * `{payers}` = as contas que pagam o plano pelo código agora. A resposta vive só na memória.
   */
  codePlanPayers(accountIds: readonly string[]): Promise<GatewayResult>
  /**
   * Lote 16. `GET /auth/internal/institution-links/check` (sujeito `account`): o vínculo da pessoa
   * com a instituição, naquele papel, está ativo AGORA? 200 `{active, links}`.
   */
  checkStaffLink(input: {
    userId: string
    institutionId: string
    role: InstitutionStaffRole
  }): Promise<GatewayResult>
  /**
   * Lote 17. `PUT /hub/internal/institution-walls/:institutionId` (consumidor `institutions`): o
   * estado inteiro do mural da instituição. 200 `InstitutionWallSyncResult` (`{applied,
   * spaceSlug}`; `applied: false` quando o hub já tem uma versão igual ou mais nova). 404 = hub
   * antigo (o pedido fica pendente e o ciclo tenta de novo).
   */
  syncInstitutionWall(
    institutionId: string,
    input: InstitutionWallSyncInput,
  ): Promise<GatewayResult>
  /**
   * Lote 18. `GET /members/internal/lesson-sets`: os conjuntos de aulas USÁVEIS (publicados, com as
   * aulas e o curso no ar). 200 `{sets: LessonSetOption[]}`.
   */
  lessonSets(): Promise<GatewayResult>
  /**
   * Lote 18. `GET /members/internal/lesson-sets/:id`: 200 `{set, usable}`; 404 para o inexistente
   * e o rascunho (o retrato da tarefa sai daqui).
   */
  lessonSet(lessonSetId: string): Promise<GatewayResult>
  /**
   * Lote 18. `POST /members/internal/lesson-evidence` (só leitura): as evidências das aulas pedidas
   * para os perfis pedidos, até `until`. 200 `LessonEvidenceResponse` (o serviço confere o fio com
   * `parseLessonEvidenceResponse`).
   */
  lessonEvidence(input: LessonEvidenceCall): Promise<GatewayResult>
  /**
   * Lote 19. `POST /auth/internal/profiles/ages` `{profileIds}` (1 a 60): 200
   * `ProfileAgesResponse` (só `profileId` e `age`; o serviço confere com `parseProfileAgesResponse`).
   */
  profileAges(profileIds: readonly string[]): Promise<GatewayResult>
  /**
   * Lote 19. `POST /members/internal/journey-levels` `{profileIds}` (1 a 60): 200
   * `JourneyLevelsResponse` (o posto guardado; o serviço confere com `parseJourneyLevelsResponse`).
   */
  journeyLevels(profileIds: readonly string[]): Promise<GatewayResult>
}

/**
 * O corpo da leitura das evidências (`LessonEvidenceRequest` do core, com o corte sempre dito).
 * Lote 19: `timelineSince` e `skillsSince` só vão quando vierem (a ficha, um perfil só).
 */
export interface LessonEvidenceCall {
  institutionId: string
  lessonIds: readonly string[]
  profileIds: readonly string[]
  until: string
  timelineSince?: string
  skillsSince?: string
}

export function isSuccess(result: GatewayResult): boolean {
  return result.status >= 200 && result.status < 300
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * O vínculo na resposta do auth (`{ link: { id }, created }`; 201 criou, 200 atualizou o aberto do
 * mesmo par conta, instituição e papel), ou `null`. `created` diz se ESTE pedido o criou: só então
 * o aceite pode encerrá-lo numa corrida (o atualizado pode ser de outro convite aceito).
 */
export function savedLinkFrom(result: GatewayResult): { id: string; created: boolean } | null {
  if (!isSuccess(result)) return null
  const body = result.body as { link?: { id?: unknown }; created?: unknown } | null
  const id = body?.link?.id
  if (typeof id !== 'string' || !UUID.test(id)) return null
  const created = typeof body?.created === 'boolean' ? body.created : result.status === 201
  return { id: id.toLowerCase(), created }
}

function isExpired(invitation: InvitationRecord, now: Date): boolean {
  return Date.parse(invitation.expiresAt) <= now.getTime()
}

/** A pessoa como o Admin a lê: o vencido é o pendente fora do prazo; o aceito é `active`. */
export function personView(invitation: InvitationRecord, now: Date): InstitutionPersonView {
  const status =
    invitation.status === 'pending'
      ? isExpired(invitation, now)
        ? 'expired'
        : 'pending'
      : invitation.status === 'accepted'
        ? 'active'
        : invitation.status
  return {
    invitationId: invitation.id,
    email: invitation.email,
    role: invitation.role,
    status,
    userId: invitation.acceptedUserId,
    name: invitation.acceptedName,
    invitedAt: invitation.createdAt,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    endedAt: invitation.endedAt,
  }
}

/**
 * A situação do convite para quem abriu o link. O pendente de instituição pausada ou encerrada é
 * `unavailable` (vencido ou não: nada a fazer até ela voltar); o retirado é `ended`.
 */
export function publicState(
  invitation: InvitationRecord,
  institutionStatus: InstitutionStatus,
  now: Date,
): InvitationPublicState {
  if (invitation.status === 'pending') {
    if (!institutionReceivesPeople(institutionStatus)) return 'unavailable'
    return isExpired(invitation, now) ? 'expired' : 'valid'
  }
  if (invitation.status === 'accepted') return 'used'
  return invitation.status
}

export function emailHint(invitation: InvitationRecord): string {
  return maskInvitationEmail(invitation.email)
}

export { isExpired as isInvitationExpired }
