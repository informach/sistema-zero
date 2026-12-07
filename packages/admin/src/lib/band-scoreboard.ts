import {
  type AgeBand,
  type LearnerAgeBandView,
  rankingMonthName,
} from '@sistemazero/core/age-bands'

/**
 * Trilhas por faixa (U4): o placar de cada faixa ("XP e liga") e a ficha da criança ("Trilhas e
 * conquistas"). Os contratos espelham as leituras de equipe do members
 * (`GET /members/admin/gamification/band-scoreboard` e `GET /members/admin/learners/:id/scorecard`);
 * aqui também ficam os rótulos e a planilha. Sem `server-only`: as telas importam os tipos.
 */

export type ScoreboardPeriod = 'month' | 'week'

export type ScoreboardRankingState = 'shown' | 'hidden_by_family' | 'hidden_by_band_default'

export interface ScoreboardCounts {
  inBand: number
  shown: number
  hiddenByFamily: number
  /** Fora pelo padrão da IDADE (a Faísca ou sem data de nascimento); o nome ficou do contrato. */
  hiddenByBandDefault: number
  inLeague: number
  leagueDivisions: number
}

/** Uma linha do placar como o members manda (sem nome: o BFF hidrata). */
export interface ScoreboardItemRaw {
  profileId: string
  accountId: string
  position: number | null
  periodXp: number
  totalXp: number
  division: string | null
  ranking: { state: ScoreboardRankingState }
  rankingChosenByFamily: boolean
  /**
   * O padrão DESTA criança quando a família não escolhe, pela faixa da idade (07/12/2026): na mesma
   * faixa do placar (a da turma) cabem idades diferentes.
   */
  rankingDefault: boolean
  lastActivityDate: string | null
}

export interface ScoreboardPageRaw {
  band: AgeBand
  period: { kind: ScoreboardPeriod; key: string; from: string; to: string }
  weekKey: string
  counts: ScoreboardCounts
  items: ScoreboardItemRaw[]
  total: number
  limit: number
  offset: number
}

/** A linha que a tela recebe do BFF: a do members com o nome da criança e de quem responde. */
export interface ScoreboardRow extends ScoreboardItemRaw {
  name: string | null
  accountName: string | null
  href: string
}

export interface ScoreboardPage extends Omit<ScoreboardPageRaw, 'items'> {
  items: ScoreboardRow[]
}

export type ScorecardTrackSection = 'review' | 'official' | 'free' | 'challenge'

export interface ScorecardView {
  profileId: string
  ageBand: LearnerAgeBandView
  xp: { total: number; month: number; monthKey: string }
  coins: { balance: number }
  streak: {
    current: number
    best: number
    activeToday: boolean
    freezesAvailable: number
    onVacation: boolean
    vacationUntil: string | null
  }
  lastActivityDate: string | null
  ranking: {
    bandKnown: boolean
    choice: boolean | null
    bandDefault: boolean
    shown: boolean
    position: number | null
    participants: number
  }
  league:
    | { state: 'member'; weekKey: string; division: string; position: number; cohortSize: number }
    | { state: 'outside_ranking' | 'not_eligible' | 'not_joined'; weekKey: string }
  tracks:
    | {
        state: 'read'
        items: {
          id: string
          name: string
          section: ScorecardTrackSection
          ageBand: AgeBand | null
          done: number
          total: number
        }[]
      }
    | { state: 'unavailable' }
  badges: { unlocked: number; total: number; recent: { slug: string; unlockedAt: string }[] }
}

const DIVISION_LABELS: Record<string, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  platina: 'Platina',
  diamante: 'Diamante',
}

/** O nome da divisão da liga como as crianças veem (o id desconhecido aparece como veio). */
export function divisionLabel(division: string): string {
  return DIVISION_LABELS[division] ?? division
}

/** A liga de quem não tem divisão: fora do ranking (fica fora da liga) ou ainda sem entrar nesta semana. */
export function leagueAbsenceLabel(row: ScoreboardItemRaw): string {
  return row.ranking.state === 'shown' ? 'sem liga nesta semana' : 'fora da liga'
}

/** A coluna Ranking do placar. */
export function rankingStateLabel(state: ScoreboardRankingState): string {
  if (state === 'shown') return 'Aparece'
  if (state === 'hidden_by_family') return 'Desligado pela família'
  return 'Desligado pelo padrão da idade'
}

/**
 * A posição do placar, a que a criança vê: no mês, a do ranking da faixa (quem não ganhou XP no mês
 * fica sem); na semana, a da liga dentro da divisão (quem não entrou na liga fica sem). Quem está
 * fora do ranking fica "sem posição".
 */
export function positionLabel(row: ScoreboardItemRaw, period: ScoreboardPeriod): string {
  if (row.position !== null) return `${row.position}º`
  if (row.ranking.state !== 'shown') return 'sem posição'
  return period === 'month' ? 'sem XP no mês' : 'sem liga nesta semana'
}

/** O título da coluna: na semana, a posição é dentro da divisão da liga. */
export function positionHeader(period: ScoreboardPeriod): string {
  return period === 'month' ? 'Posição' : 'Posição na divisão'
}

/** "Dezembro": o mês da chave do members (`m:2026-12`), com a inicial maiúscula. */
export function monthLabel(monthKey: string): string | null {
  const name = rankingMonthName(monthKey)
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : null
}

/** A planilha do placar (as mesmas colunas da tabela, com a escolha dos pais por extenso). */
export function scoreboardCsvRows(
  rows: readonly ScoreboardRow[],
  options: { bandName: string; period: ScoreboardPeriod; periodLabel: string },
): (string | number | null)[][] {
  return [
    [
      'Faixa',
      'Período',
      positionHeader(options.period),
      'Criança',
      'Responsável',
      options.period === 'month' ? 'XP do mês' : 'XP da semana',
      'Liga nesta semana',
      'XP total',
      'Ranking',
      'Escolha da família',
      'Última atividade',
    ],
    ...rows.map((row) => [
      options.bandName,
      options.periodLabel,
      positionLabel(row, options.period),
      row.name,
      row.accountName,
      row.periodXp,
      row.division ? divisionLabel(row.division) : leagueAbsenceLabel(row),
      row.totalXp,
      rankingStateLabel(row.ranking.state),
      row.rankingChosenByFamily ? 'escolheu' : 'padrão da idade',
      row.lastActivityDate,
    ]),
  ]
}
