/**
 * Uma página exportada aberta FORA da plataforma (MP-50): uma janela falsa com a origem que o
 * teste escolhe (HTTPS de outra pessoa ou `file://`), um DOM mínimo e cada porta de rede contada.
 * Roda os arquivos da cópia como o navegador rodaria um script clássico: o texto, no escopo da
 * janela, sem nada importado.
 */

export interface FakeNode {
  readonly tagName: string
  readonly children: FakeNode[]
  readonly attributes: Map<string, string>
  readonly style: Record<string, string>
  textContent: string
  hidden: boolean
  type: string
  href: string
  target: string
  rel: string
  appendChild(child: FakeNode): FakeNode
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | null
  addEventListener(type: string, listener: () => void): void
  click(): void
}

function node(tagName: string, text = ''): FakeNode {
  const listeners = new Map<string, (() => void)[]>()
  const self: FakeNode = {
    tagName,
    children: [],
    attributes: new Map(),
    style: {},
    textContent: text,
    hidden: false,
    type: '',
    href: '',
    target: '',
    rel: '',
    appendChild(child) {
      self.children.push(child)
      return child
    },
    setAttribute(name, value) {
      self.attributes.set(name, value)
    },
    getAttribute(name) {
      return self.attributes.get(name) ?? null
    },
    addEventListener(type, listener) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener])
    },
    click() {
      for (const listener of listeners.get('click') ?? []) listener()
    },
  }
  return self
}

/** Todo texto visível de um nó e dos filhos. */
export function textOf(root: FakeNode): string {
  return [root.textContent, ...root.children.map(textOf)].filter(Boolean).join(' ')
}

export function findAll(root: FakeNode, match: (item: FakeNode) => boolean): FakeNode[] {
  return [
    ...(match(root) ? [root] : []),
    ...root.children.flatMap((child) => findAll(child, match)),
  ]
}

export type PopupPolicy = 'allow' | 'block'

export interface ExternalPage {
  readonly origin: string
  readonly window: Record<string, unknown>
  readonly body: FakeNode
  /** Toda tentativa de rede da página: fetch, sockets, XHR, EventSource, beacon e workers. */
  readonly network: string[]
  /** Toda janela pedida pela página. */
  readonly opened: { url: string; target: string; popup: { opener: unknown } | null }[]
  /** Os tipos de evento que a página passou a escutar na janela. */
  readonly windowListeners: string[]
  /** Roda um arquivo da cópia como script clássico; devolve o erro, se o script parou. */
  run(source: string): unknown
}

export function openExternalPage(
  origin: string,
  options: { popups?: PopupPolicy; deferBody?: boolean } = {},
): ExternalPage {
  const network: string[] = []
  const opened: ExternalPage['opened'] = []
  const windowListeners: string[] = []
  const body = node('body')
  const documentListeners = new Map<string, (() => void)[]>()
  const document = {
    body: options.deferBody ? null : body,
    readyState: options.deferBody ? 'loading' : 'complete',
    createElement: (tag: string) => node(tag),
    createTextNode: (text: string) => node('#text', text),
    addEventListener(type: string, listener: () => void) {
      documentListeners.set(type, [...(documentListeners.get(type) ?? []), listener])
    },
  }
  const counted = (name: string) =>
    function counted(...args: unknown[]) {
      network.push(`${name} ${String(args[0])}`)
      throw new Error(`${name} não deveria ser chamado numa cópia exportada.`)
    }
  const win: Record<string, unknown> = {
    document,
    location: { origin, href: `${origin === 'null' ? 'file:///C:/jogo' : origin}/index.html` },
    fetch: counted('fetch'),
    WebSocket: counted('WebSocket'),
    XMLHttpRequest: counted('XMLHttpRequest'),
    EventSource: counted('EventSource'),
    Worker: counted('Worker'),
    SharedWorker: counted('SharedWorker'),
    navigator: { sendBeacon: counted('sendBeacon') },
    addEventListener(type: string) {
      windowListeners.push(type)
    },
    open(url: string, target: string) {
      const popup = options.popups === 'block' ? null : { opener: win as unknown }
      opened.push({ url, target, popup })
      return popup
    },
  }
  return {
    origin,
    window: win,
    body,
    network,
    opened,
    windowListeners,
    run(source) {
      try {
        // O escopo da janela, como o global de um script clássico.
        new Function('window', `with (window) {\n${source}\n}`)(win)
        if (options.deferBody && document.body === null) {
          document.body = body
          document.readyState = 'interactive'
          for (const listener of documentListeners.get('DOMContentLoaded') ?? []) listener()
        }
        return null
      } catch (error) {
        return error
      }
    },
  }
}
