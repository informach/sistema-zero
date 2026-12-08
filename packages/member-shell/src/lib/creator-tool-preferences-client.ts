import {
  type CreatorPresentationTool,
  type CreatorToolPreference,
  CreatorToolPreferencePatchSchema,
  type CreatorToolPreferences,
  CreatorToolPreferencesSchema,
} from '@sistemazero/core/creator-tools'
import { sessionFetch } from './session-fetch'

/** O BFF já existente nos apps Família e Kids. */
export const CREATOR_TOOL_PREFERENCES_PATH = '/api/members/preferences'
/** A escola é escolha explícita do host autenticado; nunca fallback após uma recusa. */
export type CreatorToolPreferencesEndpoint =
  | typeof CREATOR_TOOL_PREFERENCES_PATH
  | '/api/escola/membros/preferences'

function preferenceEndpoint(endpoint: CreatorToolPreferencesEndpoint): string {
  if (endpoint !== CREATOR_TOOL_PREFERENCES_PATH && endpoint !== '/api/escola/membros/preferences')
    throw new CreatorToolPreferencesRequestError('Não consegui abrir estas preferências.')
  return endpoint
}

export class CreatorToolPreferencesRequestError extends Error {
  constructor(
    message: string,
    readonly code: string | null = null,
  ) {
    super(message)
    this.name = 'CreatorToolPreferencesRequestError'
  }
}

export function creatorPreferencesRequirePageReload(code: string | null): boolean {
  return (
    code === 'INVALID_STATE_TRANSITION' ||
    code === 'VIEWER_CHANGED' ||
    code === 'SESSION_CHANGED' ||
    code === 'SCHOOL_SESSION_REQUIRED' ||
    code === 'UNAUTHORIZED'
  )
}

function responseError(body: unknown, saving: boolean): CreatorToolPreferencesRequestError {
  const code =
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object' &&
    'code' in body.error &&
    typeof body.error.code === 'string'
      ? body.error.code
      : null
  if (
    code === 'VIEWER_CHANGED' ||
    code === 'SESSION_CHANGED' ||
    code === 'UNAUTHORIZED' ||
    code === 'SCHOOL_SESSION_REQUIRED'
  )
    return new CreatorToolPreferencesRequestError(
      'O perfil ou a sessão mudou. Abra a página novamente.',
      code,
    )
  if (code === 'FORBIDDEN')
    return new CreatorToolPreferencesRequestError(
      'Não é possível alterar esta escolha nesta sessão.',
      code,
    )
  if (code === 'INVALID_STATE_TRANSITION')
    return new CreatorToolPreferencesRequestError(
      'Estas preferências usam um formato mais novo. Atualize a página para continuar.',
      code,
    )
  return new CreatorToolPreferencesRequestError(
    saving
      ? 'Não consegui confirmar sua escolha agora. Tente de novo.'
      : 'Não consegui ler sua escolha agora. Tente de novo.',
    code,
  )
}

async function readResponse(response: Response, saving: boolean): Promise<CreatorToolPreferences> {
  const body: unknown = await response.json().catch(() => null)
  // O contrato confirma com 200 e o retrato guardado. Um 202/204 não prova que já foi salvo.
  if (response.status !== 200) throw responseError(body, saving)
  const parsed = CreatorToolPreferencesSchema.safeParse(
    body && typeof body === 'object' && 'creatorTools' in body ? body.creatorTools : undefined,
  )
  if (!parsed.success)
    throw new CreatorToolPreferencesRequestError(
      saving
        ? 'Não consegui confirmar a escolha guardada. Leia suas preferências novamente.'
        : 'Não consegui ler suas preferências. Atualize a página e tente de novo.',
      'INVALID_PREFERENCES_RESPONSE',
    )
  return parsed.data
}

export async function readCreatorToolPreferencesForViewer(
  viewerId: string,
  signal: AbortSignal,
  endpoint: CreatorToolPreferencesEndpoint = CREATOR_TOOL_PREFERENCES_PATH,
): Promise<CreatorToolPreferences> {
  const response = await sessionFetch(preferenceEndpoint(endpoint), {
    signal,
    cache: 'no-store',
    headers: { 'x-sz-viewer': viewerId },
  })
  return readResponse(response, false)
}

export async function saveCreatorToolPreferenceForViewer(
  viewerId: string,
  tool: CreatorPresentationTool,
  preference: CreatorToolPreference | null,
  signal: AbortSignal,
  endpoint: CreatorToolPreferencesEndpoint = CREATOR_TOOL_PREFERENCES_PATH,
): Promise<CreatorToolPreferences> {
  const patch = CreatorToolPreferencePatchSchema.parse({ tool, preference })
  const response = await sessionFetch(preferenceEndpoint(endpoint), {
    method: 'PUT',
    signal,
    cache: 'no-store',
    headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
    body: JSON.stringify(patch),
  })
  const saved = await readResponse(response, true)
  if (!sameCreatorToolPreference(saved.tools[tool] ?? null, patch.preference))
    throw new CreatorToolPreferencesRequestError(
      'A resposta não confirmou sua escolha. Leia suas preferências novamente.',
      'PREFERENCES_NOT_CONFIRMED',
    )
  return saved
}

export function sameCreatorToolPreference(
  a: CreatorToolPreference | null,
  b: CreatorToolPreference | null,
): boolean {
  if (a === null || b === null) return a === b
  return (
    a.presetRef.id === b.presetRef.id &&
    a.presetRef.version === b.presetRef.version &&
    a.detail === b.detail &&
    (['words', 'narration', 'largeControls', 'reducedMotion'] as const).every(
      (key) => a.supports?.[key] === b.supports?.[key],
    )
  )
}
