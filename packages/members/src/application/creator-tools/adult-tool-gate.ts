import { ADULT_AGE_BAND } from '@sistemazero/core/age-bands'
import { bandTools, type CreatorCapability } from '@sistemazero/core/creator-tools'
import type { AdultToolGate, ToolPolicyRepository } from '../../domain/creator-tools/tool-access'

/** Trilhas por faixa (T8): o adulto tem as ferramentas da política do Realizador (gravada ou padrão). */
export class RealizadorToolGate implements AdultToolGate {
  constructor(private readonly policy: Pick<ToolPolicyRepository, 'policy'>) {}
  async adultCapabilities(): Promise<readonly CreatorCapability[]> {
    return bandTools(await this.policy.policy(), ADULT_AGE_BAND)
  }
}

/** A política padrão do Realizador, sem banco (para quem não grava política, como os testes). */
export const DEFAULT_REALIZADOR_TOOL_GATE: AdultToolGate = new RealizadorToolGate({
  policy: async () => new Map(),
})
