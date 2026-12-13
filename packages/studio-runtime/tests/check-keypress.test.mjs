import { expect, test } from 'bun:test'
import { pressKey } from '../runtime/check-keypress.mjs'

const deferred = () => {
  let resolve
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}
const turn = () => new Promise((done) => setImmediate(done))

test('a slow frame must observe the held key even when the authored 80 ms already elapsed', async () => {
  const duration = deferred(),
    frame = deferred()
  let held = false,
    paintedWhileHeld = false,
    released = 0
  const page = {
    keyboard: {
      down: async () => {
        held = true
      },
      up: async () => {
        held = false
        released++
      },
    },
    waitForTimeout: (ms) => {
      expect(ms).toBe(80)
      return duration.promise
    },
  }
  const pending = pressKey(page, 'ArrowLeft', 80, async () => {
    await frame.promise
    paintedWhileHeld = held
  })
  try {
    duration.resolve()
    await turn()
    expect(held).toBe(true)
    expect(released).toBe(0)
  } finally {
    frame.resolve()
    duration.resolve()
    await pending
  }
  expect(paintedWhileHeld).toBe(true)
  expect(held).toBe(false)
  expect(released).toBe(1)
})

test('a fast frame does not shorten the authored hold duration', async () => {
  const duration = deferred()
  let held = false
  const page = {
    keyboard: {
      down: async () => {
        held = true
      },
      up: async () => {
        held = false
      },
    },
    waitForTimeout: () => duration.promise,
  }
  const pending = pressKey(page, 'ArrowRight', 200, async () => {})
  try {
    await turn()
    expect(held).toBe(true)
  } finally {
    duration.resolve()
    await pending
  }
  expect(held).toBe(false)
})

test('a failed paint releases the key and remains an unavailable observation', async () => {
  const failure = new Error('synthetic frame unavailable')
  const keys = []
  const page = {
    keyboard: {
      down: async (key) => {
        keys.push(['down', key])
      },
      up: async (key) => {
        keys.push(['up', key])
      },
    },
    waitForTimeout: async () => {},
  }
  await expect(
    pressKey(page, 'ArrowUp', 80, async () => {
      throw failure
    }),
  ).rejects.toBe(failure)
  expect(keys).toEqual([
    ['down', 'ArrowUp'],
    ['up', 'ArrowUp'],
  ])
})

test('a rejected key-down still attempts release and preserves the protocol failure', async () => {
  const failure = new Error('synthetic key delivery unavailable')
  let releases = 0
  const page = {
    keyboard: {
      down: async () => {
        throw failure
      },
      up: async () => {
        releases++
      },
    },
    waitForTimeout: async () => {},
  }
  await expect(pressKey(page, 'ArrowDown', 80, async () => {})).rejects.toBe(failure)
  expect(releases).toBe(1)
})
