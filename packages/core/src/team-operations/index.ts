import { z } from 'zod'
import { saoPauloDayKey } from '../time'

/**
 * Operação da equipe do Sistema Zero (proposta de melhoria do admin, 03/12/2026): cada fila da
 * Caixa tem dono, substituto e prazo; ausências dizem quem cobre; "Passar para" muda o dono de
 * um item só. Contratos puros, sem I/O: o Helpdesk guarda, o admin mostra e decide a ordem.
 */

/** As filas da Caixa, na ordem em que aparecem. */
export const TEAM_QUEUE_KEYS = [
  'duvidas',
  'ajuda',
  'projetos',
  'recados',
  'comunidade',
  'protegidos',
] as const
export type TeamQueueKey = (typeof TEAM_QUEUE_KEYS)[number]

export const TEAM_QUEUE_LABELS: Record<TeamQueueKey, string> = {
  duvidas: 'Dúvidas das aulas',
  ajuda: 'Ajuda',
  projetos: 'Projetos e revisões',
  recados: 'Recados',
  comunidade: 'Comunidade',
  protegidos: 'Casos protegidos',
}

/**
 * Prazo inicial de cada fila, em horas corridas, até a administração ajustar em Equipe e filas.
 * Dúvidas são triadas toda sexta (uma semana); casos protegidos pedem resposta no mesmo dia.
 */
export const DEFAULT_TEAM_QUEUE_DEADLINE_HOURS: Record<TeamQueueKey, number> = {
  duvidas: 168,
  ajuda: 24,
  projetos: 72,
  recados: 48,
  comunidade: 24,
  protegidos: 12,
}

/** Só a administração vê e configura esta fila (denúncia e privacidade, P1-14). */
export const ADMIN_ONLY_TEAM_QUEUES: readonly TeamQueueKey[] = ['protegidos']

export const MAX_TEAM_QUEUE_DEADLINE_HOURS = 24 * 30

/** Prazo da fila: inteiro de 1 hora a 30 dias, com o aviso em português. */
const deadlineHours = z
  .number({ message: 'O prazo precisa ser um número inteiro de horas.' })
  .int('O prazo precisa ser um número inteiro de horas.')
  .min(1, 'O prazo vai de 1 hora a 30 dias (720 horas).')
  .max(MAX_TEAM_QUEUE_DEADLINE_HOURS, 'O prazo vai de 1 hora a 30 dias (720 horas).')

const uuid = z.string().uuid()
const personName = z.string().trim().min(1).max(120)

/** `AAAA-MM-DD` que existe no calendário (31/02 e 13º mês são recusados na borda, não no banco). */
export function isRealDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false
  const parsed = new Date(`${value}T12:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const dayKey = z.string().refine(isRealDayKey, 'Use uma data que existe, no formato AAAA-MM-DD')

/** Horas por semana de uma pessoa: inteiro de 0 a 60, com o aviso em português. */
const weeklyHours = z
  .number({ message: 'As horas precisam ser um número inteiro de 0 a 60.' })
  .int('As horas precisam ser um número inteiro de 0 a 60.')
  .min(0, 'As horas vão de 0 a 60.')
  .max(60, 'As horas vão de 0 a 60.')

export const teamQueueKeySchema = z.enum(TEAM_QUEUE_KEYS)

/** Uma pessoa da equipe guardada com o nome da época (snapshot, sem FK entre serviços). */
export const teamPersonSchema = z.object({ userId: uuid, name: personName }).strict()
export type TeamPerson = z.infer<typeof teamPersonSchema>

/**
 * O cadastro da equipe que trabalha nas filas: só quem está aqui, ativo, pode ser dono,
 * substituto, cobertura ou receber um item. As horas planejadas e de reserva por semana são as
 * da proposta Família (Helena 24 + 6, Júlio 24 + 6, Vivianne 8 + 2) e alimentam a capacidade.
 */
export const teamMemberViewSchema = z
  .object({
    userId: uuid,
    name: personName,
    active: z.boolean(),
    plannedHours: weeklyHours,
    reserveHours: weeklyHours,
    updatedBy: teamPersonSchema,
    updatedAt: z.string().datetime(),
  })
  .strict()
export type TeamMemberView = z.infer<typeof teamMemberViewSchema>

export const teamMemberUpsertSchema = z
  .object({
    name: personName,
    active: z.boolean(),
    plannedHours: weeklyHours,
    reserveHours: weeklyHours,
  })
  .strict()
export type TeamMemberUpsert = z.infer<typeof teamMemberUpsertSchema>

export const teamQueueViewSchema = z
  .object({
    key: teamQueueKeySchema,
    label: z.string(),
    owner: teamPersonSchema.nullable(),
    substitute: teamPersonSchema.nullable(),
    deadlineHours: z.number().int().min(1).max(MAX_TEAM_QUEUE_DEADLINE_HOURS),
    updatedBy: teamPersonSchema.nullable(),
    updatedAt: z.string().datetime().nullable(),
  })
  .strict()
export type TeamQueueView = z.infer<typeof teamQueueViewSchema>

export const teamQueueUpdateSchema = z
  .object({
    owner: teamPersonSchema.nullable(),
    substitute: teamPersonSchema.nullable(),
    deadlineHours: deadlineHours,
  })
  .strict()
  .refine((value) => !value.owner || value.owner.userId !== value.substitute?.userId, {
    message: 'Dono e substituto precisam ser pessoas diferentes.',
    path: ['substitute'],
  })
export type TeamQueueUpdate = z.infer<typeof teamQueueUpdateSchema>

export const teamAbsenceInputSchema = z
  .object({
    person: teamPersonSchema,
    startsOn: dayKey,
    endsOn: dayKey,
    coveredBy: teamPersonSchema.nullable(),
    note: z.string().trim().max(280).nullable().default(null),
  })
  .strict()
  .refine((value) => value.startsOn <= value.endsOn, {
    message: 'A volta não pode ser antes da saída.',
    path: ['endsOn'],
  })
  .refine((value) => value.coveredBy?.userId !== value.person.userId, {
    message: 'Quem cobre precisa ser outra pessoa.',
    path: ['coveredBy'],
  })
export type TeamAbsenceInput = z.infer<typeof teamAbsenceInputSchema>

export const teamAbsenceViewSchema = z
  .object({
    id: uuid,
    person: teamPersonSchema,
    startsOn: dayKey,
    endsOn: dayKey,
    coveredBy: teamPersonSchema.nullable(),
    note: z.string().nullable(),
    createdBy: teamPersonSchema,
    createdAt: z.string().datetime(),
  })
  .strict()
export type TeamAbsenceView = z.infer<typeof teamAbsenceViewSchema>

/**
 * Chave estável de um item da Caixa: `<fila>:<origem>:<id da origem>` (ex.
 * `projetos:studio:bloco:aluno`). Só letras, números e `:_-.`, para caber em índice e em URL.
 */
export const teamItemKeySchema = z
  .string()
  .min(3)
  .max(300)
  .regex(/^[a-z]+:[A-Za-z0-9:_.-]+$/, 'Chave de item inválida')

/** A fila que a chave do item declara (o prefixo antes do primeiro `:`), se for uma fila. */
export function queueOfItemKey(itemKey: string): TeamQueueKey | null {
  const prefix = itemKey.slice(0, Math.max(0, itemKey.indexOf(':')))
  return (TEAM_QUEUE_KEYS as readonly string[]).includes(prefix) ? (prefix as TeamQueueKey) : null
}

/**
 * "Passar para": a fila vem da própria chave do item e precisa bater com a fila declarada, para
 * que um item da fila de casos protegidos nunca seja gravado como se fosse de outra fila.
 */
export const teamAssignmentInputSchema = z
  .object({ itemKey: teamItemKeySchema, queue: teamQueueKeySchema, assignee: teamPersonSchema })
  .strict()
  .refine((value) => queueOfItemKey(value.itemKey) === value.queue, {
    message: 'A chave do item é de outra fila.',
    path: ['itemKey'],
  })
export type TeamAssignmentInput = z.infer<typeof teamAssignmentInputSchema>

export const teamAssignmentViewSchema = z
  .object({
    itemKey: teamItemKeySchema,
    queue: teamQueueKeySchema,
    assignee: teamPersonSchema,
    assignedBy: teamPersonSchema,
    assignedAt: z.string().datetime(),
  })
  .strict()
export type TeamAssignmentView = z.infer<typeof teamAssignmentViewSchema>

export const MAX_TEAM_ASSIGNMENT_LOOKUP = 300

export const teamAssignmentLookupSchema = z
  .object({ itemKeys: z.array(teamItemKeySchema).max(MAX_TEAM_ASSIGNMENT_LOOKUP) })
  .strict()

export const teamItemKeyBodySchema = z.object({ itemKey: teamItemKeySchema }).strict()

/** A ausência vale no dia `day` (os dois extremos contam: sai na segunda, volta na terça). */
export function absenceCovers(
  absence: Pick<TeamAbsenceView, 'startsOn' | 'endsOn'>,
  day: string,
): boolean {
  return absence.startsOn <= day && day <= absence.endsOn
}

/** A ausência da pessoa naquele dia, se houver (a mais recente vence quando há duas). */
export function absenceOf(
  userId: string,
  absences: readonly TeamAbsenceView[],
  day: string,
): TeamAbsenceView | null {
  const found = absences
    .filter((absence) => absence.person.userId === userId && absenceCovers(absence, day))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return found[0] ?? null
}

export type TeamOwnerReason =
  | 'passado'
  | 'dono'
  | 'cobertura'
  | 'substituto'
  | 'sem_dono'
  | 'unavailable'

export interface ResolvedTeamOwner {
  person: TeamPerson | null
  reason: TeamOwnerReason
  /** Quem estaria com o item se estivesse aqui (quando o dono efetivo é cobertura ou substituto). */
  absent: TeamPerson | null
}

/**
 * O "Passar para" vale enquanto o item não reabriu: uma mensagem nova depois de passar (o item
 * aberto de novo, com `openedAt` mais recente que a passagem) devolve o item ao dono da fila.
 */
export function assignmentApplies(
  assignment: Pick<TeamAssignmentView, 'assignedAt'>,
  openedAt: Date | null | undefined,
): boolean {
  return !openedAt || Date.parse(assignment.assignedAt) >= openedAt.getTime()
}

/**
 * Quem cuida do item hoje. Ordem: quem recebeu o item ("Passar para", se ainda vale) ou, se essa
 * pessoa está ausente, quem cobre a ausência dela; depois o dono da fila ou quem cobre o dono;
 * por fim o substituto da fila. Sem ninguém disponível, o item fica sem dono, e a tela mostra
 * isso em vez de inventar alguém.
 */
export function resolveTeamOwner(input: {
  queue: Pick<TeamQueueView, 'owner' | 'substitute'>
  absences: readonly TeamAbsenceView[]
  day: string
  assignment?: Pick<TeamAssignmentView, 'assignee' | 'assignedAt'> | null
  openedAt?: Date | null
  /**
   * Quem saiu do cadastro da equipe (inativo): não recebe nada, nem pela fila, nem pela passagem,
   * nem pela cobertura. O item cai no próximo da régua, como se a pessoa não estivesse ali.
   */
  inactive?: ReadonlySet<string>
}): ResolvedTeamOwner {
  const { queue, absences, day } = input
  const inactive = input.inactive ?? new Set<string>()
  const gone = (person: TeamPerson | null | undefined) =>
    person !== null && person !== undefined && inactive.has(person.userId)
  const assignment =
    input.assignment && assignmentApplies(input.assignment, input.openedAt)
      ? input.assignment
      : null
  // Não é type guard de propósito: "não disponível" não quer dizer "não é pessoa".
  const isAway = (person: TeamPerson) => absenceOf(person.userId, absences, day) !== null
  const away: { first: TeamPerson | null } = { first: null }
  const candidates: Array<{ person: TeamPerson; reason: TeamOwnerReason }> = []
  const consider = (person: TeamPerson | null | undefined, reason: TeamOwnerReason) => {
    if (!person || gone(person)) return
    if (!isAway(person)) {
      candidates.push({ person, reason })
      return
    }
    away.first ??= person
    const cover = absenceOf(person.userId, absences, day)?.coveredBy
    if (cover && !isAway(cover) && !gone(cover))
      candidates.push({ person: cover, reason: 'cobertura' })
  }
  if (assignment) consider(assignment.assignee, 'passado')
  consider(queue.owner, 'dono')
  if (queue.substitute && !isAway(queue.substitute) && !gone(queue.substitute))
    candidates.push({ person: queue.substitute, reason: 'substituto' })
  const chosen = candidates[0]
  if (!chosen) return { person: null, reason: 'sem_dono', absent: away.first }
  return {
    person: chosen.person,
    reason: chosen.reason,
    absent: chosen.reason === 'passado' ? null : away.first,
  }
}

/** Prazo do item: aberto em + horas da fila. */
export function teamItemDeadline(openedAt: Date, deadlineHours: number): Date {
  return new Date(openedAt.getTime() + deadlineHours * 3_600_000)
}

export type TeamDeadlineState = 'vencido' | 'hoje' | 'amanha' | 'semana' | 'depois'

export const TEAM_DEADLINE_LABELS: Record<TeamDeadlineState, string> = {
  vencido: 'Vencido',
  hoje: 'Vence hoje',
  amanha: 'Vence amanhã',
  semana: 'Nesta semana',
  depois: 'Mais adiante',
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/**
 * Situação do prazo pelo calendário de São Paulo: passou do instante → vencido; cai hoje ou
 * amanhã → hoje/amanhã; até 7 dias → nesta semana; depois disso → mais adiante.
 */
export function teamDeadlineState(deadline: Date, now: Date): TeamDeadlineState {
  if (deadline.getTime() <= now.getTime()) return 'vencido'
  const today = saoPauloDayKey(now)
  const due = saoPauloDayKey(deadline)
  if (due === today) return 'hoje'
  if (due === addDays(today, 1)) return 'amanha'
  if (due <= addDays(today, 7)) return 'semana'
  return 'depois'
}

/** As filas com o padrão aplicado onde a administração ainda não configurou. */
export function withDefaultQueues(saved: readonly TeamQueueView[]): TeamQueueView[] {
  return TEAM_QUEUE_KEYS.map(
    (key) =>
      saved.find((queue) => queue.key === key) ?? {
        key,
        label: TEAM_QUEUE_LABELS[key],
        owner: null,
        substitute: null,
        deadlineHours: DEFAULT_TEAM_QUEUE_DEADLINE_HOURS[key],
        updatedBy: null,
        updatedAt: null,
      },
  )
}

// ── Configuração da equipe (melhoria do admin, Lote 13) ──────────────────────

/**
 * A cotação do dólar (centavos de real por US$ 1) que converte o custo de uso, guardado em
 * micro-US$, em reais nos Indicadores. Quem muda é a administração, em Equipe e filas.
 */
export const MIN_USD_BRL_RATE_CENTS = 100
export const MAX_USD_BRL_RATE_CENTS = 5_000
const usdBrlRateCents = z
  .number()
  .int('Use centavos inteiros.')
  .min(MIN_USD_BRL_RATE_CENTS, 'A cotação vai de R$ 1,00 a R$ 50,00.')
  .max(MAX_USD_BRL_RATE_CENTS, 'A cotação vai de R$ 1,00 a R$ 50,00.')

export const teamSettingsViewSchema = z
  .object({
    /** `null` enquanto ninguém configurou: o custo em reais não aparece. */
    usdBrlRateCents: usdBrlRateCents.nullable(),
    updatedBy: teamPersonSchema.nullable(),
    updatedAt: z.string().datetime().nullable(),
  })
  .strict()
export type TeamSettingsView = z.infer<typeof teamSettingsViewSchema>

export const teamSettingsUpdateSchema = z.object({ usdBrlRateCents }).strict()
export type TeamSettingsUpdate = z.infer<typeof teamSettingsUpdateSchema>

/** Micro-US$ em reais pela cotação (centavos por US$ 1). */
export function microUsdToBrl(microUsd: number, rateCents: number): number {
  return (microUsd / 1_000_000) * (rateCents / 100)
}

// ── Revisão da semana (melhoria do admin, Lote 14) ────────────────────────────

/** A segunda-feira (São Paulo) da semana do instante, `AAAA-MM-DD`. */
export function weekStartOf(date: Date): string {
  const day = new Date(`${saoPauloDayKey(date)}T12:00:00.000Z`)
  return new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000)
    .toISOString()
    .slice(0, 10)
}

/** Uma segunda-feira de verdade no formato `AAAA-MM-DD`. */
export function isWeekStart(value: string): boolean {
  return isRealDayKey(value) && new Date(`${value}T12:00:00.000Z`).getUTCDay() === 1
}

/** A segunda-feira `weeks` semanas depois (negativo = antes). */
export function shiftWeek(weekStart: string, weeks: number): string {
  return new Date(new Date(`${weekStart}T12:00:00.000Z`).getTime() + weeks * 7 * 86_400_000)
    .toISOString()
    .slice(0, 10)
}

export const weekStartSchema = z.string().refine(isWeekStart, 'A semana começa numa segunda-feira.')

export const WEEKLY_AGREEMENT_STATES = ['aberto', 'feito', 'cancelado'] as const
export type WeeklyAgreementState = (typeof WEEKLY_AGREEMENT_STATES)[number]
export const WEEKLY_AGREEMENT_STATE_LABELS: Record<WeeklyAgreementState, string> = {
  aberto: 'Em aberto',
  feito: 'Feito',
  cancelado: 'Cancelado',
}

const signalCount = z.number().int().min(0).nullable()

/**
 * Os sinais da semana, guardados como estavam no momento em que a semana foi fechada. `null` é o
 * sinal que não deu para ler (a leitura não respondeu, ou o grupo tinha menos de 10 pessoas).
 */
export const weeklySignalsSchema = z
  .object({
    activeFamilies: signalCount,
    monthlyRevenueCents: signalCount,
    exits: signalCount,
    openRecoveryCases: signalCount,
    parentActivationRate: z.number().min(0).max(1).nullable(),
    childMinutes: signalCount,
    questions: signalCount,
    waitingItems: signalCount,
    overdueItems: signalCount,
    familyCostCents: signalCount,
    /** As horas da equipe na semana (Lote 15), com uma casa decimal. */
    teamHours: z.number().min(0).max(100_000).nullable(),
    topics: z
      .array(
        z
          .object({
            groupId: uuid,
            subject: z.string().max(200),
            lessonTitle: z.string().max(300),
            questions: z.number().int().min(0),
          })
          .strict(),
      )
      .max(10),
    /** As leituras que não responderam quando os sinais foram lidos. */
    missing: z.array(z.string().max(60)).max(20),
  })
  .strict()
export type WeeklySignals = z.infer<typeof weeklySignalsSchema>

export const weeklyAgreementViewSchema = z
  .object({
    id: uuid,
    weekStart: weekStartSchema,
    text: z.string(),
    owner: teamPersonSchema,
    dueOn: dayKey.nullable(),
    state: z.enum(WEEKLY_AGREEMENT_STATES),
    createdBy: teamPersonSchema,
    createdAt: z.string().datetime(),
    updatedBy: teamPersonSchema,
    updatedAt: z.string().datetime(),
  })
  .strict()
export type WeeklyAgreementView = z.infer<typeof weeklyAgreementViewSchema>

export const weeklyAgreementInputSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(3, 'Escreva o combinado em poucas palavras.')
      .max(300, 'O combinado vai até 300 caracteres.'),
    owner: teamPersonSchema,
    dueOn: dayKey.nullable().default(null),
  })
  .strict()
export type WeeklyAgreementInput = z.infer<typeof weeklyAgreementInputSchema>

export const weeklyAgreementStateSchema = z
  .object({ state: z.enum(WEEKLY_AGREEMENT_STATES) })
  .strict()

export const weeklyLearningViewSchema = z
  .object({
    id: uuid,
    weekStart: weekStartSchema,
    text: z.string(),
    createdBy: teamPersonSchema,
    createdAt: z.string().datetime(),
  })
  .strict()
export type WeeklyLearningView = z.infer<typeof weeklyLearningViewSchema>

export const weeklyLearningInputSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(3, 'Escreva o aprendizado em poucas palavras.')
      .max(500, 'O aprendizado vai até 500 caracteres.'),
  })
  .strict()

export const weeklyCloseInputSchema = z.object({ signals: weeklySignalsSchema }).strict()

/** O máximo de combinados de semanas anteriores que seguem em aberto na tela. */
export const MAX_CARRIED_AGREEMENTS = 100
/** O máximo de combinados e de aprendizados registrados numa semana (a lista nunca corta). */
export const MAX_WEEKLY_ITEMS = 200

export const weeklyReviewViewSchema = z
  .object({
    weekStart: weekStartSchema,
    state: z.enum(['aberta', 'fechada']),
    /** Os sinais congelados ao fechar (`null` enquanto a semana está aberta). */
    signals: weeklySignalsSchema.nullable(),
    closedBy: teamPersonSchema.nullable(),
    closedAt: z.string().datetime().nullable(),
    /** Os combinados feitos nesta semana. */
    agreements: z.array(weeklyAgreementViewSchema),
    /** Os combinados de semanas anteriores que seguem em aberto (os mais antigos primeiro). */
    carried: z.array(weeklyAgreementViewSchema),
    /** Há mais combinados em aberto do que a lista mostra. */
    carriedTruncated: z.boolean(),
    learnings: z.array(weeklyLearningViewSchema),
  })
  .strict()
export type WeeklyReviewView = z.infer<typeof weeklyReviewViewSchema>

// ── Horas da equipe (melhoria do admin, Lote 15) ─────────────────────────────

/** As frentes em que a equipe divide as horas da semana. */
export const TEAM_HOUR_FRONTS = [
  'caixa',
  'conteudo',
  'gravacao',
  'familias',
  'gestao',
  'outros',
] as const
export type TeamHourFront = (typeof TEAM_HOUR_FRONTS)[number]
export const TEAM_HOUR_FRONT_LABELS: Record<TeamHourFront, string> = {
  caixa: 'Caixa e atendimento',
  conteudo: 'Conteúdo e publicação',
  gravacao: 'Gravação e produção',
  familias: 'Famílias e vendas',
  gestao: 'Gestão e revisão',
  outros: 'Outros',
}

/** A capacidade planejada da proposta: Helena 24, Júlio 24 e Vivianne 8 horas por semana. */
export const TEAM_CAPACITY_REFERENCE_HOURS = 56
/** Acima desta parte da capacidade, a semana pesa; duas semanas seguidas pedem reforço. */
export const TEAM_REINFORCEMENT_SHARE = 0.8
/** Até quantas semanas para trás a pessoa registra as próprias horas. */
export const TEAM_HOURS_EDITABLE_WEEKS = 8
/** Quantas semanas a leitura das horas mostra. */
export const TEAM_HOURS_WEEKS = 8

/** Horas com uma casa decimal (meia hora = 0,5), de 0 a 60 por frente. */
const frontHours = z
  .number({ message: 'As horas precisam ser um número.' })
  .min(0, 'As horas vão de 0 a 60.')
  .max(60, 'As horas vão de 0 a 60.')
  .refine((value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9, {
    message: 'Use no máximo uma casa decimal (por exemplo, 2,5).',
  })

export const teamHoursInputSchema = z
  .object({
    entries: z
      .array(z.object({ front: z.enum(TEAM_HOUR_FRONTS), hours: frontHours }).strict())
      .max(TEAM_HOUR_FRONTS.length),
  })
  .strict()
  .refine(
    (value) => new Set(value.entries.map((entry) => entry.front)).size === value.entries.length,
    {
      message: 'Cada frente aparece uma vez só.',
    },
  )
  // Soma em décimos: 4,4 + 59,7 + 15,9 dá 80 certinho, sem a sobra do ponto flutuante.
  .refine(
    (value) => value.entries.reduce((sum, entry) => sum + Math.round(entry.hours * 10), 0) <= 800,
    {
      message: 'A semana passa de 80 horas: confira os números.',
    },
  )
export type TeamHoursInput = z.infer<typeof teamHoursInputSchema>

export const teamHoursEntrySchema = z
  .object({ person: teamPersonSchema, front: z.enum(TEAM_HOUR_FRONTS), hours: z.number().min(0) })
  .strict()
export type TeamHoursEntry = z.infer<typeof teamHoursEntrySchema>

export const teamCapacityMemberSchema = z
  .object({
    userId: uuid,
    name: personName,
    plannedHours: weeklyHours,
    reserveHours: weeklyHours,
  })
  .strict()
export const teamCapacityMembersSchema = z
  .array(teamCapacityMemberSchema)
  .max(1000)
  .refine(
    (members) => new Set(members.map((member) => member.userId)).size === members.length,
    'Uma pessoa aparece uma vez na capacidade semanal.',
  )
export type TeamCapacityMember = z.infer<typeof teamCapacityMemberSchema>
export interface TeamWeekCapacity {
  weekStart: string
  capturedAt: string
  members: TeamCapacityMember[]
}

export const teamHoursWeekSchema = z
  .object({
    weekStart: weekStartSchema,
    hours: z.number().min(0),
    /** Alguém registrou horas nesta semana (sem registro, `hours` é 0 e não é um número lido). */
    recorded: z.boolean(),
    /** Capacidade congelada na primeira submissão corrente; sem prova histórica, null. */
    planned: z.number().min(0).nullable(),
    /** Todas as pessoas da capacidade congelada submeteram horas, inclusive zero explícito. */
    complete: z.boolean().default(false),
  })
  .strict()
export type TeamHoursWeek = z.infer<typeof teamHoursWeekSchema>

export const TEAM_REINFORCEMENT_STATES = ['ok', 'atencao', 'reforco', 'indisponivel'] as const
export type TeamReinforcementState = (typeof TEAM_REINFORCEMENT_STATES)[number]

export const teamHoursViewSchema = z
  .object({
    weekStart: weekStartSchema,
    /** As semanas até a pedida, a mais antiga primeiro. */
    weeks: z.array(teamHoursWeekSchema),
    /** As horas de cada pessoa na semana pedida. */
    entries: z.array(teamHoursEntrySchema),
    /** As horas de quem está lendo, na semana pedida. */
    mine: z.array(z.object({ front: z.enum(TEAM_HOUR_FRONTS), hours: z.number().min(0) }).strict()),
    /** Quem lê está no cadastro da equipe, ativo, e pode registrar as próprias horas. */
    canLog: z.boolean(),
    reinforcement: z.enum(TEAM_REINFORCEMENT_STATES),
  })
  .strict()
export type TeamHoursView = z.infer<typeof teamHoursViewSchema>

/** Visão pessoal da equipe/autoria: não contém a coorte, as filas ou as horas de outra pessoa. */
export const teamOwnHoursViewSchema = z
  .object({
    weekStart: weekStartSchema,
    mine: teamHoursViewSchema.shape.mine,
    canLog: z.boolean(),
    submitted: z.boolean(),
    plannedHours: weeklyHours.nullable(),
    reserveHours: weeklyHours.nullable(),
  })
  .strict()
export type TeamOwnHoursView = z.infer<typeof teamOwnHoursViewSchema>

/** Capacidade factual; zero não é substituído pela referência comercial. */
export function teamCapacity(planned: number): number {
  return planned
}

/** O limite da semana: 80% da capacidade (56 h na proposta, se o cadastro estiver vazio). */
export function teamHoursLimit(planned: number): number {
  return teamCapacity(planned) * TEAM_REINFORCEMENT_SHARE
}

/**
 * Reforço: duas semanas seguidas acima de 80% da capacidade. Contam as semanas que já terminaram
 * e a semana em curso só quando ela já passou do limite (ela ainda vai crescer). Uma semana acima
 * é atenção.
 */
export function reinforcementState(
  weeks: readonly TeamHoursWeek[],
  currentWeek: string,
): TeamReinforcementState {
  const above = (week: TeamHoursWeek) =>
    week.planned !== null && week.hours > teamHoursLimit(week.planned)
  const state = (week: TeamHoursWeek): boolean | null =>
    above(week) ? true : week.planned !== null && week.complete ? false : null
  const ordered = [...weeks].sort((a, b) => a.weekStart.localeCompare(b.weekStart))
  const ended = ordered.filter((week) => week.weekStart < currentWeek)
  const current = ordered.find((week) => week.weekStart === currentWeek)
  const flags = [...ended.slice(-2).map(state), ...(current && above(current) ? [true] : [])]
  const lastTwo = flags.slice(-2)
  if (lastTwo.length === 2 && lastTwo.every(Boolean)) return 'reforco'
  if (lastTwo.at(-1) === true) return 'atencao'
  if (lastTwo.at(-1) !== false || (current && (current.planned === null || !current.complete)))
    return 'indisponivel'
  return 'ok'
}
