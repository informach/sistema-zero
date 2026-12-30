import { expect, test } from 'bun:test'
import { cloudStatusView } from '../src/lib/cloud-status'
import { PintaCausalRequestError } from '../src/lib/pinta-causal-cloud'
import { watchPintaGallery } from '../src/lib/pinta-gallery-watch'

test('o conflito tem orientação própria, distinta de uma falha de gravação ou da falta de internet', () => {
  const state = { status: 'error' as const, pending: 1, lastSavedAt: null, lastError: null }
  const view = cloudStatusView({ ...state, pintaConflict: true })
  expect(view).toMatchObject({ label: 'Duas versões', tone: 'warn', icon: 'alert', announce: true })
  expect(view?.text).toContain('galeria')
  expect(cloudStatusView(state)?.tone).toBe('danger')
  expect(cloudStatusView({ ...state, status: 'offline' })?.icon).toBe('offline')
  expect(cloudStatusView({ ...state, status: 'saved' })?.tone).toBe('ok')
})

test('a galeria verifica mudanças em repouso, sem sobrepor leituras nem aplicar uma resposta antiga', async () => {
  const page = Object.assign(new EventTarget(), { hidden: false })
  const previous = ['window', 'document', 'setTimeout', 'clearTimeout'].map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  )
  const timers = new Set<() => Promise<void>>()
  const tick = async () => {
    const f = [...timers][0]
    if (!f) throw Error('sem timer')
    timers.delete(f)
    await f()
  }
  const session = new AbortController()
  try {
    for (const key of ['window', 'document'])
      Object.defineProperty(globalThis, key, { value: page, configurable: true })
    Object.defineProperty(globalThis, 'setTimeout', {
      value: (fn: () => Promise<void>) => {
        timers.add(fn)
        return fn
      },
      configurable: true,
    })
    Object.defineProperty(globalThis, 'clearTimeout', {
      value: (fn: () => Promise<void>) => timers.delete(fn),
      configurable: true,
    })
    let epoch = '1',
      reads = 0,
      refreshes = 0,
      ready = true
    let verify = async () => {}
    const stop = watchPintaGallery({
      session: session.signal,
      epoch: () => epoch,
      ready: () => ready,
      verify: () => {
        reads++
        return verify()
      },
      refresh: () => {
        refreshes++
      },
    })
    await tick()
    expect([reads, refreshes]).toEqual([1, 0])
    page.hidden = true
    page.dispatchEvent(new Event('visibilitychange'))
    expect(timers.size).toBe(0)
    page.hidden = false
    page.dispatchEvent(new Event('visibilitychange'))
    page.dispatchEvent(new Event('focus'))
    expect(timers.size).toBe(1)
    ready = false
    await tick()
    expect(reads).toBe(1)
    ready = true
    const changed = new PintaCausalRequestError(409, 'epoch-changed')
    verify = async () => {
      throw changed
    }
    await tick()
    expect(refreshes).toBe(1)
    verify = async () => {
      epoch = '2'
      throw changed
    }
    await tick()
    expect(refreshes).toBe(1)
    verify = async () => {
      throw Error('rede')
    }
    await tick()
    expect(refreshes).toBe(1)
    verify = async () => {
      page.dispatchEvent(new Event('focus'))
      expect(timers.size).toBe(0)
      session.abort()
      throw changed
    }
    await tick()
    expect([timers.size, refreshes]).toEqual([0, 1])
    stop()
  } finally {
    session.abort()
    for (const [key, d] of previous)
      if (d) Object.defineProperty(globalThis, key, d)
      else Reflect.deleteProperty(globalThis, key)
  }
})
