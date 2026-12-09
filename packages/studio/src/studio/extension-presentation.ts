/** Oferta JavaScript do host. Não é autorização de abrir, importar ou executar um projeto. */
export interface StudioExtensionPresentation {
  readonly offeredIds: readonly string[]
  readonly initialIds: readonly string[]
  readonly detail: 'initial' | 'expanded'
}

export const JAVASCRIPT_CREATION_ENGINES = [
  'cena-viva',
  'jogo-de-treino',
  'game-2d',
  'game-3d',
  'world-3d',
  'game-2d-advanced',
  'game-3d-advanced',
] as const

export function isJavaScriptExtensionOffered(
  id: string,
  allowedExtensions: readonly string[] | undefined,
  presentation: StudioExtensionPresentation | undefined,
): boolean {
  return (
    (allowedExtensions === undefined || allowedExtensions.includes(id)) &&
    (presentation === undefined || presentation.offeredIds.includes(id))
  )
}

/** Candidatos já autorizados; instalados preservam continuidade sem entrar na oferta nova. */
export function javaScriptExtensionPresentationGroups(
  candidates: readonly string[],
  presentation?: StudioExtensionPresentation,
  installedIds: readonly string[] = [],
) {
  const candidatesSet = new Set(candidates)
  const installed = new Set(installedIds)
  const offeredIds = [...new Set(presentation?.offeredIds ?? candidates)].filter((id) =>
    candidatesSet.has(id),
  )
  const offered = new Set(offeredIds)
  const initialIds = presentation
    ? [...new Set(presentation.initialIds)].filter((id) => offered.has(id)).slice(0, 2)
    : offeredIds
  const initial = new Set(initialIds)
  const installedVisible = candidates.filter((id) => installed.has(id))
  return {
    offeredIds,
    initialIds: [...new Set([...installedVisible, ...initialIds])],
    additionalIds: offeredIds.filter((id) => !installed.has(id) && !initial.has(id)),
    allIds: [...new Set([...installedVisible, ...offeredIds])],
  }
}

/** Cada ponto de partida escolhe um motor; a oferta não instala todos os motores que recomenda. */
export function isJavaScriptCreationSelectionOffered(
  ids: readonly string[],
  allowedExtensions: readonly string[] | undefined,
  presentation: StudioExtensionPresentation | undefined,
): boolean {
  const engines = new Set<string>(JAVASCRIPT_CREATION_ENGINES)
  return (
    ids.every((id) => isJavaScriptExtensionOffered(id, allowedExtensions, presentation)) &&
    (presentation === undefined || new Set(ids.filter((id) => engines.has(id))).size <= 1)
  )
}
