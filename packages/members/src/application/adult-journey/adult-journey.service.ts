import {
  EMPTY_ADULT_JOURNEY_POLICY,
  withCreatorMasteryDefinitions,
} from '@sistemazero/core/journey'
import type { AdultJourneyRepository } from '../../domain/ports/adult-journey-repository.port'
import { creatorCourseContexts } from '../creator-journey/course-context'
import {
  type MasteryJourneyFactsReader,
  noMasteryJourneyFacts,
} from '../creator-journey/mastery-journey-facts'

/**
 * Lote FA (07/12/2026): o adulto é da faixa Realizador e não tem mais posto nem etapa; as
 * ferramentas vêm do `ToolAccessService`. Lote FK: as Maestrias saíram. Daqui sobra só a marcação
 * de currículo dos cursos (`courseCurriculum`, só leitura), que não decide acesso mas o Família
 * ainda lê (a ordem do "próximo curso" no Início e o aviso de publicar na comemoração da aula); sai
 * no lote FC.
 */
export class AdultJourneyService {
  constructor(
    private readonly repository: Pick<AdultJourneyRepository, 'getPolicy' | 'listMilestones'>,
    private readonly readMasteryFacts: MasteryJourneyFactsReader = noMasteryJourneyFacts,
  ) {}

  private async policy() {
    return (await this.repository.getPolicy()) ?? { version: 0, policy: EMPTY_ADULT_JOURNEY_POLICY }
  }

  /**
   * Trilhas por faixa (T8): a marcação de currículo dos cursos do adulto e os marcos dele (só
   * leitura). A posição na Jornada não trava mais curso (T7).
   */
  async courseCurriculum(userId: string) {
    const record = await this.policy(),
      milestones = await this.repository.listMilestones(userId)
    const masteryFacts = record.policy.curriculum
      ? await this.readMasteryFacts({ userId, accountId: userId, audience: 'adult' })
      : await noMasteryJourneyFacts({ userId, accountId: userId, audience: 'adult' })
    const curriculum = record.policy.curriculum
      ? withCreatorMasteryDefinitions(record.policy.curriculum, masteryFacts.masteryDefinitions)
      : undefined
    return {
      curriculum,
      courseContexts: creatorCourseContexts(curriculum),
      milestones: new Map(
        milestones.map((fact) => [
          fact.courseId,
          { completed: fact.completed, showcased: fact.showcased },
        ]),
      ),
    }
  }
}
