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
