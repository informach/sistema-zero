import {
  type FamilyTier,
  type FamilyTierView,
  institutionEntitlementOrigin,
} from '@sistemazero/core/family-tier'
import { familyTierOfEntitlements } from '../../domain/entitlement/family-tier'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'

export interface AccessCheckResult {
  /** Subconjunto de `courseRefs` em que o usuário tem matrícula ATIVA específica (de CURSO). */
  grants: string[]
  /** Chave-mestra ADULTA (`all_courses`) ATIVA? Cobre só cursos adult — quem aplica é o chamador. */
  hasMaster: boolean
  /** Chave-mestra KIDS (`all_kids_courses`) ATIVA? Cobre só cursos kids — idem. */
  hasMasterKids: boolean
  /** Chaves de COMUNIDADE ativas (entitlement `community`; o `courseRef` guarda a chave). */
  communities: string[]
  /**
   * O degrau da CONTA (lote 12, Famílias e Escolas). O `execute` sempre preenche; opcional só no
   * tipo, para quem consome no processo (Molda, Estúdio livre) não precisar dele.
   */
  familyTier?: FamilyTier
  /**
   * `false` = só matrículas da instituição e/ou do plano pelo código: o hub fecha a publicação no
   * Mural dos Criadores. Campo novo na resposta S2S: o hub anterior o ignora.
   */
  fullPlan?: boolean
}

/**
 * Resolve, num único passo, o acesso do aluno a um conjunto de cursos — consumido
 * S2S pela comunidade (`@sistemazero/hub`) para gatear servidores/canais `course_gated`.
 * Reporta FATOS (grants específicos + chaves-mestra ativas POR audiência); a REGRA
 * (cada chave-mestra cobre só a sua vitrine) é aplicada pelo chamador, que conhece a audiência.
 */
export class AccessCheckService {
  constructor(
    private readonly entitlements: EntitlementRepository,
    private readonly clock: () => Date,
  ) {}

  async commerceAccess(userId: string) {
    const active = await this.entitlements.listActiveByUser(userId, this.clock())
    return active.map((entry) => {
      const e = entry.toSnapshot()
      return {
        productId: e.productId,
        offerId: e.offerId,
        subscriptionId: e.subscriptionId,
        expiresAt: e.expiresAt?.toISOString() ?? null,
        // Lote 15 (só acréscimo): quando a matrícula nasceu. A tela Planos conta os 7 dias de
        // arrependimento do plano pago adiantado por ele.
        grantedAt: e.grantedAt.toISOString(),
        accessType: e.accessType,
        courseRef: e.courseRef,
        kind: e.sourceId.startsWith('scholarship:')
          ? ('gift' as const)
          : e.sourceKind === 'manual'
            ? ('manual' as const)
            : ('paid' as const),
        // Lote 16 (só acréscimo; o `kind` NÃO ganha valor novo, o zod do funil o recusaria): a
        // origem de instituição da matrícula, `institution-courtesy` (a cortesia),
        // `institution` (as vagas do lote 29) ou `null`. A tela Planos trata a cortesia como
        // plano liberado.
        origin: institutionEntitlementOrigin(e.sourceId),
      }
    })
  }

  async execute(userId: string, courseRefs: string[]): Promise<AccessCheckResult> {
    const active = await this.entitlements.listActiveByUser(userId, this.clock())
    const hasMaster = active.some((e) => e.accessType === 'all_courses')
    const hasMasterKids = active.some((e) => e.accessType === 'all_kids_courses')
    // `courseRef` é a chave do recurso; separamos por accessType (curso × comunidade).
    const refsByType = (type: string): string[] =>
      active
        .filter((e) => e.accessType === type)
        .map((e) => e.courseRef)
        .filter((ref): ref is string => ref !== null)
    const owned = new Set(refsByType('course'))
    const communities = [...new Set(refsByType('community'))]
    const wanted = new Set(courseRefs)
    const grants = [...wanted].filter((ref) => owned.has(ref))
    return {
      grants,
      hasMaster,
      hasMasterKids,
      communities,
      ...familyTierOfEntitlements(active.map((e) => e.toSnapshot())),
    }
  }

  /**
   * O degrau da família da CONTA (`@sistemazero/core/family-tier`, lote 12), das matrículas
   * ativas dela. No Kids, quem pergunta passa a conta responsável: o perfil herda o degrau.
   */
  async familyTier(accountId: string): Promise<FamilyTierView> {
    const active = await this.entitlements.listActiveByUser(accountId, this.clock())
    return familyTierOfEntitlements(active.map((e) => e.toSnapshot()))
  }
}
