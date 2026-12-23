/**
 * Cem ciclos do pygame-ce no Multiplayer (MP-41), sozinho, com o kernel qualificado, o adaptador
 * fino do pygame-ce, a ponte de canvas comum com o motor `python-pygame` e o renderizador real das
 * telas (o mesmo do Pygame Zero e do pygame-ce) nas quatro telas. Cada volta move naves (deltas
 * da partida), aperta o botão, solta pelo foco perdido, e de dez em dez recomeça a sala e roda o
 * programa de novo nas quatro telas (renderizador, ponte e adaptador novos). Confere a cada volta:
 * réplicas = entidades, atores da camada = entidades, um ouvinte de entrada por tela, nenhuma
 * assinatura fechada por erro, cinco instâncias do kernel, nenhum erro e nenhum temporizador
 * pendurado. O heap do JavaScript (Bun) é a medida de memória; o RSS só é registrado.
 */

import { heapStats } from 'bun:jsc'
import { afterAll, expect, test } from 'bun:test'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { installPgzeroCanvas } from './__fixtures__/pgzero/canvas'
import { openPgzeroRoom, type PgzeroRoom, SLOTS } from './__fixtures__/pgzero/room'
import { compilePygameRules } from './__fixtures__/pygame/rules'

const canvasPort = installPgzeroCanvas()
afterAll(() => canvasPort.restore())

interface Sample {
  cycle: number
  kernelInstances: number
  replicas: number[]
  entities: number[]
  actors: number[]
  listeners: number[]
  documents: number
  memory: number
  rss: number
}

function sample(match: PgzeroRoom, cycle: number): Sample {
  Bun.gc(true)
  const out: Sample = {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    replicas: [],
    entities: [],
    actors: [],
    listeners: [],
    documents: document.body.children.length,
    memory: heapStats().heapSize,
    rss: process.memoryUsage().rss,
  }
  for (const slot of SLOTS) {
    const seat = match.seat(slot)
    out.replicas.push(seat.bridge.counts().replicas)
    out.entities.push(match.state(slot).publicState.entities.length)
    const counts = seat.screen.renderer.presentation!.counts()
    out.actors.push(counts.actors)
    out.listeners.push(counts.listeners)
  }
  return out
}

test('cem ciclos de movimento, botão, foco, reinício e nova carga: réplicas, camada, ouvintes, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compilePygameRules('cooperative', kernel.hash)
  const match = await openPgzeroRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    engine: 'python-pygame',
  })
  const samples: Sample[] = []
  try {
    await match.step(2)
    for (let cycle = 1; cycle <= 100; cycle++) {
      const slot = SLOTS[cycle % SLOTS.length]!
      const screen = match.seat(slot).screen
      screen.press(cycle % 2 ? 'ArrowRight' : 'ArrowLeft', true)
      await match.step(3)
      screen.press(cycle % 2 ? 'ArrowRight' : 'ArrowLeft', false)
      screen.press(' ', true)
      screen.press(' ', false)
      screen.pointer(cycle % 2 ? 80 : -80, 40, true)
      await match.step(2)
      // Perder o foco no meio do toque solta tudo nas quatro telas.
      window.dispatchEvent(new Event('blur'))
      screen.pointer(0, 0, false)
      if (cycle % 10 === 0) {
        // A sala recomeça e as quatro telas rodam o programa de novo.
        await match.reset()
        await match.step(2)
        for (const each of SLOTS) await match.rerun(each)
        await match.step(2)
      }
      await match.step(1)
      const each = sample(match, cycle)
      expect(each.kernelInstances).toBe(5)
      expect(each.replicas).toEqual(each.entities)
      expect(each.actors).toEqual(each.entities)
      expect(each.listeners).toEqual([1, 1, 1, 1])
      expect(each.documents).toBe(4)
      expect(canvasPort.pendingFrames()).toBeLessThan(16)
      for (const seat of SLOTS) {
        expect(match.seat(seat).errors).toEqual([])
        expect(match.seat(seat).closed).toEqual([])
      }
      samples.push(each)
    }
  } finally {
    await match.close()
  }
  expect(document.body.children.length).toBe(0)
  const mean = (from: number, to: number) =>
    samples.slice(from, to).reduce((total, each) => total + each.memory, 0) / (to - from)
  const growth = (mean(90, 100) - mean(10, 20)) / 2 ** 20
  const rssGrowth =
    (samples.slice(90).reduce((total, each) => total + each.rss, 0) / 10 -
      samples.slice(10, 20).reduce((total, each) => total + each.rss, 0) / 10) /
    2 ** 20
  console.log(
    JSON.stringify({
      crescimentoHeapMiB: growth,
      crescimentoRssMiB: rssGrowth,
      instanciasKernel: samples[0]!.kernelInstances,
      replicas: samples.at(-1)!.replicas,
      atores: samples.at(-1)!.actors,
      listeners: samples.at(-1)!.listeners,
    }),
  )
  expect(growth).toBeLessThan(16)
}, 1_800_000)
