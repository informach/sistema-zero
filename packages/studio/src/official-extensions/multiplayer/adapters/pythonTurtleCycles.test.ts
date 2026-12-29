/**
 * Cem ciclos do Turtle no Multiplayer (MP-39), sozinho, com o kernel qualificado, o adaptador
 * fino, a ponte e o renderizador Turtle real nas quatro telas. Cada volta desenha pontos (deltas da
 * partida), limpa o quadro de três em três, e de dez em dez recomeça a sala e roda o programa de
 * novo nas quatro telas (renderizador, ponte e adaptador novos). Confere a cada volta: réplicas =
 * entidades, o desenho de cada tela = o do kernel, um ouvinte de tecla por tela, cinco instâncias
 * do kernel, nenhum erro. O heap do JavaScript (Bun) é a medida de memória; o RSS só é registrado.
 */

import { heapStats } from 'bun:jsc'
import { afterAll, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { installRecordingCanvas } from '../../../runtime/python/turtle/__fixtures__/recordingCanvas'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { drawingMatches } from './__fixtures__/turtle/expect'
import { openTurtleRoom, SLOTS, type TurtleRoom } from './__fixtures__/turtle/room'
import { compileTurtleRules } from './__fixtures__/turtle/rules'

const canvasPort = installRecordingCanvas()
afterAll(() => canvasPort.restore())

interface Sample {
  cycle: number
  kernelInstances: number
  replicas: number[]
  entities: number[]
  points: number[]
  listeners: number[]
  documents: number
  memory: number
  rss: number
}

function sample(match: TurtleRoom, cycle: number): Sample {
  Bun.gc(true)
  const out: Sample = {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    replicas: [],
    entities: [],
    points: [],
    listeners: [],
    documents: document.body.children.length,
    memory: heapStats().heapSize,
    rss: process.memoryUsage().rss,
  }
  for (const slot of SLOTS) {
    const seat = match.seat(slot)
    out.replicas.push(seat.bridge.counts().replicas)
    out.entities.push(match.state(slot).publicState.entities.length)
    out.points.push(seat.screen.renderer.presentation.counts().points)
    out.listeners.push(seat.screen.renderer.presentation.counts().listeners)
  }
  return out
}

async function mark(match: TurtleRoom, slot: PlayerSlot) {
  const before = match.entities(1, 'ponto').length
  match.seat(slot).screen.key(' ', 'keydown')
  match.seat(slot).screen.key(' ', 'keyup')
  for (let tick = 0; tick < 12 && match.entities(1, 'ponto').length === before; tick++)
    await match.step()
}

test('cem ciclos de desenho, limpeza, reinício e nova carga: réplicas, desenho, ouvintes, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileTurtleRules('cooperative', kernel.hash)
  const match = await openTurtleRoom({ rules, kernel, frames: () => canvasPort.frames() })
  const samples: Sample[] = []
  try {
    await match.step(2)
    for (let cycle = 1; cycle <= 100; cycle++) {
      const slot = SLOTS[cycle % SLOTS.length]!
      await mark(match, slot)
      match.seat(slot).screen.key(cycle % 2 ? 'ArrowRight' : 'ArrowLeft', 'keydown')
      await match.step(3)
      match.seat(slot).screen.key(cycle % 2 ? 'ArrowRight' : 'ArrowLeft', 'keyup')
      await mark(match, slot)
      if (cycle % 3 === 0) {
        match.seat(slot).screen.key('l', 'keydown')
        match.seat(slot).screen.key('l', 'keyup')
        for (let tick = 0; tick < 12 && match.entities(1, 'ponto').length; tick++)
          await match.step()
      }
      if (cycle % 10 === 0) {
        // A sala recomeça e as quatro telas rodam o programa de novo.
        await match.reset()
        await match.step(2)
        expect(match.entities(1, 'ponto')).toHaveLength(0)
        for (const each of SLOTS) await match.rerun(each)
        await match.step(2)
      }
      await match.step(1)
      expect(drawingMatches(match)).toBe(true)
      const each = sample(match, cycle)
      expect(each.kernelInstances).toBe(5)
      expect(each.replicas).toEqual(each.entities)
      const kernelPoints = match.entities(1, 'ponto').length
      expect(each.points).toEqual([kernelPoints, kernelPoints, kernelPoints, kernelPoints])
      expect(each.listeners).toEqual([1, 1, 1, 1])
      expect(each.documents).toBe(4)
      for (const seat of SLOTS) expect(match.seat(seat).errors).toEqual([])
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
      listeners: samples.at(-1)!.listeners,
      pontosMaximo: Math.max(...samples.flatMap((each) => each.points)),
    }),
  )
  expect(growth).toBeLessThan(16)
}, 1_800_000)
