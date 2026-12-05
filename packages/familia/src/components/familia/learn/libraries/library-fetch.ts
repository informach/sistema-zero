import type { z } from 'zod'
import { libraryErrorMessage } from '@/lib/activity-libraries'

/**
 * Uma chamada às rotas finas `/api/familia/children/<id>/bibliotecas…`. A resposta é conferida pelo
 * contrato do Core (o BFF já confere; aqui a tela não confia em forma inesperada) e a recusa vira a
 * frase de `libraryErrorMessage`.
 */
export async function libraryFetch<T>(
  url: string,
  schema: z.ZodType<T>,
  init: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const response = await fetch(url, {
    method: init.method ?? 'GET',
    cache: 'no-store',
    signal: init.signal,
    ...(init.body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(init.body) }),
  })
  const body = (await response.json().catch(() => null)) as unknown
  if (!response.ok)
    throw new Error(
      libraryErrorMessage(
        response.status,
        body as { error?: { code?: string; message?: string } } | null,
      ),
    )
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new Error(libraryErrorMessage(503, null))
  return parsed.data
}
