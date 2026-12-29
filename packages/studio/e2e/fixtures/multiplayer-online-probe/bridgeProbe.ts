/**
 * Sonda das provas da ponte ONLINE no navegador (MP-21 e MP-22), instalada com
 * `context.addInitScript(bridgeProbe, opções)` ANTES de qualquer script da página. Só testes: nada
 * daqui entra no produto.
 *
 * Na página de cima (o editor ou a bancada, o lado do host da ponte):
 * - observa as portas da ponte (`MessagePort` com pacotes `SZMP`) do lado do host. Cada canal
 *   guarda a porta e a função que o host registrou nela: a referência da execução antiga, que a
 *   prova usa depois de a execução ser trocada. O host continua recebendo os mesmos pacotes;
 * - forja pacotes de movimento com o nonce do canal e a sequência seguinte, como o quadro do jogo
 *   mandaria (`hold`, `inject`), reenvia um pacote já entregue (sequência antiga, `replay`) e entrega
 *   uma mensagem acima do limite (`big`);
 * - conta os timers da página por "ciclo" (o teste marca o ciclo), para provar que nenhum timer de
 *   um ciclo antigo sobra.
 *
 * Com `silence`, os quadros `about:srcdoc` dessa janela engolem o `hello` da ponte antes do
 * bootstrap oficial (o jogo nunca responde) e a página de cima abre um quadro irmão hostil, com a
 * mesma origem `null` e o nonce do `hello`, que tenta o `ready`/`bound` no lugar dele.
 */
export interface BridgeProbeOptions {
  readonly silence: boolean
}

export interface ProbeChannelSummary {
  readonly id: number
  readonly packets: number
  readonly inputs: number
  readonly lastSequence: number
  readonly removed: boolean
}

export interface ProbeHostileSummary {
  readonly hellos: number
  readonly shots: number
  readonly offers: number
  readonly stolen: number
}

/** O que a sonda expõe em `window.__ensaioPonte` (só na página de cima). */
export interface BridgeProbeApi {
  cycle: number
  channels(): ProbeChannelSummary[]
  /** Segura (ou solta, com `null`) a direção `x` no canal: o host recebe movimento contínuo. */
  hold(id: number, x: number | null): boolean
  /**
   * Um pacote de movimento com o nonce do canal `id`, entregue a `into` (padrão: o próprio) com a
   * sequência seguinte de `into`: pela função que o host registrou (`listener`) ou por um evento
   * na porta guardada (`port`). Devolve quantos pacotes a sonda viu passar pela porta por isso.
   */
  inject(id: number, x: number, via: 'listener' | 'port', into?: number): number
  /** O último pacote já entregue ao host, de novo (a sequência dele já foi usada). */
  replay(id: number): boolean
  /** Uma mensagem de 3 MiB com o cabeçalho da ponte (acima do limite do estado). */
  big(id: number): boolean
  /** Timers ainda pendentes criados nos ciclos `[from, to]`. */
  pendingTimers(from: number, to: number): number
  hostile(): ProbeHostileSummary
}

export function bridgeProbe(options: BridgeProbeOptions): void {
  const HEADER = 30
  // As assinaturas do DOM (o id é um número), não as do Bun.
  const nativeSetTimeout: Window['setTimeout'] = window.setTimeout.bind(window)
  const nativeSetInterval: Window['setInterval'] = window.setInterval.bind(window)
  const nativeClearTimeout: Window['clearTimeout'] = window.clearTimeout.bind(window)
  const nativeClearInterval: Window['clearInterval'] = window.clearInterval.bind(window)

  if (window !== window.top) {
    // Um quadro do jogo (srcdoc, origem `null`). Só a janela hostil silencia o jogo.
    if (!options.silence || location.href !== 'about:srcdoc') return
    const stop = Event.prototype.stopImmediatePropagation
    window.addEventListener(
      'message',
      (event) => {
        const data: unknown = event.data
        if (!data || typeof data !== 'object' || !('type' in data) || !('nonce' in data)) return
        if (data.type === 'sz:multiplayer:hello') {
          stop.call(event)
          window.parent.postMessage({ ensaio: 'hello', nonce: data.nonce }, '*')
        } else if (data.type === 'sz:multiplayer:offer')
          window.parent.postMessage({ ensaio: 'offer', ports: event.ports.length }, '*')
      },
      true,
    )
    return
  }

  // Timers da página de cima, marcados pelo ciclo em que foram criados.
  const timers = new Map<number, { cycle: number; pending: boolean }>()
  const probe = { cycle: 0 }
  const track = (repeat: boolean) =>
    function tracked(handler: TimerHandler, delay?: number, ...rest: unknown[]): number {
      if (typeof handler !== 'function')
        return repeat
          ? nativeSetInterval(handler, delay, ...rest)
          : nativeSetTimeout(handler, delay, ...rest)
      const record = { cycle: probe.cycle, pending: true }
      const run = (...args: unknown[]) => {
        if (!repeat) record.pending = false
        return Reflect.apply(handler, window, args)
      }
      const id = repeat
        ? nativeSetInterval(run, delay, ...rest)
        : nativeSetTimeout(run, delay, ...rest)
      timers.set(id, record)
      return id
    }
  const clear = (id: number | undefined) => {
    if (id === undefined) return
    const record = timers.get(id)
    if (record) record.pending = false
    nativeClearTimeout(id)
    nativeClearInterval(id)
  }
  window.setTimeout = track(false) as typeof window.setTimeout
  window.setInterval = track(true) as typeof window.setInterval
  window.clearTimeout = clear as typeof window.clearTimeout
  window.clearInterval = clear as typeof window.clearInterval

  // As portas da ponte do lado do host.
  // A escuta do host recebe o evento do navegador ou o pacote que a sonda entrega (`{ data }`):
  // aceitar os dois deixa a escuta nativa (`EventListener`) ser guardada e comparada sem truque.
  type Listener = (this: MessagePort, event: Event | { data: unknown }) => unknown
  interface Channel {
    id: number
    port: MessagePort
    listener: Listener
    offset: number
    lastSequence: number
    packets: number
    inputs: number
    nonce: Uint8Array | null
    last: Uint8Array | null
    removed: boolean
    /** A direção segurada (`hold`), ou nenhuma. */
    held: number | null
    timer: number | null
  }
  const channels: Channel[] = []
  type Wrapper = (this: MessagePort, event: Event) => unknown
  const wrappers = new WeakMap<MessagePort, Map<Listener, Wrapper>>()
  const forged = new WeakSet<Uint8Array>()
  const nativeAdd = MessagePort.prototype.addEventListener
  const nativeRemove = MessagePort.prototype.removeEventListener
  const encoder = new TextEncoder()
  const isPacket = (data: unknown): data is Uint8Array =>
    data instanceof Uint8Array &&
    data.byteLength >= HEADER &&
    data[0] === 0x53 &&
    data[1] === 0x5a &&
    data[2] === 0x4d &&
    data[3] === 0x50

  /** Um pacote `input` de movimento (`move`, `[x, 0]`) com o nonce e a sequência dados. */
  function movement(nonce: Uint8Array, x: number, sequence: number): Uint8Array {
    const body = encoder.encode(JSON.stringify({ action: 'move', values: [x, 0] }))
    const bytes = new Uint8Array(HEADER + body.byteLength)
    bytes.set([0x53, 0x5a, 0x4d, 0x50])
    bytes[4] = 2
    bytes[5] = 1
    bytes.set(nonce, 6)
    const view = new DataView(bytes.buffer)
    view.setUint32(22, sequence, true)
    view.setUint32(26, body.byteLength, true)
    bytes.set(body, HEADER)
    return bytes
  }
  /** A próxima sequência de `channel`: os pacotes de verdade que vierem depois andam uma casa. */
  function nextSequence(channel: Channel): number {
    channel.offset++
    channel.lastSequence++
    return channel.lastSequence
  }

  MessagePort.prototype.addEventListener = function addEventListener(
    this: MessagePort,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (type !== 'message' || typeof listener !== 'function')
      return Reflect.apply(nativeAdd, this, [type, listener, options])
    const original = listener as Listener
    let channel: Channel | null = null
    const wrapper: Wrapper = function (this: MessagePort, event: Event) {
      const data: unknown = (event as MessageEvent).data
      if (!isPacket(data)) return original.call(this, event as MessageEvent)
      if (!channel) {
        channel = {
          id: channels.length,
          port: this,
          listener: original,
          offset: 0,
          lastSequence: 0,
          packets: 0,
          inputs: 0,
          nonce: data.slice(6, 22),
          last: null,
          removed: false,
          held: null,
          timer: null,
        }
        channels.push(channel)
      }
      channel.packets++
      if (forged.has(data)) {
        channel.lastSequence = new DataView(data.buffer).getUint32(22, true)
        return original.call(this, { data })
      }
      let copy: Uint8Array = data.slice()
      const view = new DataView(copy.buffer)
      const sequence = view.getUint32(22, true) + channel.offset
      if (copy[5] === 1) {
        channel.inputs++
        // Segurando uma direção: o movimento que o jogo mandaria vira o seguro.
        if (channel.held !== null && channel.nonce)
          copy = movement(channel.nonce, channel.held, sequence)
      }
      new DataView(copy.buffer).setUint32(22, sequence, true)
      channel.lastSequence = sequence
      channel.last = copy.slice()
      return original.call(this, { data: copy })
    }
    let byListener = wrappers.get(this)
    if (!byListener) {
      byListener = new Map()
      wrappers.set(this, byListener)
    }
    byListener.set(original, wrapper)
    return Reflect.apply(nativeAdd, this, [type, wrapper, options])
  } as typeof MessagePort.prototype.addEventListener
  MessagePort.prototype.removeEventListener = function removeEventListener(
    this: MessagePort,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    const wrapper =
      typeof listener === 'function' ? wrappers.get(this)?.get(listener as Listener) : undefined
    if (type !== 'message' || !wrapper)
      return Reflect.apply(nativeRemove, this, [type, listener, options])
    wrappers.get(this)?.delete(listener as Listener)
    for (const channel of channels)
      if (channel.port === this && channel.listener === listener) channel.removed = true
    return Reflect.apply(nativeRemove, this, [type, wrapper, options])
  } as typeof MessagePort.prototype.removeEventListener

  const deliver = (channel: Channel, data: Uint8Array, via: 'listener' | 'port') => {
    const before = channel.packets
    forged.add(data)
    if (via === 'listener') channel.listener.call(channel.port, { data })
    else channel.port.dispatchEvent(new MessageEvent('message', { data }))
    return channel.packets - before
  }

  // O quadro irmão hostil (só na janela silenciada).
  const hostile = { hellos: 0, shots: 0, offers: 0, stolen: 0 }
  window.addEventListener('message', (event) => {
    const data: unknown = event.data
    if (!data || typeof data !== 'object' || !('ensaio' in data)) return
    const screen = document.querySelector<HTMLIFrameElement>('iframe[data-online-screen]')
    if (data.ensaio === 'offer') {
      if (event.source === screen?.contentWindow) hostile.offers++
      return
    }
    if (data.ensaio === 'stolen') {
      hostile.stolen++
      return
    }
    if (data.ensaio === 'shots' && 'count' in data && typeof data.count === 'number') {
      hostile.shots += data.count
      return
    }
    if (
      data.ensaio !== 'hello' ||
      !options.silence ||
      event.source !== screen?.contentWindow ||
      !('nonce' in data) ||
      typeof data.nonce !== 'string' ||
      !/^[0-9a-f]{32}$/.test(data.nonce)
    )
      return
    hostile.hellos++
    const nonce = JSON.stringify(data.nonce)
    const attacker = document.createElement('iframe')
    attacker.title = 'Quadro hostil de teste'
    attacker.sandbox.add('allow-scripts')
    // O irmão manda o `ready` e o `bound` com o nonce certo (e a variante da casca) enquanto o host
    // espera a resposta do jogo, e conta qualquer porta que chegue a ele. Tudo de uma vez, sem
    // temporizador: o WebKit segura os timers de um quadro de outra origem fora da vista.
    attacker.srcdoc = `<script>
var n = ${nonce}, sent = 0;
addEventListener('message', function (e) { if (e.ports && e.ports.length) parent.postMessage({ ensaio: 'stolen' }, '*'); }, true);
function shot() {
  parent.postMessage({ type: 'sz:multiplayer:ready', version: 1, nonce: n }, '*');
  parent.postMessage({ type: 'sz-shell:multiplayer', seq: 1, message: { type: 'sz:multiplayer:ready', version: 1, nonce: n } }, '*');
  parent.postMessage({ type: 'sz:multiplayer:bound', version: 1, nonce: n }, '*');
  sent++;
}
for (var i = 0; i < 200; i++) shot();
parent.postMessage({ ensaio: 'shots', count: sent }, '*');
</script>`
    document.body.append(attacker)
  })

  const find = (id: number) => {
    const channel = channels[id]
    if (!channel) throw new Error(`A sonda não viu o canal ${id}.`)
    return channel
  }
  const api: BridgeProbeApi = {
    get cycle() {
      return probe.cycle
    },
    set cycle(value: number) {
      probe.cycle = value
    },
    channels: () =>
      channels.map(({ id, packets, inputs, lastSequence, removed }) => ({
        id,
        packets,
        inputs,
        lastSequence,
        removed,
      })),
    hold(id, x) {
      const channel = find(id)
      if (!channel.nonce) return false
      if (channel.timer !== null) nativeClearInterval(channel.timer)
      channel.timer = null
      if (x === null) {
        channel.held = null
        deliver(channel, movement(channel.nonce, 0, nextSequence(channel)), 'listener')
        return true
      }
      channel.held = x
      const push = () => {
        if (!channel.nonce) return
        deliver(channel, movement(channel.nonce, x, nextSequence(channel)), 'listener')
      }
      push()
      channel.timer = nativeSetInterval(push, 50)
      return true
    },
    inject(id, x, via, into = id) {
      const source = find(id)
      const target = find(into)
      if (!source.nonce) throw new Error('O canal ainda não tem o nonce.')
      return deliver(target, movement(source.nonce, x, nextSequence(target)), via)
    },
    replay(id) {
      const channel = find(id)
      if (!channel.last) return false
      deliver(channel, channel.last.slice(), 'listener')
      return true
    },
    big(id) {
      const channel = find(id)
      if (!channel.nonce) return false
      const bytes = new Uint8Array(3 * 1024 * 1024)
      bytes.set(movement(channel.nonce, 1, channel.lastSequence + 1).subarray(0, HEADER))
      new DataView(bytes.buffer).setUint32(26, bytes.byteLength - HEADER, true)
      deliver(channel, bytes, 'listener')
      return true
    },
    pendingTimers(from, to) {
      let count = 0
      for (const record of timers.values())
        if (record.pending && record.cycle >= from && record.cycle <= to) count++
      return count
    },
    hostile: () => ({ ...hostile }),
  }
  Object.defineProperty(window, '__ensaioPonte', { value: api, configurable: false })
}
