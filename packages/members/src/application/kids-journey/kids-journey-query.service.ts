import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { withCreatorMasteryDefinitions } from '@sistemazero/core/journey'
import {
  KidsJourneyInitializingError,
  KidsJourneyUnavailableError,
} from '../../domain/kids-journey/kids-journey.errors'
import type {
  KidsJourneyOwner,
  KidsJourneyPolicyRecord,
  KidsJourneyRepository,
} from '../../domain/ports/kids-journey-repository.port'
import { creatorCourseContexts } from '../creator-journey/course-context'
import {
  type MasteryJourneyFactsReader,
  noMasteryJourneyFacts,
} from '../creator-journey/mastery-journey-facts'

function assertPublished(policy: KidsJourneyPolicyRecord): void {
  if (policy.phase === 'initializing' && policy.version === 0)
    throw new KidsJourneyInitializingError()
  if (policy.phase !== 'published' || !Number.isInteger(policy.version) || policy.version < 1)
    throw new KidsJourneyUnavailableError()
}

/**
 * Lote FK (07/12/2026): o posto, a prévia da equipe e as Maestrias saíram. Sobra o currículo dos
 * cursos da criança (`courseCurriculum`), que sai no lote FC. O perfil precisa do registro do
 * members (a linha da admissão).
 */
export class KidsJourneyQueryService {
  constructor(
    private readonly journey: Pick<KidsJourneyRepository, 'readSnapshot'>,
    private readonly readMasteryFacts: MasteryJourneyFactsReader = noMasteryJourneyFacts,
  ) {}

  /**
   * Trilhas por faixa (T8): o currículo dos cursos da criança (as maestrias e os contextos que as
   * telas da Jornada ainda mostram até o lote U1) e os marcos dela. A posição na Jornada não trava
   * mais curso nenhum (T7), então não há trava a calcular. Só o perfil registrado da própria conta
   * lê: a conta do responsável (sem perfil) recebe `KidsJourneyUnavailableError`, que o acesso ao
   * curso converte em 403.
   */
  async courseCurriculum(inputOwner: KidsJourneyOwner) {
    const owner = {
      userId: IdentityUuidSchema.parse(inputOwner.userId),
      accountId: IdentityUuidSchema.parse(inputOwner.accountId),
    }
    const snapshot = await this.journey.readSnapshot([owner])
    assertPublished(snapshot.policy)
    const profile = snapshot.profiles.get(owner.userId)
    if (
      !profile?.registered ||
      profile.userId !== owner.userId ||
      profile.accountId !== owner.accountId
    )
      throw new KidsJourneyUnavailableError()
    const masteryFacts =
      profile.masteryFacts ??
      (snapshot.policy.policy.curriculum
        ? await this.readMasteryFacts({ ...owner, audience: 'kids' })
        : await noMasteryJourneyFacts({ ...owner, audience: 'kids' }))
    const curriculum = snapshot.policy.policy.curriculum
      ? withCreatorMasteryDefinitions(
          snapshot.policy.policy.curriculum,
          masteryFacts.masteryDefinitions,
        )
      : undefined
    return {
      curriculum,
      courseContexts: creatorCourseContexts(curriculum),
      milestones: new Map(
        profile.milestones.map((fact) => [
          fact.courseId,
          {
            completed: fact.completed,
            showcased: fact.showcased,
          },
        ]),
      ),
    }
  }
}
