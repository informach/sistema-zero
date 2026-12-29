import {
  CreationDropsSchema,
  type GuardianCreationTool,
} from '@sistemazero/core/parent-controls/guardian-creations'
import { sessionFetch } from './session-fetch'

/** Um arquivo que o responsável mandou e que a ferramenta ainda não trouxe. */
export interface GuardianInboxItem {
  id: string
  /** O nome do arquivo como o responsável enviou (`gato.pinta.json`, `casa.zip`). */
  name: string
  /** O arquivo (um `File` com o nome, pronto para o importador da ferramenta). */
  file: Blob
}

export interface GuardianInbox {
  /** Os arquivos que esperam, já baixados. Um que não baixou fica de fora (volta na próxima vez). */
  list(): Promise<GuardianInboxItem[]>
  /** A ferramenta trouxe o arquivo: confirma (o servidor apaga o arquivo guardado). */
  ack(id: string): Promise<void>
}

/** Onde mora o BFF da criança no Kids. */
export const GUARDIAN_INBOX_API = '/api/criacoes/envios'

/**
 * "Trazer arquivo para a criança" (Criações na área do responsável, 16/12/2026), o lado do host do
 * Pinta e do Molda: lê os arquivos que o responsável mandou para esta ferramenta, baixa cada um pelo
 * link curto e entrega ao importador da própria ferramenta (que grava como a criança). Depois de
 * importar, `ack(id)`. Sem `viewerId` (o perfil da página), a lista vem vazia e nada é chamado.
 */
export function createGuardianInbox(
  tool: GuardianCreationTool,
  options: {
    viewerId?: string | null
    fetcher?: typeof sessionFetch
    download?: typeof fetch
    basePath?: string
  } = {},
): GuardianInbox {
  const fetcher = options.fetcher ?? sessionFetch
  const download = options.download ?? ((input, init) => fetch(input, init))
  const base = options.basePath ?? GUARDIAN_INBOX_API
  const headers = (): Record<string, string> =>
    options.viewerId ? { 'x-sz-viewer': options.viewerId } : {}
  return {
    async list() {
      if (!options.viewerId) return []
      const response = await fetcher(`${base}?tool=${tool}`, {
        cache: 'no-store',
        headers: headers(),
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok)
        throw new Error(`Os arquivos do responsável não vieram (${response.status}).`)
      const parsed = CreationDropsSchema.safeParse(await response.json().catch(() => null))
      if (!parsed.success || parsed.data.tool !== tool)
        throw new Error('Os arquivos do responsável vieram fora do contrato.')
      const items: GuardianInboxItem[] = []
      for (const drop of parsed.data.drops) {
        try {
          const file = await download(drop.url, {
            cache: 'no-store',
            credentials: 'omit',
            signal: AbortSignal.timeout(60_000),
          })
          if (!file.ok) continue
          const blob = await file.blob()
          items.push({
            id: drop.id,
            name: drop.fileName,
            file:
              typeof File === 'undefined'
                ? blob
                : new File([blob], drop.fileName, {
                    type: drop.fileName.toLowerCase().endsWith('.zip')
                      ? 'application/zip'
                      : 'application/json',
                  }),
          })
        } catch {
          // Este arquivo fica esperando; os outros seguem.
        }
      }
      return items
    },
    async ack(id: string) {
      if (!options.viewerId) return
      const response = await fetcher(`${base}/${encodeURIComponent(id)}/ack`, {
        method: 'POST',
        cache: 'no-store',
        headers: headers(),
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) throw new Error(`A confirmação não foi registrada (${response.status}).`)
    },
  }
}
