/**
 * A área das instituições na comunidade adulta, o cartão do plano da criança e o acompanhamento que
 * a família vê (Famílias e Escolas, lote 19, telas E2, E3, E4, E5, E6 e B10). Contrato em
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 12 e 14.4: o serviço
 * `institutions`, o members, o auth, a borda, o member-shell, a comunidade adulta e o Kids
 * programam contra estes nomes.
 *
 * - No lote 19 a área é das clínicas e dos projetos parceiros, para a coordenação e o profissional
 *   (regras adotadas 90 a 93). Quem tem só vínculo de escola não vê nada novo.
 * - A coordenação nunca vê o plano, os fatos, o posto nem pagamento (regra adotada 103); o
 *   profissional vê só as crianças que atende (104). As vistas daqui já nascem nessas formas.
 * - As frases dinâmicas moram aqui (seção 12): nenhuma usa artigo ou pronome para a criança ou o
 *   profissional ("com Camila L.", "de Theo"), nem travessão, nem a palavra IA. A instituição vai
 *   por `institutionPhrase` e por `institutionPhraseLower`. Os dias e as horas são de São Paulo.
 *
 * ⚠️ Este arquivo é reexportado no FIM do `index.ts` e importa VALORES de lá (o mesmo ciclo do
 * `walls.ts`): nada do `./index` é lido no nível do módulo, só dentro das funções, e as constantes
 * daqui são literais. Do `./assignments` só TIPOS (a frase do andamento vem pelo `./index`, dentro
 * da função). O subpath roda no navegador: sem zod, e a lista dos postos é literal
 * (`AREA_JOURNEY_LEVELS`, com teste de igualdade com a da Jornada) para não puxar a Jornada.
 */

import type { JourneyLevelSlug } from '../journey'
import type {
  LessonEvidenceResponse,
  LessonEvidenceTimelineEvent,
  LessonEvidenceTimelineKind,
} from '../lesson-sets'
import { isSkillId, SKILL_IDS, SKILLS, type SkillId, skillTimesLabel } from '../skills'
import { saoPauloDayKey, saoPauloMidnight } from '../time'
import type {
  AssignmentLessonProgress,
  AssignmentLessonRef,
  AssignmentPhase,
  AssignmentRecipientFacts,
  AssignmentView,
} from './assignments'
import {
  assignmentProgressSentence,
  type InstitutionKind,
  type InstitutionLinkClaim,
  type InstitutionStatus,
  institutionPhrase,
  normalizeInvitationEmail,
  shortPersonName,
} from './index'

// ── Quem tem a área (regras adotadas 90 a 93) ───────────────────────────────────────────────

export const INSTITUTION_AREA_KINDS = [
  'clinica',
  'parceira',
] as const satisfies readonly InstitutionKind[]
export type InstitutionAreaKind = (typeof INSTITUTION_AREA_KINDS)[number]

export const INSTITUTION_AREA_ROLES = ['coordenacao', 'profissional'] as const
export type InstitutionAreaRole = (typeof INSTITUTION_AREA_ROLES)[number]

export function isInstitutionAreaKind(value: unknown): value is InstitutionAreaKind {
  return typeof value === 'string' && (INSTITUTION_AREA_KINDS as readonly string[]).includes(value)
}

/** Acréscimo ao contrato: a leitura do papel da área (cabeçalho, guarda das vistas). */
export function isInstitutionAreaRole(value: unknown): value is InstitutionAreaRole {
  return typeof value === 'string' && (INSTITUTION_AREA_ROLES as readonly string[]).includes(value)
}

export interface InstitutionAreaLink {
  institutionId: string
  kind: InstitutionAreaKind
  role: InstitutionAreaRole
}

/**
 * Um por instituição, na ordem dos vínculos; com os dois papéis, `coordenacao` (regra adotada 93).
 * Escola, aluno, gestão e professor ficam de fora. Os ids saem minúsculos.
 */
export function institutionAreaLinks(
  claims: readonly InstitutionLinkClaim[] | undefined,
): InstitutionAreaLink[] {
  if (!claims) return []
  const out: InstitutionAreaLink[] = []
  const at = new Map<string, number>()
  for (const claim of claims) {
    if (!isInstitutionAreaKind(claim.k) || !isInstitutionAreaRole(claim.r)) continue
    const institutionId = claim.i.toLowerCase()
    const index = at.get(institutionId)
    if (index === undefined) {
      at.set(institutionId, out.length)
      out.push({ institutionId, kind: claim.k, role: claim.r })
      continue
    }
    const current = out[index]
    if (current !== undefined && claim.r === 'coordenacao')
      out[index] = { ...current, role: claim.r }
  }
  return out
}

export type AreaMenuItemId = 'inicio' | 'criancas' | 'profissionais' | 'vagas' | 'planos'
export interface AreaMenuItem {
  id: AreaMenuItemId
  label: string
  /** Somado a `/instituicao/<id>`. */
  path: '' | '/criancas' | '/profissionais' | '/vagas' | '/planos'
}

/** Os menus da tabela 1.1: só o que funciona no lote 19. */
export const AREA_MENU: Readonly<Record<InstitutionAreaRole, readonly AreaMenuItem[]>> = {
  coordenacao: [
    { id: 'inicio', label: 'Início', path: '' },
    { id: 'criancas', label: 'Crianças', path: '/criancas' },
    { id: 'profissionais', label: 'Profissionais', path: '/profissionais' },
    { id: 'vagas', label: 'Vagas', path: '/vagas' },
  ],
  profissional: [
    { id: 'inicio', label: 'Início', path: '' },
    { id: 'criancas', label: 'Crianças', path: '/criancas' },
    { id: 'planos', label: 'Planos combinados', path: '/planos' },
  ],
}

/** `null` (a visita da equipe) = o da coordenação. */
export function areaMenuFor(role: InstitutionAreaRole | null): readonly AreaMenuItem[] {
  return AREA_MENU[role ?? 'coordenacao']
}

/** A janela da visita da equipe depois da entrada registrada no Admin (regra adotada 109). */
export const STAFF_VISIT_WINDOW_MINUTES = 120
export const AREA_CHILDREN_MAX = 200
export const AREA_PREVIEW_ROWS = 3
export const AREA_PROGRESS_MAX_GROUPS = 10
/** "Parou": tantos minutos sem verificar depois de uma verificação que não cumpriu tudo. */
export const AREA_STOP_GAP_MINUTES = 30
export const CHILD_PLAN_CACHE_MS = 60_000
/** Os postos da Jornada, na ordem (literal: o teste confere com `JOURNEY_LEVEL_SLUGS`). */
export const AREA_JOURNEY_LEVELS = [
  'noob',
  'coder',
  'hacker',
  'explorer',
  'elite',
  'architect',
  'champion',
  'god',
] as const satisfies readonly JourneyLevelSlug[]
export type AreaJourneyLevel = (typeof AREA_JOURNEY_LEVELS)[number]

// ── Vistas da área ──────────────────────────────────────────────────────────────────────────

export interface InstitutionSpaceSummaryView {
  id: string
  name: string
  kind: InstitutionAreaKind
  status: InstitutionStatus
  /** `null` = visita da equipe. */
  role: InstitutionAreaRole | null
  visit: { at: string; until: string } | null
  /** O nome de quem vê (o `x-auth-user-name`), para a saudação. */
  viewerName: string | null
}

export type AreaProfessionalStatus = 'pending' | 'expired' | 'active'
export interface InstitutionProfessionalRowView {
  invitationId: string
  status: AreaProfessionalStatus
  /** Nome curto do aceite; `null` no convite. */
  name: string | null
  /** Só no convite pendente ou vencido. */
  email: string | null
  invitedAt: string
  expiresAt: string
  acceptedAt: string | null
  children: number
  plansActive: number
}
/** `ref` = id do convite aceito (o mesmo do Lote 14). */
export interface InstitutionProfessionalOption {
  ref: string
  shortName: string
}
export interface InstitutionProfessionalsView {
  professionals: InstitutionProfessionalRowView[]
  /** Coordenação numa instituição que recebe pessoas (`institutionReceivesPeople`); `false` na visita. */
  canInvite: boolean
}

export interface InstitutionChildRowView {
  enrollmentId: string
  profileId: string
  name: string
  age: number | null
  confirmedAt: string
  professional: { ref: string | null; shortName: string; active: boolean } | null
  /** A fase do plano aberto (rascunho ou ativa); `null` sem plano aberto. */
  planPhase: AssignmentPhase | null
}
export interface InstitutionAttendedChildView {
  profileId: string
  name: string
  age: number | null
  confirmedAt: string
  plan: null | {
    id: string
    status: 'rascunho' | 'ativa'
    objective: string | null
    weeklyLessons: number | null
    createdAt: string
    passedAt: string | null
    reviewOn: string | null
    reviewDue: boolean
    lessonsTotal: number | null
    lessonsDone: number | null
    lessonsThisWeek: number | null
  }
}
export type InstitutionChildrenView =
  | {
      role: 'coordenacao'
      visit: boolean
      children: InstitutionChildRowView[]
      /** Vazio na visita. */
      professionals: InstitutionProfessionalOption[]
      truncated: boolean
    }
  | {
      role: 'profissional'
      children: InstitutionAttendedChildView[]
      truncated: boolean
      progressUnavailable: boolean
    }

export const AREA_ATTENTION_KINDS = [
  'mural-desligado',
  'sem-profissional',
  'profissional-saiu',
  'convite-vencido',
  'cortesia-livre',
] as const
export type AreaAttentionKind = (typeof AREA_ATTENTION_KINDS)[number]
export interface InstitutionOverviewView {
  institution: {
    id: string
    name: string
    kind: InstitutionAreaKind
    status: InstitutionStatus
    /** AAAA-MM do `created_at`. */
    since: string
  }
  counts: { children: number; plansActive: number; waitingPlan: number; professionals: number }
  professionals: InstitutionProfessionalRowView[]
  children: InstitutionChildRowView[]
  attention: { kind: AreaAttentionKind; count: number }[]
  code: string | null
  payingFamilies: { count: number; countedOn: string | null } | null
}

export interface InstitutionChildFileView {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  child: {
    profileId: string
    enrollmentId: string
    name: string
    age: number | null
    level: AreaJourneyLevel | null
    authorizedAt: string
    confirmedAt: string
  }
  plan: null | {
    assignment: AssignmentView
    facts: AssignmentRecipientFacts | null
    lessons: AssignmentLessonProgress[]
  }
  week: null | { since: string; events: LessonEvidenceTimelineEvent[]; truncated: boolean }
  skills: null | { month: string; counts: { skill: SkillId; times: number }[] }
  progressUnavailable: boolean
}

export interface SpaceInviteInput {
  email: string
}
export interface AssignProfessionalInput {
  professionalRef: string | null
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** O corpo do convite pelo espaço: o e-mail normalizado (`normalizeInvitationEmail`); o papel é fixo. */
export function parseSpaceInviteInput(input: unknown): SpaceInviteInput | null {
  if (!isRecord(input) || typeof input.email !== 'string') return null
  const email = normalizeInvitationEmail(input.email)
  return email === null ? null : { email }
}

/**
 * O corpo de "Escolher quem atende": `professionalRef` presente, `null` ("Ainda não sei") ou o uuid
 * do convite aceito (minúsculo). Ausente ou torto = `null` (400).
 */
export function parseAssignProfessionalInput(input: unknown): AssignProfessionalInput | null {
  if (!isRecord(input) || !('professionalRef' in input)) return null
  const ref = input.professionalRef
  if (ref === null) return { professionalRef: null }
  return isUuid(ref) ? { professionalRef: ref.toLowerCase() } : null
}

// ── A criança e a família (regras adotadas 106 e 107) ───────────────────────────────────────

export const CHILD_PLAN_LESSON_STATES = [
  'feita_na_semana',
  'feita',
  'sua_vez',
  'depois',
  'fora_do_ar',
] as const
export type ChildPlanLessonState = (typeof CHILD_PLAN_LESSON_STATES)[number]
export interface ChildPlanCardView {
  planId: string
  institution: { name: string; kind: InstitutionAreaKind }
  professionalShortName: string | null
  objective: string
  lessonSetTitle: string
  course: { id: string; title: string }
  weeklyLessons: number | null
  lessons: {
    id: string
    number: number | null
    title: string
    /** `null` sem as evidências. */
    state: ChildPlanLessonState | null
  }[]
  nextLessonId: string | null
  lessonsThisWeek: number | null
  progressUnavailable: boolean
}

/** Instante ISO em ms; `null` ausente ou ilegível. */
function instantMs(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : null
}

/**
 * As aulas do retrato com o estado, na ordem do retrato (a repetida entra uma vez):
 * - sem as evidências (`evidence` ou `facts` nulos), todas com `state: null`;
 * - a aula ausente da evidência ou fora do ar: `fora_do_ar` (não conta);
 * - concluída até o corte: `feita_na_semana` (desde `weekStart`) ou `feita`;
 * - a primeira por fazer é `sua_vez`; as outras, `depois`.
 */
export function childPlanLessonStates(input: {
  lessons: readonly AssignmentLessonRef[]
  facts: AssignmentRecipientFacts | null
  evidence: LessonEvidenceResponse | null
  profileId: string
  weekStart: Date
}): ChildPlanCardView['lessons'] {
  const { evidence } = input
  const unavailable = evidence === null || input.facts === null
  const onAir = new Map(
    (evidence?.lessons ?? []).map((lesson) => [lesson.lessonId.toLowerCase(), lesson.available]),
  )
  const profileId = input.profileId.toLowerCase()
  const profile = evidence?.profiles.find((p) => p.profileId.toLowerCase() === profileId)
  const done = new Map(
    (profile?.lessons ?? []).map((lesson) => [lesson.lessonId.toLowerCase(), lesson.completedAt]),
  )
  const untilMs = instantMs(evidence?.until) ?? Number.POSITIVE_INFINITY
  const weekStartMs = input.weekStart.getTime()
  const out: ChildPlanCardView['lessons'] = []
  const seen = new Set<string>()
  let turnGiven = false
  for (const ref of input.lessons) {
    const id = ref.id.toLowerCase()
    if (seen.has(id)) continue
    seen.add(id)
    const base = { id: ref.id, number: ref.number, title: ref.title }
    if (unavailable) {
      out.push({ ...base, state: null })
      continue
    }
    if (onAir.get(id) !== true) {
      out.push({ ...base, state: 'fora_do_ar' })
      continue
    }
    const completedAt = instantMs(done.get(id))
    if (completedAt !== null && completedAt <= untilMs) {
      out.push({ ...base, state: completedAt >= weekStartMs ? 'feita_na_semana' : 'feita' })
      continue
    }
    out.push({ ...base, state: turnGiven ? 'depois' : 'sua_vez' })
    turnGiven = true
  }
  return out
}

export interface FamilyPlanView {
  id: string
  objective: string
  lessonSetTitle: string
  weeklyLessons: number | null
  passedAt: string
  reviewOn: string | null
  lessonsTotal: number | null
  lessonsDone: number | null
  lessonsThisWeek: number | null
  progressUnavailable: boolean
}
export interface EnrollmentFollowUpView {
  enrollmentId: string
  institution: { name: string; kind: InstitutionAreaKind }
  child: { profileId: string; name: string }
  professional: { shortName: string } | null
  coordination: { shortName: string }[]
  authorizedAt: string
  plan: FamilyPlanView | null
}

// ── As leituras do institutions no auth e no members ────────────────────────────────────────

export const PROFILE_AGES_MAX = 60
export interface ProfileAgesRequest {
  profileIds: string[]
}
export interface ProfileAgesResponse {
  ages: { profileId: string; age: number | null }[]
}

/** 1 a `max` uuids sem repetir (também em maiúsculas); devolve minúsculos. */
function profileIdList(raw: unknown, max: number): string[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > max || !raw.every(isUuid)) return null
  const ids = raw.map((id) => id.toLowerCase())
  return new Set(ids).size === ids.length ? ids : null
}

/**
 * Uma linha por perfil pedido, nenhum a mais: perfil não pedido, repetido ou faltando = `null`;
 * fora de ordem volta na ordem pedida. `read` devolve `undefined` quando o valor está torto.
 */
function rowsInRequestedOrder<T>(
  raw: unknown,
  profileIds: readonly string[],
  read: (item: Record<string, unknown>) => T | undefined,
): { profileId: string; value: T }[] | null {
  const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
  if (!Array.isArray(raw) || raw.length !== ids.length) return null
  const byId = new Map<string, T>()
  for (const item of raw) {
    if (!isRecord(item) || typeof item.profileId !== 'string') return null
    const id = item.profileId.toLowerCase()
    if (!ids.includes(id) || byId.has(id)) return null
    const value = read(item)
    if (value === undefined) return null
    byId.set(id, value)
  }
  const out: { profileId: string; value: T }[] = []
  for (const id of ids) {
    if (!byId.has(id)) return null
    out.push({ profileId: id, value: byId.get(id) as T })
  }
  return out
}

/** O corpo de `POST /auth/internal/profiles/ages`: 1 a 60 uuids sem repetir; campo a mais é ignorado. */
export function parseProfileAgesRequest(input: unknown): ProfileAgesRequest | null {
  if (!isRecord(input)) return null
  const profileIds = profileIdList(input.profileIds, PROFILE_AGES_MAX)
  return profileIds === null ? null : { profileIds }
}

/**
 * Perfil não pedido, repetido ou faltando = `null`; volta na ordem pedida. A idade é um inteiro de
 * 0 a 150 ou `null`; outra coisa recusa. Remonta campo a campo (nada além de `profileId` e `age`).
 */
export function parseProfileAgesResponse(
  input: unknown,
  profileIds: readonly string[],
): ProfileAgesResponse | null {
  if (!isRecord(input)) return null
  const rows = rowsInRequestedOrder(input.ages, profileIds, (item): number | null | undefined => {
    const age = item.age
    if (age === null) return null
    return typeof age === 'number' && Number.isSafeInteger(age) && age >= 0 && age <= 150
      ? age
      : undefined
  })
  return rows === null
    ? null
    : { ages: rows.map((r) => ({ profileId: r.profileId, age: r.value })) }
}

/** `AAAA-MM-DD` de verdade (31/02 não é dia). */
function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const noon = Date.parse(`${value}T12:00:00.000Z`)
  return Number.isFinite(noon) && new Date(noon).toISOString().slice(0, 10) === value
}

/**
 * Anos completos no dia de São Paulo `dayKey` (AAAA-MM-DD); data torta ou futura = `null`. Quem
 * nasceu em 29 de fevereiro faz aniversário em 1º de março nos anos que não são bissextos.
 */
export function ageOnDay(birthDate: string, dayKey: string): number | null {
  if (!isDayKey(birthDate) || !isDayKey(dayKey) || birthDate > dayKey) return null
  const part = (day: string, from: number, to: number) => Number(day.slice(from, to))
  const birthday = part(birthDate, 5, 7) * 100 + part(birthDate, 8, 10)
  const today = part(dayKey, 5, 7) * 100 + part(dayKey, 8, 10)
  return part(dayKey, 0, 4) - part(birthDate, 0, 4) - (today < birthday ? 1 : 0)
}

export const JOURNEY_LEVELS_MAX = 60
export interface JourneyLevelsRequest {
  profileIds: string[]
}
export interface JourneyLevelsResponse {
  levels: { profileId: string; level: AreaJourneyLevel | null }[]
}

function isAreaJourneyLevel(value: unknown): value is AreaJourneyLevel {
  return typeof value === 'string' && (AREA_JOURNEY_LEVELS as readonly string[]).includes(value)
}

/** O corpo de `POST /members/internal/journey-levels`: 1 a 60 uuids sem repetir. */
export function parseJourneyLevelsRequest(input: unknown): JourneyLevelsRequest | null {
  if (!isRecord(input)) return null
  const profileIds = profileIdList(input.profileIds, JOURNEY_LEVELS_MAX)
  return profileIds === null ? null : { profileIds }
}

/** Como a das idades: o posto é um da Jornada ou `null`; posto fora da lista recusa. */
export function parseJourneyLevelsResponse(
  input: unknown,
  profileIds: readonly string[],
): JourneyLevelsResponse | null {
  if (!isRecord(input)) return null
  const rows = rowsInRequestedOrder(
    input.levels,
    profileIds,
    (item): AreaJourneyLevel | null | undefined => {
      const level = item.level
      if (level === null) return null
      return isAreaJourneyLevel(level) ? level : undefined
    },
  )
  return rows === null
    ? null
    : { levels: rows.map((r) => ({ profileId: r.profileId, level: r.value })) }
}

// ── Frases (seção 12) ───────────────────────────────────────────────────────────────────────

/** As frases fixas da comunidade adulta (12.2). */
export const AREA_TEXTS = {
  // Login e aceite
  loginNotice:
    'Entre com o e-mail da sua conta no Sistema Zero. Depois de entrar, você vai para a área da instituição.',
  acceptTitle: 'Convite aceito',
  acceptOpenArea: 'Abrir a área da instituição',
  acceptGoCommunity: 'Ir para a Comunidade',
  acceptGoHome: 'Ir para o Início',
  // Menu e moldura
  navFallback: 'Área da instituição',
  switchInstitution: 'Trocar de instituição',
  communityLink: 'Comunidade Sistema Zero',
  roleCoordination: 'Coordenação',
  roleProfessional: 'Profissional',
  roleTeam: 'Equipe do Sistema Zero',
  menu: 'Menu',
  statusPreparando:
    'As famílias ainda não entram pelo código: a equipe do Sistema Zero libera a entrada combinando com vocês.',
  statusPausada:
    'O espaço está pausado: dá para ver tudo, mas não combinar planos nem convidar pessoas.',
  statusEncerrada: 'O espaço foi encerrado: dá para ver, mas nada muda mais.',
  // Escolher a instituição e as recusas
  chooseTitle: 'Em qual instituição você quer entrar?',
  chooseText: 'Você trabalha em mais de uma. Escolha agora; dá para trocar depois, pelo menu.',
  chooseGoCommunity: 'Ir para a Comunidade Sistema Zero',
  noAreaTitle: 'Esta área é de quem trabalha numa instituição parceira',
  noAreaText:
    'Se você recebeu um convite, abra o link do e-mail para aceitar. Se aceitou agora há pouco, saia e entre de novo.',
  noAreaBack: 'Voltar para a Comunidade',
  teamWithoutVisit:
    'Para abrir o espaço de uma instituição, registre a entrada no Admin, com o motivo. A entrada vale por 2 horas.',
  readFailed: 'Não foi possível abrir agora.',
  retry: 'Tentar de novo',
  back: 'Voltar',
  // E2, Início da coordenação
  invite: 'Convidar profissional',
  copyFamilyLink: 'Copiar o link das famílias',
  linkCopied: 'Link copiado.',
  countPlansActive: 'com o plano combinado em andamento',
  countWaitingPlan: 'esperando o plano combinado',
  professionalsTitle: 'Profissionais',
  seeAll: 'Ver todos',
  columnProfessional: 'Profissional',
  columnChildren: 'Crianças',
  columnPlans: 'Planos combinados',
  noPlansActive: 'Nenhum em andamento',
  inviteExpired: 'Convite vencido',
  childrenTitle: 'Crianças',
  columnChild: 'Criança',
  columnSituation: 'Situação',
  columnPlan: 'Plano combinado',
  // "ela" é a família, nunca a criança.
  overviewFootnote:
    'Você vê os profissionais, as crianças e a situação de cada criança. Os pagamentos de cada família ficam só com ela e com o Sistema Zero.',
  attentionTitle: 'Precisa de você',
  codeTitle: 'Código das famílias',
  noCode: 'Sem código ativo agora. Fale com a equipe do Sistema Zero para criar um.',
  vagasTitle: 'Vagas',
  vagasFirstCount: 'A primeira contagem sai amanhã de manhã.',
  vagasLink: 'Ver vagas e famílias',
  // Crianças (coordenação)
  noProfessional: 'Ainda sem profissional',
  planActive: 'Em andamento',
  planDraft: 'Rascunho',
  planNone: 'Ainda não',
  chooseProfessional: 'Escolher quem atende',
  dontKnowYet: 'Ainda não sei',
  save: 'Salvar',
  removeChild: 'Tirar do espaço',
  // "ela" é a família, nunca a criança.
  childrenFootnote:
    'Você vê os profissionais, as crianças e a situação de cada criança. O plano e os fatos de cada criança ficam com o profissional e com a família. Os pagamentos de cada família ficam só com ela e com o Sistema Zero.',
  childrenEmpty: 'Nenhuma criança entrou pelo código ainda.',
  // Profissionais
  inviteEmailLabel: 'E-mail do profissional',
  inviteSend: 'Mandar o convite',
  inviteNote:
    'O convite vale por 14 dias. A pessoa entra com a conta que já tem no Sistema Zero ou cria uma.',
  inviteEmailFailed: 'Convite criado, mas o e-mail não saiu. Use Reenviar o convite em instantes.',
  resendInvite: 'Reenviar o convite',
  revokeInvite: 'Cancelar o convite',
  removeProfessional: 'Tirar da equipe',
  professionalsEmpty: 'Nenhum profissional na equipe ainda. Convide o primeiro.',
  notReceivingPeople: 'Esta instituição não está recebendo pessoas agora.',
  // Vagas e famílias (E6)
  vagasPageTitle: 'Vagas e famílias',
  joinedByCode: 'Quem entrou pelo código',
  columnJoinedAt: 'Entrou em',
  joinedNote:
    'Tirar do espaço encerra o acompanhamento em até 15 minutos. O plano da família não muda.',
  courtesyTitle: 'Plano de cortesia',
  courtesyContinuation:
    'Quando chegar a 20, você indica aqui a família da criança que vai receber.',
  courtesyEmailLabel: 'E-mail do responsável',
  courtesyChildLabel: 'Como a criança é chamada',
  courtesySubmit: 'Indicar e mandar o e-mail',
  muralProject: 'O mural do projeto está ligado para as crianças com vínculo.',
  visitVagas:
    'A equipe do Sistema Zero vê o plano de cortesia e o mural na página da instituição, no Admin.',
  // Início do profissional
  nothingWaiting: 'Nada esperando você agora.',
  seeAttended: 'Ver as crianças que você atende',
  combinePlan: 'Combinar o plano',
  continuePlan: 'Continuar o plano',
  reviewPlan: 'Rever o plano',
  // E4 e a ficha
  attendedTitle: 'Crianças que você atende',
  notSeenTitle: 'O que você não vê',
  notSeenText:
    'O que a criança faz fora do plano, a escola, o tempo de uso e os pagamentos da família.',
  attendedEmpty: 'Nenhuma criança com você ainda. A coordenação escolhe quem atende cada criança.',
  noPlanYet: 'Ainda sem plano combinado',
  planDraftLine: 'Plano em rascunho',
  combinedToday: 'Combinado hoje',
  planTitle: 'Plano combinado',
  labelObjective: 'Objetivo, nas palavras da família',
  labelRhythm: 'Ritmo',
  labelLessons: 'Aulas',
  labelReviewOn: 'Rever o plano em',
  noRhythm: 'Sem ritmo combinado',
  weekFactsTitle: 'Fatos desta semana',
  weekFactsEmpty: 'Nenhum registro nas aulas do plano nesta semana.',
  weekFactsTruncated: 'Mostramos os registros mais recentes da semana.',
  weekFactsUnavailable: 'Não foi possível ler os fatos da semana agora.',
  skillsTitle: 'Habilidades em foco neste mês',
  skillsNone: 'Ainda nenhuma vez neste mês.',
  summaryTitle: 'Resumo da semana',
  summaryExport: 'Exportar o resumo da semana',
  progressUnavailable: 'Não foi possível ler o andamento agora.',
  // E3
  trail: 'Crianças',
  step1Title: '1. O objetivo, nas palavras da família',
  objectiveLabel: 'O que vocês combinaram',
  step2Text:
    'São os mesmos conjuntos de aulas que as escolas usam, preparados pela equipe do Sistema Zero.',
  lessonSetsEmpty:
    'Nenhum conjunto de aulas disponível agora. A equipe do Sistema Zero monta os conjuntos no Admin.',
  step3Title: '3. O ritmo',
  rhythmLabel: 'Quantas aulas por semana',
  reviewOnLabel: 'Rever o plano em (opcional)',
  // "Ele" é o plano.
  planNote:
    'O plano não tem prazo de entrega nem nota. Ele mostra o ritmo combinado e o que foi feito.',
  step4Title: '4. Habilidades em foco',
  step4Text: 'Escolha até três. Você vê os registros delas com mais destaque.',
  focusMax: 'Escolha até três.',
  summaryBox: 'Resumo',
  summaryObjective: 'Objetivo',
  summaryWhat: 'O quê',
  summaryRhythm: 'Ritmo',
  summaryFocus: 'Em foco',
  notChosen: 'Ainda não escolhido',
  saveForLater: 'Salvar para depois',
  discardDraft: 'Descartar o rascunho',
  saveChanges: 'Salvar as mudanças',
  endPlan: 'Encerrar o plano',
  lessonSetFixed:
    'O conjunto de aulas não muda depois de combinado. Para trocar, encerre este plano e combine outro.',
  whoKnowsTitle: 'Quem fica sabendo',
  notPlanTitle: 'O que o plano não é',
  discardTitle: 'Descartar o rascunho?',
  discardText: 'O rascunho some. Nada muda para a família.',
  discard: 'Descartar',
  planSavedDraft: 'Plano salvo como rascunho. Só você vê.',
  changesSaved: 'Mudanças salvas.',
  planEnded: 'Plano encerrado.',
  draftDiscarded: 'Rascunho descartado.',
  // Planos combinados
  plansTitle: 'Planos combinados',
  plansText: 'Os planos das crianças que você atende.',
  tabOpen: 'Em andamento',
  tabClosed: 'Encerrados',
  plansOpenEmpty: 'Nenhum plano em andamento.',
  plansClosedEmpty: 'Nenhum plano encerrado.',
  // Erros das telas e a exportação
  actionFailed: 'Não foi possível concluir agora. Tente de novo em instantes.',
  impersonationForbidden: 'Esta ação exige a sua própria conta, sem sessão de suporte.',
  exportWithoutPlan: 'Esta criança não tem plano em andamento.',
} as const satisfies Readonly<Record<string, string>>

/** As frases fixas da área dos pais (12.3: B10, "Quem acompanha" e o bloco do plano). */
export const FOLLOW_UP_TEXTS = {
  back: 'Início',
  peopleTitle: 'Quem são as pessoas com acesso',
  noProfessional:
    'Ainda sem profissional escolhido. A coordenação escolhe quem atende, e o nome aparece aqui.',
  end: 'Encerrar o acompanhamento',
  cardTitle: 'Quem acompanha',
  planTitle: 'Plano combinado',
  roleProfessional: 'Profissional',
  roleCoordination: 'Coordenação',
  progressUnavailable: 'Não foi possível ler o andamento agora.',
} as const satisfies Readonly<Record<string, string>>

/** As frases fixas do cartão do plano no Início da criança (12.3). */
export const CHILD_PLAN_TEXTS = {
  greeting: 'Você tem um plano combinado.',
  allDone: 'Você fez todas as aulas do plano!',
  continueLesson: 'Continuar a aula',
  stateFeitaNaSemana: 'Feita nesta semana!',
  stateFeita: 'Feita',
  stateSuaVez: 'É a sua vez.',
  stateDepois: 'Vem depois.',
  stateForaDoAr: 'Saiu do ar',
} as const satisfies Readonly<Record<string, string>>

const CHILD_PLAN_STATE_TEXTS: Readonly<Record<ChildPlanLessonState, string>> = {
  feita_na_semana: CHILD_PLAN_TEXTS.stateFeitaNaSemana,
  feita: CHILD_PLAN_TEXTS.stateFeita,
  sua_vez: CHILD_PLAN_TEXTS.stateSuaVez,
  depois: CHILD_PLAN_TEXTS.stateDepois,
  fora_do_ar: CHILD_PLAN_TEXTS.stateForaDoAr,
}

const AREA_KIND_NOUNS: Readonly<
  Record<InstitutionAreaKind, Readonly<Record<'A' | 'a' | 'da' | 'pela', string>>>
> = {
  clinica: { A: 'A clínica', a: 'a clínica', da: 'da clínica', pela: 'pela clínica' },
  parceira: { A: 'O projeto', a: 'o projeto', da: 'do projeto', pela: 'pelo projeto' },
}

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** Pelo `getUTCDay` do meio-dia do dia civil (0 = domingo). */
const WEEKDAY_LABELS = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
] as const
const WEEKDAY_IN = [
  'no domingo',
  'na segunda',
  'na terça',
  'na quarta',
  'na quinta',
  'na sexta',
  'no sábado',
] as const

/** Ordinais femininos por extenso (verificação, tentativa), até a décima. */
const ORDINALS = [
  'primeira',
  'segunda',
  'terceira',
  'quarta',
  'quinta',
  'sexta',
  'sétima',
  'oitava',
  'nona',
  'décima',
] as const

const DAY_MS = 24 * 60 * 60 * 1000
const STOP_GAP_MS = AREA_STOP_GAP_MINUTES * 60 * 1000

const SAO_PAULO_CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Aparado e com os espaços juntados (nomes que entram no meio de uma frase). */
function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

/** O dia de São Paulo do instante (ms). */
function dayOf(ms: number): string {
  return saoPauloDayKey(new Date(ms))
}

function weekdayOf(day: string): number {
  return new Date(`${day}T12:00:00.000Z`).getUTCDay()
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T12:00:00.000Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

/** Dias civis de `from` até `to` (negativo quando `to` vem antes). */
function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T12:00:00.000Z`) - Date.parse(`${from}T12:00:00.000Z`)) / DAY_MS,
  )
}

/** A segunda-feira da semana do dia (AAAA-MM-DD). */
function mondayOf(day: string): string {
  return addDays(day, -((weekdayOf(day) + 6) % 7))
}

/** "3 de outubro", "1º de outubro" e, com o ano, "29 de novembro de 2026". */
function dayLabel(day: string, withYear = false): string {
  const n = Number(day.slice(8, 10))
  const label = `${n === 1 ? '1º' : n} de ${MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? ''}`
  return withYear ? `${label} de ${day.slice(0, 4)}` : label
}

/** O dia de São Paulo de um instante ISO, por extenso; `null` quando não é instante. */
function instantDayLabel(value: string | null): string | null {
  const ms = instantMs(value)
  return ms === null ? null : dayLabel(dayOf(ms))
}

function saoPauloClock(ms: number): { hour: number; minute: number } {
  let hour = 0
  let minute = 0
  for (const part of SAO_PAULO_CLOCK.formatToParts(ms)) {
    if (part.type === 'hour') hour = Number(part.value) % 24
    if (part.type === 'minute') minute = Number(part.value)
  }
  return { hour, minute }
}

/** O nome curto (`shortPersonName`), ou o nome aparado quando não dá para encurtar. */
function shortName(name: string): string {
  return shortPersonName(name) ?? oneLine(name)
}

/** Fecha a frase com ponto, sem dobrar o do nome curto ("com Camila L.", nunca "Camila L.."). */
function endSentence(text: string): string {
  return text.endsWith('.') ? text : `${text}.`
}

/** "A clínica" | "a clínica" | "da clínica" | "pela clínica"; projeto: "O projeto" | "o projeto" | "do projeto" | "pelo projeto". */
export function areaKindNoun(kind: InstitutionAreaKind, form: 'A' | 'a' | 'da' | 'pela'): string {
  return AREA_KIND_NOUNS[kind][form]
}

/** `institutionPhrase` no meio da frase: "a Clínica Girassol", "o Projeto Sol", "Laopa". */
export function institutionPhraseLower(name: string): string {
  const clean = oneLine(name)
  const phrase = institutionPhrase(clean, 'sujeito')
  // Fora da tabela de artigos, o nome volta como veio (a inicial é do nome, não de um artigo).
  return phrase === clean ? clean : `${phrase.charAt(0).toLowerCase()}${phrase.slice(1)}`
}

/**
 * "Bom dia, Sílvia" (5h às 11h59 de São Paulo), "Boa tarde, Sílvia" (12h às 17h59), "Boa noite,
 * Sílvia" (o resto). Do nome entra só a primeira palavra; sem nome, só "Bom dia".
 */
export function areaGreeting(firstName: string | null, now: Date): string {
  const { hour } = saoPauloClock(now.getTime())
  const salute =
    hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite'
  const first = firstName === null ? '' : (oneLine(firstName).split(' ')[0] ?? '')
  return first === '' ? salute : `${salute}, ${first}`
}

/**
 * O pedaço depois do nome na linha da E2 ("<Clínica Girassol> · instituição parceira desde março
 * de 2029"): `since` é o AAAA-MM do espaço. Mês torto, só "instituição parceira".
 */
export function areaSinceText(since: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])/.exec(since)
  if (match === null) return 'instituição parceira'
  return `instituição parceira desde ${MONTH_NAMES[Number(match[2]) - 1]} de ${match[1]}`
}

/** "1 ano", "13 anos"; sem idade (ou torta), `null`. */
export function childAgeText(age: number | null): string | null {
  if (age === null || !isCount(age)) return null
  if (age === 0) return 'menos de 1 ano'
  return age === 1 ? '1 ano' : `${age} anos`
}

/** "Davi P., 13 anos" (sem idade: "Davi P."); o nome sai curto (`shortPersonName`). */
export function childRowLabel(row: { name: string; age: number | null }): string {
  const name = shortName(row.name)
  const age = childAgeText(row.age)
  return age === null ? name : `${name}, ${age}`
}

/** O primeiro nome ("Theo M." → "Theo"); vazio quando não há nome. */
export function childFirstName(name: string): string {
  return oneLine(name).split(' ')[0] ?? ''
}

/** "hoje" | "ontem" | "na segunda" (até 6 dias) | "em 3 de outubro" (outro ano: "em 3 de outubro de 2025"). */
export function relativeDayText(at: string, now: Date): string {
  const ms = instantMs(at)
  if (ms === null) return ''
  const day = dayOf(ms)
  const today = saoPauloDayKey(now)
  const diff = daysBetween(day, today)
  if (diff === 0) return 'hoje'
  if (diff === 1) return 'ontem'
  if (diff >= 2 && diff <= 6) return WEEKDAY_IN[weekdayOf(day)] ?? ''
  return `em ${dayLabel(day, day.slice(0, 4) !== today.slice(0, 4))}`
}

/** "Ativa, entrou hoje" | "Ativa, entrou ontem" | "Ativa, entrou na segunda" (até 6 dias) | "Ativa". */
export function childSituationText(confirmedAt: string, now: Date): string {
  const ms = instantMs(confirmedAt)
  if (ms === null) return 'Ativa'
  const diff = daysBetween(dayOf(ms), saoPauloDayKey(now))
  if (diff < 0 || diff > 6) return 'Ativa'
  return `Ativa, entrou ${relativeDayText(confirmedAt, now)}`
}

/**
 * As duas linhas do cartão da E4 (12.2). `title` = "Plano: <objetivo>"; `detail`:
 * "2 de 2 aulas nesta semana" (com ritmo) | "Combinado hoje" (combinado hoje e nada feito ainda) |
 * "2 de 6 aulas feitas" (sem ritmo) | "Plano em rascunho" | "Não foi possível ler o andamento agora.".
 * Sem plano, `title` "Ainda sem plano combinado"; o rascunho sem objetivo, "Plano em rascunho". Nos
 * dois, `detail` vazio (sem segunda linha).
 */
export function attendedPlanLine(
  child: InstitutionAttendedChildView,
  now: Date,
): { title: string; detail: string } {
  const plan = child.plan
  if (plan === null) return { title: AREA_TEXTS.noPlanYet, detail: '' }
  const objective = plan.objective === null ? '' : oneLine(plan.objective)
  if (plan.status === 'rascunho')
    return objective === ''
      ? { title: AREA_TEXTS.planDraftLine, detail: '' }
      : { title: `Plano: ${objective}`, detail: AREA_TEXTS.planDraftLine }
  const title = objective === '' ? AREA_TEXTS.planTitle : `Plano: ${objective}`
  const thisWeek = plan.lessonsThisWeek
  const passedAt = instantMs(plan.passedAt)
  if (
    passedAt !== null &&
    dayOf(passedAt) === saoPauloDayKey(now) &&
    !(thisWeek !== null && thisWeek > 0)
  )
    return { title, detail: AREA_TEXTS.combinedToday }
  if (plan.lessonsTotal === 0)
    return { title, detail: 'As aulas deste plano combinado saíram do ar.' }
  const weekly = plan.weeklyLessons
  if (weekly !== null && weekly > 0) {
    if (thisWeek === null) return { title, detail: AREA_TEXTS.progressUnavailable }
    return {
      title,
      detail: `${thisWeek} de ${weekly} ${weekly === 1 ? 'aula' : 'aulas'} nesta semana`,
    }
  }
  if (plan.lessonsDone === null || plan.lessonsTotal === null)
    return { title, detail: AREA_TEXTS.progressUnavailable }
  const total = plan.lessonsTotal
  return {
    title,
    detail: `${plan.lessonsDone} de ${total} ${total === 1 ? 'aula feita' : 'aulas feitas'}`,
  }
}

/**
 * A situação de cada pessoa na lista de Profissionais (12.2): "Na equipe desde 3 de outubro" ·
 * "Convite enviado em 3 de outubro, vale até 17 de outubro" · "Convite vencido em 17 de outubro".
 * O convite pendente cujo prazo já passou (agora ≥ `expiresAt`) lê como vencido.
 */
export function professionalRowStatusText(row: InstitutionProfessionalRowView, now: Date): string {
  if (row.status === 'active') {
    const since = instantDayLabel(row.acceptedAt)
    return since === null ? 'Na equipe' : `Na equipe desde ${since}`
  }
  const expires = instantDayLabel(row.expiresAt)
  const expiresMs = instantMs(row.expiresAt)
  if (row.status === 'expired' || (expiresMs !== null && now.getTime() >= expiresMs))
    return expires === null ? AREA_TEXTS.inviteExpired : `Convite vencido em ${expires}`
  const invited = instantDayLabel(row.invitedAt)
  const head = invited === null ? 'Convite enviado' : `Convite enviado em ${invited}`
  return expires === null ? head : `${head}, vale até ${expires}`
}

/** Os avisos de "Precisa de você" da E2 (12.2), com a ação e o caminho (somado a `/instituicao/<id>`). */
export function attentionText(
  item: { kind: AreaAttentionKind; count: number },
  ctx: { institutionName: string; kind: InstitutionAreaKind },
): {
  text: string
  action: string
  path: '/criancas' | '/profissionais' | '/vagas#mural' | '/vagas#cortesia'
} {
  const n = isCount(item.count) ? item.count : 0
  switch (item.kind) {
    case 'mural-desligado':
      return {
        text: `O mural ${institutionPhrase(ctx.institutionName, 'de')} está desligado. Se você ligar, cada família decide se a criança participa.`,
        action: 'Ver como funciona',
        path: '/vagas#mural',
      }
    case 'sem-profissional':
      return {
        text:
          n === 1
            ? '1 criança ainda não tem quem atenda.'
            : `${n} crianças ainda não têm quem atenda.`,
        action: AREA_TEXTS.chooseProfessional,
        path: '/criancas',
      }
    case 'profissional-saiu':
      return {
        text:
          n === 1
            ? '1 criança era atendida por alguém que saiu da equipe.'
            : `${n} crianças eram atendidas por alguém que saiu da equipe.`,
        action: AREA_TEXTS.chooseProfessional,
        path: '/criancas',
      }
    case 'convite-vencido':
      return {
        text:
          n === 1
            ? '1 convite de profissional venceu sem resposta.'
            : `${n} convites de profissional venceram sem resposta.`,
        action: AREA_TEXTS.resendInvite,
        path: '/profissionais',
      }
    case 'cortesia-livre':
      return {
        text: `${institutionPhrase(ctx.institutionName, 'sujeito')} tem um plano de cortesia para indicar.`,
        action: 'Indicar o bolsista',
        path: '/vagas#cortesia',
      }
  }
}

// ── Fatos desta semana (regra adotada 100) ──────────────────────────────────────────────────

export interface PlanWeekFact {
  dayLabel: string
  text: string
}

type WeekEvent = { at: number; kind: LessonEvidenceTimelineKind; passed: boolean }

/** "aula 1, A nave se move"; sem número, "aula “A nave se move”"; sem título, "aula 1". */
function lessonRefText(ref: AssignmentLessonRef): string {
  const title = oneLine(ref.title)
  if (ref.number === null) return title === '' ? 'aula' : `aula “${title}”`
  return title === '' ? `aula ${ref.number}` : `aula ${ref.number}, ${title}`
}

/** "aula 3" no quiz (sem número, o título entre aspas). */
function quizRefText(ref: AssignmentLessonRef): string {
  const title = oneLine(ref.title)
  if (ref.number === null) return title === '' ? 'aula' : `aula “${title}”`
  return `aula ${ref.number}`
}

/** "na quarta tentativa"; acima da décima, "depois de 12 tentativas". */
function ordinalPhrase(n: number, noun: 'verificação' | 'tentativa'): string {
  const ordinal = ORDINALS[n - 1]
  if (ordinal !== undefined) return `na ${ordinal} ${noun}`
  return `depois de ${n} ${noun === 'verificação' ? 'verificações' : 'tentativas'}`
}

function triesLabel(n: number): string {
  return n === 1 ? '1 tentativa' : `${n} tentativas`
}

/**
 * A frase da aula na semana: as verificações em "sessões" (uma nova começa quando a criança parou:
 * `AREA_STOP_GAP_MINUTES` sem verificar depois de uma verificação que não cumpriu tudo). A conclusão
 * fecha a história (o que vem depois dela não entra). As contagens de "na quarta tentativa" são da
 * semana inteira; "mais 2 tentativas", da sessão.
 */
function lessonWeekStory(
  ref: AssignmentLessonRef,
  events: readonly WeekEvent[],
  completedBefore: boolean,
  nowMs: number,
): { at: number; text: string } | null {
  const lesson = lessonRefText(ref)
  const verifications = events.filter((e) => e.kind === 'verificou')
  if (completedBefore) {
    const first = verifications[0]
    if (first === undefined) return null
    return {
      at: first.at,
      text: `Voltou à ${lesson}, e verificou o projeto ${skillTimesLabel(verifications.length)}.`,
    }
  }
  const conclusion = events.find((e) => e.kind === 'concluiu')
  const until = conclusion?.at ?? Number.POSITIVE_INFINITY
  const story = verifications.filter((v) => v.at <= until)
  const first = story[0]
  if (first === undefined)
    return conclusion === undefined ? null : { at: conclusion.at, text: `Concluiu a ${lesson}.` }

  const sessions: WeekEvent[][] = [[first]]
  for (let i = 1; i < story.length; i++) {
    const previous = story[i - 1]
    const current = story[i]
    if (previous === undefined || current === undefined) continue
    if (!previous.passed && current.at - previous.at >= STOP_GAP_MS) sessions.push([current])
    else sessions.at(-1)?.push(current)
  }

  const sentences: string[] = []
  let total = 0
  let previousDay = ''
  sessions.forEach((session, index) => {
    const last = session.at(-1) ?? first
    const isLast = index === sessions.length - 1
    total += session.length
    const ending: 'concluiu' | 'parou' | 'verificou' =
      isLast && conclusion !== undefined
        ? 'concluiu'
        : !isLast || (!last.passed && nowMs - last.at >= STOP_GAP_MS)
          ? 'parou'
          : 'verificou'
    const day = dayOf(session[0]?.at ?? last.at)
    if (index === 0) {
      if (ending === 'concluiu')
        sentences.push(`Concluiu a ${lesson}, ${ordinalPhrase(total, 'verificação')}.`)
      else if (ending === 'parou')
        sentences.push(`Começou a ${lesson}, e parou depois de ${triesLabel(total)}.`)
      else sentences.push(`Começou a ${lesson}, e verificou o projeto ${skillTimesLabel(total)}.`)
    } else {
      const when = day === previousDay ? 'no mesmo dia' : (WEEKDAY_IN[weekdayOf(day)] ?? '')
      if (ending === 'concluiu')
        sentences.push(`Voltou ${when} e concluiu ${ordinalPhrase(total, 'tentativa')}.`)
      else if (ending === 'parou')
        sentences.push(`Voltou ${when} e parou depois de mais ${triesLabel(session.length)}.`)
      else sentences.push(`Voltou ${when} e verificou mais ${skillTimesLabel(session.length)}.`)
    }
    previousDay = dayOf(last.at)
  })
  return { at: Math.min(first.at, conclusion?.at ?? first.at), text: sentences.join(' ') }
}

/** A frase do quiz da aula na semana: a tentativa em que passou, ou quantas vezes tentou. */
function quizWeekStory(
  ref: AssignmentLessonRef,
  attempts: readonly WeekEvent[],
): { at: number; text: string } | null {
  const first = attempts[0]
  if (first === undefined) return null
  const quiz = quizRefText(ref)
  const passedAt = attempts.findIndex((attempt) => attempt.passed)
  const text =
    passedAt >= 0
      ? `Passou no quiz da ${quiz} ${ordinalPhrase(passedAt + 1, 'tentativa')}.`
      : `Tentou o quiz da ${quiz} ${skillTimesLabel(attempts.length)}.`
  return { at: first.at, text }
}

/**
 * Os fatos da semana (regra adotada 100), só fatos, sem leitura nem adjetivo:
 * - só os registros de segunda 00:00 de São Paulo até `now`, das aulas do RETRATO (aula fora dele
 *   é ignorada);
 * - uma frase por aula (verificações e conclusão) e uma pelo quiz da aula, cada uma no dia do
 *   primeiro registro dela na semana; em ordem de tempo;
 * - o rótulo do dia: "Segunda" … "Domingo"; o segundo fato do mesmo dia, "Segunda, mais tarde";
 * - aula em `completedBefore` (concluída ANTES da semana): "Voltou à aula 1, …, e verificou o
 *   projeto 2 vezes.".
 */
export function planWeekFacts(input: {
  events: readonly LessonEvidenceTimelineEvent[]
  lessons: readonly AssignmentLessonRef[]
  /** Aulas já concluídas ANTES da semana (o "Voltou à aula"). */
  completedBefore: ReadonlySet<string>
  now: Date
}): PlanWeekFact[] {
  const nowMs = input.now.getTime()
  if (!Number.isFinite(nowMs)) return []
  const weekStartMs = saoPauloMidnight(mondayOf(saoPauloDayKey(input.now))).getTime()
  const refs = new Map<string, AssignmentLessonRef>()
  for (const ref of input.lessons) {
    const id = ref.id.toLowerCase()
    if (!refs.has(id)) refs.set(id, ref)
  }
  const before = new Set([...input.completedBefore].map((id) => id.toLowerCase()))
  const byLesson = new Map<string, WeekEvent[]>()
  for (const event of input.events) {
    const id = event.lessonId.toLowerCase()
    const at = instantMs(event.at)
    if (!refs.has(id) || at === null || at < weekStartMs || at > nowMs) continue
    const list = byLesson.get(id) ?? []
    list.push({ at, kind: event.kind, passed: event.passed === true })
    byLesson.set(id, list)
  }

  const facts: { at: number; text: string }[] = []
  for (const [id, ref] of refs) {
    const events = (byLesson.get(id) ?? []).sort((a, b) => a.at - b.at)
    if (events.length === 0) continue
    const story = lessonWeekStory(
      ref,
      events.filter((e) => e.kind !== 'quiz'),
      before.has(id),
      nowMs,
    )
    if (story !== null) facts.push(story)
    const quiz = quizWeekStory(
      ref,
      events.filter((e) => e.kind === 'quiz'),
    )
    if (quiz !== null) facts.push(quiz)
  }
  facts.sort((a, b) => a.at - b.at)

  let previousDay = ''
  return facts.map((fact) => {
    const day = dayOf(fact.at)
    const label = WEEKDAY_LABELS[weekdayOf(day)] ?? ''
    const dayLabelText = day === previousDay ? `${label}, mais tarde` : label
    previousDay = day
    return { dayLabel: dayLabelText, text: fact.text }
  })
}

/**
 * Habilidades em foco neste mês (regra adotada 101): com habilidades em foco, só elas, na ordem
 * escolhida e mesmo com zero; sem foco, as três mais praticadas nas aulas do plano (empate na ordem
 * do Mapa). `text`: "6 vezes" | "1 vez" | "Ainda nenhuma vez neste mês.".
 */
export function planFocusSkills(
  focus: readonly SkillId[],
  counts: readonly { skill: SkillId; times: number }[],
): { skill: SkillId; label: string; times: number; text: string }[] {
  const times = new Map<SkillId, number>()
  for (const item of counts)
    if (isSkillId(item.skill) && isCount(item.times))
      times.set(item.skill, (times.get(item.skill) ?? 0) + item.times)
  const chosen = focus.length
    ? [...new Set(focus.filter(isSkillId))]
    : SKILL_IDS.filter((skill) => (times.get(skill) ?? 0) > 0)
        .sort((a, b) => (times.get(b) ?? 0) - (times.get(a) ?? 0))
        .slice(0, 3)
  return chosen.map((skill) => {
    const n = times.get(skill) ?? 0
    return {
      skill,
      label: SKILLS[skill].title,
      times: n,
      text: n > 0 ? skillTimesLabel(n) : AREA_TEXTS.skillsNone,
    }
  })
}

/** "23 a 29 de novembro de 2026" | "30 de novembro a 6 de dezembro de 2026" | com dois anos. */
function weekRangeText(start: string, end: string): string {
  if (start.slice(0, 4) !== end.slice(0, 4))
    return `${dayLabel(start, true)} a ${dayLabel(end, true)}`
  if (start.slice(5, 7) !== end.slice(5, 7)) return `${dayLabel(start)} a ${dayLabel(end, true)}`
  const first = Number(start.slice(8, 10))
  return `${first === 1 ? '1º' : first} a ${dayLabel(end, true)}`
}

function rhythmText(weeklyLessons: number | null): string {
  if (weeklyLessons === null || weeklyLessons < 1) return AREA_TEXTS.noRhythm
  return weeklyLessons === 1 ? '1 aula por semana' : `${weeklyLessons} aulas por semana`
}

/** Acréscimo ao contrato: a hora de São Paulo, "14h05"; `null` quando não é instante. */
export function areaClockText(at: Date | string): string | null {
  const ms = typeof at === 'string' ? instantMs(at) : at.getTime()
  if (ms === null || !Number.isFinite(ms)) return null
  const { hour, minute } = saoPauloClock(ms)
  return `${hour}h${String(minute).padStart(2, '0')}`
}

/**
 * O arquivo do resumo da semana (regra adotada 102; o modelo da 12.2), montado na hora com a ficha
 * do profissional. A semana vai de segunda a domingo, em São Paulo. Sem posto, a linha sai; sem
 * as evidências, "Não foi possível ler os fatos da semana agora." e sem o bloco das habilidades.
 */
export function planWeekSummaryText(input: {
  view: InstitutionChildFileView
  levelLabel: string | null
  now: Date
}): string {
  const { view, now } = input
  const today = saoPauloDayKey(now)
  const monday = mondayOf(today)
  const weekStartMs = saoPauloMidnight(monday).getTime()
  const plan = view.plan
  const lines: string[] = [
    `Resumo da semana · ${shortName(view.child.name)}`,
    `${oneLine(view.institution.name)} · semana de ${weekRangeText(monday, addDays(monday, 6))}`,
  ]
  const level = input.levelLabel === null ? '' : oneLine(input.levelLabel)
  if (level !== '') lines.push(`Posto na Jornada do Criador: ${level}`)

  if (plan !== null) {
    const a = plan.assignment
    lines.push('', AREA_TEXTS.planTitle)
    if (a.objective !== null && oneLine(a.objective) !== '')
      lines.push(`${AREA_TEXTS.labelObjective}: ${oneLine(a.objective)}`)
    lines.push(`${AREA_TEXTS.labelLessons}: ${oneLine(a.lessonSet.title)}`)
    lines.push(`${AREA_TEXTS.labelRhythm}: ${rhythmText(a.weeklyLessons)}`)
    const progress =
      plan.facts === null
        ? AREA_TEXTS.progressUnavailable
        : assignmentProgressSentence(plan.facts, { kind: 'plano', weeklyLessons: a.weeklyLessons })
    lines.push(`Nesta semana: ${progress}`)
  }

  lines.push('', AREA_TEXTS.weekFactsTitle)
  if (view.week === null) lines.push(AREA_TEXTS.weekFactsUnavailable)
  else {
    const completedBefore = new Set<string>()
    for (const lesson of plan?.lessons ?? []) {
      const completedAt = instantMs(lesson.completedAt)
      if (completedAt !== null && completedAt < weekStartMs) completedBefore.add(lesson.lesson.id)
    }
    const facts = planWeekFacts({
      events: view.week.events,
      lessons: plan?.assignment.lessons ?? [],
      completedBefore,
      now,
    })
    if (facts.length === 0) lines.push(AREA_TEXTS.weekFactsEmpty)
    for (const fact of facts) lines.push(`${fact.dayLabel}: ${fact.text}`)
    if (view.week.truncated) lines.push(AREA_TEXTS.weekFactsTruncated)
  }

  if (view.skills !== null && plan !== null) {
    lines.push('', AREA_TEXTS.skillsTitle)
    const skills = planFocusSkills(plan.assignment.focusSkills, view.skills.counts)
    if (skills.length === 0) lines.push(AREA_TEXTS.skillsNone)
    for (const skill of skills) lines.push(`${skill.label}: ${skill.text}`)
  }

  const child = childFirstName(view.child.name) || shortName(view.child.name)
  lines.push(
    '',
    `São registros do que ${child} fez na plataforma. A plataforma não guarda anotação clínica.`,
    `Gerado em ${dayLabel(today, true)}, às ${areaClockText(now) ?? ''}, pelo Sistema Zero.`,
  )
  return `${lines.join('\n')}\n`
}

/** `resumo-da-semana-<theo>-<2026-11-29>.txt`: o primeiro nome sem acento, minúsculo, só letras e números. */
export function planWeekSummaryFilename(childName: string, now: Date): string {
  const slug = childFirstName(childName)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return `resumo-da-semana-${slug === '' ? 'crianca' : slug}-${saoPauloDayKey(now)}.txt`
}

// ── O cartão da criança e a área dos pais (12.3) ────────────────────────────────────────────

/**
 * As frases do cartão do plano no Início da criança (12.3). Sem andamento, as aulas saem sem o
 * estado e o ritmo sem a frase da semana. `action` = a aula da vez (`nextLessonId`, senão a
 * primeira `sua_vez`); com tudo feito, `done` e nenhuma ação.
 */
export function childPlanCardTexts(card: ChildPlanCardView): {
  greeting: string
  origin: string
  rhythm: string
  lessons: { id: string; label: string }[]
  action: { lessonId: string; label: string } | null
  done: string | null
} {
  const professional =
    card.professionalShortName === null ? '' : shortName(card.professionalShortName)
  const institution = oneLine(card.institution.name)
  const greeting =
    professional === ''
      ? CHILD_PLAN_TEXTS.greeting
      : endSentence(`Você tem um plano combinado com ${professional}`)
  const origin =
    professional === ''
      ? `${institution} · plano combinado`
      : `${institution} · plano combinado com ${professional}`

  let rhythm = `${oneLine(card.lessonSetTitle)}.`
  const weekly = card.weeklyLessons
  if (weekly !== null && weekly > 0) {
    rhythm +=
      weekly === 1
        ? ' O combinado é 1 aula por semana.'
        : ` O combinado são ${weekly} aulas por semana.`
    const doneThisWeek = card.lessonsThisWeek
    if (!card.progressUnavailable && doneThisWeek !== null && isCount(doneThisWeek)) {
      if (weekly === 1)
        rhythm +=
          doneThisWeek >= 1
            ? ' Você já fez a aula desta semana!'
            : ' Você ainda não fez a aula desta semana.'
      else
        rhythm +=
          doneThisWeek >= weekly
            ? ` Você já fez as ${doneThisWeek} desta semana!`
            : ` Você fez ${doneThisWeek} das ${weekly} desta semana.`
    }
  }

  const lessons = card.lessons.map((lesson) => {
    const name = lesson.number === null ? oneLine(lesson.title) : `Aula ${lesson.number}`
    return {
      id: lesson.id,
      label: lesson.state === null ? name : `${name} · ${CHILD_PLAN_STATE_TEXTS[lesson.state]}`,
    }
  })

  const onAir = card.lessons.filter((lesson) => lesson.state !== 'fora_do_ar')
  const allDone =
    !card.progressUnavailable &&
    onAir.length > 0 &&
    onAir.every((lesson) => lesson.state === 'feita' || lesson.state === 'feita_na_semana')
  let action: { lessonId: string; label: string } | null = null
  if (!allDone) {
    const nextId =
      card.nextLessonId ?? card.lessons.find((lesson) => lesson.state === 'sua_vez')?.id ?? null
    const next =
      nextId === null
        ? undefined
        : card.lessons.find((lesson) => lesson.id.toLowerCase() === nextId.toLowerCase())
    if (next !== undefined)
      action = {
        lessonId: next.id,
        label:
          next.number === null
            ? CHILD_PLAN_TEXTS.continueLesson
            : `${CHILD_PLAN_TEXTS.continueLesson} ${next.number}`,
      }
  }
  return {
    greeting,
    origin,
    rhythm,
    lessons,
    action,
    done: allDone ? CHILD_PLAN_TEXTS.allDone : null,
  }
}

/**
 * As frases da B10 (12.3), com o nome da criança (o primeiro) e o nome curto de quem atende. Sem
 * profissional, "com a equipe da Clínica Girassol" e só a coordenação em `people` (a frase de quem
 * ainda não tem profissional é `FOLLOW_UP_TEXTS.noProfessional`). Acréscimo ao contrato:
 * `seesTitle` e `doesNotSeeTitle` ("A clínica vê", "O projeto não vê").
 */
export function followUpTexts(view: EnrollmentFollowUpView): {
  title: string
  subtitle: string
  sees: string[]
  doesNotSee: string[]
  people: { name: string; role: string; text: string }[]
  endText: string
  seesTitle: string
  doesNotSeeTitle: string
} {
  const institution = oneLine(view.institution.name)
  const child = childFirstName(view.child.name) || oneLine(view.child.name)
  const professional = view.professional === null ? '' : shortName(view.professional.shortName)
  const team = `a equipe ${institutionPhrase(institution, 'de')}`
  const authorized = instantDayLabel(view.authorizedAt)
  const subtitle = `${endSentence(`${child}, com ${professional === '' ? team : professional}`)}${
    authorized === null ? '' : ` Você autorizou em ${authorized}.`
  }`
  const people: { name: string; role: string; text: string }[] = []
  if (professional !== '')
    people.push({
      name: professional,
      role: FOLLOW_UP_TEXTS.roleProfessional,
      text: `Vê o plano combinado e os fatos da semana de ${child}.`,
    })
  for (const person of view.coordination)
    people.push({
      name: shortName(person.shortName),
      role: FOLLOW_UP_TEXTS.roleCoordination,
      text: `Vê só que ${child} tem acompanhamento ali e com quem.`,
    })
  const noun = areaKindNoun(view.institution.kind, 'A')
  return {
    title: `O que ${institutionPhraseLower(institution)} vê`,
    subtitle,
    sees: [
      `O posto de ${child} na Jornada do Criador.`,
      'O plano que vocês combinaram.',
      `As aulas desse plano e o que ${child} fez nelas.`,
      'As habilidades praticadas nessas aulas.',
    ],
    doesNotSee: [
      `O que ${child} faz fora do plano.`,
      `A escola de ${child} e as tarefas da escola.`,
      'O tempo de uso e os aparelhos de casa.',
      'Os seus pagamentos.',
      `Nenhuma conversa com ${child}. Quem atende não troca mensagens com a criança.`,
    ],
    people,
    endText: `${professional === '' ? `A equipe ${institutionPhrase(institution, 'de')}` : professional} deixa de ver ${child} em até 15 minutos. O plano da família não muda.`,
    seesTitle: `${noun} vê`,
    doesNotSeeTitle: `${noun} não vê`,
  }
}

/**
 * Acréscimo ao contrato: o cartão "Quem acompanha" do Início dos pais (12.3), montado com a
 * inscrição (sem chamada nova). `authorizedAt` vira só o mês ("Você autorizou em agosto").
 */
export function followUpCardTexts(input: {
  institutionName: string
  institutionKind: InstitutionAreaKind
  childName: string
  professionalName: string | null
  authorizedAt: string
}): { title: string; subtitle: string; text: string; seeLink: string } {
  const institution = oneLine(input.institutionName)
  const child = childFirstName(input.childName) || oneLine(input.childName)
  const professional = input.professionalName === null ? '' : shortName(input.professionalName)
  const ms = instantMs(input.authorizedAt)
  const month = ms === null ? null : MONTH_NAMES[Number(dayOf(ms).slice(5, 7)) - 1]
  const from = `pelo código ${institutionPhrase(institution, 'de')}`
  const authorized = month ? `Você autorizou em ${month}, ${from}.` : `Você autorizou ${from}.`
  const who = professional === '' ? 'A equipe' : professional
  return {
    title: institution,
    subtitle:
      professional === ''
        ? `${child}, com a equipe ${areaKindNoun(input.institutionKind, 'da')}`
        : `${child}, com ${professional}`,
    text: `${authorized} ${who} vê o posto de ${child}, o plano que vocês combinaram e as aulas desse plano.`,
    seeLink:
      professional === ''
        ? `O que ${areaKindNoun(input.institutionKind, 'a')} vê`
        : `O que ${professional} vê`,
  }
}

/** O andamento do plano para a família: "2 de 2 aulas feitas nesta semana." (sem ritmo, "2 de 6 aulas feitas."). */
function familyPlanProgress(plan: FamilyPlanView): string {
  if (plan.progressUnavailable) return FOLLOW_UP_TEXTS.progressUnavailable
  if (plan.lessonsTotal === 0) return 'As aulas deste plano combinado saíram do ar.'
  const of = (done: number, total: number) =>
    `${done} de ${total} ${total === 1 ? 'aula feita' : 'aulas feitas'}`
  if (plan.weeklyLessons !== null && plan.weeklyLessons > 0) {
    if (plan.lessonsThisWeek === null) return FOLLOW_UP_TEXTS.progressUnavailable
    return `${of(plan.lessonsThisWeek, plan.weeklyLessons)} nesta semana.`
  }
  if (plan.lessonsDone === null || plan.lessonsTotal === null)
    return FOLLOW_UP_TEXTS.progressUnavailable
  return `${of(plan.lessonsDone, plan.lessonsTotal)}.`
}

/**
 * Acréscimo ao contrato: o bloco do plano combinado na aba Progresso da página do filho (12.3).
 * Sem plano, `empty` traz a frase de quem ainda vai combinar e os campos do plano saem `null`.
 */
export function familyPlanTexts(view: EnrollmentFollowUpView): {
  institution: string
  heading: string
  objective: string | null
  progress: string | null
  lessons: string | null
  seeLink: string
  empty: string | null
} {
  const professional = view.professional === null ? '' : shortName(view.professional.shortName)
  const plan = view.plan
  // No `empty`, o "ele" é o plano.
  const empty =
    professional === ''
      ? 'Ainda sem plano combinado. Quando o plano for combinado com a família, ele aparece aqui.'
      : `Ainda sem plano combinado. Quando ${professional} combinar o plano com a família, ele aparece aqui.`
  return {
    institution: oneLine(view.institution.name),
    heading:
      professional === '' ? FOLLOW_UP_TEXTS.planTitle : `Plano combinado com ${professional}`,
    objective: plan === null ? null : oneLine(plan.objective),
    progress: plan === null ? null : familyPlanProgress(plan),
    lessons: plan === null ? null : `Aulas: ${oneLine(plan.lessonSetTitle)}.`,
    seeLink: `O que ${areaKindNoun(view.institution.kind, 'a')} vê`,
    empty: plan === null ? empty : null,
  }
}

/**
 * Acréscimo ao contrato: a frase da inscrição encerrada pela instituição (10.1): "A Clínica
 * Girassol encerrou o acompanhamento em 3 de outubro." (sem data legível, sem o "em").
 */
export function enrollmentEndedByInstitutionText(
  institutionName: string,
  endedAt: string | null,
): string {
  const on = instantDayLabel(endedAt)
  const subject = institutionPhrase(oneLine(institutionName), 'sujeito')
  return on === null
    ? `${subject} encerrou o acompanhamento.`
    : `${subject} encerrou o acompanhamento em ${on}.`
}

/**
 * Acréscimo ao contrato: a faixa da visita da equipe (12.2): "Você está vendo o espaço da Clínica
 * Girassol como equipe do Sistema Zero, só para olhar. A entrada foi registrada às 14h05 e vale até
 * 16h05." (hora de São Paulo; sem as horas legíveis, só a primeira frase).
 */
export function areaVisitText(
  institutionName: string,
  visit: { at: string; until: string },
): string {
  const head = `Você está vendo o espaço ${institutionPhrase(oneLine(institutionName), 'de')} como equipe do Sistema Zero, só para olhar.`
  const at = areaClockText(visit.at)
  const until = areaClockText(visit.until)
  return at === null || until === null
    ? head
    : `${head} A entrada foi registrada às ${at} e vale até ${until}.`
}
