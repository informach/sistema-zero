/**
 * Regras da moeda **Zappy Coins** (carteira, fatia 06/2026) — domínio PURO, sem
 * I/O nem `Date.now`. A moeda é o SINK gastável da gamificação (cosméticos de
 * avatar/quarto); o XP continua sendo a métrica de status/ranking. v1 é
 * EARN-ONLY (a compra com dinheiro real pelos pais é fase futura).
 *
 * Ética baked-in (pesquisa Duolingo/Eureka + gamificação infantil): **teto diário
 * de GANHO** (anti-grind/anti-compulsão — limita o ganho, nunca o saldo), gasto
 * SÓ cosmético (sem pay-to-win), sem loot box. Os valores são constantes
 * calibráveis aqui — mudar é trivial.
 */

/** Valores de moeda por atividade (faucets de rotina; o baú é o único que não conta no teto diário). */
export const COIN_VALUES = {
  LESSON_COMPLETE: 5,
  QUIZ_PASSED_BASE: 10,
  /** Bônus proporcional à nota do quiz/estúdio aprovado (nota 100 → +5). */
  QUIZ_SCORE_BONUS_MAX: 5,
  /** Baú de fim de unidade (todas as aulas publicadas do módulo concluídas). Fora do teto. */
  UNIT_COMPLETE: 15,
  /** Pensa: marco do plano funcional — conta no teto diário. */
  PENSA_STAGE_COMPLETE: 5,
  /** Pensa: projeto completo conferido — conta no teto diário. */
  PENSA_CYCLE_COMPLETE: 15,
  /** Publicou jogo standalone no Mural (1×/dia — o XP diário de publicar). Conta no teto. */
  STUDIO_PUBLISH_DAY: 15,
} as const

/** Teto DIÁRIO de GANHO de moeda (dia civil de São Paulo). Limita o ganho, nunca o saldo. */
export const DAILY_COIN_CAP = 100

/** Moedas de um quiz/estúdio APROVADO: base + bônus proporcional à nota (cap +5). */
export function quizPassedCoins(score: number): number {
  const bonus = Math.min(COIN_VALUES.QUIZ_SCORE_BONUS_MAX, Math.max(0, Math.round(score / 20)))
  return COIN_VALUES.QUIZ_PASSED_BASE + bonus
}

// Marcos de streak → bônus de moedas (one-time por marco, dedupado pelo ledger).
// EXEMPTOS do teto diário: são raros e não-grindáveis (você só cruza 365 uma vez);
// capá-los a 100 perderia o bônus para sempre. Espelham os marcos de badge de streak.
const STREAK_COIN_MILESTONES: readonly (readonly [number, number])[] = [
  [7, 20],
  [30, 50],
  [60, 80],
  [180, 150],
  [365, 300],
]

export interface CoinMilestoneReward {
  /** sourceId estável do `coin_event` (`streak:<dias>`) — one-time por marco. */
  sourceId: string
  amount: number
}

/** Bônus de moeda dos marcos de streak alcançados em `current` (o ledger dedupa). */
export function streakMilestoneCoins(current: number): CoinMilestoneReward[] {
  return STREAK_COIN_MILESTONES.filter(([days]) => current >= days).map(([days, amount]) => ({
    sourceId: `streak:${days}`,
    amount,
  }))
}

/**
 * O baú (o do fim da unidade do curso e o da trilha) entra inteiro e não gasta o limite do dia: ele é
 * um prêmio único que a criança acabou de abrir, e a tela mostra o valor prometido (25/12/2026).
 */
const FORA_DO_TETO: ReadonlySet<string> = new Set(['unit_complete', 'track_chest'])

/** As moedas desta fonte gastam o limite do dia? */
export const contaNoTeto = (sourceType: string) => !FORA_DO_TETO.has(sourceType)

export interface DailyCapResult<T> {
  /** O que entra na carteira, na ordem, já com o valor cortado pelo teto (sem os que zeraram). */
  grants: T[]
  /** Quanto disso gastou o limite do dia. */
  counted: number
  /** `true` quando algo foi cortado pelo teto (feedback gentil "limite do dia"). */
  capped: boolean
}

/**
 * Aplica o teto DIÁRIO aos ganhos, em ordem: cada um é concedido até o que resta do teto; o
 * excedente é descartado (perdido: o teto é um limite duro de GANHO por dia). Contam: aula, quiz,
 * Estúdio, Pensa, publicar no Mural, a trilha e os desafios, e o prêmio das MISSÕES
 * (`claimMission`). Ficam fora, inteiros, o baú (`contaNoTeto`) e os marcos de sequência, que nem
 * passam por aqui. As moedas do Arquipélago também não: têm o teto SEMANAL próprio
 * (`ARQUIPELAGO_TETO_SEMANAL_DE_MOEDAS`, na porta de moedas do jogo).
 */
export function applyDailyCap<T extends { sourceType: string; amount: number }>(
  coins: readonly T[],
  earnedToday: number,
  cap: number,
): DailyCapResult<T> {
  let counted = 0
  let capped = false
  const grants = coins.flatMap((coin) => {
    if (!contaNoTeto(coin.sourceType)) return coin.amount > 0 ? [coin] : []
    const room = Math.max(0, cap - Math.max(0, earnedToday) - counted)
    const amount = Math.max(0, Math.min(coin.amount, room))
    if (amount < coin.amount) capped = true
    counted += amount
    return amount > 0 ? [{ ...coin, amount }] : []
  })
  return { grants, counted, capped }
}
