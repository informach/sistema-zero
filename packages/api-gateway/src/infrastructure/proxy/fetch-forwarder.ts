import type { Forwarder, ForwardRequest } from '../../domain/proxy/forwarder.port'

type FetchInit = RequestInit & { duplex?: 'half' }

/**
 * Proxy via `fetch` nativo do Bun: STREAMA a resposta do upstream de volta (sem
 * bufferizar o corpo → baixa latência). `redirect: 'manual'` para não seguir
 * redirects do upstream silenciosamente.
 */
export function createFetchForwarder(): Forwarder {
  return {
    async forward(req: ForwardRequest): Promise<Response> {
      const url = `${req.target.baseUrl.replace(/\/$/, '')}${req.path}`
      const init: FetchInit = {
        method: req.method,
        headers: req.headers,
        body: req.body,
        signal: req.signal,
        redirect: 'manual',
      }
      // Corpo em stream exige duplex 'half' no fetch. A stage de proxy não manda stream: no Bun
      // 1.3.11 um corpo em stream respondido antes do fim estraga a conexão keep-alive (ver
      // `request-body.ts`); o ramo fica para quem usar o forwarder fora da stage.
      if (req.body && typeof req.body !== 'string') init.duplex = 'half'
      return fetch(url, init)
    },
  }
}
