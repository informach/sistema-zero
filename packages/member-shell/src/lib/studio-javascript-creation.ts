import { StudioFreeOptionsSchema } from '@sistemazero/core/studio/authoring-catalog'
import { StudioCreationRefusedError } from '@sistemazero/core/studio/creation-refusal'
import { apiGet } from './api'

export function assertJavaScriptCreationOptions(raw: unknown, kind: 'classic' | 'pro'): void {
  const options = StudioFreeOptionsSchema.parse(raw)
  if (!options.canCreateJavaScript || (kind === 'pro' && !options.canCreatePro))
    throw new StudioCreationRefusedError(
      'Conquiste ferramentas JavaScript e o modo necessário para criar este projeto.',
    )
}

/**
 * A fresh server read before creating a free document; no grant comes from imported source.
 * O "não pode" do servidor (403, ou as opções sem o direito) sai como `StudioCreationRefusedError`
 * (core), separado da falha de rede ou do servidor: a nova criação da Cena Viva diz a frase certa
 * de cada uma para quem ainda não lê.
 */
export async function authorizeJavaScriptCreation(kind: 'classic' | 'pro', signal?: AbortSignal) {
  signal?.throwIfAborted()
  let options: unknown
  try {
    options = await apiGet('/api/studio/free-options', undefined, { signal })
  } catch (error) {
    if (!isForbidden(error)) throw error
    const message = (error as { message?: unknown }).message
    throw new StudioCreationRefusedError(
      typeof message === 'string' && message ? message : 'Criar um projeto novo não está liberado.',
    )
  }
  signal?.throwIfAborted()
  assertJavaScriptCreationOptions(options, kind)
}

function isForbidden(error: unknown): boolean {
  return !!error && typeof error === 'object' && (error as { status?: unknown }).status === 403
}
