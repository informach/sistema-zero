import { expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createGame3dWindow, settle } from './__fixtures__/game3d/game3dWindow'
import {
  GAME_3D_MODEL_NAMES,
  type Game3dRoom,
  openGame3dRoom,
  SLOTS,
} from './__fixtures__/game3d/room'
import { compileGame3dRules } from './__fixtures__/game3d/rules'

/** As entidades do começo da partida, nomeadas pelo teste. */
const INITIAL = [1, 2, 3, 4, 50, 20, 21, 22, 60, 100, 101, 102, 70, 71] as const

interface Sample {
  cycle: number
  kernelInstances: number
  /** Objetos registrados na cena de cada janela (jogo individual + peças das réplicas). */
  objects: number[]
  /** Modelos do motor (as raízes das réplicas) em cada janela. */
  models: number[]
  /** Geometrias distintas penduradas na cena de cada janela. */
  geometries: number[]
  listeners: number[]
  memory: number
}

function geometriesOf(scene: THREE.Scene): number {
  const seen = new Set<unknown>()
  scene.traverse((node) => {
    const geometry = (node as THREE.Mesh).geometry
    if (geometry) seen.add(geometry)
  })
  return seen.size
}

function sample(match: Game3dRoom, cycle: number): Sample {
  Bun.gc(true)
  const objects: number[] = []
  const models: number[] = []
  const geometries: number[] = []
  const listeners: number[] = []
  for (const slot of SLOTS) {
    const window = match.seat(slot).window
    const scene = window.scene()!
    objects.push(scene._objects.length)
    models.push(scene.scene.getObjectByName('sz-apresentacao')?.children.length ?? 0)
    geometries.push(geometriesOf(scene.scene))
    listeners.push(window.listenerCount())
  }
  return {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    objects,
    models,
    geometries,
    listeners,
    memory: process.memoryUsage().rss,
  }
}

/** As réplicas desta volta, criadas e aplicadas em passos explícitos (sem reconciliação). */
function showAndApply(match: Game3dRoom) {
  for (const slot of SLOTS) {
    const bridge = match.seat(slot).bridge
    const handles = INITIAL.map((id) => bridge.createReplica(match.view(slot, id)!))
    INITIAL.forEach((id, index) => {
      bridge.applyReplica(handles[index]!, match.view(slot, id)!)
    })
  }
}

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem recomeços e dez encerramentos: objetos, geometrias, listeners, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileGame3dRules('competitive-action', kernel.hash)
  const open = () =>
    openGame3dRoom({
      rules,
      kernel,
      windows: () => createGame3dWindow({ glb: GAME_3D_MODEL_NAMES }),
    })
  let match = await open()
  const samples: Sample[] = []
  try {
    await match.step(2)
    showAndApply(match)
    for (let cycle = 1; cycle <= 100; cycle++) {
      if (cycle % 10 === 0) {
        await match.close()
        match = await open()
      } else await match.reset()
      // Um restart pela prévia a cada ciclo: a cena nova não pode herdar réplica nem recurso.
      match.seat(((cycle % 4) + 1) as PlayerSlot).window.api.restart()
      await settle()
      await match.step(2)
      showAndApply(match)
      await settle()
      await match.step()
      // Leitura feita sobre a partida desta volta (nunca sobre a variável do laço).
      const current = match
      samples.push(sample(current, cycle))
    }
  } finally {
    await match.close()
  }
  const first = samples[0]!
  for (const each of samples) {
    expect(each.kernelInstances).toBe(5)
    expect(each.models).toEqual(SLOTS.map(() => INITIAL.length))
    expect(each.objects).toEqual(first.objects)
    expect(each.geometries).toEqual(first.geometries)
    expect(each.listeners).toEqual(first.listeners)
  }
  const mean = (from: number, to: number) =>
    samples.slice(from, to).reduce((total, each) => total + each.memory, 0) / (to - from)
  const growth = (mean(90, 100) - mean(10, 20)) / 2 ** 20
  console.log(
    JSON.stringify({
      crescimentoMiB: growth,
      objetos: first.objects,
      geometrias: first.geometries,
    }),
  )
  expect(growth).toBeLessThan(64)
}, 900_000)
