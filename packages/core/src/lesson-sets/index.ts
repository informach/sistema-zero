/**
 * Os conjuntos de aulas e as evidências de vários perfis (Famílias e Escolas, lote 18). Contrato em
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2, 3, 12.1 e 14.3: o members, o
 * serviço `institutions`, a borda e o Admin programam contra estes nomes.
 *
 * - O conjunto mora no members, junto dos cursos (regra adotada 73): um curso Kids gravado, para
 *   crianças, com 1 a 12 aulas na ordem que a equipe escolhe. As habilidades saem da marcação das
 *   aulas (`lessonSetSkills`), nunca são digitadas.
 * - Estados (regra adotada 74): `rascunho` → `publicado` → `arquivado`, e de `arquivado` volta a
 *   `publicado`. Só o publicado com todas as aulas no ar e o curso publicado é "usável".
 * - As evidências (seção 3) são só leitura: o `institutions` pergunta por perfis e aulas, e o members
 *   devolve os fatos com as datas. Quem pergunta faz a conta do prazo e da semana.
 * - As frases seguem a regra 16 do vocabulário ("conjunto de aulas", "plano combinado", "parte"):
 *   nenhuma usa travessão nem a palavra Kids.
 * - Lote 19 (`docs/familias-e-escolas/contratos/lote-19-area.md`, 6.2 e 14.4): o pedido ganha
 *   `timelineSince` e `skillsSince`, opcionais e só com um perfil, e a resposta ganha a linha do
 *   tempo e as vezes de cada habilidade, só quando pedidas. Sem eles, tudo é como no lote 18.
 *
 * ⚠️ Roda no navegador (o Admin importa VALORES daqui): sem zod. Importa só `../skills` e, como
 * TIPO, `LessonSection` de `../learning` (o teste lê o arquivo e confere).
 */

import type { LessonSection } from '../learning'
import { isSkillId, type SkillId, skillPhrase, sortSkillCounts } from '../skills'

// ── Vocabulário ─────────────────────────────────────────────────────────────────────────────

/** Os estados do conjunto (`lesson_sets.status`, CHECK no members). Valor novo exige migration lá. */
export const LESSON_SET_STATUSES = ['rascunho', 'publicado', 'arquivado'] as const
export type LessonSetStatus = (typeof LESSON_SET_STATUSES)[number]

/** Na tela o publicado é "Em uso" (regra adotada 74). */
export const LESSON_SET_STATUS_LABELS: Readonly<Record<LessonSetStatus, string>> = {
  rascunho: 'Rascunho',
  publicado: 'Em uso',
  arquivado: 'Arquivado',
}

/** Acréscimo ao contrato: a leitura da coluna e do filtro `status`. */
export function isLessonSetStatus(value: unknown): value is LessonSetStatus {
  return typeof value === 'string' && (LESSON_SET_STATUSES as readonly string[]).includes(value)
}

/** As aulas de um conjunto: de 1 a 12 (o CHECK de `lesson_set_items.position`). */
export const LESSON_SET_MAX_LESSONS = 12
export const LESSON_SET_TITLE_MIN = 3
export const LESSON_SET_TITLE_MAX = 120
export const LESSON_SET_DESCRIPTION_MAX = 300
export const LESSON_SET_MEETINGS_MAX = 20

/**
 * Os avisos do conjunto (seção 2.4): sem aulas (todas apagadas), uma aula fora do ar (despublicada ou
 * arquivada) ou o curso fora do ar. Qualquer aviso tira o conjunto das escolhas.
 */
export const LESSON_SET_ISSUES = ['sem-aulas', 'aula-fora-do-ar', 'curso-fora-do-ar'] as const
export type LessonSetIssue = (typeof LESSON_SET_ISSUES)[number]

/** A nota da edição (2.3): o que já foi passado guarda as aulas do momento. */
export const LESSON_SET_EDIT_NOTE =
  'Mudar o conjunto não muda as tarefas e os planos que já existem.'

/**
 * Acréscimo ao contrato: os textos da tela "Conteúdo › Conjuntos" do Admin (12.1), para todos
 * morarem no core como a 10 pede.
 */
export const LESSON_SET_ADMIN_TEXTS = {
  title: 'Conjuntos de aulas',
  subtitle:
    'Grupos de aulas de um curso, montados pela equipe. Na escola viram tarefa; na clínica e no projeto, plano combinado.',
  newSet: 'Novo conjunto',
  fields: {
    course: 'Curso',
    lessons: 'Aulas',
    title: 'Nome',
    description: 'Descrição (opcional)',
    meetings: 'Encontros com a turma (opcional)',
  },
  /** A marca da aula despublicada na lista de caixas ("Aula 2 · A nave atira · fora do ar"). */
  offline: 'fora do ar',
  actions: {
    publish: 'Publicar',
    archive: 'Arquivar',
    restore: 'Voltar a usar',
    deleteDraft: 'Apagar o rascunho',
  },
} as const

/** Acréscimo ao contrato: as recusas da régua do conjunto (12.1), que o members devolve em 400. */
export const LESSON_SET_INPUT_ISSUES = {
  title: 'Escreva o nome do conjunto, com 3 a 120 caracteres.',
  lessons: 'Um conjunto tem de 1 a 12 aulas.',
  repeatedLessons: 'Cada aula entra uma vez só no conjunto.',
  lessonsOfCourse: 'As aulas precisam ser do curso escolhido.',
  course: 'Escolha um curso gravado para crianças.',
  meetings: 'Os encontros vão de 1 a 20.',
  description: 'A descrição vai até 300 caracteres.',
  invalid: 'Confira os dados do conjunto.',
} as const

/**
 * Acréscimo ao contrato: as frases do estado do conjunto. As duas primeiras são as do 409
 * `LESSON_SET_STATE` da seção 2.6; as duas últimas, as de `lessonSetStatusTransitionIssue`.
 */
export const LESSON_SET_STATE_ISSUES = {
  deleteOnlyDraft: 'Só o rascunho pode ser apagado.',
  publishNeedsLessons: 'Para publicar, todas as aulas precisam estar no ar e o curso, publicado.',
  noBackToDraft: 'Um conjunto que já foi publicado não volta a ser rascunho.',
  archiveOnlyInUse: 'Só o conjunto em uso pode ser arquivado.',
} as const

// ── As formas (seção 14.3) ──────────────────────────────────────────────────────────────────

/** Uma aula do conjunto: `number` é a posição no curso (módulos e aulas em ordem, fora do arquivo). */
export interface LessonSetLessonView {
  id: string
  number: number | null
  title: string
  available: boolean
}

export interface LessonSetView {
  id: string
  course: { id: string; title: string; slug: string; status: 'draft' | 'published' | 'archived' }
  title: string
  description: string | null
  meetings: number | null
  status: LessonSetStatus
  lessons: LessonSetLessonView[]
  skills: SkillId[]
  issues: LessonSetIssue[]
  usable: boolean
  createdAt: string
  updatedAt: string
}

export interface LessonSetCourseOption {
  id: string
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  lessons: LessonSetLessonView[]
}

export interface CreateLessonSetInput {
  courseId: string
  title: string
  description?: string | null
  meetings?: number | null
  lessonIds: string[]
}

export interface UpdateLessonSetInput {
  title?: string
  description?: string | null
  meetings?: number | null
  lessonIds?: string[]
  status?: LessonSetStatus
}

/** O que o `institutions` lê para escolher e para tirar o retrato. */
export interface LessonSetOption {
  id: string
  title: string
  description: string | null
  meetings: number | null
  course: { id: string; title: string; slug: string }
  lessons: { id: string; number: number | null; title: string }[]
  skills: SkillId[]
}

// ── Ajudantes ───────────────────────────────────────────────────────────────────────────────

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** NFC, espaços juntados e aparado (o texto que entra numa linha da tela). */
function oneLine(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim()
}

/** Contado como o `char_length` do Postgres (por caractere, não por unidade UTF-16). */
function charLength(value: string): number {
  return [...value].length
}

function hasControlChar(value: string): boolean {
  return /\p{Cc}/u.test(value)
}

function joinPt(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}

function isIsoInstant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  )
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

type LessonSetParseFailure = { ok: false; issue: string }

// ── A régua do conjunto ─────────────────────────────────────────────────────────────────────

/** O nome do conjunto normalizado (NFC, espaços juntados, de 3 a 120); `null` fora da régua. */
function lessonSetTitleOf(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const title = oneLine(raw)
  if (hasControlChar(title)) return null
  const length = charLength(title)
  return length >= LESSON_SET_TITLE_MIN && length <= LESSON_SET_TITLE_MAX ? title : null
}

/**
 * A régua do corpo do Admin (seção 2.2). `create`: curso, nome e aulas obrigatórios; descrição e
 * encontros ausentes viram `null`; o estado é ignorado (o conjunto nasce `rascunho`). `update`: só
 * os campos presentes, com o mesmo crivo, e o `status` conferido no vocabulário (a transição é de
 * `lessonSetStatusTransitionIssue`). Devolve os uuids minúsculos e os textos aparados; campo
 * desconhecido é ignorado. Que as aulas sejam DO curso, gravadas e para crianças, é o serviço que
 * confere (pede o banco).
 */
export function parseLessonSetInput(
  input: unknown,
  mode: 'create',
): { ok: true; value: CreateLessonSetInput } | LessonSetParseFailure
export function parseLessonSetInput(
  input: unknown,
  mode: 'update',
): { ok: true; value: UpdateLessonSetInput } | LessonSetParseFailure
export function parseLessonSetInput(
  input: unknown,
  mode: 'create' | 'update',
): { ok: true; value: CreateLessonSetInput | UpdateLessonSetInput } | LessonSetParseFailure
export function parseLessonSetInput(
  input: unknown,
  mode: 'create' | 'update',
): { ok: true; value: CreateLessonSetInput | UpdateLessonSetInput } | LessonSetParseFailure {
  const fail = (issue: string): LessonSetParseFailure => ({ ok: false, issue })
  if (!isRecord(input)) return fail(LESSON_SET_INPUT_ISSUES.invalid)
  const create = mode === 'create'

  let courseId: string | undefined
  if (create) {
    if (!isUuid(input.courseId)) return fail(LESSON_SET_INPUT_ISSUES.course)
    courseId = input.courseId.toLowerCase()
  }

  let title: string | undefined
  if (create || input.title !== undefined) {
    const parsed = lessonSetTitleOf(input.title)
    if (parsed === null) return fail(LESSON_SET_INPUT_ISSUES.title)
    title = parsed
  }

  let description: string | null | undefined = create ? null : undefined
  if (input.description !== undefined && input.description !== null) {
    if (typeof input.description !== 'string') return fail(LESSON_SET_INPUT_ISSUES.description)
    const text = oneLine(input.description)
    if (hasControlChar(text) || charLength(text) > LESSON_SET_DESCRIPTION_MAX)
      return fail(LESSON_SET_INPUT_ISSUES.description)
    description = text === '' ? null : text
  } else if (input.description === null) description = null

  let meetings: number | null | undefined = create ? null : undefined
  if (input.meetings !== undefined && input.meetings !== null) {
    const value = input.meetings
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > LESSON_SET_MEETINGS_MAX
    )
      return fail(LESSON_SET_INPUT_ISSUES.meetings)
    meetings = value
  } else if (input.meetings === null) meetings = null

  let lessonIds: string[] | undefined
  if (create || input.lessonIds !== undefined) {
    const raw = input.lessonIds
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > LESSON_SET_MAX_LESSONS)
      return fail(LESSON_SET_INPUT_ISSUES.lessons)
    if (!raw.every(isUuid)) return fail(LESSON_SET_INPUT_ISSUES.lessonsOfCourse)
    const ids = raw.map((id) => id.toLowerCase())
    if (new Set(ids).size !== ids.length) return fail(LESSON_SET_INPUT_ISSUES.repeatedLessons)
    lessonIds = ids
  }

  if (create && courseId !== undefined && title !== undefined && lessonIds !== undefined)
    return {
      ok: true,
      value: {
        courseId,
        title,
        description: description ?? null,
        meetings: meetings ?? null,
        lessonIds,
      },
    }

  let status: LessonSetStatus | undefined
  if (input.status !== undefined) {
    if (!isLessonSetStatus(input.status)) return fail(LESSON_SET_INPUT_ISSUES.invalid)
    status = input.status
  }
  const value: UpdateLessonSetInput = {}
  if (title !== undefined) value.title = title
  if (description !== undefined) value.description = description
  if (meetings !== undefined) value.meetings = meetings
  if (lessonIds !== undefined) value.lessonIds = lessonIds
  if (status !== undefined) value.status = status
  return { ok: true, value }
}

/**
 * rascunho→publicado, publicado→arquivado, arquivado→publicado; o resto devolve a frase. O mesmo
 * estado de antes devolve `null` (nada muda: repetir o clique não é erro). As condições de publicar
 * (aulas no ar, curso publicado) são do serviço, com `LESSON_SET_STATE_ISSUES.publishNeedsLessons`.
 */
export function lessonSetStatusTransitionIssue(
  from: LessonSetStatus,
  to: LessonSetStatus,
): string | null {
  if (from === to) return null
  if (to === 'publicado') return null
  if (to === 'arquivado')
    return from === 'publicado' ? null : LESSON_SET_STATE_ISSUES.archiveOnlyInUse
  return LESSON_SET_STATE_ISSUES.noBackToDraft
}

/** "Nave Contra Asteroides, aulas 1 a 3" | ", aula 2" | ", aulas 1, 3 e 5". */
export function lessonSetSuggestedTitle(courseTitle: string, numbers: readonly number[]): string {
  const course = oneLine(courseTitle)
  const sorted = [...new Set(numbers.filter((n) => Number.isSafeInteger(n) && n > 0))].sort(
    (a, b) => a - b,
  )
  let lessons = ''
  if (sorted.length === 1) lessons = `aula ${sorted[0]}`
  else if (sorted.length > 1) {
    const consecutive = sorted.every((n, i) => i === 0 || n === (sorted[i - 1] ?? n) + 1)
    lessons =
      consecutive && sorted.length >= 3
        ? `aulas ${sorted[0]} a ${sorted.at(-1)}`
        : `aulas ${joinPt(sorted.map(String))}`
  }
  const title = lessons === '' ? course : course === '' ? lessons : `${course}, ${lessons}`
  // O nome sugerido sempre cabe na régua (curso de nome longo é cortado; a equipe edita).
  return [...title].slice(0, LESSON_SET_TITLE_MAX).join('').trimEnd()
}

/**
 * As até `max` habilidades mais marcadas nas partes e objetivos (empate: a ordem de SKILL_IDS).
 * Conta a marcação `skills` de cada parte e de cada objetivo (`completion.projectChecks`) da
 * estrutura publicada; id desconhecido é ignorado, e a mesma habilidade repetida na mesma marcação
 * conta uma vez. Sem marcação, `[]`.
 */
export function lessonSetSkills(
  lessons: readonly { sections: readonly LessonSection[] | null }[],
  max = 3,
): SkillId[] {
  const counts: Partial<Record<SkillId, number>> = {}
  const add = (skills: unknown) => {
    if (!Array.isArray(skills)) return
    for (const skill of new Set<unknown>(skills))
      if (isSkillId(skill)) counts[skill] = (counts[skill] ?? 0) + 1
  }
  for (const lesson of lessons)
    for (const section of lesson.sections ?? []) {
      add(section.skills)
      for (const check of section.completion?.projectChecks ?? []) add(check.skills)
    }
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 3
  return sortSkillCounts(counts)
    .slice(0, limit)
    .map((item) => item.skill)
}

/**
 * O resumo do conjunto (12.1, a D3 e a E3):
 * - turma: "3 aulas gravadas, para cerca de 2 encontros com a turma. Pratica pensar em passos e
 *   testar e corrigir.";
 * - família: "3 aulas gravadas. Pratica pensar em passos e persistir." (sem os encontros);
 * - sem marcação, a segunda frase é "As aulas ainda não têm habilidades marcadas.".
 */
export function lessonSetSummary(
  set: { lessons: number; meetings: number | null; skills: readonly SkillId[] },
  audience: 'turma' | 'familia',
): string {
  const n = isCount(set.lessons) ? set.lessons : 0
  let head =
    n === 0 ? 'Nenhuma aula escolhida' : `${n} ${n === 1 ? 'aula gravada' : 'aulas gravadas'}`
  const meetings = set.meetings
  if (audience === 'turma' && n > 0 && meetings !== null && isCount(meetings) && meetings > 0)
    head += `, para cerca de ${meetings} ${meetings === 1 ? 'encontro' : 'encontros'} com a turma`
  const skills = [...new Set(set.skills.filter(isSkillId))]
  const practice = skills.length
    ? `Pratica ${joinPt(skills.map(skillPhrase))}.`
    : 'As aulas ainda não têm habilidades marcadas.'
  return `${head}. ${practice}`
}

const LESSON_SET_ISSUE_TEXTS: Readonly<Record<LessonSetIssue, string>> = {
  // O "Ele" é o conjunto.
  'aula-fora-do-ar':
    'Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.',
  'curso-fora-do-ar': 'O curso deste conjunto não está publicado.',
  'sem-aulas': 'Escolha pelo menos uma aula.',
}

export function lessonSetIssueText(issue: LessonSetIssue): string {
  return LESSON_SET_ISSUE_TEXTS[issue]
}

/**
 * Acréscimo ao contrato: os avisos de um conjunto pelo que o banco diz agora (seção 2.4), na ordem
 * de `LESSON_SET_ISSUES`. A aula apagada já saiu da lista (FK em cascata).
 */
export function lessonSetIssuesFor(set: {
  course: { status: 'draft' | 'published' | 'archived' }
  lessons: readonly { available: boolean }[]
}): LessonSetIssue[] {
  const issues: LessonSetIssue[] = []
  if (set.lessons.length === 0) issues.push('sem-aulas')
  if (set.lessons.some((lesson) => !lesson.available)) issues.push('aula-fora-do-ar')
  if (set.course.status !== 'published') issues.push('curso-fora-do-ar')
  return issues
}

/** Acréscimo ao contrato: "usável" = publicado e sem nenhum aviso (regra adotada 74). */
export function lessonSetUsable(set: {
  status: LessonSetStatus
  issues: readonly LessonSetIssue[]
}): boolean {
  return set.status === 'publicado' && set.issues.length === 0
}

/** Acréscimo ao contrato: a caixa de cada aula no formulário ("Aula 1 · A nave se move"). */
export function lessonSetLessonLabel(lesson: {
  number: number | null
  title: string
  available?: boolean
}): string {
  const title = oneLine(lesson.title)
  const parts = [lesson.number === null ? title : `Aula ${lesson.number} · ${title}`]
  if (lesson.available === false) parts.push(LESSON_SET_ADMIN_TEXTS.offline)
  return parts.join(' · ')
}

// ── Evidências (members → institutions, seção 3) ────────────────────────────────────────────

export const LESSON_EVIDENCE_MAX_PROFILES = 60
export const LESSON_EVIDENCE_MAX_LESSONS = 12
/** Lote 19: a linha do tempo guarda os 200 registros mais novos (`timelineTruncated` quando cortou). */
export const LESSON_EVIDENCE_TIMELINE_MAX = 200
/** Lote 19: `timelineSince` e `skillsSince` vão até 40 dias antes do `until`. */
export const LESSON_EVIDENCE_WINDOW_MAX_DAYS = 40

export interface LessonEvidenceRequest {
  institutionId: string
  lessonIds: string[]
  profileIds: string[]
  until?: string
  /** Lote 19: a linha do tempo desde este instante. Só com UM perfil. */
  timelineSince?: string
  /** Lote 19: as vezes de cada habilidade desde este instante, só nas aulas pedidas. Só com UM perfil. */
  skillsSince?: string
  /**
   * Sistema Zero Escola, E6 ("Feita antes"): por perfil, o instante em que o aluno recebeu a atividade
   * da escola. O que ele fez antes só chega à escola quando a família liga
   * `shareJourneyCompletionsWithSchool`; sem isso, o Members tira os fatos de antes da resposta.
   */
  assignedSince?: Record<string, string>
}

/**
 * O pedido conferido: o corte sempre dito, os dois campos do lote 19 (`null` = não pedidos) e, só
 * quando veio, o `assignedSince` do E6 (as chaves em minúsculas, entre os perfis pedidos).
 */
export interface ParsedLessonEvidenceRequest {
  institutionId: string
  lessonIds: string[]
  profileIds: string[]
  until: string
  timelineSince: string | null
  skillsSince: string | null
  assignedSince?: Record<string, string>
}

/** Uma lista de uuids de 1 a `max`, sem repetir (também em maiúsculas); devolve minúsculos. */
function uuidList(raw: unknown, max: number): string[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > max || !raw.every(isUuid)) return null
  const ids = raw.map((id) => id.toLowerCase())
  return new Set(ids).size === ids.length ? ids : null
}

const EVIDENCE_WINDOW_MAX_MS = LESSON_EVIDENCE_WINDOW_MAX_DAYS * 24 * 60 * 60 * 1000

/**
 * Um dos dois começos do lote 19 (`timelineSince`, `skillsSince`): ausente ou `null` = não pedido;
 * presente, instante ISO com fuso, nunca depois do corte nem mais de 40 dias antes dele. Devolve
 * `undefined` quando recusa.
 */
function evidenceSince(raw: unknown, untilMs: number): string | null | undefined {
  if (raw === undefined || raw === null) return null
  if (!isIsoInstant(raw)) return undefined
  const ms = Date.parse(raw)
  if (ms > untilMs || ms < untilMs - EVIDENCE_WINDOW_MAX_MS) return undefined
  return new Date(ms).toISOString()
}

/**
 * Recusa repetido, fora do teto, uuid torto; `until` ausente ou no futuro vira `now`. Devolve os
 * uuids minúsculos e o `until` em ISO (`toISOString`). `until` que não é instante ISO com fuso
 * recusa. Campo desconhecido é ignorado.
 *
 * Lote 19 (regras da 6.2): `timelineSince` e `skillsSince` são opcionais e independentes; cada um é
 * um instante ISO com fuso, só vale com UM perfil, não vem depois do `until` (já cortado em agora)
 * nem mais de `LESSON_EVIDENCE_WINDOW_MAX_DAYS` dias antes dele. Fora disso recusa. Ausentes, saem
 * `null` (e o members responde como no lote 18).
 */
export function parseLessonEvidenceRequest(
  input: unknown,
  now: Date,
): ParsedLessonEvidenceRequest | null {
  if (!isRecord(input) || !isUuid(input.institutionId)) return null
  const lessonIds = uuidList(input.lessonIds, LESSON_EVIDENCE_MAX_LESSONS)
  const profileIds = uuidList(input.profileIds, LESSON_EVIDENCE_MAX_PROFILES)
  if (lessonIds === null || profileIds === null) return null
  const nowMs = now.getTime()
  if (!Number.isFinite(nowMs)) return null
  let untilMs = nowMs
  if (input.until !== undefined && input.until !== null) {
    if (!isIsoInstant(input.until)) return null
    untilMs = Math.min(Date.parse(input.until), nowMs)
  }
  const timelineSince = evidenceSince(input.timelineSince, untilMs)
  const skillsSince = evidenceSince(input.skillsSince, untilMs)
  if (timelineSince === undefined || skillsSince === undefined) return null
  if ((timelineSince !== null || skillsSince !== null) && profileIds.length !== 1) return null
  const assignedSince = evidenceAssignedSince(input.assignedSince, profileIds, untilMs)
  if (assignedSince === undefined) return null
  return {
    institutionId: input.institutionId.toLowerCase(),
    lessonIds,
    profileIds,
    until: new Date(untilMs).toISOString(),
    timelineSince,
    skillsSince,
    ...(assignedSince ? { assignedSince } : {}),
  }
}

/**
 * E6: o `assignedSince` (ausente ou `null` = não pedido). Um objeto com chaves entre os perfis
 * pedidos e valores instantes ISO com fuso, nunca depois do corte. Fora disso recusa (`undefined`).
 */
function evidenceAssignedSince(
  raw: unknown,
  profileIds: readonly string[],
  untilMs: number,
): Record<string, string> | null | undefined {
  if (raw === undefined || raw === null) return null
  if (!isRecord(raw)) return undefined
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(raw)) {
    const profileId = key.toLowerCase()
    if (!profileIds.includes(profileId) || profileId in out) return undefined
    if (!isIsoInstant(value)) return undefined
    const ms = Date.parse(value)
    if (ms > untilMs) return undefined
    out[profileId] = new Date(ms).toISOString()
  }
  return out
}

export interface LessonEvidenceObjective {
  sectionId: string
  checkId: string
  label: string
  optional: boolean
}

export interface LessonEvidenceLesson {
  lessonId: string
  title: string | null
  available: boolean
  objectives: LessonEvidenceObjective[]
  quizzes: number
}

export interface ProfileObjectiveEvidence {
  sectionId: string
  checkId: string
  passedAt: string | null
  /** Verificações da parte até o primeiro cumprido, inclusive; sem cumprir, todas. */
  tries: number
}

export interface ProfileLessonEvidence {
  lessonId: string
  opened: boolean
  completedAt: string | null
  verifications: number
  lastVerificationAt: string | null
  objectives: ProfileObjectiveEvidence[]
  quiz: { passed: number; scoreSum: number; attempts: number; passedAt: string | null }
}

/** Lote 19: os tipos de registro da linha do tempo (só as datas e um booleano; nunca o conteúdo). */
export const LESSON_EVIDENCE_TIMELINE_KINDS = ['verificou', 'concluiu', 'quiz'] as const
export type LessonEvidenceTimelineKind = (typeof LESSON_EVIDENCE_TIMELINE_KINDS)[number]

export interface LessonEvidenceTimelineEvent {
  at: string
  lessonId: string
  kind: LessonEvidenceTimelineKind
  /** verificou: todos os resultados passaram; quiz: aprovado; concluiu: sempre `true`. */
  passed: boolean
}

export interface ProfileEvidence {
  profileId: string
  lessons: ProfileLessonEvidence[]
  /** Lote 19, só quando pedido: em ordem de tempo, os 200 mais novos. */
  timeline?: LessonEvidenceTimelineEvent[]
  timelineTruncated?: boolean
  /** Lote 19, só quando pedido: só as habilidades com pelo menos uma vez. */
  skills?: { skill: SkillId; times: number }[]
}

export interface LessonEvidenceResponse {
  until: string
  lessons: LessonEvidenceLesson[]
  profiles: ProfileEvidence[]
}

function isInstantOrNull(value: unknown): value is string | null {
  return value === null || isIsoInstant(value)
}

/** Lê cada item; um só fora da forma recusa a lista inteira. */
function readAll<T>(raw: readonly unknown[], read: (item: unknown) => T | null): T[] | null {
  const out: T[] = []
  for (const item of raw) {
    const value = read(item)
    if (value === null) return null
    out.push(value)
  }
  return out
}

function readEvidenceObjective(raw: unknown): LessonEvidenceObjective | null {
  if (!isRecord(raw)) return null
  const { sectionId, checkId, label, optional } = raw
  if (typeof sectionId !== 'string' || typeof checkId !== 'string') return null
  if (typeof label !== 'string' || typeof optional !== 'boolean') return null
  return { sectionId, checkId, label, optional }
}

function readEvidenceLesson(raw: Record<string, unknown>, id: string): LessonEvidenceLesson | null {
  const { title, available, objectives, quizzes } = raw
  if (title !== null && typeof title !== 'string') return null
  if (typeof available !== 'boolean' || !Array.isArray(objectives) || !isCount(quizzes)) return null
  const read = readAll(objectives, readEvidenceObjective)
  if (read === null) return null
  return { lessonId: id, title, available, objectives: read, quizzes }
}

function readProfileObjective(raw: unknown): ProfileObjectiveEvidence | null {
  if (!isRecord(raw)) return null
  const { sectionId, checkId, passedAt, tries } = raw
  if (typeof sectionId !== 'string' || typeof checkId !== 'string') return null
  if (!isInstantOrNull(passedAt) || !isCount(tries)) return null
  return { sectionId, checkId, passedAt, tries }
}

function readProfileLesson(raw: Record<string, unknown>, id: string): ProfileLessonEvidence | null {
  const { opened, completedAt, verifications, lastVerificationAt, objectives, quiz } = raw
  if (typeof opened !== 'boolean' || !isInstantOrNull(completedAt)) return null
  if (!isCount(verifications) || !isInstantOrNull(lastVerificationAt)) return null
  if (!Array.isArray(objectives) || !isRecord(quiz)) return null
  const read = readAll(objectives, readProfileObjective)
  if (read === null) return null
  const { passed, scoreSum, attempts, passedAt } = quiz
  if (!isCount(passed) || !isCount(attempts) || !isInstantOrNull(passedAt)) return null
  if (typeof scoreSum !== 'number' || !Number.isFinite(scoreSum) || scoreSum < 0) return null
  return {
    lessonId: id,
    opened,
    completedAt,
    verifications,
    lastVerificationAt,
    objectives: read,
    quiz: { passed, scoreSum, attempts, passedAt },
  }
}

/**
 * Cada id pedido aparece uma vez, nenhum a mais; devolve na ordem pedida (com o id pedido).
 * Item fora da forma, id repetido, não pedido ou faltando: `null`.
 */
function inRequestedOrder<T>(
  raw: unknown,
  ids: readonly string[],
  key: string,
  read: (item: Record<string, unknown>, id: string) => T | null,
): T[] | null {
  if (!Array.isArray(raw) || raw.length !== ids.length) return null
  const byId = new Map<string, T>()
  for (const item of raw) {
    if (!isRecord(item)) return null
    const value = item[key]
    if (typeof value !== 'string') return null
    const id = value.toLowerCase()
    if (!ids.includes(id) || byId.has(id)) return null
    const parsed = read(item, id)
    if (parsed === null) return null
    byId.set(id, parsed)
  }
  const ordered: T[] = []
  for (const id of ids) {
    const parsed = byId.get(id)
    if (parsed === undefined) return null
    ordered.push(parsed)
  }
  return ordered
}

function isTimelineKind(value: unknown): value is LessonEvidenceTimelineKind {
  return (
    typeof value === 'string' &&
    (LESSON_EVIDENCE_TIMELINE_KINDS as readonly string[]).includes(value)
  )
}

/**
 * A linha do tempo de um perfil (lote 19): cada registro com instante ISO, aula pedida, tipo do
 * vocabulário e o booleano; um só fora da forma recusa (`null`). Volta em ordem de tempo e, acima
 * do teto, só os 200 mais novos, com `truncated`.
 */
function readTimeline(
  raw: unknown,
  truncatedRaw: unknown,
  lessonIds: readonly string[],
): { timeline: LessonEvidenceTimelineEvent[]; timelineTruncated: boolean } | null {
  if (!Array.isArray(raw)) return null
  if (truncatedRaw !== undefined && typeof truncatedRaw !== 'boolean') return null
  const events = readAll(raw, (item): LessonEvidenceTimelineEvent | null => {
    if (!isRecord(item)) return null
    const { at, lessonId, kind, passed } = item
    if (!isIsoInstant(at) || typeof lessonId !== 'string' || !isTimelineKind(kind)) return null
    if (typeof passed !== 'boolean') return null
    const id = lessonId.toLowerCase()
    if (!lessonIds.includes(id)) return null
    return { at, lessonId: id, kind, passed }
  })
  if (events === null) return null
  // `sort` é estável: o mesmo instante mantém a ordem que veio.
  events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const cut = events.length > LESSON_EVIDENCE_TIMELINE_MAX
  return {
    timeline: cut ? events.slice(-LESSON_EVIDENCE_TIMELINE_MAX) : events,
    timelineTruncated: cut || truncatedRaw === true,
  }
}

/**
 * As vezes de cada habilidade (lote 19): `{ skill, times }` com `times` inteiro ≥ 0. Habilidade
 * desconhecida e zero ficam de fora (só as que apareceram); repetida ou forma torta recusa.
 * Volta da mais praticada para a menos (empate na ordem do Mapa).
 */
function readSkillTimes(raw: unknown): { skill: SkillId; times: number }[] | null {
  if (!Array.isArray(raw)) return null
  const counts: Partial<Record<SkillId, number>> = {}
  for (const item of raw) {
    if (!isRecord(item) || typeof item.skill !== 'string' || !isCount(item.times)) return null
    if (!isSkillId(item.skill)) continue
    if (counts[item.skill] !== undefined) return null
    counts[item.skill] = item.times
  }
  return sortSkillCounts(counts).map((item) => ({ skill: item.skill, times: item.count }))
}

/**
 * A guarda do fio do lado do `institutions` (perfis só os pedidos; aulas na ordem pedida).
 * - Um item por aula pedida e um perfil por perfil pedido, cada perfil com uma entrada por aula
 *   pedida. Perfil ou aula não pedidos, repetidos ou faltando: `null` (vira `progressUnavailable`).
 * - A resposta fora de ordem é reposta na ordem pedida; os ids saem minúsculos, como foram pedidos.
 * - Remonta campo a campo: campo a mais é ignorado (nunca passa adiante). Data que não é instante
 *   ISO, contagem que não é inteiro ≥ 0 ou tipo torto: `null`.
 * - Lote 19, `opts`: com `timeline`/`skills`, lê os campos novos de cada perfil QUANDO vierem
 *   (ausentes = o members antigo: o perfil sai sem eles, não `null`); vindo tortos, `null`. Sem
 *   `opts`, os campos novos nunca passam (a resposta é a do lote 18).
 */
export function parseLessonEvidenceResponse(
  input: unknown,
  request: { lessonIds: readonly string[]; profileIds: readonly string[] },
  opts?: { timeline?: boolean; skills?: boolean },
): LessonEvidenceResponse | null {
  if (!isRecord(input) || !isIsoInstant(input.until)) return null
  const lessonIds = [...new Set(request.lessonIds.map((id) => id.toLowerCase()))]
  const profileIds = [...new Set(request.profileIds.map((id) => id.toLowerCase()))]
  const lessons = inRequestedOrder(input.lessons, lessonIds, 'lessonId', readEvidenceLesson)
  if (lessons === null) return null
  const profiles = inRequestedOrder(
    input.profiles,
    profileIds,
    'profileId',
    (item, id): ProfileEvidence | null => {
      const profileLessons = inRequestedOrder(
        item.lessons,
        lessonIds,
        'lessonId',
        readProfileLesson,
      )
      if (profileLessons === null) return null
      const profile: ProfileEvidence = { profileId: id, lessons: profileLessons }
      if (opts?.timeline === true && item.timeline !== undefined) {
        const read = readTimeline(item.timeline, item.timelineTruncated, lessonIds)
        if (read === null) return null
        profile.timeline = read.timeline
        profile.timelineTruncated = read.timelineTruncated
      }
      if (opts?.skills === true && item.skills !== undefined) {
        const skills = readSkillTimes(item.skills)
        if (skills === null) return null
        profile.skills = skills
      }
      return profile
    },
  )
  if (profiles === null) return null
  return { until: input.until, lessons, profiles }
}
