/**
 * Cem ciclos de deltas, respawn, reinício e nova carga do Mundo 3D no Multiplayer (MP-38), com o
 * kernel qualificado, o adaptador fino e o runtime real nas quatro janelas.
 *
 * Cada volta: recomeço da sala (a cada dez, encerra e abre outra: NOVA CARGA, quatro mundos novos),
 * o reinício leve da criança numa das telas, duas bandeiras fincadas, três acenos no avatar 2 (a
 * vida acaba e o tick o devolve ao começo) e o tick de volta. A medida é da cena de cada tela
 * (réplicas, geometrias e materiais pendurados), dos listeners, das instâncias do kernel e do
 * heap do JavaScript depois da coleta. O RSS do processo vai só para o registro: com quarenta
 * mundos novos ele oscila ±150 MiB entre duas medidas sem nada vivo a mais (medido na MP-38).
 */

import { heapStats } from 'bun:jsc'
import { expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { isWorld3dMapDefinition } from '../../world-3d/multiplayerMap'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createKitWindow, photographWorld, settle } from './__fixtures__/world3d/kitWindow'
import { openWorld3dAdapterRoom, SLOTS, type World3dRoom } from './__fixtures__/world3d/room'
import { compileWorld3dRules } from './__fixtures__/world3d/rules'

interface Sample {
  cycle: number
  kernelInstances: number
  respawned: boolean
  replicas: number[]
  entities: number[]
  geometries: number[]
  materials: number[]
  listeners: number[]
  memory: number
  rss: number
}

function resources(scene: THREE.Scene) {
  const geometries = new Set<unknown>()
  const materials = new Set<unknown>()
  scene.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry) geometries.add(mesh.geometry)
    if (mesh.material) for (const item of [mesh.material].flat()) materials.add(item)
  })
  return { geometries: geometries.size, materials: materials.size }
}

function sample(match: World3dRoom, cycle: number, respawned: boolean): Sample {
  Bun.gc(true)
  const out: Sample = {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    respawned,
    replicas: [],
    entities: [],
    geometries: [],
    materials: [],
    listeners: [],
    memory: heapStats().heapSize,
    rss: process.memoryUsage().rss,
  }
  for (const slot of SLOTS) {
    const window = match.seat(slot).window
    const scene = window.api.currentScene()!.scene
    out.replicas.push(scene.getObjectByName('sz-apresentacao')?.children.length ?? 0)
    out.entities.push(
      match
        .state(slot)
        .publicState.entities.filter((entity) => !isWorld3dMapDefinition(entity.definitionId))
        .length,
    )
    const counted = resources(scene)
    out.geometries.push(counted.geometries)
    out.materials.push(counted.materials)
    out.listeners.push(window.listenerCount())
  }
  return out
}

/** Três acenos do avatar 1 no avatar 2 (alinhado em z): a vida acaba e ele volta ao começo. */
async function waves(match: World3dRoom): Promise<boolean> {
  for (let tick = 0; tick < 20; tick++) {
    const z2 = match.entity(1, 2)!.position[2]
    if (Math.abs(z2) < 0.15) break
    match.move(2, [0, -Math.sign(z2), 0])
    await match.step()
  }
  match.move(2, [0, 0, 0])
  await match.step(2)
  let teleported = false
  for (let wave = 0; wave < 3; wave++) {
    match.seat(1).window.key('Enter', 'keydown')
    await match.step(16)
    teleported ||= match.effects(1).some((effect) => effect.kind === 'teleport')
  }
  return teleported
}

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem ciclos de deltas, respawn, reinício e nova carga: réplicas, recursos, listeners, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules, map } = await compileWorld3dRules(
    'competitive-action',
    kernel.hash,
    await photographWorld(),
  )
  const open = async () => {
    const match = await openWorld3dAdapterRoom({
      rules,
      map,
      kernel,
      windows: () => createKitWindow(),
    })
    for (const slot of SLOTS) await match.seat(slot).window.loaded()
    await settle()
    return match
  }
  let match = await open()
  const samples: Sample[] = []
  try {
    for (let cycle = 1; cycle <= 100; cycle++) {
      if (cycle % 10 === 0) {
        await match.close()
        match = await open()
      } else await match.reset()
      // O reinício leve da criança numa das telas: o mundo fica e a partida compartilhada também.
      match.seat(((cycle % 4) + 1) as PlayerSlot).window.api.restart()
      await settle()
      await match.step(3)
      match.action(3, 'bandeira')
      match.action(4, 'bandeira')
      const respawned = await waves(match)
      await settle()
      await match.step(2)
      samples.push(sample(match, cycle, respawned))
    }
  } finally {
    await match.close()
  }
  const first = samples[0]!
  for (const each of samples) {
    expect(each.kernelInstances).toBe(5)
    expect(each.respawned).toBe(true)
    expect(each.replicas).toEqual(each.entities)
    expect(each.entities).toEqual(first.entities)
    expect(each.geometries).toEqual(first.geometries)
    expect(each.materials).toEqual(first.materials)
    expect(each.listeners).toEqual(first.listeners)
  }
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
      replicas: first.replicas,
      geometrias: first.geometries,
      materiais: first.materials,
      listeners: first.listeners,
    }),
  )
  expect(growth).toBeLessThan(16)
}, 1_800_000)
