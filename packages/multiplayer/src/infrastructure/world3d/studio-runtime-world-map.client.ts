import { createHash, randomBytes } from 'node:crypto'
import {
  buildWorld3dCaptureDocument,
  type SavedWorldMapHint,
  SavedWorldMapUnavailable,
  World3dCapturePageRefused,
  World3dCaptureProHosted,
} from '@sistemazero/studio/multiplayer-saved-project'
import { verifySignedWorld3dMap, world3dMapRequestToken } from './world3d-map-signature'

/** A rota do studio-runtime (`studio-runtime/src/world3d-map.ts`). */
const ROUTE = '/v1/multiplayer/world-3d-map'
/** O runtime responde em até 90 s (o orçamento do pedido inteiro); com folga para a rede. */
export const WORLD3D_MAP_TIMEOUT_MS = 100_000
/**
 * MP-44: a árvore do Pro da foto, que o runtime compila com o Vite antes da foto, responde em até
 * 135 s (`proTotalBudgetMs` do studio-runtime); com a mesma folga.
 */
export const WORLD3D_PRO_MAP_TIMEOUT_MS = 145_000
/** O maior mapa assinado (4 MiB de JSON como texto) com o envelope. */
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024

export type World3dMapCapture =
  | { readonly kind: 'map'; readonly map: unknown; readonly expiresAt: Date }
  | { readonly kind: 'world'; readonly hint: SavedWorldMapHint }

/** Quem monta o mapa do mundo fora do servidor das partidas. */
export interface World3dMapSource {
  capture(project: unknown, signal: AbortSignal): Promise<World3dMapCapture>
}

const unavailable = (detail: string) => new SavedWorldMapUnavailable('unavailable', { detail })

async function readCapped(response: Response, limit: number): Promise<string | null> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    parts.push(value)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(parts))
}

/**
 * O cliente do studio-runtime no serviço de salas (23/12/2026). Monta o documento da foto (texto;
 * nada do projeto roda aqui) com um `nonce` novo, manda com o token próprio e só aceita o mapa
 * cuja assinatura confere com o projeto, o documento e o `nonce` deste pedido, na validade.
 * Qualquer outra resposta falha fechada (`SavedWorldMapUnavailable('unavailable')`).
 *
 * MP-44 (31/12/2026): o Mundo 3D do Pro que a execução leve não monta vai como a árvore do Pro da
 * foto (`proBuild`, texto), que o runtime compila com o Vite; a assinatura cobre esse texto.
 */
export class StudioRuntimeWorldMapClient implements World3dMapSource {
  readonly #endpoint: URL
  readonly #request: typeof fetch

  constructor(
    private readonly deps: {
      readonly baseUrl: URL
      readonly secret: string
      readonly request?: typeof fetch
      readonly clock?: () => Date
    },
  ) {
    this.#endpoint = new URL(ROUTE, deps.baseUrl)
    this.#request = deps.request ?? fetch
  }

  async capture(project: unknown, signal: AbortSignal): Promise<World3dMapCapture> {
    const nonce = randomBytes(16).toString('hex')
    let built: Awaited<ReturnType<typeof buildWorld3dCaptureDocument>>
    try {
      built = await buildWorld3dCaptureDocument(project, nonce, signal)
    } catch (error) {
      if (error instanceof World3dCapturePageRefused) return { kind: 'world', hint: 'page' }
      // MP-44: o Mundo 3D do Pro que nem o compilador do runtime monta (a região do Pinta).
      if (error instanceof World3dCaptureProHosted) return { kind: 'world', hint: 'pro-host' }
      signal.throwIfAborted()
      throw unavailable(`O documento da foto não foi montado: ${String(error)}`)
    }
    const sent = built.proBuild === undefined ? built.document : built.proBuild
    const documentSha256 = createHash('sha256').update(sent, 'utf8').digest('hex')
    const deadline = AbortSignal.any([
      signal,
      AbortSignal.timeout(
        built.proBuild === undefined ? WORLD3D_MAP_TIMEOUT_MS : WORLD3D_PRO_MAP_TIMEOUT_MS,
      ),
    ])
    let status: number
    let text: string | null
    try {
      const response = await this.#request(this.#endpoint, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${world3dMapRequestToken(this.deps.secret)}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          requestId: `mundo3d-${nonce}`,
          projectHash: built.projectHash,
          nonce,
          ...(built.proBuild === undefined
            ? { document: built.document }
            : { proBuild: built.proBuild }),
        }),
        redirect: 'manual',
        signal: deadline,
      })
      status = response.status
      text = await readCapped(response, MAX_RESPONSE_BYTES)
    } catch (error) {
      signal.throwIfAborted()
      throw unavailable(`O studio-runtime não respondeu: ${String(error)}`)
    }
    if (text === null) throw unavailable('A resposta do studio-runtime passou do teto.')
    let body: unknown
    try {
      body = JSON.parse(text)
    } catch {
      throw unavailable(`O studio-runtime respondeu ${status} fora da régua.`)
    }
    if (status === 422) {
      const code = (body as { code?: unknown } | null)?.code
      if (code === 'WORLD_PENDING') return { kind: 'world', hint: 'world-pending' }
      // `WORLD_BUILD`: o Vite não compilou a árvore do Pro da foto (o código da criança).
      if (code === 'WORLD_WEBGL' || code === 'WORLD_ENGINE' || code === 'WORLD_BUILD')
        return { kind: 'world', hint: 'world' }
    }
    if (status !== 200) throw unavailable(`O studio-runtime respondeu ${status}.`)
    const verified = verifySignedWorld3dMap(
      this.deps.secret,
      body,
      { projectHash: built.projectHash, documentSha256, nonce },
      (this.deps.clock ?? (() => new Date()))(),
    )
    if (!verified.ok) throw unavailable(`Mapa do studio-runtime recusado: ${verified.reason}.`)
    return { kind: 'map', map: verified.map, expiresAt: verified.expiresAt }
  }
}
