import { creativeToolAccessRef, creatorCommunityAccessRef } from '@sistemazero/core/creations'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import {
  type FamilyTier,
  type FamilyTierView,
  familyTierOrigin,
  institutionEntitlementOrigin,
} from '@sistemazero/core/family-tier'
import { LEGACY_TOOL_REFS, legacyToolOf } from '../../domain/access-rights/legacy-coverage'
import { activeKidsCommunityOffer } from '../../domain/entitlement/community-offer'
import {
  familyTierEntitlementOf,
  familyTierOfEntitlements,
} from '../../domain/entitlement/family-tier'
import { CLUBE_ACCESS_REF } from '../../domain/gamification/missions'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { AdultCommunityAuthority } from '../../domain/ports/family-commerce-authority.port'
import type { ParentControlsService } from '../parent-controls/parent-controls.service'
import type { HubAccessReadPort } from './hub-access-read.port'
import type { ProfileScopedAccessService } from './profile-scoped-access.service'

const adultToolRefs = new Set(
  Object.keys(LEGACY_TOOL_REFS).map((ref) => creativeToolAccessRef(ref, 'adult')),
)
type AccessOptions = { clube?: boolean; adultTools?: boolean }

/** Quem lê as chaves dos pais da criança (lote 17: a chave `clube`). */
export type AccessCheckParentControls = Pick<ParentControlsService, 'forChild'>

/**
 * Revisão do C4: as refs do Clube dos Criadores (Kids e adulto). Só com uma delas pedida a resposta
 * lê a chave dos pais do perfil; a posse simples (o Estúdio livre, as ferramentas) não depende dela.
 */
const CLUB_REFS: ReadonlySet<string> = new Set([
  CLUBE_ACCESS_REF,
  creatorCommunityAccessRef(CLUBE_ACCESS_REF, 'adult'),
])

export interface AccessCheckResult {
  /** Subconjunto de `courseRefs` em que o usuário tem matrícula ATIVA específica (de CURSO). */
  grants: string[]
  /** Chave-mestra ADULTA (`all_courses`) ATIVA? Cobre só cursos adult — quem aplica é o chamador. */
  hasMaster: boolean
  /** Chave-mestra KIDS (`all_kids_courses`) ATIVA? Cobre só cursos kids — idem. */
  hasMasterKids: boolean
  /** Chaves de COMUNIDADE ativas (entitlement `community`; o `courseRef` guarda a chave). */
  communities: string[]
  /** A prova curta de vínculo da casa nunca entra no cache de matrículas da conta. */
  familyTool?: true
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
  /**
   * Lote 17 (regra adotada 71): a chave dos pais "Deixar participar do Clube dos Criadores" do
   * PERFIL pedido. Só vem quando o hub manda o `profileId` E pede a ref do Clube (revisão do C4);
   * sem linha guardada vale o padrão (ligada). O hub fecha o Clube Kids só com `false`: o members
   * anterior, sem o campo, = ligado.
   */
  clube?: boolean
}

/**
 * Resolve, num único passo, o acesso do aluno a um conjunto de cursos — consumido
 * S2S pela comunidade (`@sistemazero/hub`) para gatear servidores/canais `course_gated`.
 * Reporta FATOS (grants específicos + chaves-mestra ativas POR audiência); a REGRA
 * (cada chave-mestra cobre só a sua vitrine) é aplicada pelo chamador, que conhece a audiência.
 */
export class AccessCheckService {
  constructor(
    private readonly entitlements: Pick<EntitlementRepository, 'listActiveByUser'>,
    private readonly clock: () => Date,
    /**
     * As chaves dos pais (lote 17). Opcional só para quem usa o serviço no processo (Molda,
     * Estúdio livre), que nunca passa `profileId`; a rota S2S recebe sempre.
     */
    private readonly parentControls?: AccessCheckParentControls,
    private readonly profiles?: Pick<ProfileScopedAccessService, 'read'>,
    private readonly family?: { authority?: AdultCommunityAuthority; reader: HubAccessReadPort },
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

  /**
   * Com `profileId` e a ref do Clube pedida (lote 17; revisão do C4), a resposta ganha `clube`: a
   * chave dos pais daquele perfil. Falha ao ler as chaves SOBE (5xx): o hub trata como "não
   * consegui verificar", nunca como ligada. Sem `profileId`, ou sem a ref do Clube, a resposta não
   * tem o campo e as chaves nem são lidas: a posse do Estúdio de um perfil não depende delas.
   * `options` como no `executeQualified`.
   */
  async execute(
    userId: string,
    courseRefs: string[],
    profileId?: string,
    options: AccessOptions = {},
  ): Promise<AccessCheckResult> {
    return (await this.executeQualified(userId, courseRefs, profileId, options)).access
  }

  /**
   * Same V1 decision, with the next real entitlement boundary for a short private lease. A chave
   * dos pais (`clube`) só é lida com `profileId` e a ref do Clube pedida, ou com `options.clube`
   * `true` (a consulta do hub por espaço, que precisa da chave para todo perfil). `options.clube`
   * `false` pede só a posse, mesmo com a ref do Clube: quem decide pelos grants e pelas comunidades
   * (as missões) não lê nem depende da chave, como a posse simples da revisão do C4.
   */
  async executeQualified(
    userId: string,
    courseRefs: string[],
    profileId?: string,
    options: AccessOptions = {},
  ) {
    const asksClube = options.clube ?? courseRefs.some((ref) => CLUB_REFS.has(ref))
    const clube = profileId === undefined || !asksClube ? undefined : await this.clubeOf(profileId)
    const scoped =
      profileId && this.profiles ? await this.profiles.read(profileId, courseRefs, true) : null
    if (scoped && !scoped.supplemental)
      return {
        ...scoped,
        access: { ...scoped.access, ...(clube === undefined ? {} : { clube }) },
      }
    const at = this.clock()
    const active = await this.entitlements.listActiveByUser(userId, at)
    const snapshots = active.map((entry) => entry.toSnapshot())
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
    const access: AccessCheckResult = {
      grants,
      hasMaster,
      hasMasterKids,
      communities,
      ...familyTierOfEntitlements(snapshots),
      ...(clube === undefined ? {} : { clube }),
    }
    const boundaries = snapshots.flatMap((entry) => {
      const end = entry.expiresAt
      return end !== null ? [end.getTime()] : []
    })
    // Fim do direito de cada ref pedida e concedida: a união das matrículas ativas dela (todas
    // valem agora; contínua até o fim mais tardio, sem fim se alguma não vence). Diferente do
    // `nextChangeAt`, que é o primeiro vencimento de QUALQUER matrícula da conta.
    const coverage: Record<string, Date | null> = {}
    for (const ref of wanted) {
      const covering = snapshots.filter(
        (entry) =>
          entry.courseRef === ref &&
          (entry.accessType === 'course' || entry.accessType === 'community'),
      )
      if (covering.length === 0) continue
      coverage[ref] = covering.some((entry) => entry.expiresAt === null)
        ? null
        : new Date(Math.max(...covering.map((entry) => (entry.expiresAt as Date).getTime())))
    }
    // A oferta completa da conta familiar já inclui as oficinas Kids, mesmo se o catálogo
    // da época não gerou uma linha por ferramenta. Perfis que exigem alocação retornaram acima.
    const plans =
      profileId && hasMasterKids
        ? snapshots.filter(
            (entry) =>
              entry.accessType === 'all_kids_courses' &&
              !entry.sourceId.startsWith('scholarship:') &&
              familyTierOrigin(familyTierEntitlementOf(entry)) === 'outra',
          )
        : []
    const offer = activeKidsCommunityOffer(plans, at)
    const addTool = (ref: string, end: Date | null | undefined) => {
      if (!communities.includes(ref)) communities.push(ref)
      const current = coverage[ref]
      if (
        end !== undefined &&
        (current === undefined || (current !== null && (end === null || end > current)))
      ) {
        coverage[ref] = end
      }
    }
    if (offer) {
      for (const ref of wanted) if (legacyToolOf(ref)) addTool(ref, offer.expiresAt)
    }
    if (scoped?.access.communities.length) {
      if (this.clock().getTime() >= scoped.nextChangeAt.getTime())
        throw new LearningIdentityUnavailableError()
      boundaries.push(scoped.nextChangeAt.getTime())
      for (const ref of scoped.access.communities) addTool(ref, scoped.coverage[ref])
    }
    // A conta adulta usa a própria licença, ou o pacote vigente da família atual.
    // Só complementa o que foi pedido por um consumidor adulto, nunca um perfil ou curso.
    if (options.adultTools && profileId === undefined && this.family?.authority) {
      const missing = [...wanted].filter(
        (ref) => adultToolRefs.has(ref) && !owned.has(ref) && !communities.includes(ref),
      )
      if (missing.length) {
        const pkg = await this.adultPackageUntil(userId, this.family.authority, this.family.reader)
        const now = this.clock().getTime()
        if (boundaries.some((end) => end <= now)) throw new LearningIdentityUnavailableError()
        if (pkg !== null && pkg.proofUntil > now && pkg.end > now) {
          // A resposta vale até a prova da família (`proofUntil`, ~2 s): é o próximo ponto de
          // reconferência. O FIM da cobertura é o do pacote: quem guarda a decisão (a sala do
          // Multiplayer) acaba nele, e não na janela da prova (5.1, o mesmo da criança).
          boundaries.push(Math.min(pkg.proofUntil, pkg.end))
          access.familyTool = true
          for (const ref of missing) {
            communities.push(ref)
            coverage[ref] = new Date(pkg.end)
          }
        }
      }
    }
    // Não confundir o degrau permissivo de um curso avulso com o plano completo.
    const familyCommunity =
      offer !== null ||
      plans.some((entry) => entry.sourceKind === 'manual' && entry.offerId === null)
    return {
      ...(familyCommunity ? { familyCommunity: true as const } : {}),
      access,
      nextChangeAt: boundaries.length ? new Date(Math.min(...boundaries)) : null,
      coverage,
    }
  }

  /** O pacote completo exige freeTools junto de digitalCatalog. A mesma leitura do
   * Mural exclui avulsa, adicional isolado, compra pendente, vencida ou revogada. Devolve o fim do
   * pacote (`end`) e o prazo da prova da família (`proofUntil`), separados. */
  private async adultPackageUntil(
    accountId: string,
    authority: AdultCommunityAuthority,
    reader: HubAccessReadPort,
  ) {
    const start = this.clock()
    const scope = await authority.adultCommunityScope(accountId).catch(() => null)
    if (
      !scope ||
      scope.accountId !== accountId ||
      !scope.familyIds.length ||
      !isCurrentFamilyCommerceProof(scope, start, this.clock())
    )
      return null
    const deadline = Date.parse(scope.validUntil)
    const assertCurrent = () => {
      const now = this.clock()
      if (!isCurrentFamilyCommerceProof(scope, start, now))
        throw new LearningIdentityUnavailableError()
      return now.getTime()
    }
    const end = await reader.read(
      { validUntil: scope.validUntil, assertCurrent },
      async (session) => session.adultCommunityUntil?.(scope.familyIds) ?? null,
    )
    return end !== null && Number.isFinite(end) ? { end, proofUntil: deadline } : null
  }

  private async clubeOf(profileId: string): Promise<boolean> {
    // Sem quem leia as chaves, a pergunta não tem resposta: falha (5xx), nunca "ligada".
    if (!this.parentControls) throw new Error('access-check: chaves dos pais indisponíveis')
    return (await this.parentControls.forChild(profileId)).clube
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
