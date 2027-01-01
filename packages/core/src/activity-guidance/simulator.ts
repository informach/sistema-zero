import { z } from 'zod'
import { cartaoIssue } from '../activity-games/comum'
import { simConfig, simLogica } from '../activity-games/explorador/simulador'
import { common } from '../activity-interactions/common'
import { workspaceFor } from '../activity-library/content-shape'
import { learnerContentFor } from '../activity-library/learner-schema'
import { guardianDemoFor } from './demo-schema'

// Mesmo contrato do player, restrito ao simulador. Qualquer outra mecânica
// ou atividade mista passa pelo validador geral, inclusive em caso de erro.
const interaction = z
  .strictObject({
    ...common,
    kind: z.literal('faisca_game'),
    config: simConfig.superRefine((config, ctx) => {
      const options = config.card && cartaoIssue(config.card.options.length, false)
      if (options) {
        ctx.addIssue({ code: 'custom', path: ['card', 'options'], message: options })
        return
      }
      const issue = simLogica.configIssue?.(config)
      if (issue) ctx.addIssue({ code: 'custom', path: issue[0], message: issue[1] })
    }),
  })
  .readonly()
export const SimulatorDemoSchema = guardianDemoFor(learnerContentFor(workspaceFor(interaction)))
export const ResumeSimulatorDemoSchema = z.strictObject({ demo: SimulatorDemoSchema })
