import type { Page } from '@playwright/test'

/**
 * Diagnóstico da queda da borda nas salas online Python (MP-39 a MP-43), só para os ensaios: conta o
 * que cada janela RECEBE da sala depois da queda (o estado confirmado de cada tick) e o que o
 * navegador disse no console de todas as janelas e quadros. Lê os bytes das mensagens da sala sem
 * decodificar o protocolo inteiro: procura as chaves do estado (`ownerSlot`, `seatEpoch`, `tick`,
 * `players`) no MessagePack (ou no texto, se a mensagem vier em JSON).
 */
export interface DropWatch {
  /** Marca o começo da queda: o resumo separa o antes do depois. */
  mark(label: string): void
  summary(): Promise<string>
}

/**
 * Em cada quadro: guarda as mensagens por `MessagePort` que importam para a queda (os pacotes da
 * ponte da sala, com o resumo de cada estado que muda; os comandos nativos do Python; os eventos da
 * tela), com o instante.
 */
function recordPorts() {
  const scope = globalThis as unknown as { __portas?: string[] }
  if (scope.__portas) return
  const seen: string[] = []
  scope.__portas = seen
  const started = performance.now()
  const TYPES = ['input', 'action', 'leave', 'state', 'closed', 'ack', 'state-ack', 'release']
  const lastState = new Map<string, string>()
  const repeated = new Map<string, number>()
  const decoder = new TextDecoder()
  const push = (line: string) => {
    seen.push(`${Math.round(performance.now() - started)}ms ${line}`)
    if (seen.length > 400) seen.shift()
  }
  const describe = (data: unknown, direction: string): string | null => {
    const bytes =
      data instanceof Uint8Array ? data : data instanceof ArrayBuffer ? new Uint8Array(data) : null
    if (bytes) {
      if (bytes.length < 30 || bytes[0] !== 0x53 || bytes[1] !== 0x5a || bytes[2] !== 0x4d)
        return null
      const type = TYPES[(bytes[5] ?? 0) - 1] ?? `tipo${bytes[5]}`
      const nonce = [...bytes.subarray(6, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')
      let body: Record<string, unknown> = {}
      try {
        body = JSON.parse(decoder.decode(bytes.subarray(30))) as Record<string, unknown>
      } catch {
        return `szmp ${nonce} ${type} (corpo ilegível)`
      }
      if (type === 'state') {
        const pub = (body.publicState ?? {}) as {
          tick?: number
          players?: number[]
          entities?: {
            entityId: number
            generation: number
            ownerSlot: number | null
            position?: number[]
          }[]
        }
        const poses = (pub.entities ?? [])
          .filter((e) => e.ownerSlot !== null)
          .map(
            (e) =>
              `${e.ownerSlot}@${(e.position ?? []).map((v) => Math.round(v * 10) / 10).join(':')}`,
          )
          .join(' ')
        const own = (body.privateState ?? {}) as { seatEpoch?: number }
        const signature = `players=${JSON.stringify(pub.players)} epoca=${own.seatEpoch} geracao=${String(body.processGeneration)} ents=${(
          pub.entities ?? []
        )
          .map((e) => `${e.entityId}/${e.generation}/${e.ownerSlot}`)
          .join(',')}`
        const key = nonce
        const ticks = (scope as unknown as { __ultimos?: Record<string, string> }).__ultimos ?? {}
        ;(scope as unknown as { __ultimos?: Record<string, string> }).__ultimos = ticks
        ticks[`${direction} ${key}`] =
          `tick=${pub.tick} em ${Math.round(performance.now() - started)}ms poses ${poses}`
        if (lastState.get(key) === signature) {
          repeated.set(key, (repeated.get(key) ?? 0) + 1)
          return null
        }
        lastState.set(key, signature)
        const skipped = repeated.get(key) ?? 0
        repeated.set(key, 0)
        return `szmp ${nonce} state tick=${pub.tick} (+${skipped} iguais) ${signature}`
      }
      if (type === 'input' || type === 'state-ack' || type === 'ack') return null
      return `szmp ${nonce} ${type} ${JSON.stringify(body).slice(0, 200)}`
    }
    if (typeof data === 'string') {
      if (!data.includes('"command"') && !data.includes('"result"')) return null
      if (data.includes('"op":"refresh"') || data.includes('"op":"prepare"')) return null
      return `nativo ${data.replace(/"identity":\{[^}]*\},?/, '').slice(0, 220)}`
    }
    if (data && typeof data === 'object') {
      let text: string
      try {
        text = JSON.stringify(data, (_key, value) =>
          value instanceof ArrayBuffer || ArrayBuffer.isView(value) ? '[bytes]' : value,
        )
      } catch {
        return null
      }
      if (!text || /"type":"(resource|graphics|graphics-reply|stdout|stderr)"/.test(text))
        return null
      return `objeto ${text.slice(0, 220)}`
    }
    return null
  }
  const note = (direction: string, data: unknown) => {
    let line: string | null = null
    try {
      line = describe(data, direction)
    } catch {
      line = null
    }
    if (line) push(`${direction} ${line}`)
  }
  const descriptor = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage')
  if (descriptor?.set && descriptor.get) {
    const set = descriptor.set
    Object.defineProperty(MessagePort.prototype, 'onmessage', {
      configurable: true,
      enumerable: descriptor.enumerable,
      get: descriptor.get,
      set(handler: ((event: MessageEvent) => unknown) | null) {
        set.call(
          this,
          handler
            ? function (this: MessagePort, event: MessageEvent) {
                note('<-', event.data)
                return handler.call(this, event)
              }
            : null,
        )
      },
    })
  }
  // Sem os tipos do DOM nos argumentos: o registro só repassa o que o quadro pediu.
  type Loose = (this: unknown, ...args: unknown[]) => unknown
  const add = MessagePort.prototype.addEventListener as unknown as Loose
  MessagePort.prototype.addEventListener = function (this: MessagePort, ...args: unknown[]) {
    if (args[0] === 'message' && args[1])
      add.call(this, 'message', (event: MessageEvent) => note('<-', event.data), args[2])
    return add.apply(this, args)
  } as unknown as typeof MessagePort.prototype.addEventListener
  const post = MessagePort.prototype.postMessage as unknown as Loose
  MessagePort.prototype.postMessage = function (this: MessagePort, ...args: unknown[]) {
    note('->', args[0])
    return post.apply(this, args)
  } as unknown as typeof MessagePort.prototype.postMessage
  // Onde e quando cada rótulo "Jogador N" foi desenhado por último (no canvas, já transformado).
  if (typeof CanvasRenderingContext2D === 'function') {
    const labels: Record<string, string> = {}
    ;(scope as unknown as { __rotulos?: Record<string, string> }).__rotulos = labels
    const fillText = CanvasRenderingContext2D.prototype.fillText as unknown as Loose
    CanvasRenderingContext2D.prototype.fillText = function (
      this: CanvasRenderingContext2D,
      ...args: unknown[]
    ) {
      const text = args[0]
      if (typeof text === 'string' && text.startsWith('Jogador')) {
        const at = this.getTransform().transformPoint({ x: Number(args[1]), y: Number(args[2]) })
        labels[text] =
          `${Math.round(at.x)},${Math.round(at.y)} em ${Math.round(performance.now() - started)}ms (canvas ${this.canvas.width}x${this.canvas.height})`
      }
      return fillText.apply(this, args)
    } as unknown as typeof CanvasRenderingContext2D.prototype.fillText
  }
  // O quadro do Python fala com o Worker pelo próprio Worker (eventos, fim da partida no Python).
  if (typeof Worker === 'function') {
    const workerPost = Worker.prototype.postMessage as unknown as Loose
    Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
      note('worker->', args[0])
      return workerPost.apply(this, args)
    } as unknown as typeof Worker.prototype.postMessage
    const workerAdd = Worker.prototype.addEventListener as unknown as Loose
    Worker.prototype.addEventListener = function (this: Worker, ...args: unknown[]) {
      if (args[0] === 'message' && args[1])
        workerAdd.call(this, 'message', (event: MessageEvent) => note('worker<-', event.data))
      return workerAdd.apply(this, args)
    } as unknown as typeof Worker.prototype.addEventListener
    const workerMessage = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage')
    if (workerMessage?.set && workerMessage.get) {
      const setWorker = workerMessage.set
      Object.defineProperty(Worker.prototype, 'onmessage', {
        configurable: true,
        enumerable: workerMessage.enumerable,
        get: workerMessage.get,
        set(handler: ((event: MessageEvent) => unknown) | null) {
          setWorker.call(
            this,
            handler
              ? function (this: Worker, event: MessageEvent) {
                  note('worker<-', event.data)
                  return handler.call(this, event)
                }
              : null,
          )
        },
      })
    }
  }
}
const encoder = new TextEncoder()
const key = (name: string) => {
  const bytes = encoder.encode(name)
  return Uint8Array.from([0xa0 | bytes.length, ...bytes])
}
const KEYS = {
  ownerSlot: key('ownerSlot'),
  seatEpoch: key('seatEpoch'),
  tick: key('tick'),
  players: key('players'),
  entityId: key('entityId'),
  generation: key('generation'),
}

function indexesOf(haystack: Uint8Array, needle: Uint8Array): number[] {
  const found: number[] = []
  outer: for (let index = 0; index + needle.length <= haystack.length; index++) {
    for (let offset = 0; offset < needle.length; offset++)
      if (haystack[index + offset] !== needle[offset]) continue outer
    found.push(index + needle.length)
  }
  return found
}

/** Um escalar do MessagePack (inteiro sem sinal ou nil) na posição; `undefined` se for outra coisa. */
function scalarAt(bytes: Uint8Array, at: number): number | null | undefined {
  const head = bytes[at]
  if (head === undefined) return undefined
  if (head <= 0x7f) return head
  if (head === 0xc0) return null
  if (head === 0xcc) return bytes[at + 1]
  if (head === 0xcd) return ((bytes[at + 1] ?? 0) << 8) | (bytes[at + 2] ?? 0)
  if (head === 0xce)
    return (
      (((bytes[at + 1] ?? 0) << 24) >>> 0) +
      ((bytes[at + 2] ?? 0) << 16) +
      ((bytes[at + 3] ?? 0) << 8) +
      (bytes[at + 4] ?? 0)
    )
  return undefined
}

function arrayAt(bytes: Uint8Array, at: number): (number | null | undefined)[] | undefined {
  const head = bytes[at]
  if (head === undefined || (head & 0xf0) !== 0x90) return undefined
  const items: (number | null | undefined)[] = []
  for (let index = 0; index < (head & 0x0f); index++) items.push(scalarAt(bytes, at + 1 + index))
  return items
}

interface Received {
  readonly at: number
  readonly bytes: number
  readonly owners: (number | null | undefined)[]
  readonly epochs: (number | null | undefined)[]
  readonly ticks: (number | null | undefined)[]
  readonly players: string[]
  readonly entities: string[]
}

export function watchDrop(page: Page, person: string): DropWatch {
  const started = Date.now()
  const marks: { at: number; label: string }[] = []
  const received: Received[] = []
  const events: string[] = []
  const console: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      const text = message.text()
      if (!text.includes('503') && !text.includes('willReadFrequently'))
        console.push(`${Date.now() - started}ms ${message.type()} ${text.slice(0, 300)}`)
    }
  })
  page.on('pageerror', (error) => console.push(`${Date.now() - started}ms pageerror ${error}`))
  // A página já abriu: o registro entra nela agora e nos quadros que abrirem depois (a tela).
  const recording = Promise.all([
    page.evaluate(recordPorts),
    page.context().addInitScript(recordPorts),
  ]).catch((error: unknown) => {
    console.push(`sem o registro das portas: ${String(error)}`)
  })
  page.on('websocket', (socket) => {
    events.push(`${Date.now() - started}ms abriu ${socket.url().replace(/\?.*$/, '')}`)
    socket.on('close', () => events.push(`${Date.now() - started}ms fechou`))
    socket.on('socketerror', (error) => events.push(`${Date.now() - started}ms erro ${error}`))
    socket.on('framereceived', ({ payload }) => {
      const bytes =
        typeof payload === 'string' ? encoder.encode(payload) : new Uint8Array(payload as Buffer)
      const owners = indexesOf(bytes, KEYS.ownerSlot).map((at) => scalarAt(bytes, at))
      if (!owners.length && !indexesOf(bytes, KEYS.seatEpoch).length) return
      const entityIds = indexesOf(bytes, KEYS.entityId).map((at) => scalarAt(bytes, at))
      const generations = indexesOf(bytes, KEYS.generation).map((at) => scalarAt(bytes, at))
      received.push({
        at: Date.now() - started,
        bytes: bytes.length,
        owners,
        epochs: indexesOf(bytes, KEYS.seatEpoch).map((at) => scalarAt(bytes, at)),
        ticks: indexesOf(bytes, KEYS.tick).map((at) => scalarAt(bytes, at)),
        players: indexesOf(bytes, KEYS.players).map((at) => JSON.stringify(arrayAt(bytes, at))),
        entities: entityIds.map((id, index) => `${id}/${generations[index]}`),
      })
      if (received.length > 4000) received.splice(0, 1000)
    })
  })
  return {
    mark(label) {
      marks.push({ at: Date.now() - started, label })
    },
    async summary() {
      const lines = [`== ${person}: marcas ${JSON.stringify(marks)}`]
      const drop = marks[0]?.at ?? 0
      const after = received.filter((item) => item.at >= drop)
      lines.push(
        `estados recebidos: ${received.length} no total, ${after.length} depois da primeira marca`,
      )
      const describe = (item: Received) =>
        `${item.at}ms ${item.bytes}B tick=${item.ticks.slice(0, 2).join(',')} donos=${item.owners.join(',')} epocas=${item.epochs.join(',')} jogadores=${item.players.join(' ')} entidades=${item.entities.slice(0, 8).join(',')}`
      const before = received.filter((item) => item.at < drop).slice(-2)
      for (const item of before) lines.push(`antes  ${describe(item)}`)
      // As mudanças depois da queda: cada vez que o conjunto de donos ou de épocas muda, e o último.
      let previous = ''
      for (const item of after) {
        const signature = `${item.owners.join(',')}|${item.players.join(' ')}|${item.entities.join(',')}`
        if (signature !== previous) lines.push(`depois ${describe(item)}`)
        previous = signature
      }
      const last = after.at(-1)
      if (last) lines.push(`ultimo ${describe(last)}`)
      lines.push(`sockets: ${events.slice(-12).join(' | ')}`)
      lines.push(...console.slice(-20).map((line) => `console ${line}`))
      await recording
      // As mensagens por porta de cada quadro (a página, a tela da sala e o quadro do Python).
      for (const frame of page.frames()) {
        const ports = await frame
          .evaluate(() => (globalThis as unknown as { __portas?: string[] }).__portas ?? [])
          .catch(() => [] as string[])
        const name = frame.url().slice(0, 60)
        const last = await frame
          .evaluate(() => (globalThis as unknown as { __ultimos?: unknown }).__ultimos ?? null)
          .catch(() => null)
        if (last) lines.push(`ultimos estados [${name}] ${JSON.stringify(last)}`)
        const labels = await frame
          .evaluate(() => (globalThis as unknown as { __rotulos?: unknown }).__rotulos ?? null)
          .catch(() => null)
        if (labels) lines.push(`rotulos [${name}] ${JSON.stringify(labels)}`)
        lines.push(...ports.slice(-200).map((line) => `porta [${name}] ${line}`))
      }
      // O que cada quadro da página desenha agora: as cores mais comuns de cada canvas.
      for (const frame of page.frames()) {
        const drawn = await frame
          .evaluate(() =>
            [...document.querySelectorAll('canvas')].map((canvas) => {
              const context = canvas.getContext('2d')
              if (!context || !canvas.width || !canvas.height)
                return `${canvas.width}x${canvas.height} sem 2d`
              const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
              const counts = new Map<string, number>()
              for (let index = 0; index < pixels.length; index += 4) {
                if (pixels[index + 3] !== 255) continue
                const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`
                counts.set(key, (counts.get(key) ?? 0) + 1)
              }
              const top = [...counts]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([color, count]) => `${color}:${count}`)
              return `${canvas.width}x${canvas.height} ${top.join(' ')}`
            }),
          )
          .catch((error: unknown) => [`sem leitura: ${String(error).slice(0, 80)}`])
        if (drawn.length) lines.push(`quadro ${frame.url().slice(0, 80)}: ${drawn.join(' | ')}`)
      }
      return lines.join('\n')
    },
  }
}

/** Roda a checagem e, se ela falhar, junta à falha o que cada janela recebeu e disse. */
export async function explained<T>(
  watches: readonly DropWatch[],
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run()
  } catch (error) {
    const summaries = await Promise.all(watches.map((watch) => watch.summary()))
    throw new Error(`${String(error)}\n${summaries.join('\n')}`)
  }
}
