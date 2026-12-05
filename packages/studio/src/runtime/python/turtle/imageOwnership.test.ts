import { expect, test } from 'bun:test'
import { createTurtleBitmapOwnership, TurtleBitmapOwnershipError } from './imageOwnership'

function bitmap(width = 4, height = 4) {
  let closes = 0
  const image: ImageBitmap = {
    width,
    height,
    close() {
      closes++
    },
  }
  return { image, closes: () => closes }
}
const budget = { images: 2, imagePixels: 16, totalImagePixels: 32, leases: 2 }

test('solo ownership closes every bitmap once on child clear and remains usable until disposal', () => {
  const store = createTurtleBitmapOwnership(budget)
  const first = bitmap(),
    second = bitmap()
  store.adopt(1, first.image)
  expect(store.get(1)).toBe(first.image)
  store.clear()
  expect(first.closes()).toBe(1)
  expect(store.inspect()).toEqual({ images: 0, childImages: 0, pixels: 0, leases: 0 })
  store.adopt(1, second.image)
  store.dispose()
  store.dispose()
  expect(second.closes()).toBe(1)
})

test('a presentation lease retains the actual image after child close and releases the last owner once', () => {
  const store = createTurtleBitmapOwnership(budget)
  const source = bitmap()
  store.adopt(1, source.image)
  const one = store.lease(1),
    two = store.lease(1)
  store.clear()
  expect(store.get(1)).toBeUndefined()
  expect(one.read()).toBe(source.image)
  expect(source.closes()).toBe(0)
  one.release()
  one.release()
  expect(one.read()).toBeNull()
  expect(two.read()).toBe(source.image)
  expect(store.inspect()).toEqual({ images: 1, childImages: 0, pixels: 16, leases: 1 })
  two.release()
  expect(source.closes()).toBe(1)
  expect(store.inspect()).toEqual({ images: 0, childImages: 0, pixels: 0, leases: 0 })
})

test('retained images count towards the same image and pixel budget as the next child canvas', () => {
  const store = createTurtleBitmapOwnership({ ...budget, images: 3 })
  const old = bitmap(),
    next = bitmap(),
    excess = bitmap()
  store.adopt(1, old.image)
  const lease = store.lease(1)
  store.clear()
  store.adopt(1, next.image)
  expect(store.get(1)).toBe(next.image)
  expect(lease.read()).toBe(old.image)
  expect(() => store.adopt(2, excess.image)).toThrow(TurtleBitmapOwnershipError)
  expect(excess.closes()).toBe(1)
  expect(store.pixels).toBe(32)
  lease.release()
  expect(old.closes()).toBe(1)
  expect(store.pixels).toBe(16)
  store.dispose()
})

test('a bitmap reference cannot be adopted twice, and a rejected new image is closed without touching the first', () => {
  const store = createTurtleBitmapOwnership(budget)
  const first = bitmap(),
    sameId = bitmap(),
    tooLarge = bitmap(5, 5)
  store.adopt(1, first.image)
  expect(() => store.adopt(2, first.image)).toThrow(TurtleBitmapOwnershipError)
  expect(first.closes()).toBe(0)
  expect(() => store.adopt(1, sameId.image)).toThrow(TurtleBitmapOwnershipError)
  expect(sameId.closes()).toBe(1)
  expect(() => store.adopt(2, tooLarge.image)).toThrow(TurtleBitmapOwnershipError)
  expect(tooLarge.closes()).toBe(1)
  expect(store.get(1)).toBe(first.image)
  store.dispose()
  expect(first.closes()).toBe(1)
})

test('the lease count is bounded, stale leases become unreadable, and disposal owns pending releases', () => {
  const store = createTurtleBitmapOwnership(budget)
  const first = bitmap()
  store.adopt(1, first.image)
  const one = store.lease(1),
    two = store.lease(1)
  expect(() => store.lease(1)).toThrow(TurtleBitmapOwnershipError)
  store.dispose()
  expect(one.read()).toBeNull()
  expect(two.read()).toBeNull()
  one.release()
  two.release()
  store.clear()
  expect(first.closes()).toBe(1)
  expect(store.inspect()).toEqual({ images: 0, childImages: 0, pixels: 0, leases: 0 })
  const late = bitmap()
  expect(() => store.adopt(2, late.image)).toThrow(TurtleBitmapOwnershipError)
  expect(late.closes()).toBe(1)
  expect(() => store.lease(1)).toThrow(TurtleBitmapOwnershipError)
})

test('one failing native close cannot prevent releasing the other images', () => {
  const store = createTurtleBitmapOwnership(budget)
  const first = bitmap()
  store.adopt(1, {
    width: 4,
    height: 4,
    close() {
      throw new Error('native close failure')
    },
  })
  store.adopt(2, first.image)
  expect(() => store.clear()).toThrow(AggregateError)
  expect(first.closes()).toBe(1)
  expect(store.size).toBe(0)
  store.dispose()
})

test('a rejected bitmap has already transferred ownership and cannot be closed twice', () => {
  const store = createTurtleBitmapOwnership(budget)
  const source = bitmap(100, 100)
  expect(() => store.adopt(1, source.image)).toThrow(TurtleBitmapOwnershipError)
  expect(() => store.adopt(1, source.image)).toThrow(TurtleBitmapOwnershipError)
  expect(source.closes()).toBe(1)
  expect(store.inspect()).toEqual({ images: 0, childImages: 0, pixels: 0, leases: 0 })
  store.dispose()
})
