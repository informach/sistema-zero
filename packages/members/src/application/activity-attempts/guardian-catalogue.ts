import type {
  GuardianCoverageRequest,
  GuardianCoverageResponse,
} from '@sistemazero/core/access-rights'
import { GuardianCoverageResponseSchema } from '@sistemazero/core/access-rights'
import {
  activityBandFilterOf,
  GuardianCatalogueLibraryPageSchema,
  type GuardianCataloguePage,
  type GuardianCatalogueQuerySchema,
  type GuardianLibraryAccess,
} from '@sistemazero/core/activity-attempts'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import type { z } from 'zod'
import type { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { attemptErrors } from '../../domain/activity-attempts/attempt'
import { ActivityAccessDeniedError } from '../../domain/activity-library/errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { ActivityCatalogueReader } from '../../domain/ports/activity-catalogue.port'
import { qualifyCataloguePage } from './catalogue-page'

export type GuardianCoverageSource = {
  forLibraryPage?(): Pick<GuardianCoverageSource, 'coverage'>
  /**
   * `detail.viaDigitalCatalog` pede, no coberto, se a assinatura (catálogo digital) cobre. Fonte
   * que não sabe (fakes, versão anterior) só não manda: a biblioteca sai sem `access`.
   */
  coverage(
    input: GuardianCoverageRequest,
    detail?: { viaDigitalCatalog?: boolean },
  ): Promise<GuardianCoverageResponse>
}

/**
 * Cobertura da licença de uma biblioteca para TODOS os perfis pedidos (P1-03), na visão do
 * responsável. Recusa ou queda nunca vira "coberto"; resposta que não casa com os perfis
 * pedidos é indisponibilidade. Usada pela dupla (dois filhos) e pelas sugestões (um filho).
 */
export async function guardianLibraryCovered(
  source: GuardianCoverageSource,
  actor: ParentProfileActor,
  profileIds: readonly string[],
  libraryId: string,
  current?: CurrentActivityGuardian,
  action: 'start' | 'read' = 'start',
) {
  return (await guardianLibraryAccess(source, actor, profileIds, libraryId, current, action))
    .covered
}

/**
 * A mesma cobertura de `guardianLibraryCovered`, com COMO a família tem a biblioteca (Mesa da
 * família, lote 4): `included` quando, para todos os perfis pedidos, alguma concessão que cobre é
 * o catálogo digital da família (a assinatura); senão `standalone` (a compra avulsa da biblioteca
 * ou outra concessão dela). `access` ausente = não coberta, ou a fonte não disse.
 */
export async function guardianLibraryAccess(
  source: GuardianCoverageSource,
  actor: ParentProfileActor,
  profileIds: readonly string[],
  libraryId: string,
  current?: CurrentActivityGuardian,
  action: 'start' | 'read' = 'start',
): Promise<{ covered: boolean; access?: GuardianLibraryAccess }> {
  const parsed = GuardianCoverageResponseSchema.safeParse(
    await source.coverage(
      {
        actor,
        profileIds: [...profileIds],
        resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
        action,
      },
      { viaDigitalCatalog: true },
    ),
  )
  if (!parsed.success) throw new ParentAuthorityUnavailableError()
  const response = parsed.data
  current?.assertCurrent()
  if (
    response.profiles.length !== profileIds.length ||
    new Set(response.profiles.map((item) => item.profileId)).size !== profileIds.length ||
    response.profiles.some((item) => !profileIds.includes(item.profileId))
  )
    throw new ParentAuthorityUnavailableError()
  for (const profile of response.profiles)
    if (profile.state === 'covered' && profile.validUntil !== null)
      current?.shorten(profile.validUntil)
  if (response.profiles.some((profile) => profile.state === 'unavailable'))
    throw new ParentAuthorityUnavailableError()
  const covered =
    response.profiles.length === profileIds.length &&
    response.profiles.every((profile) => profile.state === 'covered')
  if (!covered) return { covered }
  const via = response.profiles.map((profile) =>
    profile.state === 'covered' ? profile.viaDigitalCatalog : undefined,
  )
  if (via.some((value) => value === undefined)) return { covered }
  return { covered, access: via.every((value) => value === true) ? 'included' : 'standalone' }
}

/**
 * Página do catálogo que o responsável vê para os perfis pedidos (já autorizados no `current`):
 * só bibliotecas cobertas para todos; dentro de uma biblioteca, as atividades dela.
 */
export async function guardianCataloguePage(
  deps: { catalogue: ActivityCatalogueReader; coverage: GuardianCoverageSource },
  current: CurrentActivityGuardian,
  profileIds: readonly string[],
  query: z.infer<typeof GuardianCatalogueQuerySchema>,
): Promise<GuardianCataloguePage> {
  const { libraryId, band, bandMode, ...page } = query
  if (libraryId) {
    const { covered, access } = await guardianLibraryAccess(
      deps.coverage,
      current.actor,
      profileIds,
      libraryId,
      current,
    )
    if (!covered) throw new ActivityAccessDeniedError()
    const library = await deps.catalogue.library(current, libraryId)
    if (!library) throw attemptErrors.notFound()
    const activities = await deps.catalogue.activities(
      current,
      libraryId,
      page,
      activityBandFilterOf({ band, bandMode }),
    )
    current.assertCurrent()
    return { kind: 'activities', libraryId, ...(access ? { access } : {}), page: activities }
  }
  const libraries = await deps.catalogue.libraries(current, page)
  const coverage = deps.coverage.forLibraryPage?.() ?? deps.coverage
  const allowed = await qualifyCataloguePage(libraries.items, async (library) => {
    const { covered, access } = await guardianLibraryAccess(
      coverage,
      current.actor,
      profileIds,
      library.libraryId,
      current,
    )
    return covered ? { ...library, ...(access ? { access } : {}) } : null
  })
  current.assertCurrent()
  return {
    kind: 'libraries',
    page: GuardianCatalogueLibraryPageSchema.parse({
      ...libraries,
      items: allowed.filter((item) => item !== null),
    }),
  }
}
