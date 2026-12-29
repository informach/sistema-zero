import {
  type EditParentProfileDetailsCommand,
  type ParentProfileDetails,
  ParentProfileDetailsReadSchema,
  type ParentProfileDetailsReceipt,
  ParentProfileDetailsReceiptSchema,
} from '@sistemazero/core/family-identity'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  CONNECTION_ERROR,
  CONNECTION_MESSAGE,
  StudyRequestError,
} from '@sistemazero/member-shell/lib/study-request'
import type { ProfileFormValues } from '@/components/familia/parents/profile-management'

/**
 * Cadastro canônico (P1-02): perfis com custódia familiar são editados pelo Auth com versões
 * (CAS) e pela guarda atual com organização autorizada. O editor antigo exige resposta positiva e explícita
 * do Auth sobre o perfil próprio sem custódia/guardas. Erro404 nunca classifica o cadastro.
 */
const path = (profileId: string) => `/api/familia/children/${profileId}/cadastro`
const FALLBACK = 'Não conseguimos salvar o cadastro agora. Tente de novo em instantes.'

async function failure(response: Response): Promise<StudyRequestError> {
  let code: string | null = null
  let message: string | null = null
  try {
    const data: unknown = await response.json()
    if (typeof data === 'object' && data !== null && 'error' in data) {
      const detail = data.error
      if (typeof detail === 'object' && detail !== null) {
        code = 'code' in detail && typeof detail.code === 'string' ? detail.code : null
        message = 'message' in detail && typeof detail.message === 'string' ? detail.message : null
      }
    }
  } catch {
    // Página de erro fora do JSON: frase geral.
  }
  if (response.status >= 500 || !code)
    return new StudyRequestError(code ?? CONNECTION_ERROR, CONNECTION_MESSAGE)
  return new StudyRequestError(code, message ?? FALLBACK)
}

/** `null` only after positive, correlated Auth proof of an owned legacy profile. */
export async function readCanonicalDetails(
  profileId: string,
  signal?: AbortSignal,
): Promise<ParentProfileDetails | null> {
  let response: Response
  try {
    response = await sessionFetch(path(profileId), { cache: 'no-store', signal })
  } catch {
    signal?.throwIfAborted()
    throw new StudyRequestError(CONNECTION_ERROR, CONNECTION_MESSAGE)
  }
  if (!response.ok) throw await failure(response)
  const parsed = ParentProfileDetailsReadSchema.safeParse(await response.json().catch(() => null))
  if (!parsed.success || parsed.data.profileId !== profileId)
    throw new StudyRequestError(CONNECTION_ERROR, CONNECTION_MESSAGE)
  return 'kind' in parsed.data ? null : parsed.data
}

export async function saveCanonicalDetails(
  profileId: string,
  command: EditParentProfileDetailsCommand,
): Promise<ParentProfileDetailsReceipt> {
  let response: Response
  try {
    response = await sessionFetch(path(profileId), {
      method: 'PATCH',
      cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    // Nada confirmado: repetir com o MESMO requestId é seguro (o Auth devolve o mesmo recibo).
    throw new StudyRequestError(CONNECTION_ERROR, CONNECTION_MESSAGE)
  }
  if (!response.ok) throw await failure(response)
  const parsed = ParentProfileDetailsReceiptSchema.safeParse(
    await response.json().catch(() => null),
  )
  if (
    !parsed.success ||
    parsed.data.requestId !== command.requestId ||
    parsed.data.profileId !== profileId
  )
    throw new StudyRequestError(CONNECTION_ERROR, CONNECTION_MESSAGE)
  return parsed.data
}

/** Só o que mudou em relação à versão lida; `null` quando nada mudou. */
export function canonicalChanges(
  details: ParentProfileDetails,
  values: Pick<ProfileFormValues, 'name' | 'publicNickname' | 'birthDate'>,
): EditParentProfileDetailsCommand['changes'] | null {
  const changes: { name?: string; publicNickname?: string; birthDate?: string } = {}
  if (values.name !== details.fullName) changes.name = values.name
  if (values.publicNickname !== (details.publicNickname ?? ''))
    changes.publicNickname = values.publicNickname
  if (values.birthDate !== (details.birthDate ?? '')) changes.birthDate = values.birthDate
  return Object.keys(changes).length > 0 ? changes : null
}

/** Versões do conflito: a página relê o cadastro antes de deixar salvar de novo. */
export const CANONICAL_CONFLICTS = new Set([
  'PROFILE_DETAILS_VERSION_CONFLICT',
  'GUARDIAN_VERSION_CONFLICT',
  'PROFILE_DETAILS_REQUEST_CONFLICT',
])
