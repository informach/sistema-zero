import { expect, test } from 'bun:test'
import { watchCreationGallery } from '@sistemazero/ui/kids/galeria/caixa'

function setup(pull: () => Promise<void> = async () => {}) {
  let clock = 0
  let id = 0
  const calls: number[] = []
  const schedule = new Map<number, { delay: number; callback: () => void }>()
  const host = Object.assign(new EventTarget(), {
    navigator: { onLine: true },
    setTimeout(callback: () => void, delay: number) {
      schedule.set(++id, { delay, callback })
      return id
    },
    clearTimeout(key: number) {
      schedule.delete(key)
    },
  })
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const stop = watchCreationGallery(
    () => {
      calls.push(clock)
      return pull()
    },
    host as unknown as Window,
    page as Document,
    () => clock,
  )
  return {
    calls,
    stop,
    schedule,
    tick(ms: number) {
      clock += ms
    },
    fire(name: string) {
      if (name === 'offline' || name === 'online') host.navigator.onLine = name === 'online'
      host.dispatchEvent(new Event(name))
    },
    visible(visible: boolean) {
      page.visibilityState = visible ? 'visible' : 'hidden'
      page.dispatchEvent(new Event('visibilitychange'))
    },
    async runTimer() {
      expect(schedule.size).toBe(1)
      for (const [key, event] of schedule) {
        schedule.delete(key)
        clock += event.delay
        event.callback()
        await Promise.resolve()
        break
      }
    },
  }
}

test('continua buscando envios tardios após várias leituras enquanto a galeria está visível', async () => {
  const s = setup()
  expect(s.calls).toEqual([])
  await s.runTimer()
  await s.runTimer()
  for (let i = 0; i < 6; i++) await s.runTimer()
  expect(s.calls).toEqual([12000, 24000, 36000, 48000, 60000, 72000, 84000, 96000])
  expect(s.schedule.size).toBe(1)
  s.stop()
  expect(s.schedule.size).toBe(0)
})

test('ao retornar à galeria, visibilidade e foco juntos geram uma única leitura', async () => {
  const s = setup()
  s.visible(false)
  s.fire('focus')
  expect(s.schedule.size).toBe(0)
  expect(s.calls).toHaveLength(0)
  s.visible(true)
  await Promise.resolve()
  s.fire('focus')
  expect(s.calls).toHaveLength(1)
  s.tick(5000)
  s.fire('focus')
  expect(s.calls).toHaveLength(2)
  s.stop()
})

test('sem rede não consulta, reconecta e recupera uma leitura que falhou', async () => {
  const s = setup(async () => {
    throw Error('offline')
  })
  s.fire('offline')
  s.fire('focus')
  expect(s.schedule.size).toBe(0)
  expect(s.calls).toHaveLength(0)
  s.fire('online')
  await Promise.resolve()
  await s.runTimer()
  expect(s.calls).toEqual([0, 24000])
  await s.runTimer()
  await s.runTimer()
  expect(s.calls).toEqual([0, 24000, 72000, 132000])
  s.stop()
})

test('não sobrepõe leituras nem rearma a galeria ao abrir o editor ou trocar de perfil', async () => {
  let done!: () => void
  const s = setup(
    () =>
      new Promise<void>((resolve) => {
        done = resolve
      }),
  )
  s.fire('focus')
  s.tick(10000)
  s.fire('online')
  expect(s.calls).toHaveLength(1)
  s.stop()
  done()
  await Promise.resolve()
  s.fire('focus')
  s.visible(true)
  expect(s.schedule.size).toBe(0)
  expect(s.calls).toHaveLength(1)
})
