/** Frame-owned image lifetimes. A private presentation may outlive the child's canvas. */
export interface TurtleBitmapBudget {
  readonly images: number
  readonly imagePixels: number
  readonly totalImagePixels: number
  readonly leases: number
}
export interface TurtleBitmapLease {
  read(): ImageBitmap | null
  release(): void
}
interface Entry {
  readonly bitmap: ImageBitmap
  readonly close: () => void
  readonly pixels: number
  child: boolean
  leases: number
  closed: boolean
}
export class TurtleBitmapOwnershipError extends Error {
  constructor() {
    super('A imagem desta tartaruga não está disponível ou passou do limite desta tela.')
    this.name = 'TurtleBitmapOwnershipError'
  }
}

/** Owns an adopted bitmap, including on rejection, unless that bitmap is already owned here. */
export function createTurtleBitmapOwnership(budget: TurtleBitmapBudget) {
  const bounded = (value: number) => Number.isSafeInteger(value) && value > 0
  const {
    images: maxImages,
    imagePixels: maxImagePixels,
    totalImagePixels,
    leases: maxLeases,
  } = budget
  if (![maxImages, maxImagePixels, totalImagePixels, maxLeases].every(bounded))
    throw new TurtleBitmapOwnershipError()
  const children = new Map<number, Entry>()
  const entries = new Set<Entry>()
  const owned = new WeakSet<ImageBitmap>()
  let pixels = 0
  let leases = 0
  let disposed = false

  function drop(entry: Entry) {
    if (entry.closed || entry.child || entry.leases > 0) return
    entry.closed = true
    entries.delete(entry)
    pixels -= entry.pixels
    entry.close()
  }
  function releaseChildren() {
    const previous = [...children.values()]
    children.clear()
    const errors: unknown[] = []
    for (const entry of previous) {
      entry.child = false
      try {
        drop(entry)
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length)
      throw new AggregateError(errors, 'Não foi possível liberar as imagens da tela.')
  }
  return Object.freeze({
    get size() {
      return entries.size
    },
    get pixels() {
      return pixels
    },
    has(id: number) {
      return children.has(id)
    },
    get(id: number) {
      return children.get(id)?.bitmap
    },
    adopt(id: number, bitmap: ImageBitmap) {
      // A duplicate reference must never close a resource already used by another owner.
      if (owned.has(bitmap)) throw new TurtleBitmapOwnershipError()
      const close = bitmap.close.bind(bitmap)
      // Rejected new resources also belong to this owner and are retired exactly once.
      owned.add(bitmap)
      const area = bitmap.width * bitmap.height
      if (
        disposed ||
        !bounded(id) ||
        children.has(id) ||
        !bounded(bitmap.width) ||
        !bounded(bitmap.height) ||
        !bounded(area) ||
        entries.size >= maxImages ||
        area > maxImagePixels ||
        pixels + area > totalImagePixels
      ) {
        const problem = new TurtleBitmapOwnershipError()
        try {
          close()
        } catch (error) {
          throw new AggregateError([problem, error], problem.message)
        }
        throw problem
      }
      const entry: Entry = { bitmap, close, pixels: area, child: true, leases: 0, closed: false }
      children.set(id, entry)
      entries.add(entry)
      pixels += area
    },
    lease(id: number): TurtleBitmapLease {
      const entry = children.get(id)
      if (disposed || !entry || entry.closed || leases >= maxLeases)
        throw new TurtleBitmapOwnershipError()
      entry.leases++
      leases++
      let released = false
      return Object.freeze({
        read() {
          return !released && !entry.closed && !disposed ? entry.bitmap : null
        },
        release() {
          if (released) return
          released = true
          if (entry.closed || disposed) return
          entry.leases--
          leases--
          drop(entry)
        },
      })
    },
    clear: releaseChildren,
    inspect() {
      return { images: entries.size, childImages: children.size, pixels, leases }
    },
    dispose() {
      if (disposed) return
      disposed = true
      children.clear()
      const errors: unknown[] = []
      for (const entry of [...entries]) {
        entry.child = false
        entry.leases = 0
        try {
          drop(entry)
        } catch (error) {
          errors.push(error)
        }
      }
      leases = 0
      if (errors.length)
        throw new AggregateError(errors, 'Não foi possível encerrar as imagens da tela.')
    },
  })
}
