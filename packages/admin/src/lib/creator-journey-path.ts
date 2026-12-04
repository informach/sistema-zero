/** Jornada única (J6): o editor único da Jornada do Criador. */
export const CREATOR_JOURNEY_PATH = '/admin/professor/jornada'

export const CREATOR_JOURNEY_TABS = ['editar', 'familia', 'previas'] as const
export type CreatorJourneyTab = (typeof CREATOR_JOURNEY_TABS)[number]

export function creatorJourneyTab(value: unknown): CreatorJourneyTab {
  return CREATOR_JOURNEY_TABS.find((tab) => tab === value) ?? 'editar'
}

/**
 * O endereço do editor único, levando a preparação aberta (`preparacao`) e o posto pedido
 * (`posto`) dos endereços antigos. Os outros parâmetros não passam.
 */
export function creatorJourneyPath(
  params: Record<string, string | string[] | undefined>,
  tab?: CreatorJourneyTab,
): string {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
  const query = new URLSearchParams()
  const chosen = tab ?? first(params.aba)
  if (chosen && chosen !== 'editar') query.set('aba', creatorJourneyTab(chosen))
  const preparation = first(params.preparacao)
  if (preparation !== undefined) query.set('preparacao', preparation)
  const target = first(params.posto)
  if (target) query.set('posto', target)
  const search = query.toString()
  return search ? `${CREATOR_JOURNEY_PATH}?${search}` : CREATOR_JOURNEY_PATH
}
