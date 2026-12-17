import {
  type ActivityAssessmentResults,
  ActivityAssessmentResultsSchema,
  type ActivityAssessmentStepFact,
  activityAssessmentResultsRevision,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type ActivityAssessmentResultsRepository,
  ASSESSMENT_RESULTS_MAX_DELIVERIES_PER_REVISION,
  ASSESSMENT_RESULTS_MAX_REVISIONS,
} from '../../domain/ports/activity-assessment-results-repository.port'

/**
 * Resultado AGREGADO de um simulado para a equipe calibrar as questões no Admin: por revisão,
 * entregas, média de acertos, tempo por trecho e, por questão, acerto, branco, alternativas, erro
 * típico, tempo e leitura (`activityAssessmentResultsRevision` do Core). Só entregas encerradas de
 * variante de avaliação (o SQL filtra e o serviço reconfere). Nenhum perfil, tentativa ou resposta
 * individual sai daqui. Nada daqui decide acesso, conclusão, XP ou certificado.
 */
export class ActivityAssessmentResultsService {
  constructor(private readonly deps: { repository: ActivityAssessmentResultsRepository }) {}

  async report(activityId: string): Promise<ActivityAssessmentResults> {
    const id = IdentityUuidSchema.safeParse(activityId)
    if (!id.success) throw new ValidationError('Atividade inválida.')
    const byRevision = new Map<number, ActivityAssessmentStepFact[][]>()
    for (const delivery of await this.deps.repository.deliveries(id.data)) {
      if (delivery.state !== 'completed' || delivery.mode !== 'assessment') continue
      const attempts = byRevision.get(delivery.revisionNumber) ?? []
      if (attempts.length < ASSESSMENT_RESULTS_MAX_DELIVERIES_PER_REVISION)
        attempts.push([...delivery.steps])
      byRevision.set(delivery.revisionNumber, attempts)
    }
    return ActivityAssessmentResultsSchema.parse({
      revisions: [...byRevision.entries()]
        .sort(([a], [b]) => b - a)
        .slice(0, ASSESSMENT_RESULTS_MAX_REVISIONS)
        .map(([revisionNumber, attempts]) =>
          activityAssessmentResultsRevision({
            revisionNumber,
            attempts: attempts.map((steps) => ({ steps })),
          }),
        ),
    })
  }
}
