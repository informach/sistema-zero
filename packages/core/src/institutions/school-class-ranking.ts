/**
 * Trilhas por faixa (G1): o ranking da turma. A escola liga ou desliga em cada turma
 * (`classes.ranking_enabled`); quem vê é o professor da turma e o aluno dela no tablet. O serviço das
 * escolas confere quem vê, a turma e os nomes; o Members soma o XP do mês e só devolve quem pode
 * aparecer (a chave dos pais, com o padrão da faixa: desligada na Faísca). Os dois lados importam
 * estes formatos.
 */
import { z } from 'zod'

/** Teto de alunos por pedido (uma turma). */
export const SCHOOL_CLASS_RANKING_MAX_PROFILES = 60

const ProfileIdSchema = z.uuid().transform((value) => value.toLowerCase())

/**
 * `POST /members/internal/class-ranking`: os alunos ativos da turma. No tablet vai também quem vê
 * (`viewerProfileId`, um dos alunos): quem está fora do ranking não vê a posição de ninguém.
 */
export const SchoolClassRankingRequestSchema = z
  .strictObject({
    profileIds: z.array(ProfileIdSchema).min(1).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
    viewerProfileId: ProfileIdSchema.optional(),
  })
  .refine((value) => !value.viewerProfileId || value.profileIds.includes(value.viewerProfileId), {
    message: 'Quem vê precisa ser um dos alunos da turma.',
    path: ['viewerProfileId'],
  })
export type SchoolClassRankingRequest = z.infer<typeof SchoolClassRankingRequestSchema>

export const SchoolClassRankingEntrySchema = z.strictObject({
  profileId: ProfileIdSchema,
  /** XP do mês (São Paulo). */
  xp: z.number().int().min(0),
  /** Posição de competição ("1224"): empates dividem a mesma posição. */
  position: z.number().int().min(1),
})

/** A resposta do Members: só quem pode aparecer, do maior XP do mês ao menor. */
export const SchoolClassRankingResponseSchema = z.strictObject({
  /** O mês do ranking (`m:YYYY-MM`). */
  monthKey: z.string().regex(/^m:\d{4}-\d{2}$/),
  entries: z.array(SchoolClassRankingEntrySchema).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
  /** Quantos alunos pedidos ficaram de fora (a chave dos pais ou o padrão da faixa), sem dizer quem. */
  hiddenCount: z.number().int().min(0).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
  /** Se quem vê (`viewerProfileId`) está no ranking; `null` quando o pedido não trouxe quem vê. */
  viewerShown: z.boolean().nullable(),
})
export type SchoolClassRankingResponse = z.infer<typeof SchoolClassRankingResponseSchema>

// ── As vistas do ranking da turma (G1b): o app Escola e o tablet ───────────────────────────────

/** O mês do ranking (`m:YYYY-MM`, São Paulo), o do Members. */
const MonthKeySchema = z.string().regex(/^m:\d{4}-\d{2}$/)
const EntryBase = {
  position: z.number().int().min(1),
  xp: z.number().int().min(0),
  /** O apelido do crachá (o primeiro nome e a inicial do sobrenome), como no mural do tablet. */
  firstName: z.string().min(1).max(120),
}

/**
 * O ranking desligado pela escola (ou, no tablet, sem turma deste ano, ou o aluno fora do ranking
 * pela chave dos pais ou pelo padrão da faixa): nada da turma sai.
 */
export const SchoolClassRankingOffViewSchema = z.strictObject({ enabled: z.literal(false) })

/** O tablet: sem id de ninguém; `isMe` marca a linha do próprio aluno. */
export const SchoolClassRankingStudentEntrySchema = z.strictObject({
  ...EntryBase,
  isMe: z.boolean(),
})

/** O app Escola: a matrícula e o nome do cadastro, como na lista de alunos da turma (A3). */
export const SchoolClassRankingStaffEntrySchema = z.strictObject({
  ...EntryBase,
  enrollmentId: z.uuid(),
  name: z.string().min(1).max(200),
})

export const SchoolClassRankingStudentViewSchema = z.discriminatedUnion('enabled', [
  SchoolClassRankingOffViewSchema,
  z.strictObject({
    enabled: z.literal(true),
    className: z.string(),
    monthKey: MonthKeySchema,
    entries: z.array(SchoolClassRankingStudentEntrySchema).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
  }),
])

export const SchoolClassRankingStaffViewSchema = z.discriminatedUnion('enabled', [
  SchoolClassRankingOffViewSchema,
  z.strictObject({
    enabled: z.literal(true),
    className: z.string(),
    monthKey: MonthKeySchema,
    entries: z.array(SchoolClassRankingStaffEntrySchema).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
    /** Quantos alunos ficaram de fora (a escolha da família), sem dizer quem. */
    hiddenCount: z.number().int().min(0).max(SCHOOL_CLASS_RANKING_MAX_PROFILES),
  }),
])

export type SchoolClassRankingOffView = z.infer<typeof SchoolClassRankingOffViewSchema>
export type SchoolClassRankingStudentEntry = z.infer<typeof SchoolClassRankingStudentEntrySchema>
export type SchoolClassRankingStaffEntry = z.infer<typeof SchoolClassRankingStaffEntrySchema>
export type SchoolClassRankingStudentView = z.infer<typeof SchoolClassRankingStudentViewSchema>
export type SchoolClassRankingStaffView = z.infer<typeof SchoolClassRankingStaffViewSchema>
export type SchoolClassRankingStaffOnView = Extract<SchoolClassRankingStaffView, { enabled: true }>
