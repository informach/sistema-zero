/**
 * Faixas etárias do Sistema Zero (proposta "Trilhas por faixa etária", 06/12/2026, e Guia de perfis
 * pedagógicos por faixa etária). A faixa organiza o que a pessoa vê, com quem disputa no ranking e
 * quais recursos das ferramentas usa. Internamente é a idade em anos completos; para a criança aparece
 * só o nome.
 *
 * Regras puras (sem I/O): o Auth guarda a data de nascimento, o institutions guarda a faixa da turma e
 * o members compõe a faixa efetiva com `effectiveAgeBand`. O dia (`today`) é sempre o de São Paulo
 * (`saoPauloDayKey` de `@sistemazero/core/time`), nunca o dia em UTC.
 */
import { z } from 'zod'
import type { CreatorCapability } from '../creator-tools'
import { IdentityUuidSchema } from '../identity'
import type { InstitutionGrade } from '../institutions'

export const AGE_BANDS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
export type AgeBand = (typeof AGE_BANDS)[number]
export const AgeBandSchema = z.enum(AGE_BANDS)

/** Faixa de quem está na conta adulta. */
export const ADULT_AGE_BAND: AgeBand = 'realizador'

export interface AgeBandDefinition {
  readonly band: AgeBand
  /** Primeira idade (anos completos) da faixa. A Faísca acolhe também quem tem menos de 5. */
  readonly minAge: number
  /** Última idade da faixa; `null` = sem teto (Realizador). */
  readonly maxAge: number | null
  /** Nome padrão. O nome que a criança vê é editável na autoria (age_band_settings). */
  readonly defaultName: string
  readonly ageLabel: string
  /** Cor padrão da faixa (fundo escuro com texto branco, contraste AA). */
  readonly defaultColor: string
  /** Anos escolares em que a faixa é sugerida ao criar uma turma (referência do guia). */
  readonly suggestedGrades: readonly InstitutionGrade[]
  /**
   * A frase padrão da faixa (o que se trabalha nela), editável na autoria: a primeira frase do
   * perfil da faixa no Guia de Perfis Pedagógicos (edição de 06/12/2026), a base pedagógica.
   */
  readonly defaultPhrase: string
}

export const AGE_BAND_DEFINITIONS: Readonly<Record<AgeBand, AgeBandDefinition>> = {
  faisca: {
    band: 'faisca',
    minAge: 5,
    maxAge: 6,
    defaultName: 'Faísca',
    ageLabel: '5 e 6 anos',
    defaultColor: '#a34a00',
    suggestedGrades: ['ef1'],
    defaultPhrase: 'Criar pequenas experiências que respondem às escolhas da criança.',
  },
  explorador: {
    band: 'explorador',
    minAge: 7,
    maxAge: 8,
    defaultName: 'Explorador',
    ageLabel: '7 e 8 anos',
    defaultColor: '#0b6b74',
    suggestedGrades: ['ef2', 'ef3'],
    defaultPhrase:
      'Ajudar a criança a seguir, alterar e explicar pequenas sequências, mantendo apoio visual e oral.',
  },
  construtor: {
    band: 'construtor',
    minAge: 9,
    maxAge: 10,
    defaultName: 'Construtor',
    ageLabel: '9 e 10 anos',
    defaultColor: '#1b5cf3',
    suggestedGrades: ['ef4', 'ef5'],
    defaultPhrase:
      'Organizar projetos pequenos que combinem regras, representação visual e revisão.',
  },
  inventor: {
    band: 'inventor',
    minAge: 11,
    maxAge: 12,
    defaultName: 'Inventor',
    ageLabel: '11 e 12 anos',
    defaultColor: '#6b3fd1',
    suggestedGrades: ['ef6', 'ef7'],
    defaultPhrase:
      'Aprender a dividir um projeto em componentes, representar informações e investigar problemas com método.',
  },
  arquiteto: {
    band: 'arquiteto',
    minAge: 13,
    maxAge: 14,
    defaultName: 'Arquiteto',
    ageLabel: '13 e 14 anos',
    defaultColor: '#0b7a3e',
    suggestedGrades: ['ef8', 'ef9'],
    defaultPhrase:
      'Aprofundar a integração de componentes, a comparação de soluções e a revisão com critérios.',
  },
  visionario: {
    band: 'visionario',
    minAge: 15,
    maxAge: 17,
    defaultName: 'Visionário',
    ageLabel: '15 a 17 anos',
    defaultColor: '#a3271f',
    suggestedGrades: ['em1', 'em2', 'em3'],
    defaultPhrase:
      'Conduzir projetos com propósito, escopo viável, escolhas justificadas e comunicação para um público.',
  },
  realizador: {
    band: 'realizador',
    minAge: 18,
    maxAge: null,
    defaultName: 'Realizador',
    ageLabel: '18 anos ou mais',
    defaultColor: '#121a30',
    suggestedGrades: [],
    defaultPhrase:
      'Partir da experiência real e do propósito da pessoa, ensinar os fundamentos ainda necessários e construir autonomia com recursos e apoio.',
  },
}

/**
 * Recursos das ferramentas que cada faixa libera por padrão (proposta, Faixas › Recursos das
 * ferramentas). A política em vigor é editável na autoria; este é o valor inicial e o de reserva.
 * Cada faixa contém a anterior. Pensa e Zappy chegam juntos no Construtor, porque o Pensa conversa
 * com o Zappy.
 */
const FAISCA_TOOLS = ['studio', 'pinta', 'molda'] as const satisfies readonly CreatorCapability[]
const CONSTRUTOR_TOOLS = [
  ...FAISCA_TOOLS,
  'pinta-complete',
  'molda-intermediate',
  'ai',
  'pensa',
] as const satisfies readonly CreatorCapability[]
const INVENTOR_TOOLS = [
  ...CONSTRUTOR_TOOLS,
  'bridge',
] as const satisfies readonly CreatorCapability[]
const ARQUITETO_TOOLS = [
  ...INVENTOR_TOOLS,
  'pro',
  'molda-professional',
] as const satisfies readonly CreatorCapability[]

export const AGE_BAND_DEFAULT_CAPABILITIES: Readonly<
  Record<AgeBand, readonly CreatorCapability[]>
> = {
  faisca: FAISCA_TOOLS,
  explorador: FAISCA_TOOLS,
  construtor: CONSTRUTOR_TOOLS,
  inventor: INVENTOR_TOOLS,
  arquiteto: ARQUITETO_TOOLS,
  visionario: ARQUITETO_TOOLS,
  realizador: ARQUITETO_TOOLS,
}

/**
 * O ranking começa desligado na Faísca (o guia pede não fazer competição nessa idade) e sem faixa
 * conhecida. Para a criança, é a faixa pela IDADE (decisão de 07/12/2026): a criança de 5 anos numa
 * turma Explorador continua fora até os pais escolherem.
 */
export function rankingVisibleByDefault(ageBand: AgeBand | null): boolean {
  return ageBand !== null && ageBand !== 'faisca'
}

/**
 * O nome do mês do ranking (`m:2026-12` → "dezembro"), a chave de mês do Members para o ranking do
 * mês por faixa e o da turma; `null` sem a chave ou fora do formato.
 */
export function rankingMonthName(monthKey: string | undefined): string | null {
  const match = /^m:(\d{4})-(\d{2})$/.exec(monthKey ?? '')
  if (!match) return null
  const month = Number(match[2])
  if (month < 1 || month > 12) return null
  const date = new Date(Date.UTC(Number(match[1]), month - 1, 15))
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(date)
}

export function isAgeBand(value: unknown): value is AgeBand {
  return typeof value === 'string' && (AGE_BANDS as readonly string[]).includes(value)
}

export function ageBandIndex(band: AgeBand): number {
  return AGE_BANDS.indexOf(band)
}

/** Positivo se `a` vem depois de `b`. */
export function compareAgeBands(a: AgeBand, b: AgeBand): number {
  return ageBandIndex(a) - ageBandIndex(b)
}

export function laterAgeBand(a: AgeBand | null, b: AgeBand | null): AgeBand | null {
  if (a === null) return b
  if (b === null) return a
  return compareAgeBands(a, b) >= 0 ? a : b
}

export function nextAgeBand(band: AgeBand): AgeBand | null {
  return AGE_BANDS[ageBandIndex(band) + 1] ?? null
}

export function previousAgeBand(band: AgeBand): AgeBand | null {
  const index = ageBandIndex(band)
  return index > 0 ? (AGE_BANDS[index - 1] ?? null) : null
}

/** Faixas anteriores a `band`, da mais antiga à mais recente ("para relembrar"). */
export function earlierAgeBands(band: AgeBand): readonly AgeBand[] {
  return AGE_BANDS.slice(0, ageBandIndex(band))
}

export function ageBandForAge(age: number): AgeBand {
  if (!Number.isInteger(age) || age < 0) throw new RangeError(`Idade inválida: ${age}`)
  for (const band of AGE_BANDS) {
    const { maxAge } = AGE_BAND_DEFINITIONS[band]
    if (maxAge === null || age <= maxAge) return band
  }
  return ADULT_AGE_BAND
}

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** `YYYY-MM-DD` que é uma data de calendário de verdade. */
export function isCalendarDay(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DAY_KEY.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

/** Idade em anos completos no dia `today`. Nascido em 29/02 faz aniversário em 01/03 nos anos comuns. */
export function ageInFullYears(birthDate: string, today: string): number | null {
  if (!isCalendarDay(birthDate) || !isCalendarDay(today) || birthDate > today) return null
  const monthDay = (value: string) => Number(value.slice(5, 7)) * 100 + Number(value.slice(8, 10))
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
  return monthDay(today) < monthDay(birthDate) ? years - 1 : years
}

export function ageBandForBirthDate(birthDate: string | null, today: string): AgeBand | null {
  if (birthDate === null) return null
  const age = ageInFullYears(birthDate, today)
  return age === null ? null : ageBandForAge(age)
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/** Dia em que a pessoa completa `age` anos (29/02 vira 01/03 nos anos comuns). */
export function birthdayForAge(birthDate: string, age: number): string {
  if (!isCalendarDay(birthDate)) throw new RangeError(`Data inválida: ${birthDate}`)
  if (!Number.isInteger(age) || age < 0) throw new RangeError(`Idade inválida: ${age}`)
  const year = Number(birthDate.slice(0, 4)) + age
  const monthDay = birthDate.slice(5)
  if (monthDay === '02-29' && !isLeapYear(year)) return `${String(year).padStart(4, '0')}-03-01`
  return `${String(year).padStart(4, '0')}-${monthDay}`
}

/** Dia em que a faixa pela idade muda; `null` se já é Realizador ou a data é inválida. */
export function nextAgeBandChangeOn(birthDate: string | null, today: string): string | null {
  const band = ageBandForBirthDate(birthDate, today)
  if (band === null || birthDate === null) return null
  const next = nextAgeBand(band)
  if (next === null) return null
  return birthdayForAge(birthDate, AGE_BAND_DEFINITIONS[next].minAge)
}

/** Faixa sugerida ao criar uma turma de um ano escolar. */
export function suggestedAgeBandForGrade(grade: InstitutionGrade): AgeBand {
  for (const band of AGE_BANDS)
    if (AGE_BAND_DEFINITIONS[band].suggestedGrades.includes(grade)) return band
  return 'faisca'
}

export type EffectiveAgeBandSource = 'age' | 'class' | 'class-floor' | 'none'

export interface EffectiveAgeBandInput {
  /** Faixa pela data de nascimento, ou `null` sem data. */
  readonly ageBand: AgeBand | null
  /** Faixa da turma vigente (escolhida por quem criou a turma), ou `null` fora de turma. */
  readonly activeClassBand: AgeBand | null
  /** Faixa da última turma encerrada, ou `null`. */
  readonly lastEndedClassBand: AgeBand | null
}

export interface EffectiveAgeBand {
  readonly band: AgeBand | null
  readonly source: EffectiveAgeBandSource
}

/**
 * Qual faixa vale (proposta, "Qual faixa vale"):
 * 1. numa turma vigente, a faixa da turma, em todo lugar, mesmo com aniversário no meio;
 * 2. quando a turma termina, a faixa não desce: a maior entre a da idade e a da última turma, até a
 *    idade alcançar ou começar uma turma nova;
 * 3. fora da escola, a da idade;
 * 4. sem data de nascimento e sem turma, nenhuma (a criança vê só os itens livres).
 */
export function effectiveAgeBand(input: EffectiveAgeBandInput): EffectiveAgeBand {
  if (input.activeClassBand !== null) return { band: input.activeClassBand, source: 'class' }
  const floor = input.lastEndedClassBand
  if (floor !== null && (input.ageBand === null || compareAgeBands(floor, input.ageBand) > 0))
    return { band: floor, source: 'class-floor' }
  if (input.ageBand !== null) return { band: input.ageBand, source: 'age' }
  return { band: null, source: 'none' }
}

export const EffectiveAgeBandSchema = z.discriminatedUnion('source', [
  z.strictObject({ band: AgeBandSchema, source: z.literal('age') }),
  z.strictObject({ band: AgeBandSchema, source: z.literal('class') }),
  z.strictObject({ band: AgeBandSchema, source: z.literal('class-floor') }),
  z.strictObject({ band: z.null(), source: z.literal('none') }),
])

/**
 * A faixa de quem aprende, como o members a publica (`/gamification/me`, trilhas, ferramentas).
 * - Criança: a faixa efetiva (`effectiveAgeBand`), com a origem; `classEndsOn` é o último dia do ano
 *   letivo da turma vigente (só com `source: 'class'`).
 * - Adulto: sempre `realizador`, origem `adult`.
 * - `stale`: as fontes não responderam e valeu o último retrato guardado.
 */
export type LearnerAgeBandSource = EffectiveAgeBandSource | 'adult'

export interface LearnerAgeBandView {
  readonly band: AgeBand | null
  readonly source: LearnerAgeBandSource
  readonly classEndsOn: string | null
  readonly stale: boolean
}

export const LearnerAgeBandViewSchema = z.strictObject({
  band: AgeBandSchema.nullable(),
  source: z.enum(['age', 'class', 'class-floor', 'none', 'adult']),
  classEndsOn: z.string().nullable(),
  stale: z.boolean(),
})

/** A vista do adulto: o Realizador, sem turma. */
export const ADULT_LEARNER_AGE_BAND: LearnerAgeBandView = Object.freeze({
  band: ADULT_AGE_BAND,
  source: 'adult',
  classEndsOn: null,
  stale: false,
})

/** A criança ainda sem retrato e sem fontes: nenhuma faixa (vê só os itens livres). */
export const UNKNOWN_LEARNER_AGE_BAND: LearnerAgeBandView = Object.freeze({
  band: null,
  source: 'none',
  classEndsOn: null,
  stale: true,
})

// ── Faixa nova (gamificação, G2) ─────────────────────────────────────────────────────────────────

/** Por que a faixa nova chegou: `age` = o aniversário (com o presente); `class`/`class-floor` = a turma. */
export type BandCelebrationSource = Exclude<EffectiveAgeBandSource, 'none'>

/**
 * A última faixa nova da criança (`/gamification/me`): a tela celebra uma vez (guarda no aparelho
 * a faixa já vista). `coins` = o presente de aniversário (0 quando a faixa veio da turma).
 */
export interface BandCelebrationView {
  readonly band: AgeBand
  readonly source: BandCelebrationSource
  readonly coins: number
  /** Quando a faixa nova foi reconhecida (ISO). */
  readonly at: string
}

export const BandCelebrationViewSchema = z.strictObject({
  band: AgeBandSchema,
  source: z.enum(['age', 'class', 'class-floor']),
  coins: z.number().int().min(0),
  at: z.iso.datetime({ offset: true }),
})

/**
 * Um prêmio de trilha recente (`/gamification/me`): a trilha completa (`id` = a trilha) ou o item
 * feito como desafio (`id` = o curso ou a atividade). A tela celebra cada um uma vez (guarda no
 * aparelho os já vistos), qualquer que tenha sido o caminho da conclusão (aula, atividade, tablet).
 */
export interface TrackRewardView {
  readonly kind: 'track_complete' | 'challenge'
  readonly id: string
  readonly xp: number
  /** As moedas que entraram junto (o teto diário pode ter cortado as do desafio: 0 é real). */
  readonly coins: number
  readonly at: string
}

/** Quantos dias um prêmio de trilha fica para celebrar. */
export const TRACK_REWARD_CELEBRATION_DAYS = 14

// ── Leitura S2S da faixa pela data de nascimento (Auth → members) ──────────────────────────────
// O Auth guarda a data e nunca a devolve aqui: responde SÓ a faixa pela idade. O dia da próxima
// mudança fica de fora de propósito: junto com a faixa, ele revelaria a data de nascimento. O members
// recalcula a faixa todo dia. Perfil desconhecido, arquivado, sem data, com admissão pendente ou
// provisório da escola volta com `band: null` (na escola, vale a faixa da turma). O `profileId` volta
// em minúsculas.

export const PROFILE_AGE_BANDS_MAX = 100

export const ProfileAgeBandsRequestSchema = z.strictObject({
  profileIds: z.array(IdentityUuidSchema).min(1).max(PROFILE_AGE_BANDS_MAX),
})
export type ProfileAgeBandsRequest = z.infer<typeof ProfileAgeBandsRequestSchema>

const CalendarDaySchema = z.string().refine(isCalendarDay, 'Dia inválido.')

export const ProfileAgeBandFactSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  band: AgeBandSchema.nullable(),
})
export type ProfileAgeBandFact = z.infer<typeof ProfileAgeBandFactSchema>

export const ProfileAgeBandsResponseSchema = z.strictObject({
  /** Dia (São Paulo) usado no cálculo. */
  today: CalendarDaySchema,
  bands: z.array(ProfileAgeBandFactSchema).max(PROFILE_AGE_BANDS_MAX),
})
export type ProfileAgeBandsResponse = z.infer<typeof ProfileAgeBandsResponseSchema>

/** O fato que o Auth publica para um perfil: só a faixa pela idade. */
export function profileAgeBandFact(
  profileId: string,
  birthDate: string | null,
  today: string,
): ProfileAgeBandFact {
  return { profileId, band: ageBandForBirthDate(birthDate, today) }
}
