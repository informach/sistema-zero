import type {
  SchoolBadgeIssueRequest,
  SchoolDeviceCodeRequest,
  SchoolLearnerProfileRequest,
  SchoolProfileLink,
  SchoolProfileResolveRequest,
  SchoolTicketIssueRequest,
} from '@sistemazero/core/institutions'
import type { GatewayResult } from './invitation'

// Sistema Zero Escola, lote E5 (04/12/2026): o acesso do aluno da escola. O Auth guarda o perfil
// provisório, o bilhete, o tablet e o crachá; o serviço das escolas pede pela borda (consumidor HMAC
// `institutions`) e guarda só o `profile_id` de cada matrícula. Nenhum código passa por aqui
// além da resposta da emissão, que vai direto para a tela imprimir.

/** A borda até o Auth para o acesso da escola (rotas `/auth/internal/school/*`). */
export interface SchoolAccessGateway {
  /** O perfil do aluno pela matrícula (idempotente pelo cadastro). 200/201 `{profileId, provisional}`. */
  ensureLearnerProfile(input: SchoolLearnerProfileRequest): Promise<GatewayResult>
  /** O perfil de agora de cada cadastro, ou dos cadastros de um perfil. 200 `{links}`. */
  resolveSchoolProfiles(input: SchoolProfileResolveRequest): Promise<GatewayResult>
  /** Bilhetes novos (cada um troca o anterior). 200 `{tickets}`. */
  issueSchoolTickets(input: SchoolTicketIssueRequest): Promise<GatewayResult>
  /** Crachás novos (cada um troca o anterior). 200 `{badges}`. */
  issueSchoolBadges(input: SchoolBadgeIssueRequest): Promise<GatewayResult>
  /** A matrícula acabou: o bilhete aberto é cancelado, o crachá para e a sessão aberta sai. */
  revokeSchoolLearner(input: {
    institutionId: string
    registrationId: string
  }): Promise<GatewayResult>
  /** O código de 10 minutos para preparar um tablet. 201 `{code, expiresAt}`. */
  createSchoolDeviceCode(input: SchoolDeviceCodeRequest): Promise<GatewayResult>
  /** Os tablets da escola. 200 `{devices}`. */
  listSchoolDevices(institutionId: string): Promise<GatewayResult>
  /** Desliga o tablet (a sessão aberta nele sai). 200 `{revoked}`. */
  revokeSchoolDevice(input: {
    institutionId: string
    deviceId: string
    revokedBy: string
  }): Promise<GatewayResult>
}

/**
 * O `profile_id` das matrículas abertas, pelo que o Auth diz ser o perfil de agora de cada aluno
 * (cada escola na transação dela, pela porta do espaço).
 */
export interface SchoolProfileLinksRepository {
  /** Grava o perfil nas matrículas abertas do cadastro que ainda apontam outro. Devolve quantas. */
  apply(links: readonly SchoolProfileLink[]): Promise<number>
  /** O perfil tem matrícula aberta nesta escola? */
  hasOpenEnrollment(institutionId: string, profileId: string): Promise<boolean>
}

/** Um bilhete para imprimir (G10): o código aparece só nesta resposta. */
export interface SchoolTicketPrint {
  enrollmentId: string
  studentName: string
  className: string
  /** `issued`: saiu agora; `redeemed`: a família já fez o primeiro acesso; `no_profile`: sem acesso. */
  outcome: 'issued' | 'redeemed' | 'no_profile'
  code: string | null
  expiresAt: string | null
}

/** Um crachá para imprimir (G10): o apelido, nunca o nome completo, e o código e o QR. */
export interface SchoolBadgePrint {
  enrollmentId: string
  className: string
  outcome: 'issued' | 'no_profile'
  nickname: string | null
  code: string | null
  qr: string | null
  validThrough: string | null
}

export const SCHOOL_ACCESS_MESSAGES = {
  noStudents: 'Escolha alunos com matrícula ativa nesta turma.',
  tooMany: 'Imprima de até 40 alunos por vez.',
  device: 'Não encontramos este tablet nesta escola.',
  student: 'Não encontramos este aluno nesta escola.',
} as const
