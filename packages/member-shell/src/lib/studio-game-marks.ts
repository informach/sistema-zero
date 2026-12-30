import {
  type StudioGameMarks,
  StudioGameMarksSchema,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import type { CreationsCloud } from './creations-cloud'
import { sessionFetch } from './session-fetch'

/** Onde mora o BFF das marcas no Kids. */
export const STUDIO_GAME_MARKS_API = '/api/criacoes/jogos-do-estudio'
/** As marcas dos desenhos do Pinta (19/12/2026): o mesmo cliente, outro endereço. */
export const PINTA_DRAWING_MARKS_API = '/api/criacoes/desenhos-do-pinta'
/** As marcas dos modelos do Molda e das ideias do Pensa (19/12/2026): o mesmo cliente. */
export const MOLDA_MODEL_MARKS_API = '/api/criacoes/modelos-do-molda'
export const PENSA_IDEA_MARKS_API = '/api/criacoes/ideias-do-pensa'
/** As marcas das músicas do Sonora (29/12/2026): o mesmo cliente. */
export const SONORA_SONG_MARKS_API = '/api/criacoes/musicas-do-sonora'

export interface StudioGameMarksClient {
  /** Só o aparelho que reservou o pedido envia a mudança. */
  claimRename?(markId: string): Promise<boolean>
  /** As marcas abertas do perfil (os jogos tirados e os nomes novos que esperam). */
  list(): Promise<StudioGameMarks & { checkedAt?: string }>
  /** A criança tirou o jogo da galeria (depois do Desfazer). */
  remove(itemId: string, name: string): Promise<void>
  /** O aparelho apagou o jogo de vez (`deleted`) ou aplicou o nome novo (`applied`). */
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

/**
 * O lado do host do Estúdio das marcas dos jogos (galeria do Estúdio da Faísca, 18/12/2026). Sem
 * `viewerId` (o perfil da página), nada é chamado: a lista vem vazia e as gravações recusam.
 */
export function createStudioGameMarks(options: {
  viewerId?: string | null
  fetcher?: typeof sessionFetch
  basePath?: string
}): StudioGameMarksClient {
  const fetcher = options.fetcher ?? sessionFetch
  const base = options.basePath ?? STUDIO_GAME_MARKS_API
  const headers = (json = false): Record<string, string> => ({
    ...(options.viewerId ? { 'x-sz-viewer': options.viewerId } : {}),
    ...(json ? { 'content-type': 'application/json' } : {}),
  })
  const send = async (path: string, body: unknown) => {
    if (!options.viewerId) throw new Error('Sem o perfil da página.')
    const response = await fetcher(path, {
      method: 'POST',
      keepalive:
        path.endsWith('/tirados') || (body as { resolution?: string }).resolution === 'restored',
      cache: 'no-store',
      headers: headers(true),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new Error(`A marca do jogo não foi gravada (${response.status}).`)
    return response
  }
  return {
    async claimRename(markId: string) {
      const response = await send(`${base}/${encodeURIComponent(markId)}/resolver`, {
        resolution: 'claim-rename',
      })
      const result = await response.json()
      if (result?.id !== markId || typeof result.claimed !== 'boolean')
        throw new Error('Reserva inválida.')
      return result.claimed
    },
    async list() {
      if (!options.viewerId) return { removed: [], renames: [] }
      const response = await fetcher(base, {
        cache: 'no-store',
        headers: headers(),
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) throw new Error(`As marcas dos jogos não vieram (${response.status}).`)
      const parsed = StudioGameMarksSchema.safeParse(await response.json().catch(() => null))
      if (!parsed.success) throw new Error('As marcas dos jogos vieram fora do contrato.')
      const checkedAt = response.headers.get('x-sz-marks-checked-at')
      return checkedAt && Number.isFinite(Date.parse(checkedAt))
        ? { ...parsed.data, checkedAt }
        : parsed.data
    },
    async remove(itemId, name) {
      await send(`${base}/tirados`, { itemId, name })
    },
    async resolve(markId, resolution) {
      await send(`${base}/${encodeURIComponent(markId)}/resolver`, { resolution })
    },
  }
}

/** O recibo é da criação certa, com o nome pedido. Uma cópia de conflito não serve. */
export async function creationNameSaved(cloud: CreationsCloud, id: string, name: string) {
  await cloud.confirm(id, { timeoutMs: 15_000 })
  const saved = await cloud.peek(id)
  return saved?.summary.itemId === id && saved.summary.name === name && !saved.summary.deletedAt
}
