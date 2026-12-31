import { creativeToolAccessRef } from '@sistemazero/core/creations'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { StudioGrant } from '@sistemazero/core/studio/session-access'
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
  studioGrant?: StudioGrant
  readOnly: boolean
  learningActor?: LearningDeliveryActor
}

/**
 * O fim da cobertura da ref concedida. Concedida sem fim conhecido não vira "sem fim": a leitura é
 * tratada como indisponível (erro), nunca como direito eterno.
 */
function coverageEndOf(coverage: Readonly<Record<string, Date | null>>, ref: string): Date | null {
  if (!Object.hasOwn(coverage, ref)) throw new Error('Cobertura do Estúdio Completo sem fim lido.')
  return coverage[ref] ?? null
}

/** Product/mode rights and the same durable course union exposed by the unlocks endpoint. */
export class FreeStudioAccessService {
  constructor(
    private readonly access: Pick<AccessCheckService, 'executeQualified'>,
    private readonly unlocks: Pick<GetStudioUnlocksService, 'execute'>,
    /** Trilhas por faixa (T8): as ferramentas vêm da faixa (o adulto é Realizador). */
    private readonly tools: Pick<ToolAccessService, 'capabilitiesOf'>,
    private readonly preview?: {
      activeTeam(accountId: string): Promise<boolean>
      ownsProfile(accountId: string, profileId: string): Promise<boolean>
      standing(input: { accountId: string; profileId: string; audience: 'kids' }): Promise<boolean>
    },
  ) {}

  async execute(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro' = 'creation',
    programmingLanguage: 'javascript' | 'python' = 'javascript',
  ) {
    // O editor não lê o fim da cobertura: a resposta e as falhas dele seguem as de antes.
    return this.decide(inputActor, purpose, programmingLanguage, null)
  }

  /**
   * A mesma decisão, com o FIM da cobertura do Estúdio Completo (a união das fontes que o dão,
   * `coverage` do `executeQualified`). `null` = sem fim (fonte sem vencimento, ou prévia da
   * equipe, que não depende de fonte). Quem guarda a decisão (a sala do Multiplayer) acaba nele.
   */
  async executeWithWindow(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro' = 'creation',
    programmingLanguage: 'javascript' | 'python' = 'javascript',
  ) {
    const window: { coverageEnd: Date | null } = { coverageEnd: null }
    const access = await this.decide(inputActor, purpose, programmingLanguage, window)
    return { access, coverageEnd: window.coverageEnd }
  }

  private async decide(
    inputActor: FreeStudioActor,
    purpose: 'discovery' | 'creation' | 'existing-pro',
    programmingLanguage: 'javascript' | 'python',
    window: { coverageEnd: Date | null } | null,
  ) {
    const actor = { ...inputActor }
    if (actor.readOnly)
      throw new AccessDeniedError('A sessão de suporte não pode executar projetos.')
    if (actor.audience === 'adult') {
      if (actor.userId !== actor.accountId) throw new AccessDeniedError('Use sua conta adulta.')
      // O passe só existe nesta sessão. Não consulta nem grava conquistas para simular a paleta.
      if (actor.privileged && actor.studioGrant === 'family-admin')
        return { blocks: null, pro: true, modes: ['blocks' as const, 'bridge' as const] }
      const capabilities = await this.tools.capabilitiesOf({ kind: 'adult', userId: actor.userId })
      if (!capabilities.includes('studio'))
        throw new AccessDeniedError('A faixa Realizador não libera o Estúdio Completo.')
      const pro = capabilities.includes('pro')
      if (purpose === 'existing-pro' && !pro)
        throw new AccessDeniedError('A faixa Realizador não libera projetos Pro.')
      if (!actor.privileged) {
        const ref = creativeToolAccessRef('estudio-completo', 'adult')
        const qualified = await this.access.executeQualified(actor.accountId, [ref], undefined, {
          adultTools: true,
        })
        const owned = qualified.access
        if (!owned.grants.includes(ref) && !owned.communities.includes(ref))
          throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo adulto.')
        if (window) window.coverageEnd = coverageEndOf(qualified.coverage, ref)
      }
      const modes: ('blocks' | 'bridge')[] = ['blocks']
      if (capabilities.includes('bridge')) modes.push('bridge')
      return { pro, modes, blocks: await this.palette(actor, purpose, programmingLanguage) }
    }
    if (actor.audience !== 'kids') throw new AccessDeniedError('Público inválido.')
    // A isenção comercial da conta não muda a progressão da criança. Só a prévia
    // técnica de staff conserva a exceção de staging, com as provas atuais do Auth.
    if (
      actor.privileged &&
      actor.studioGrant === 'staff-preview' &&
      (actor.userId === actor.accountId || this.preview)
    ) {
      const { accountId, userId: profileId } = actor
      if (profileId !== accountId && this.preview) {
        // O Multiplayer já reconfirma papel e situação antes de executeWithWindow.
        // No editor a checagem ocorre aqui a cada pedido, inclusive após a descoberta.
        const proofs = [this.preview.ownsProfile(accountId, profileId)]
        if (!window)
          proofs.push(
            this.preview.activeTeam(accountId),
            this.preview.standing({ accountId, profileId, audience: 'kids' }),
          )
        if (!(await Promise.all(proofs)).every(Boolean))
          throw new AccessDeniedError('Prévia da equipe indisponível neste perfil.')
      }
      return { blocks: null, pro: true, modes: ['blocks' as const, 'bridge' as const] }
    }
    const qualified = actor.privileged
      ? null
      : await this.access.executeQualified(actor.accountId, ['estudio-completo'], actor.userId)
    const owned = qualified?.access ?? null
    if (
      owned &&
      !owned.grants.includes('estudio-completo') &&
      !owned.communities.includes('estudio-completo')
    )
      throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo.')
    if (qualified && window)
      window.coverageEnd = coverageEndOf(qualified.coverage, 'estudio-completo')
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
    const { blocks } = await this.unlocks.execute(
      actor.userId,
      actor.audience,
      actor.accountId,
      actor.learningActor,
    )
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
