import {
  type AccessAction,
  type AccessGrant,
  AccessGrantSchema,
  type GrantBeneficiary,
  type GrantSource,
  type ResourceRef,
} from '@sistemazero/core/access-rights'
import type { ActivityLibrarySlug } from '@sistemazero/core/activity-library'
import {
  type FamilyOfferBenefits,
  FamilyOfferBenefitsSchema,
} from '@sistemazero/core/family-commerce'

export const FAMILY_BENEFIT_GRANTS_POLICY = 'family-benefit-grants-v1'
export const FREE_TOOLS = ['studio', 'pinta', 'molda', 'pensa'] as const

const LEARNING: AccessAction[] = ['start', 'continue', 'edit', 'execute', 'read', 'export']
const GAME: AccessAction[] = ['start', 'continue', 'execute', 'read']

export type FamilyBenefitGrantsInput = Readonly<{
  benefits: FamilyOfferBenefits
  source: GrantSource
  beneficiary: GrantBeneficiary
  startsAt: string
  endsAt: string | null
  /** Id da biblioteca publicada (P1-10) por slug; o slug sozinho não identifica o recurso. */
  libraryIds: Readonly<Partial<Record<ActivityLibrarySlug, string>>>
  /** Id estável de cada concessão (o mesmo no retry do fulfillment). */
  grantId: (resource: ResourceRef) => string
}>

/**
 * Benefícios congelados na compra viram concessões positivas e explícitas (T23/T29):
 * - pacote familiar (proposta Família): Jornada + ferramentas livres + Arquipélago + todo o
 *   catálogo digital (cursos e bibliotecas, inclusive os publicados depois da compra);
 * - plano direto anterior: Jornada + ferramentas livres + Arquipélago;
 * - parceria: Jornada + ferramentas livres, sem jogo;
 * - jogo avulso: só o jogo; biblioteca: só a biblioteca (sem jogo, XP ou ferramenta livre).
 * Perfil extra amplia a capacidade da licença vinculada e não emite concessão própria. Comunidade
 * global é decidida pelo dono dos espaços (P1-14) e não nasce aqui por inferência.
 */
export function familyBenefitGrants(input: FamilyBenefitGrantsInput): readonly AccessGrant[] {
  const benefits = FamilyOfferBenefitsSchema.parse(input.benefits)
  const resources: { resource: ResourceRef; actions: AccessAction[] }[] = []
  if (benefits.journey)
    resources.push({ resource: { kind: 'journey', audience: 'kids' }, actions: LEARNING })
  if (benefits.freeTools)
    for (const tool of FREE_TOOLS)
      resources.push({ resource: { kind: 'free_tool', tool }, actions: LEARNING })
  if (benefits.game)
    resources.push({ resource: { kind: 'arquipelago', worldRef: 'vagalume' }, actions: GAME })
  if (benefits.digitalCatalog)
    resources.push({ resource: { kind: 'digital_catalog', audience: 'family' }, actions: LEARNING })
  if (benefits.library !== null) {
    const libraryId = input.libraryIds[benefits.library]
    if (!libraryId) throw new Error('Biblioteca sem catálogo publicado para a concessão.')
    resources.push({
      resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
      actions: LEARNING,
    })
  }
  return Object.freeze(
    resources.map(({ resource, actions }) =>
      AccessGrantSchema.parse({
        id: input.grantId(resource),
        beneficiary: input.beneficiary,
        source: input.source,
        resource,
        actions,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        policyVersion: FAMILY_BENEFIT_GRANTS_POLICY,
        status: 'active',
      }),
    ),
  )
}
