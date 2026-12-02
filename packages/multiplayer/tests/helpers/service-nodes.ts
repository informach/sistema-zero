/** Owned loopback HTTP nodes. This module neither supplies routes nor grants permissions. */
export interface RunningRigNode {
  readonly url: string
  stop(): Promise<void>
}
export interface RigNodeHandle {
  readonly id: string
  readonly url: string
  readonly generation: number
}
export type RigNodeFactory = () => Promise<RunningRigNode>

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024

function loopbackUrl(value: string): string {
  const url = new URL(value)
  if (
    url.protocol !== 'http:' ||
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    !url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  )
    throw new Error(
      'O nó do rig precisa de HTTP em loopback, porta própria e origem sem credenciais.',
    )
  return url.origin
}

class OwnedNode {
  readonly controller = new AbortController()
  readonly requests = new Set<Promise<unknown>>()
  readonly ready: Promise<RigNodeHandle>
  private resource: RunningRigNode | undefined
  private stopping: Promise<void> | undefined
  private stopped = false
  closing = false

  constructor(
    readonly id: string,
    readonly generation: number,
    factory: RigNodeFactory,
  ) {
    this.ready = Promise.resolve()
      .then(factory)
      .then((resource) => {
        this.resource = resource
        const url = loopbackUrl(resource.url)
        if (this.closing) throw new Error('O nó foi encerrado durante a inicialização.')
        return Object.freeze({ id, generation, url })
      })
  }

  stop(): Promise<void> {
    if (this.stopped) return Promise.resolve()
    if (this.stopping) return this.stopping
    this.closing = true
    this.controller.abort(new Error('O nó do rig está encerrando.'))
    this.stopping = (async () => {
      // Startup errors belong to startNode; cleanup must still retire an acquired listener.
      await this.ready.catch(() => undefined)
      await Promise.allSettled([...this.requests])
      if (this.resource) await this.resource.stop()
      this.stopped = true
    })().finally(() => {
      this.stopping = undefined
    })
    return this.stopping
  }
}

export interface RigHttpOptions {
  readonly node?: string
  readonly actor?: { readonly headers: Readonly<Record<string, string>> }
  readonly body?: unknown
  readonly signal?: AbortSignal
}

export class RigServiceNodes {
  private readonly nodes = new Map<string, OwnedNode>()
  private readonly generations = new Map<string, number>()
  private closing = false

  private readonly factories: ReadonlyMap<string, RigNodeFactory>

  constructor(factories: ReadonlyMap<string, RigNodeFactory>) {
    this.factories = new Map(factories)
  }

  async startNode(id: string): Promise<RigNodeHandle> {
    if (this.closing) throw new Error('O rig está encerrando.')
    if (!/^[a-z][a-z0-9-]{0,63}$/.test(id)) throw new Error('Identificador de nó inválido.')
    const factory = this.factories.get(id)
    if (!factory) throw new Error('Não há implementação real registrada para esse nó.')
    if (this.nodes.has(id)) throw new Error('O nó já está iniciando ou em execução.')
    const generation = (this.generations.get(id) ?? 0) + 1
    const entry = new OwnedNode(id, generation, factory)
    this.nodes.set(id, entry)
    this.generations.set(id, generation)
    try {
      return await entry.ready
    } catch (error) {
      try {
        await entry.stop()
      } catch (cleanup) {
        throw new AggregateError([error, cleanup], 'Falha ao iniciar e limpar o nó.')
      }
      if (this.nodes.get(id) === entry) this.nodes.delete(id)
      throw error
    }
  }

  async stopNode(id: string): Promise<void> {
    const entry = this.nodes.get(id)
    if (!entry) return
    await entry.stop()
    if (this.nodes.get(id) === entry) this.nodes.delete(id)
  }

  async request(method: string, path: string, options: RigHttpOptions = {}): Promise<Response> {
    if (this.closing) throw new Error('O rig está encerrando.')
    const entries = options.node ? [this.nodes.get(options.node)] : [...this.nodes.values()]
    if (entries.length !== 1 || !entries[0]) throw new Error('Selecione um nó em execução.')
    const entry = entries[0]
    if (entry.closing) throw new Error('O nó está encerrando.')
    const handle = await entry.ready
    if (entry.closing) throw new Error('O nó está encerrando.')
    if (!path.startsWith('/') || path.startsWith('//'))
      throw new Error('Use um caminho HTTP local.')
    const url = new URL(path, handle.url)
    if (url.origin !== handle.url) throw new Error('O pedido não pode sair do nó selecionado.')
    const signals = [entry.controller.signal, AbortSignal.timeout(10_000)]
    if (options.signal) signals.push(options.signal)
    const operation = (async () => {
      const response = await fetch(url, {
        method,
        redirect: 'error',
        signal: AbortSignal.any(signals),
        headers: {
          ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
          ...options.actor?.headers,
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
      // Consume the transport before retiring it from the node's owned request set.
      const chunks: Uint8Array[] = []
      let length = 0
      const reader = response.body?.getReader()
      if (reader)
        try {
          for (;;) {
            const next = await reader.read()
            if (next.done) break
            length += next.value.byteLength
            if (length > MAX_RESPONSE_BYTES)
              throw new Error('Resposta HTTP excede o orçamento do rig.')
            chunks.push(next.value)
          }
        } catch (error) {
          try {
            await reader.cancel()
          } catch (cleanup) {
            throw new AggregateError([error, cleanup], 'Falha na leitura e limpeza da resposta.')
          }
          throw error
        } finally {
          reader.releaseLock()
        }
      const bytes = new Uint8Array(length)
      let offset = 0
      for (const chunk of chunks) {
        bytes.set(chunk, offset)
        offset += chunk.byteLength
      }
      const bodyless = method.toUpperCase() === 'HEAD' || [204, 205, 304].includes(response.status)
      return new Response(bodyless || response.body === null ? null : bytes, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      })
    })()
    entry.requests.add(operation)
    try {
      return await operation
    } finally {
      entry.requests.delete(operation)
    }
  }

  async dispose(): Promise<void> {
    this.closing = true
    const results = await Promise.allSettled(
      [...this.nodes.keys()].reverse().map((id) => this.stopNode(id)),
    )
    const failures = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    if (failures.length)
      throw new AggregateError(
        failures.map((r) => r.reason),
        'Falha ao encerrar os nós reais do rig.',
      )
  }
}
