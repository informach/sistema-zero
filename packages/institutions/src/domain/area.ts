import type {
  InstitutionAreaKind,
  InstitutionAreaRole,
  InstitutionContractMode,
  InstitutionKind,
  InstitutionLinkClaim,
  InstitutionStaffRole,
  InstitutionStatus,
} from '@sistemazero/core/institutions'
import type { AssignmentRecord } from './assignment'

// A área das instituições na comunidade adulta, o cartão do plano da criança e o acompanhamento que
// a família vê (Famílias e Escolas, lote 19). Contrato das rotas, das vistas e dos erros em
// `docs/familias-e-escolas/contratos/lote-19-area.md` (seções 4, 5 e 8); as vistas e as frases
// moram em `@sistemazero/core/institutions` (`area.ts`).

// ── Erros (5.6) ─────────────────────────────────────────────────────────────────────────────

/**
 * 404 `CHILD_NOT_FOUND`: a criança que o profissional não atende (ou que saiu). Nada se revela:
 * de outra instituição, de outro profissional ou inexistente dão a mesma resposta.
 */
export class ChildNotFoundError extends Error {
  constructor() {
    super('Não encontramos esta criança entre as que você acompanha aqui.')
    this.name = 'ChildNotFoundError'
  }
}

/** 400 `PROFESSIONAL_INVALID`: o `professionalRef` não é um profissional ativo desta instituição. */
export class ProfessionalInvalidError extends Error {
  constructor() {
    super('Escolha um dos profissionais ativos da instituição.')
    this.name = 'ProfessionalInvalidError'
  }
}

/** As frases do 403 (`FORBIDDEN`) da área (5.6). */
export const AREA_FORBIDDEN_MESSAGES = {
  /** Sem vínculo de área nesta instituição, ou o profissional numa parte da coordenação. */
  coordinationOnly: 'Esta parte é da coordenação da instituição.',
  /** A visita da equipe pedindo a ficha (só o profissional da criança abre). */
  professionalOnly: 'Esta parte é de quem atende a criança.',
  /** A coordenação pedindo a ficha (`Modelo.txt:214`). */
  facts: 'O plano e os fatos de cada criança ficam com o profissional e com a família.',
  /** O convite aceito não existe mais no banco (regra adotada 94), ou o auth diz que acabou. */
  notMember: 'Você não faz mais parte da equipe desta instituição.',
  /** A equipe sem entrada registrada nas últimas 2 horas (regra adotada 109). */
  visitMissing:
    'Para abrir este espaço, registre a entrada no Admin, com o motivo. A entrada vale por 2 horas.',
  /** A visita tentando escrever. */
  visitReadOnly: 'A equipe do Sistema Zero só olha este espaço.',
  /** A sessão de suporte (o "entrar como") nas escritas. */
  supportWrite: 'A sessão de suporte só olha a área da instituição.',
  /** `GET /institutions/me/plans` fora da sessão de perfil da criança. */
  childSession: 'Esta parte é da criança, na sessão dela.',
} as const

/** O 409 `ENROLLMENT_UNAVAILABLE` do `follow-up` (5.3): não confirmada, ou de escola. */
export const FOLLOW_UP_UNAVAILABLE_MESSAGE =
  'Esta inscrição não tem acompanhamento de profissional.'

// ── Quem pede ───────────────────────────────────────────────────────────────────────────────

/** Quem trabalha na instituição, pelo vínculo de área do cabeçalho (`areaActor`). */
export interface AreaActor {
  userId: string
  name: string | null
  role: InstitutionAreaRole
}

/** A pessoa da equipe do Sistema Zero, com a própria conta (`teamVisitor`). */
export interface TeamVisitor {
  userId: string
  name: string | null
}

/** Quem lê a área: o membro (pelo vínculo) ou a visita da equipe (pela entrada registrada). */
export type AreaViewer =
  | { kind: 'member'; actor: AreaActor }
  | { kind: 'visitor'; visitor: TeamVisitor }

/** A criança na sessão de perfil (`childProfileActor`), com os vínculos `aluno` do cabeçalho. */
export interface ChildProfileActor {
  profileId: string
  accountId: string
  links: InstitutionLinkClaim[]
}

/** O membro conferido no banco: convite `accepted` com a pessoa e o papel. */
export interface AreaMemberRef {
  userId: string
  role: InstitutionAreaRole
}

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/** A instituição como a área a lê. */
export interface AreaInstitutionRecord {
  id: string
  name: string
  kind: InstitutionKind
  status: InstitutionStatus
  contractModes: InstitutionContractMode[]
  muralOn: boolean
  createdAt: string
}

/** Uma criança da área: a inscrição `confirmada`, com quem atende. */
export interface AreaChildRecord {
  enrollmentId: string
  profileId: string
  childName: string
  confirmedAt: string
  authorizedAt: string
  professionalUserId: string | null
  /** O nome curto gravado na inscrição (o de quando a pessoa foi escolhida). */
  professionalName: string | null
  /** O convite aceito (papel `profissional`) de quem atende; `null` se a pessoa saiu da equipe. */
  professional: { invitationId: string; name: string | null } | null
}

/** Uma pessoa da lista "Profissionais": o convite pendente (no prazo ou vencido) ou aceito. */
export interface AreaProfessionalRecord {
  invitationId: string
  status: 'pending' | 'accepted'
  email: string
  createdAt: string
  expiresAt: string
  acceptedAt: string | null
  acceptedUserId: string | null
  acceptedName: string | null
  /** As crianças confirmadas que a pessoa atende (0 no convite). */
  children: number
  /** Os planos `ativa` dessas crianças (0 no convite). */
  plansActive: number
}

/** Os números do Início da coordenação e os avisos de "Precisa de você". */
export interface AreaCounts {
  children: number
  plansActive: number
  waitingPlan: number
  professionals: number
  withoutProfessional: number
  professionalLeft: number
  expiredInvitations: number
  /** As cortesias abertas (indicada ou ativa), para o aviso `cortesia-livre`. */
  openCourtesies: number
}

/** A inscrição pedida pelo id no espaço (escolher quem atende). */
export interface AreaEnrollmentRecord {
  id: string
  profileId: string | null
  childName: string
  status: string
  confirmedAt: string | null
}

/** O plano `ativa` da criança numa instituição de área, para o cartão no Início dela. */
export interface ChildPlanRecord {
  institution: { name: string; kind: InstitutionKind }
  /** O nome curto de quem atende, só se a pessoa ainda está na equipe. */
  professionalName: string | null
  plan: AssignmentRecord | null
}

/** O acompanhamento que a família vê (`follow-up`), lido SEMPRE pela conta da sessão. */
export interface FollowUpRecord {
  enrollmentId: string
  institutionId: string
  institution: { name: string; kind: InstitutionKind }
  status: string
  profileId: string | null
  childName: string
  authorizedAt: string
  /** Quem atende, só se a pessoa ainda está na equipe (o nome curto da inscrição). */
  professionalName: string | null
}

export type AreaRun<T> = { ok: true; value: T } | { ok: false }

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * As leituras e a escrita da área dentro de UMA transação do espaço (`withInstitution`). ⚠️ Nada
 * aqui filtra por `institution_id`: quem filtra é a política de linha (um filtro na consulta
 * esconderia uma política furada). Os filtros por `professional_user_id`, por papel e por
 * `accepted_user_id` são de AUTORIZAÇÃO e ficam na consulta.
 */
export interface AreaTenantReads {
  institution(): Promise<AreaInstitutionRecord | null>
  /** Existe convite `accepted` desta instituição com a pessoa e o papel? (regra adotada 94) */
  activeMember(userId: string, role: InstitutionAreaRole): Promise<boolean>
  counts(now: Date): Promise<AreaCounts>
  /**
   * As `confirmada` com perfil, mais recentes primeiro, até `limit`; com `professionalUserId`, só
   * as que a pessoa atende (filtro de AUTORIZAÇÃO).
   */
  children(scope: { professionalUserId: string | null }, limit: number): Promise<AreaChildRecord[]>
  /** A criança confirmada que o profissional atende; outra → `null`. */
  child(profileId: string, professionalUserId: string): Promise<AreaChildRecord | null>
  /** A inscrição pelo id (qualquer situação; de outra instituição, invisível). */
  enrollment(enrollmentId: string): Promise<AreaEnrollmentRecord | null>
  /** Os convites de profissional pendentes ou aceitos, com as contagens de cada um. */
  professionals(): Promise<AreaProfessionalRecord[]>
  /** Os planos abertos (rascunho ou ativa) destas crianças. */
  openPlansFor(profileIds: readonly string[]): Promise<AssignmentRecord[]>
  /** O código ativo mais antigo. */
  oldestActiveCode(): Promise<string | null>
  /** A contagem do dia das famílias pagantes (`courtesy_counts`). */
  latestCount(): Promise<{ count: number; countedOn: string } | null>
  /** O convite `accepted` com papel `profissional` (o `professionalRef`); outro → `null`. */
  acceptedProfessional(
    ref: string,
  ): Promise<{ invitationId: string; userId: string; name: string | null } | null>
  /** O convite pelo id (o papel e a situação), para o reenviar e o cancelar pelo espaço. */
  invitation(invitationId: string): Promise<{ id: string; role: InstitutionStaffRole } | null>
  /** O plano `ativa` do perfil (a inscrição `confirmada` dele aqui); sem inscrição → `null`. */
  childPlan(profileId: string): Promise<ChildPlanRecord | null>
  /**
   * Grava quem atende a inscrição `confirmada` (ou ninguém), com `updated_at`; o plano aberto não
   * muda. `null` quando a inscrição não está mais confirmada.
   */
  setProfessional(
    enrollmentId: string,
    professional: { userId: string; name: string | null } | null,
  ): Promise<AreaChildRecord | null>
}

/** O espaço de UMA instituição para a área: uma transação por chamada. */
export interface AreaTenantRepository {
  readonly institutionId: string
  /**
   * Uma transação do espaço. Com `member`, confere o convite aceito NA MESMA transação antes do
   * trabalho (`{ ok: false }` = a pessoa não faz mais parte da equipe). Nenhuma chamada HTTP dentro.
   */
  run<T>(
    member: AreaMemberRef | null,
    work: (reads: AreaTenantReads) => Promise<T>,
  ): Promise<AreaRun<T>>
}

/**
 * A porta da equipe (`withStaff`) para a área. ⚠️ Toda consulta filtra pela instituição E pela
 * pessoa, ou pela conta: é filtro de AUTORIZAÇÃO (o papel da equipe vê todas as instituições).
 */
export interface AreaSystemRepository {
  /** A entrada mais recente desta instituição com `actor_id` = a pessoa, depois de `since`. */
  recentStaffEntry(
    institutionId: string,
    actorId: string,
    since: Date,
  ): Promise<{ at: string } | null>
  /** A inscrição com `account_id` = a conta da sessão (de outra conta → `null`). */
  followUpFor(enrollmentId: string, accountId: string): Promise<FollowUpRecord | null>
  /** Os nomes do aceite da coordenação (convites `accepted`, papel `coordenacao`), até `limit`. */
  coordinationNames(institutionId: string, limit: number): Promise<string[]>
  /** O plano `ativa` do perfil nesta instituição. */
  activePlanFor(institutionId: string, profileId: string): Promise<AssignmentRecord | null>
}

/** A área só existe nas clínicas e nos projetos parceiros (regra adotada 90). */
export function isAreaInstitution(
  institution: Pick<AreaInstitutionRecord, 'kind'>,
): institution is Pick<AreaInstitutionRecord, 'kind'> & { kind: InstitutionAreaKind } {
  return institution.kind === 'clinica' || institution.kind === 'parceira'
}
