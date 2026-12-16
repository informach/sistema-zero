import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  nextParentReportAt,
  type ParentReportSchedule,
} from '../../domain/parent-report/next-report'
import type { ParentReportOwnPreferencesRepository } from '../../domain/ports/parent-report-own-preferences.port'
import type { LearningCourseRequest } from '../learning/learning-course-authorization'
import type { LearningOwnIdentityService } from '../learning/learning-own-identity.service'

export interface ParentReportPrefsView {
  /** `true` = o responsável DESATIVOU o resumo semanal por e-mail. */
  disabled: boolean
  /**
   * Mesa da família (15/12/2026): quando sai o próximo resumo (ISO), pela mesma régua do envio.
   * `null` com o resumo desligado ou sem o envio configurado neste ambiente.
   */
  nextSendAt: string | null
}

/**
 * Preferência do report semanal (opt-out) — toggle na Área dos pais. Keyada na
 * CONTA; a fonte OwnParent atual autoriza a identidade até a leitura/escrita.
 */
export class ParentReportPrefsService {
  constructor(
    private readonly own: {
      identity: Pick<LearningOwnIdentityService, 'resolve'>
      preferences: ParentReportOwnPreferencesRepository
      /** O gatilho do envio; sem ele (o envio não está configurado), `nextSendAt` é `null`. */
      schedule?: ParentReportSchedule & { clock: () => Date }
    },
  ) {}

  private view(disabled: boolean): ParentReportPrefsView {
    const schedule = this.own.schedule
    return {
      disabled,
      nextSendAt:
        disabled || !schedule ? null : nextParentReportAt(schedule.clock(), schedule).toISOString(),
    }
  }

  private async currentParent(request: LearningCourseRequest) {
    const identity = await this.own.identity.resolve(request)
    // O responsável age com a sessão adulta do Kids (`parent`) ou com a regular própria do app
    // Família (`regular`); a rota já exigiu o portador do responsável (`resolveParentActor`). A
    // sessão de estudo (a criança) nunca configura o relatório.
    if (identity.sessionKind === 'study' || identity.context.kind !== 'adult_account')
      throw new AccessDeniedError('Use a sessão do responsável para configurar os relatórios.')
    identity.assertCurrent()
    return identity
  }
  async getForCurrentParent(request: LearningCourseRequest): Promise<ParentReportPrefsView> {
    const identity = await this.currentParent(request)
    const disabled = await this.own.preferences.readOwn(identity)
    identity.assertCurrent()
    return this.view(disabled)
  }
  async setForCurrentParent(
    request: LearningCourseRequest,
    disabled: boolean,
  ): Promise<ParentReportPrefsView> {
    const identity = await this.currentParent(request)
    await this.own.preferences.writeOwn(identity, disabled)
    identity.assertCurrent()
    return this.view(disabled)
  }
}
