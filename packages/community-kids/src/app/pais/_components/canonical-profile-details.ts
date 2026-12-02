import {
  type EditParentProfileDetailsCommand,
  type ParentProfileDetails,
  type ParentProfileDetailsReceipt,
  ParentProfileDetailsReceiptSchema,
  ParentProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import type { ProfileFormValues } from '@/components/kids/profile-management'
import { CONNECTION_ERROR, CONNECTION_MESSAGE, StudyRequestError } from '@/lib/study-access-client'

/**
 * Cadastro canônico (P1-02): perfis com custódia familiar são editados pelo Auth com versões
 * (CAS) e só pelo responsável principal. A página decide pelo servidor: a leitura canônica
 * responde 404 para perfil antigo (ou para quem não é o principal), e só aí o editor de antes
 * continua valendo.
 */
const path = (profileId: string) => `/api/parents/children/${profileId}/cadastro`
const FALLBACK = 'Não conseguimos salvar o cadastro agora. Tente de novo em instantes.'

async function failure(response: Response): Promise<StudyRequestError> {
  let code: string | null = null
  let message: string | null = null
  try {
    const data = (await response.json()) as { error?: { code?: unknown; message?: unknown } }
    code = typeof data?.error?.code === 'string' ? data.error.code : null
    message = typeof data?.error?.message === 'string' ? data.error.message : null
  } catch {
    // Página de erro fora do JSON: frase geral.
  }
  if (response.status >= 500 || !code)
    return new StudyRequestError(code ?? CONNECTION_ERROR, CONNECTION_MESSAGE)
  return new StudyRequestError(code, message ?? FALLBACK)
}

/** `null` = perfil fora do cadastro canônico desta conta (a página usa o editor de antes). */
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
  if (response.status === 404) return null
  if (!response.ok) throw await failure(response)
  const parsed = ParentProfileDetailsSchema.safeParse(await response.json().catch(() => null))
  if (!parsed.success || parsed.data.profileId !== profileId)
    throw new StudyRequestError(CONNECTION_ERROR, CONNECTION_MESSAGE)
  return parsed.data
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
