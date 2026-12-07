import type { AgeBand } from '@sistemazero/core/age-bands'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import {
  monthBoundsUtc,
  monthlyPeriodKey,
  weekBoundsUtc,
  weeklyPeriodKey,
} from '../../domain/gamification/missions'

/** O período do placar da faixa: o mês (o ranking que as crianças veem) ou a semana (a da liga). */
export const BAND_SCOREBOARD_PERIODS = ['month', 'week'] as const
export type BandScoreboardPeriod = (typeof BAND_SCOREBOARD_PERIODS)[number]

export interface BandScoreboardQuery {
  band: AgeBand
  /**
   * `month`: a posição é a do ranking do mês da faixa (a lista das crianças). `week`: a posição é a
   * da liga, dentro da divisão (a coorte semana × divisão × faixa que a criança vê no Kids).
   */
  kind: BandScoreboardPeriod
  /** A janela UTC do período (o mês ou a semana civil de São Paulo). */
  period: { from: Date; to: Date }
  /** A semana da liga (`w:YYYY-MM-DD`): a divisão de cada criança é a desta semana. */
  weekKey: string
  now: Date
  limit: number
  offset: number
}

/**
 * Uma criança da faixa no placar da equipe. `shown` é a régua do ranking que as crianças veem
 * (`shownInRanking`: a chave dos pais com o padrão pela idade). `position` é a que a criança vê: no mês,
 * a do ranking da faixa (só de quem aparece e ganhou XP no mês); na semana, a da liga dentro da
 * divisão (só de quem aparece e entrou na liga da semana).
 */
export interface BandScoreboardRow {
  profileId: string
  accountId: string
  position: number | null
  periodXp: number
  totalXp: number
  /** A escolha dos pais: `true` ligou, `false` desligou, `null` = o padrão pela idade. */
  parentChoice: boolean | null
  /**
   * O padrão desta criança quando os pais não escolhem: pela faixa da IDADE do retrato (desligado na
   * Faísca e sem idade conhecida; decisão de 07/12/2026). Por criança: na mesma faixa efetiva (a
   * turma) cabem idades diferentes.
   */
  rankingDefault: boolean
  shown: boolean
  /** A divisão da liga desta semana; nula para quem não entrou na liga ou está fora do ranking. */
  division: string | null
  /** Data civil de São Paulo (`YYYY-MM-DD`) da última atividade que rendeu XP. */
  lastActivityDate: string | null
}

export interface BandScoreboardCounts {
  /** As crianças da faixa com perfil de gamificação e a conta com acesso à vitrine Kids. */
  inBand: number
  /** As que aparecem no ranking (com ou sem XP no período). */
  shown: number
  /** Fora porque a família desligou (`parent_controls.ranking = false`). */
  hiddenByFamily: number
  /**
   * Fora pelo padrão da idade (a família não escolheu e a faixa da idade começa desligada: a Faísca,
   * ou a idade não é conhecida). O nome ficou do contrato anterior.
   */
  hiddenByBandDefault: number
  /** As que entraram na liga nesta semana (e aparecem no ranking). */
  inLeague: number
  /** Quantas divisões da liga têm alguém da faixa nesta semana. */
  leagueDivisions: number
}

export interface BandScoreboardPage {
  rows: BandScoreboardRow[]
  counts: BandScoreboardCounts
}

/** A leitura do placar (SQL): a mesma régua do ranking por faixa, mais quem está fora. */
export interface BandScoreboardReader {
  scoreboard(query: BandScoreboardQuery): Promise<BandScoreboardPage>
}

export type BandScoreboardRanking =
  | { readonly state: 'shown' }
  | { readonly state: 'hidden_by_family' }
  | { readonly state: 'hidden_by_band_default' }

export interface AdminBandScoreboardItemView {
  profileId: string
  accountId: string
  position: number | null
  periodXp: number
  totalXp: number
  division: string | null
  ranking: BandScoreboardRanking
  /** `true` = os pais escolheram (ligado ou desligado); `false` = vale o padrão pela idade. */
  rankingChosenByFamily: boolean
  /** O padrão desta criança pela faixa da idade (`BandScoreboardRow.rankingDefault`). */
  rankingDefault: boolean
  lastActivityDate: string | null
}

export interface AdminBandScoreboardView {
  band: AgeBand
  period: { kind: BandScoreboardPeriod; key: string; from: string; to: string }
  weekKey: string
  counts: BandScoreboardCounts
  items: AdminBandScoreboardItemView[]
  total: number
  limit: number
  offset: number
}

/**
 * Trilhas por faixa (U4): o placar de cada faixa para a equipe ("XP e liga"). Mostra o que as
 * crianças veem (a posição pela mesma régua do ranking do mês por faixa e da conta com acesso) e
 * também quem está fora do ranking, com o motivo. Só leitura.
 */
export class AdminBandScoreboardService {
  constructor(private readonly deps: { reader: BandScoreboardReader; clock: () => Date }) {}

  async execute(input: {
    band: AgeBand
    period: BandScoreboardPeriod
    limit: number
    offset: number
  }): Promise<AdminBandScoreboardView> {
    const now = this.deps.clock()
    const today = localDateSaoPaulo(now)
    const weekKey = weeklyPeriodKey(today)
    const key = input.period === 'month' ? monthlyPeriodKey(today) : weekKey
    const bounds = input.period === 'month' ? monthBoundsUtc(key) : weekBoundsUtc(key)
    const page = await this.deps.reader.scoreboard({
      band: input.band,
      kind: input.period,
      period: bounds,
      weekKey,
      now,
      limit: input.limit,
      offset: input.offset,
    })
    return {
      band: input.band,
      period: {
        kind: input.period,
        key,
        from: bounds.from.toISOString(),
        to: bounds.to.toISOString(),
      },
      weekKey,
      counts: page.counts,
      items: page.rows.map((row) => ({
        profileId: row.profileId,
        accountId: row.accountId,
        position: row.shown ? row.position : null,
        periodXp: row.periodXp,
        totalXp: row.totalXp,
        division: row.shown ? row.division : null,
        ranking: row.shown
          ? { state: 'shown' }
          : row.parentChoice === false
            ? { state: 'hidden_by_family' }
            : { state: 'hidden_by_band_default' },
        rankingChosenByFamily: row.parentChoice !== null,
        rankingDefault: row.rankingDefault,
        lastActivityDate: row.lastActivityDate,
      })),
      total: page.counts.inBand,
      limit: input.limit,
      offset: input.offset,
    }
  }
}
