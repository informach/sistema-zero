/**
 * Sistema Zero Escola, lote E6 (05/12/2026): as vagas e as licenças da escola no Members.
 *
 * - O contrato em vigor vira a fonte de acesso `institution_contract` no Members (beneficiária a
 *   escola, capacidade igual às vagas): a Jornada no público Kids. A Biblioteca Escolar mora numa
 *   fonte irmã, só para os alunos das turmas que o contrato cobre.
 * - A vaga de cada aluno é uma alocação do perfil na fonte (`profile_allocations`): o serviço das
 *   escolas manda quem tem vaga agora (matrícula ativa com perfil) e quem perdeu a vaga (fim da
 *   matrícula ou troca do perfil provisório pelo da família).
 * - Quem trabalha na escola ganha a Jornada no público adulto pela fonte `institution_link`, uma por
 *   pessoa e escola, enquanto o vínculo de equipe está aceito.
 * - A regra do Zappy da escola chega ao Kids junto das chaves dos pais (`SchoolAiChatControl`).
 *
 * Sem nada de servidor: roda no navegador. O serviço das escolas monta os pedidos; o
 * Members confere de novo com as réguas daqui.
 */

import type { InstitutionGrade } from './index'
import {
  isSchoolClassAgeBand,
  isSchoolZappyRule,
  SCHOOL_ZAPPY_OFF_BANDS,
  type SchoolClassAgeBand,
  type SchoolZappyRule,
} from './school'
import type { SchoolClassSessionStatusView } from './school-activities'
import { suggestedSchoolClassAgeBand } from './school-age-bands'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DAY = /^\d{4}-\d{2}-\d{2}$/

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) return false
  const at = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(at.getTime()) && at.toISOString().slice(0, 10) === value
}

/** Até quantos alunos cabem num pedido das vagas (o serviço das escolas manda em páginas). */
export const SCHOOL_SEATS_SYNC_MAX = 200
/** O teto das vagas no Members: o mesmo do contrato (`SCHOOL_MAX_SEATS` do `school.ts`). */
const SEATS_MAX = 5_000

/**
 * O contrato como o Members o recebe. `in_force` = ativo ou em aviso; `ended` = encerrado. O
 * rascunho nunca chega (não dá acesso). As datas são dias de São Paulo; o fim é o último dia que
 * vale (`null` = sem fim combinado).
 */
export interface SchoolContractLicenseCommand {
  institutionId: string
  contractId: string
  state: 'in_force' | 'ended'
  seats: number
  startsOn: string
  endsOn: string | null
  /** O contrato tem a Biblioteca Escolar (em alguma turma ou em todas). */
  library: boolean
}

/** Lê o pedido do contrato (ids em minúsculas); fora da forma, `null`. */
export function parseSchoolContractLicenseCommand(
  input: unknown,
): SchoolContractLicenseCommand | null {
  if (!isRecord(input)) return null
  const { institutionId, contractId, state, seats, startsOn, endsOn, library } = input
  if (!isUuid(institutionId) || !isUuid(contractId)) return null
  if (state !== 'in_force' && state !== 'ended') return null
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > SEATS_MAX)
    return null
  if (!isDay(startsOn) || (endsOn !== null && !isDay(endsOn))) return null
  if (endsOn !== null && endsOn < startsOn) return null
  if (typeof library !== 'boolean') return null
  return {
    institutionId: institutionId.toLowerCase(),
    contractId: contractId.toLowerCase(),
    state,
    seats,
    startsOn,
    endsOn,
    library,
  }
}

/**
 * As vagas de um contrato: quem tem vaga agora (`seats`, com a Biblioteca só nas turmas cobertas) e
 * quem perdeu (`releases`). Um perfil não aparece nas duas listas. Repetir o mesmo pedido não muda
 * nada (o Members compara com o que já está gravado).
 */
export interface SchoolSeatsCommand {
  institutionId: string
  contractId: string
  seats: { profileId: string; library: boolean }[]
  releases: string[]
}

/** Lê o pedido das vagas (ids em minúsculas); fora da forma, repetido ou vazio, `null`. */
export function parseSchoolSeatsCommand(input: unknown): SchoolSeatsCommand | null {
  if (!isRecord(input)) return null
  const { institutionId, contractId, seats, releases } = input
  if (!isUuid(institutionId) || !isUuid(contractId)) return null
  if (!Array.isArray(seats) || !Array.isArray(releases)) return null
  if (seats.length + releases.length === 0) return null
  if (seats.length > SCHOOL_SEATS_SYNC_MAX || releases.length > SCHOOL_SEATS_SYNC_MAX) return null
  const seen = new Set<string>()
  const parsedSeats: SchoolSeatsCommand['seats'] = []
  for (const seat of seats) {
    if (!isRecord(seat) || !isUuid(seat.profileId) || typeof seat.library !== 'boolean') return null
    const profileId = seat.profileId.toLowerCase()
    if (seen.has(profileId)) return null
    seen.add(profileId)
    parsedSeats.push({ profileId, library: seat.library })
  }
  const parsedReleases: string[] = []
  for (const id of releases) {
    if (!isUuid(id)) return null
    const profileId = id.toLowerCase()
    if (seen.has(profileId)) return null
    seen.add(profileId)
    parsedReleases.push(profileId)
  }
  return {
    institutionId: institutionId.toLowerCase(),
    contractId: contractId.toLowerCase(),
    seats: parsedSeats,
    releases: parsedReleases,
  }
}

/** A Jornada do professor: a pessoa da equipe com vínculo aceito (`active`) ou que saiu. */
export interface SchoolStaffLicenseCommand {
  institutionId: string
  userId: string
  active: boolean
}

export function parseSchoolStaffLicenseCommand(input: unknown): SchoolStaffLicenseCommand | null {
  if (!isRecord(input)) return null
  const { institutionId, userId, active } = input
  if (!isUuid(institutionId) || !isUuid(userId) || typeof active !== 'boolean') return null
  return { institutionId: institutionId.toLowerCase(), userId: userId.toLowerCase(), active }
}

/** O que o Members fez com as vagas (contagens, sem os ids dos perfis). */
export interface SchoolSeatsReceipt {
  allocated: number
  released: number
  unchanged: number
}

// ── A regra do Zappy da escola, junto das chaves dos pais ───────────────────────────────────

/**
 * Por que a escola desligou a conversa com o Zappy agora:
 * - `faixa`: nas faixas Faísca e Explorador, desligada sempre;
 * - `aula`: nas faixas Construtor, Inventor e Arquiteto (e na Visionário que escolheu assim), só
 *   durante a aula em sala aberta com a janela ligada;
 * - `turma`: na faixa Visionário, a turma desligou;
 * - `indisponivel`: não deu para ler a regra agora (fica desligada até ler).
 */
export const SCHOOL_AI_CHAT_REASONS = ['faixa', 'aula', 'turma', 'indisponivel'] as const
export type SchoolAiChatReason = (typeof SCHOOL_AI_CHAT_REASONS)[number]

export const SCHOOL_AI_CHAT_REASON_LABELS: Readonly<Record<SchoolAiChatReason, string>> = {
  faixa: 'Na sua faixa, a escola deixa o Zappy desligado.',
  aula: 'Na sua escola, o Zappy liga só quando a professora abre a conversa na aula.',
  turma: 'A sua turma está com o Zappy desligado.',
  indisponivel: 'Não deu para conferir a regra da escola agora. Tente de novo daqui a pouco.',
}

/**
 * A regra da escola para a criança que tem vaga numa escola (`null` = não tem escola). A escola só
 * desliga: os pais podem desligar também, e ninguém liga além da regra da escola.
 */
export interface SchoolAiChatControl {
  aiChat: boolean
  rule: SchoolZappyRule | null
  reason: SchoolAiChatReason | null
}

/**
 * Lote F (Família com escola): a vaga da escola do filho como os pais leem, junto das chaves dos pais
 * (`GET /members/parents/children/:profileId/controls`, campo `school`, ausente sem vaga). É a
 * concessão efetiva do perfil na fonte `institution_contract`, não uma conta feita pela conta da
 * família. `aiChat` e `reason` são a regra do Zappy da escola de agora (os pais só desligam além dela).
 *
 * Revisão do lote F: `seatUnavailable` (só `true`, como o `progressUnavailable` das atividades) diz
 * que não deu para ler a vaga agora. O filho pode ter escola ou não; a conversa fica desligada com o
 * motivo `indisponivel` (a mesma porta do Zappy falha fechada) e quem lê nunca conclui "sem escola"
 * nem "com escola".
 */
export interface ParentChildSchoolView {
  aiChat: boolean
  reason: SchoolAiChatReason | null
  seatUnavailable?: true
}

/** A vaga que não deu para ler (revisão do lote F): desligada, `indisponivel`, sem dizer se há escola. */
export const PARENT_CHILD_SCHOOL_UNAVAILABLE: Readonly<ParentChildSchoolView> = Object.freeze({
  aiChat: false,
  reason: 'indisponivel',
  seatUnavailable: true,
})

/** Lê o campo `school` das chaves dos pais; ausente ou fora da forma, `null` (sem vaga ou sem leitura). */
export function parseParentChildSchool(input: unknown): ParentChildSchoolView | null {
  if (!isRecord(input)) return null
  const { aiChat, reason, seatUnavailable } = input
  if (typeof aiChat !== 'boolean') return null
  if (reason !== null && !(SCHOOL_AI_CHAT_REASONS as readonly unknown[]).includes(reason))
    return null
  if (seatUnavailable !== undefined) {
    // A vaga não lida só vale desligada e com o motivo de indisponível.
    if (seatUnavailable !== true || aiChat || reason !== 'indisponivel') return null
    return { aiChat: false, reason: 'indisponivel', seatUnavailable: true }
  }
  return { aiChat, reason: reason as SchoolAiChatReason | null }
}

/** A regra da escola deixa a conversa com IA? Sem o campo (Members antigo ou sem escola), deixa. */
export function schoolAllowsAiChat(
  body: { readonly schoolControls?: { readonly aiChat?: boolean } | null } | null | undefined,
): boolean {
  return body?.schoolControls?.aiChat !== false
}

const GRADE = /^(ef[1-9]|em[1-3])$/

/**
 * O código do 404 de `POST /institutions/internal/class-sessions/status` quando o perfil não tem
 * matrícula ativa numa turma da escola. Só ele quer dizer "sem regra da escola"; qualquer outro 404
 * (a borda sem as rotas do serviço das escolas, por exemplo) é regra indisponível (desligada).
 */
export const SCHOOL_PROFILE_NOT_IN_CLASS = 'SCHOOL_PROFILE_NOT_IN_CLASS'

/** O corpo de erro é o 404 de "fora da turma" do serviço das escolas (`{error:{code}}`)? */
export function isSchoolProfileNotInClass(input: unknown): boolean {
  const error = isRecord(input) ? input.error : null
  return isRecord(error) && error.code === SCHOOL_PROFILE_NOT_IN_CLASS
}

/**
 * Lê a resposta de `POST /institutions/internal/class-sessions/status` (`{status}`); fora da forma,
 * `null` (quem lê trata como regra indisponível, nunca como liberada).
 */
export function parseSchoolClassSessionStatus(input: unknown): SchoolClassSessionStatusView | null {
  const status = isRecord(input) ? input.status : null
  if (!isRecord(status)) return null
  const {
    institutionId,
    classId,
    grade,
    ageBand,
    zappy,
    open,
    sessionId,
    closesAt,
    zappyWindow,
    zappyOn,
  } = status
  if (!isUuid(institutionId) || !isUuid(classId)) return null
  if (typeof grade !== 'string' || !GRADE.test(grade) || !isSchoolZappyRule(zappy)) return null
  // Trilhas por faixa (U3): a faixa da turma. O serviço das escolas anterior ainda não a manda (na
  // janela da publicação, os dois sobem juntos): vale a faixa sugerida pelo ano escolar, a mesma
  // que a turma ganhou na migração. A faixa que vem e não é de turma é resposta torta.
  if (ageBand !== undefined && !isSchoolClassAgeBand(ageBand)) return null
  if (typeof open !== 'boolean' || typeof zappyWindow !== 'boolean' || typeof zappyOn !== 'boolean')
    return null
  if (sessionId !== null && !isUuid(sessionId)) return null
  if (closesAt !== null && typeof closesAt !== 'string') return null
  return {
    institutionId: institutionId.toLowerCase(),
    classId: classId.toLowerCase(),
    grade: grade as InstitutionGrade,
    ageBand: ageBand ?? suggestedSchoolClassAgeBand(grade as InstitutionGrade),
    zappy,
    open,
    sessionId: sessionId === null ? null : sessionId.toLowerCase(),
    closesAt,
    zappyWindow,
    zappyOn,
  }
}

/**
 * A regra da escola para a criança, a partir do estado da turma em cada escola em que ela tem vaga
 * (`null` = não deu para ler). Vale a mais restrita: uma escola que desliga, desliga.
 */
function bandTurnsZappyOff(band: SchoolClassAgeBand): boolean {
  return (SCHOOL_ZAPPY_OFF_BANDS as readonly SchoolClassAgeBand[]).includes(band)
}

export function schoolAiChatControl(
  statuses: readonly (SchoolClassSessionStatusView | null)[],
): SchoolAiChatControl {
  if (statuses.length === 0) return { aiChat: true, rule: null, reason: null }
  let rule: SchoolZappyRule | null = null
  for (const status of statuses) {
    if (!status) return { aiChat: false, rule, reason: 'indisponivel' }
    rule = status.zappy
    if (status.zappyOn) continue
    const reason: SchoolAiChatReason = bandTurnsZappyOff(status.ageBand)
      ? 'faixa'
      : status.zappy === 'desligado'
        ? 'turma'
        : 'aula'
    return { aiChat: false, rule: status.zappy, reason }
  }
  return { aiChat: true, rule, reason: null }
}
