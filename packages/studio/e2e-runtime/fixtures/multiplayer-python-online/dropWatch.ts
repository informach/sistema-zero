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
 * Na página de cima: guarda as últimas mensagens que chegam por `MessagePort` (os eventos da tela
 * Python, como `failed`, e os pacotes da ponte que não são estado), com o instante.
 */
function recordPorts() {
  const scope = globalThis as unknown as { __portas?: string[] }
  if (scope.__portas) return
  const seen: string[] = []
  scope.__portas = seen
  const started = performance.now()
  const note = (data: unknown) => {
    if (!data || typeof data !== 'object') return
    let text: string
    try {
      text = JSON.stringify(data, (_key, value) =>
        value instanceof ArrayBuffer || ArrayBuffer.isView(value) ? '[bytes]' : value,
      )
    } catch {
      return
    }
    if (!text || /"type":"(state|state-ack|resource|input|ack)"/.test(text)) return
    seen.push(`${Math.round(performance.now() - started)}ms ${text.slice(0, 400)}`)
    if (seen.length > 60) seen.shift()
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
                note(event.data)
                return handler.call(this, event)
              }
            : null,
        )
      },
    })
  }
  const add = MessagePort.prototype.addEventListener
  MessagePort.prototype.addEventListener = function (
    this: MessagePort,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (type === 'message' && listener)
      add.call(this, 'message', (event) => note((event as MessageEvent).data), options)
    return add.call(this, type, listener, options)
  } as typeof MessagePort.prototype.addEventListener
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
  const recording = page.evaluate(recordPorts).catch((error: unknown) => {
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
      const ports = await page
        .evaluate(() => (globalThis as unknown as { __portas?: string[] }).__portas ?? [])
        .catch((error: unknown) => [`sem leitura: ${String(error)}`])
      lines.push(...ports.slice(-40).map((line) => `porta ${line}`))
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
