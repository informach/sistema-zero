import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { hasStudioLanguageAchievement } from '@sistemazero/studio/course-language-access'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { AccessCheckService } from '../access-check/access-check.service'
import type { ToolAccessService } from '../creator-tools/tool-access.service'
import type { GetStudioUnlocksService } from '../studio-unlocks/get-studio-unlocks.service'

export interface FreeStudioActor {
  audience: 'kids' | 'adult'
  userId: string
  accountId: string
  privileged: boolean
  readOnly: boolean
}

/** Product/mode rights and the same durable course union exposed by the unlocks endpoint. */
export class FreeStudioAccessService {
  constructor(
    private readonly access: Pick<AccessCheckService, 'executeQualified'>,
    private readonly unlocks: Pick<GetStudioUnlocksService, 'execute'>,
    /** Trilhas por faixa (T8): as ferramentas vêm da faixa (o adulto é Realizador). */
    private readonly tools: Pick<ToolAccessService, 'capabilitiesOf'>,
  ) {}

  async execute(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro' = 'creation',
    programmingLanguage: 'javascript' | 'python' = 'javascript',
  ) {
    return (await this.executeWithWindow(inputActor, purpose, programmingLanguage)).access
  }

  /**
   * A mesma decisão, com o próximo instante em que a posse do produto pode mudar (o primeiro
   * vencimento entre as fontes vigentes, do `executeQualified`). Quem guarda a decisão (a sala
   * do Multiplayer) pergunta de novo até ele; `null` quando ela não dependeu de fonte com prazo.
   */
  async executeWithWindow(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro' = 'creation',
    programmingLanguage: 'javascript' | 'python' = 'javascript',
  ) {
    const window: { nextChangeAt: Date | null } = { nextChangeAt: null }
    const access = await this.decide(inputActor, purpose, programmingLanguage, window)
    return { access, nextChangeAt: window.nextChangeAt }
  }

  private async decide(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro',
    programmingLanguage: 'javascript' | 'python',
    window: { nextChangeAt: Date | null },
  ) {
    const actor = { ...inputActor }
    if (actor.readOnly)
      throw new AccessDeniedError('A sessão de suporte não pode executar projetos.')
    if (actor.audience === 'adult') {
      if (actor.userId !== actor.accountId) throw new AccessDeniedError('Use sua conta adulta.')
      const capabilities = await this.tools.capabilitiesOf({ kind: 'adult', userId: actor.userId })
      if (!capabilities.includes('studio'))
        throw new AccessDeniedError('A faixa Realizador não libera o Estúdio Completo.')
      const pro = capabilities.includes('pro')
      if (purpose === 'existing-pro' && !pro)
        throw new AccessDeniedError('A faixa Realizador não libera projetos Pro.')
      if (!actor.privileged) {
        const ref = creativeToolAccessRef('estudio-completo', 'adult')
        const qualified = await this.access.executeQualified(actor.accountId, [ref])
        window.nextChangeAt = qualified.nextChangeAt
        const owned = qualified.access
        if (!owned.grants.includes(ref) && !owned.communities.includes(ref))
          throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo adulto.')
      }
      const modes: ('blocks' | 'bridge')[] = ['blocks']
      if (capabilities.includes('bridge')) modes.push('bridge')
      return { pro, modes, blocks: await this.palette(actor, purpose, programmingLanguage) }
    }
    if (actor.audience !== 'kids') throw new AccessDeniedError('Público inválido.')
    // Team preview admitted by `resolveStudioFreeActor` → `resolveKidsStaffPreviewActor`: the
    // staff account or a profile of its OWN account. Support sessions were refused above
    // (`readOnly`) and at the HTTP boundary, so they never reach the preview.
    // A prévia da equipe tem todas as ferramentas.
    if (actor.privileged && actor.userId === actor.accountId)
      return { blocks: null, pro: true, modes: ['blocks' as const, 'bridge' as const] }
    const qualified = actor.privileged
      ? null
      : await this.access.executeQualified(actor.accountId, ['estudio-completo'], actor.userId)
    if (qualified) window.nextChangeAt = qualified.nextChangeAt
    const owned = qualified?.access ?? null
    if (
      owned &&
      !owned.grants.includes('estudio-completo') &&
      !owned.communities.includes('estudio-completo')
    )
      throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo.')
    const capabilities = await this.tools.capabilitiesOf({ kind: 'kids', profileId: actor.userId })
    const reward = {
      pro: capabilities.includes('pro'),
      modes: capabilities.includes('bridge')
        ? ['blocks' as const, 'bridge' as const]
        : ['blocks' as const],
    }
    if (!capabilities.includes('studio'))
      throw new AccessDeniedError('Sua faixa ainda não libera o Estúdio Completo.')
    // Pro capability and an achievement in the selected language are independent requirements.
    if (purpose === 'existing-pro') {
      if (!reward.pro)
        throw new AccessDeniedError('Sua faixa ainda não libera projetos Pro no Estúdio Completo.')
      return { ...reward, blocks: await this.palette(actor, purpose, programmingLanguage) }
    }
    return { ...reward, blocks: await this.palette(actor, purpose, programmingLanguage) }
  }

  private async palette(
    actor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro',
    programmingLanguage: 'javascript' | 'python',
  ): Promise<readonly string[] | null> {
    if (actor.privileged && actor.audience === 'kids' && actor.userId === actor.accountId)
      return null
    const { blocks } = await this.unlocks.execute(actor.userId, actor.audience, actor.accountId)
    const earned =
      purpose === 'discovery'
        ? hasStudioLanguageAchievement('javascript', blocks) ||
          hasStudioLanguageAchievement('python', blocks)
        : hasStudioLanguageAchievement(programmingLanguage, blocks)
    if (!earned)
      throw new AccessDeniedError(
        purpose === 'discovery'
          ? 'Conclua um curso para liberar a criação no Estúdio Completo.'
          : `Conclua um curso ${programmingLanguage === 'python' ? 'Python' : 'JavaScript'} para liberar a criação no Estúdio Completo.`,
      )
    return [...blocks]
  }
}
