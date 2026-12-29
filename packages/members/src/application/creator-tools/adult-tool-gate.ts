import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import type { AdultToolGate } from '../../domain/creator-tools/tool-access'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { ToolAccessService } from './tool-access.service'

/**
 * Lote FA: o portão das ferramentas do adulto. As capacidades vêm do `ToolAccessService` (a faixa
 * Realizador ∪ o que a Jornada adulta já tinha dado à conta). Equipe usa a mesma política.
 */
export class RealizadorToolGate implements AdultToolGate {
  constructor(private readonly tools: Pick<ToolAccessService, 'capabilitiesOf'>) {}

  async assert(userId: string, capability: CreatorCapability, _privileged = false) {
    const capabilities = await this.tools.capabilitiesOf({ kind: 'adult', userId })
    if (!capabilities.includes(capability))
      throw new AccessDeniedError('Esta ferramenta não está liberada para a faixa Realizador.')
  }
}
