import { z } from 'zod'

/**
 * O Pensa do Família (17/12/2026, canvas "Pensa do Família · proposta"): a pergunta que um cartão
 * responde. Opcional no nó: os quadros de antes não têm e continuam valendo. A Decisão e a Dúvida
 * seguem no `role` de sempre; Anotação pode repetir, as outras aparecem uma vez por quadro.
 */
export const PENSA_BOARD_SLOTS = [
  'ideia',
  'personagem',
  'desafio',
  'vencer',
  'cenario',
  'movimento',
  'erro',
  'anotacao',
] as const
export type PensaBoardSlot = (typeof PENSA_BOARD_SLOTS)[number]
/** Os lugares que aparecem uma vez só num quadro. */
export const PENSA_BOARD_UNIQUE_SLOTS: readonly PensaBoardSlot[] = PENSA_BOARD_SLOTS.filter(
  (slot) => slot !== 'anotacao',
)

export const PENSA_BOARD_PLAN_LIMITS = {
  missions: 40,
  missionChars: 300,
  missionSources: 8,
  log: 60,
  logChars: 200,
  /** Os cartões que um pedido de sugestão leva. */
  suggestCards: 20,
  /** As missões que uma sugestão devolve. */
  suggestMissions: 12,
} as const

export const PENSA_BOARD_PLAN_TIMES = ['20min', '1h', 'mais', 'nao-sei'] as const
export const PENSA_BOARD_PLAN_DEVICES = ['computador', 'celular', 'os-dois'] as const

export const PensaBoardMissionSchema = z.strictObject({
  id: z.uuid(),
  text: z.string().trim().min(1).max(PENSA_BOARD_PLAN_LIMITS.missionChars),
  /** Os cartões de onde a missão veio ("De: Desafio"). O cartão pode sumir depois. */
  from: z.array(z.uuid()).max(PENSA_BOARD_PLAN_LIMITS.missionSources),
  /** "Fica para depois": não entra na contagem do plano. */
  later: z.boolean(),
  doneAt: z.iso.datetime().nullable(),
})
export type PensaBoardMission = z.infer<typeof PensaBoardMissionSchema>

/**
 * O plano de jogo de um quadro adulto. Mora dentro do documento do quadro (CAS e versões de
 * sempre); o quadro não muda quando o plano nasce.
 */
export const PensaBoardPlanSchema = z
  .strictObject({
    createdAt: z.iso.datetime(),
    source: z.enum(['suggestion', 'manual']),
    /** Os cartões escolhidos no passo 1 (só os textos deles foram usados). */
    sourceNodeIds: z.array(z.uuid()).max(100),
    time: z.enum(PENSA_BOARD_PLAN_TIMES).nullable(),
    device: z.enum(PENSA_BOARD_PLAN_DEVICES).nullable(),
    missions: z.array(PensaBoardMissionSchema).min(1).max(PENSA_BOARD_PLAN_LIMITS.missions),
    /** O registro ("Você concluiu a missão 1."), do mais antigo para o mais novo. */
    log: z
      .array(
        z.strictObject({
          at: z.iso.datetime(),
          text: z.string().trim().min(1).max(PENSA_BOARD_PLAN_LIMITS.logChars),
        }),
      )
      .max(PENSA_BOARD_PLAN_LIMITS.log),
  })
  .superRefine((plan, ctx) => {
    if (new Set(plan.missions.map((mission) => mission.id)).size !== plan.missions.length)
      ctx.addIssue({ code: 'custom', message: 'Missões repetidas.' })
  })
export type PensaBoardPlan = z.infer<typeof PensaBoardPlanSchema>

/** O resumo da lista ("Plano: 2 de 6 missões"), calculado pelo Members a cada leitura. */
export const PensaBoardPlanSummarySchema = z.strictObject({
  done: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  next: z.string().max(PENSA_BOARD_PLAN_LIMITS.missionChars).nullable(),
})
export type PensaBoardPlanSummary = z.infer<typeof PensaBoardPlanSummarySchema>

/**
 * As contas do plano: só as missões de agora contam; a próxima é a primeira de agora por fazer.
 * Aceita o que veio do banco sem confiar na forma (quadro torto = `null`).
 */
export function pensaBoardPlanSummary(plan: unknown): PensaBoardPlanSummary | null {
  const parsed = PensaBoardPlanSchema.safeParse(plan)
  if (!parsed.success) return null
  const now = parsed.data.missions.filter((mission) => !mission.later)
  const next = now.find((mission) => mission.doneAt === null)
  return {
    done: now.filter((mission) => mission.doneAt !== null).length,
    total: now.length,
    next: next?.text ?? null,
  }
}

/** O pedido de sugestão de missões (BFF): só os ids dos cartões escolhidos da revisão guardada. */
export const PensaBoardMissionsRequestSchema = z.strictObject({
  requestId: z.uuid(),
  revision: z.number().int().positive(),
  nodeIds: z
    .array(z.uuid())
    .min(1)
    .max(PENSA_BOARD_PLAN_LIMITS.suggestCards)
    .refine((ids) => new Set(ids).size === ids.length, 'Cartões repetidos.'),
  time: z.enum(PENSA_BOARD_PLAN_TIMES).nullable(),
  device: z.enum(PENSA_BOARD_PLAN_DEVICES).nullable(),
})
export type PensaBoardMissionsRequest = z.infer<typeof PensaBoardMissionsRequestSchema>

export const PensaBoardMissionsSuggestionSchema = z.strictObject({
  missions: z
    .array(
      z.strictObject({
        text: z.string().trim().min(1).max(PENSA_BOARD_PLAN_LIMITS.missionChars),
        from: z.array(z.uuid()).max(PENSA_BOARD_PLAN_LIMITS.missionSources),
        later: z.boolean(),
      }),
    )
    .min(1)
    .max(PENSA_BOARD_PLAN_LIMITS.suggestMissions),
})
export type PensaBoardMissionsSuggestion = z.infer<typeof PensaBoardMissionsSuggestionSchema>
