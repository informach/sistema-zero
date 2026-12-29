import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { Elysia, t } from 'elysia'
import {
  type AdminBandScoreboardService,
  BAND_SCOREBOARD_PERIODS,
} from '../../../application/gamification/admin-band-scoreboard.service'
import type { AdminLearnerScorecardService } from '../../../application/gamification/admin-learner-scorecard.service'
import { assertInternalCaller, requireAdmin } from '../auth'

export interface AdminGamificationBandsRoutesDeps {
  scoreboard: Pick<AdminBandScoreboardService, 'execute'>
  scorecard: Pick<AdminLearnerScorecardService, 'execute'>
  requireAdminEnabled: boolean
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
}

const DEFAULT_LIMIT = 50
export const ADMIN_BAND_SCOREBOARD_MAX_LIMIT = 100

/**
 * Trilhas por faixa (U4): as leituras da equipe sobre o XP e a liga por faixa. Só GET, só a equipe
 * (`requireAdmin` sobre os `X-Auth-*` que o gateway injeta, com o token interno provando a origem).
 * - `GET /members/admin/gamification/band-scoreboard?band=&period=month|week&limit&offset`: o placar
 *   da faixa ("XP e liga"), com quem está fora do ranking e o motivo;
 * - `GET /members/admin/learner-scorecards/:profileId`: a ficha da criança ("Trilhas e conquistas").
 *   Caminho próprio: `/members/admin/learners/:subjectKind/:subjectId/*` já existe e o Elysia recusa
 *   outro nome de parâmetro no mesmo segmento (o servidor nem subia).
 */
export function adminGamificationBandsRoutes(deps: AdminGamificationBandsRoutesDeps) {
  return new Elysia({ name: 'admin-gamification-bands' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .get(
      '/members/admin/gamification/band-scoreboard',
      ({ headers, query }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        return deps.scoreboard.execute({
          band: query.band,
          period: query.period ?? 'month',
          limit: query.limit ?? DEFAULT_LIMIT,
          offset: query.offset ?? 0,
        })
      },
      {
        query: t.Object({
          band: t.Union(AGE_BANDS.map((band) => t.Literal(band))),
          period: t.Optional(t.Union(BAND_SCOREBOARD_PERIODS.map((p) => t.Literal(p)))),
          // Inteiros: o Postgres recusa `1.5` no LIMIT/OFFSET (seria 500 em vez de 422).
          limit: t.Optional(
            t.Numeric({ minimum: 1, maximum: ADMIN_BAND_SCOREBOARD_MAX_LIMIT, multipleOf: 1 }),
          ),
          offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000, multipleOf: 1 })),
        }),
      },
    )
    .get(
      '/members/admin/learner-scorecards/:profileId',
      ({ headers, params }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        return deps.scorecard.execute(params.profileId)
      },
      { params: t.Object({ profileId: t.String({ format: 'uuid' }) }) },
    )
}
