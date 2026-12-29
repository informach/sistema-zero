import { PintaCausalGalleryPageSchema } from '@sistemazero/core/creations/pinta-causal'
import { creationSourceFromServer } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { z } from 'zod'

export type IndexReply = { status: number; body: unknown }
const Cursor = z.strictObject({
  source: z.enum(['legacy', 'canonical']),
  epoch: z.string().regex(/^(0|[1-9][0-9]{0,18})$/),
  cursor: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
})
export function causalIndexCursor(value?: string) {
  if (!value?.startsWith('pinta-causal.')) return null
  try {
    return Cursor.parse(JSON.parse(Buffer.from(value.slice(13), 'base64url').toString('utf8')))
  } catch {
    throw new Error('Cursor de acervo inválido.')
  }
}
export function pintaProtocolRequired(response: IndexReply) {
  const body = response.body as {
    error?: { code?: string; message?: string }
    reason?: string
  } | null
  return (
    response.status === 409 &&
    body?.error?.code === 'PINTA_CAUSAL_CONFLICT' &&
    (body.error.message === 'protocol-required' || body.reason === 'protocol-required')
  )
}

/** A indicação privada de fonte substitui o índice antigo; não mistura duas gerações. */
export async function ownCreationIndex(
  legacy: () => Promise<IndexReply>,
  native: () => Promise<IndexReply>,
  options: {
    pinta?: boolean
    hadCursor?: boolean
    cursor?: ReturnType<typeof causalIndexCursor>
    causal?: Parameters<typeof causalCreationIndex>[2]
  } = {},
): Promise<IndexReply> {
  const response = await legacy()
  const causalLegacy = options.pinta === true && pintaProtocolRequired(response)
  if (response.status !== 200 && !causalLegacy) return response
  const body = response.body
  if (!body || typeof body !== 'object') return { status: 503, body: null }
  const source = creationSourceFromServer(
    'creationSource' in body ? body.creationSource : undefined,
  )
  if (source === 'migrating') return { status: 503, body: null }
  const result = source === 'canonical' || causalLegacy ? await native() : response
  if (options.pinta && options.causal && result.status === 409) {
    const error = result.body as {
      error?: { code?: string }
      details?: { reason?: string; creationSource?: string }
    }
    const selected =
      error?.error?.code === 'PINTA_CAUSAL_CONFLICT' &&
      error.details?.reason === 'protocol-required'
        ? 'canonical'
        : causalLegacy &&
            error?.error?.code === 'CREATION_REOPEN_REQUIRED' &&
            error.details?.creationSource === 'legacy'
          ? 'legacy'
          : null
    if (selected) {
      const page = await causalCreationIndex(selected, options.cursor ?? null, options.causal)
      return options.hadCursor &&
        !options.cursor &&
        page.status === 200 &&
        page.body &&
        typeof page.body === 'object'
        ? { ...page, body: { ...page.body, restarted: true } }
        : page
    }
  }
  return options.cursor && result.status === 200 && result.body && typeof result.body === 'object'
    ? { ...result, body: { ...result.body, restarted: true } }
    : result
}

/** Só metadados; a época prende a paginação ao inventário confirmado. */
export async function causalCreationIndex(
  source: 'legacy' | 'canonical',
  cursor: ReturnType<typeof causalIndexCursor>,
  read: (
    source: 'legacy' | 'canonical',
    from: { epoch: string; cursor: string } | null,
  ) => Promise<IndexReply>,
): Promise<IndexReply> {
  let restarted = cursor !== null && cursor.source !== source
  let response = await read(
    source,
    !restarted && cursor ? { epoch: cursor.epoch, cursor: cursor.cursor } : null,
  )
  if (
    cursor &&
    response.status === 409 &&
    (response.body as { reason?: string })?.reason === 'epoch-changed'
  ) {
    response = await read(source, null)
    restarted = true
  }
  if (response.status !== 200) return response
  const parsed = PintaCausalGalleryPageSchema.safeParse(response.body)
  if (!parsed.success) return { status: 503, body: null }
  const { entries, epoch, nextCursor } = parsed.data.gallery
  if (!restarted && cursor && epoch !== cursor.epoch) return { status: 503, body: null }
  return {
    status: 200,
    body: {
      items: entries.map((entry) => ({
        itemId: entry.itemId,
        name: entry.name,
        itemUpdatedAt: entry.itemUpdatedAt,
        bytes: entry.bytes,
        thumb: entry.thumb ?? null,
      })),
      nextCursor: nextCursor
        ? `pinta-causal.${Buffer.from(JSON.stringify({ source, epoch, cursor: nextCursor })).toString('base64url')}`
        : null,
      restarted,
    },
  }
}

/** O maior `limit` que a lista da conta aceita (legado e transporte canônico). */
export const OWN_CREATION_INDEX_MAX_LIMIT = 500

/**
 * Quantos itens pedir para ainda mostrar `limit` depois de tirar os escondidos: cada tirado pode
 * estar na página, então pede-se a mais o número deles (no teto da lista).
 */
export function limitWithHidden(limit: number, hidden: ReadonlySet<string>): number {
  return Math.min(limit + hidden.size, Math.max(limit, OWN_CREATION_INDEX_MAX_LIMIT))
}

/**
 * Tira da página os itens que a criança tirou da galeria ("Tirar daqui", 30 dias guardados). A
 * página não é cortada de volta ao `limit`: cortar perderia itens entre esta página e o cursor.
 */
export function withoutHiddenCreations(reply: IndexReply, hidden: ReadonlySet<string>): IndexReply {
  if (hidden.size === 0 || reply.status !== 200) return reply
  const body = reply.body
  if (!body || typeof body !== 'object' || !('items' in body) || !Array.isArray(body.items))
    return reply
  const items = body.items.filter(
    (item: unknown) =>
      !(
        item &&
        typeof item === 'object' &&
        'itemId' in item &&
        typeof item.itemId === 'string' &&
        hidden.has(item.itemId)
      ),
  )
  return items.length === body.items.length ? reply : { ...reply, body: { ...body, items } }
}
