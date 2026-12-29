/**
 * Cem ciclos de pool, respawn e recomeço do Jogo 3D Avançado no Multiplayer (MP-37), com o kernel
 * qualificado, o adaptador fino e o runtime real nas quatro janelas.
 *
 * Cada volta: recomeço da sala (a cada dez, encerra e abre outra), partida nova do jogo numa das
 * telas (a receita da criança roda de novo e os moldes são refeitos), três balas no herói 2 (o
 * nascer e sumir das balas e a recriação do herói com outra geração) e o tick de volta. A medida é
 * da cena de cada tela (réplicas, geometrias e materiais pendurados), dos listeners, das instâncias
 * do kernel e da memória do processo depois da coleta.
 */
import { expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createKitWindow, settle } from './__fixtures__/game3dAdvanced/kitWindow'
import {
  type Game3dAdvancedRoom,
  openGame3dAdvancedAdapterRoom,
  SLOTS,
} from './__fixtures__/game3dAdvanced/room'
import { compileGame3dAdvancedRules } from './__fixtures__/game3dAdvanced/rules'

interface Sample {
  cycle: number
  kernelInstances: number
  generation: number
  /** Réplicas na camada de apresentação de cada tela. */
  replicas: number[]
  /** Entidades no estado confirmado de cada vaga. */
  entities: number[]
  geometries: number[]
  materials: number[]
  listeners: number[]
  memory: number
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

function sample(match: Game3dAdvancedRoom, cycle: number, generation: number): Sample {
  Bun.gc(true)
  const out: Sample = {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    generation,
    replicas: [],
    entities: [],
    geometries: [],
    materials: [],
    listeners: [],
    memory: process.memoryUsage().rss,
  }
  for (const slot of SLOTS) {
    const window = match.seat(slot).window
    const scene = window.api.currentScene()!.scene
    out.replicas.push(scene.getObjectByName('sz-apresentacao')?.children.length ?? 0)
    out.entities.push(match.state(slot).publicState.entities.length)
    const counted = resources(scene)
    out.geometries.push(counted.geometries)
    out.materials.push(counted.materials)
    out.listeners.push(window.listenerCount())
  }
  return out
}

/** Três balas do herói 1 no herói 2: cada uma nasce, anda e some; a terceira recria o herói. */
async function volley(match: Game3dAdvancedRoom): Promise<number> {
  for (let shot = 0; shot < 3; shot++) {
    match.seat(1).window.key('Enter', 'keydown')
    await match.step(2)
    for (let i = 0; i < 20; i++) {
      await match.step()
      if (!match.state(1).publicState.entities.some((entity) => entity.definitionId === 'bullet'))
        break
    }
  }
  await match.step(2)
  const hero = match
    .state(1)
    .publicState.entities.find((entity) => entity.definitionId === 'hero' && entity.ownerSlot === 2)
  return hero?.generation ?? 0
}

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem ciclos de pool, respawn e recomeço: réplicas, recursos, listeners, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileGame3dAdvancedRules('cooperative', kernel.hash)
  const open = async () => {
    const match = await openGame3dAdvancedAdapterRoom({
      rules,
      kernel,
      windows: () => createKitWindow(),
    })
    // As quatro telas com a partida da criança rodando (a estrela dela entra na cena): a medida
    // compara sempre o mesmo jogo local.
    for (const slot of SLOTS) {
      await match.seat(slot).window.loaded()
      match.seat(slot).window.api.setState('jogando')
    }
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
      // Partida nova do jogo numa das telas: a receita roda de novo; nada da cena anterior fica.
      match.seat(((cycle % 4) + 1) as PlayerSlot).window.api.restart()
      await settle()
      await match.step(3)
      const generation = await volley(match)
      await settle()
      await match.step(2)
      samples.push(sample(match, cycle, generation))
    }
  } finally {
    await match.close()
  }
  const first = samples[0]!
  for (const each of samples) {
    expect(each.kernelInstances).toBe(5)
    // O herói 2 foi recriado em toda volta (outra geração) e cada tela tem uma réplica por entidade.
    expect(each.generation).toBeGreaterThan(1)
    expect(each.replicas).toEqual(each.entities)
    expect(each.entities).toEqual(first.entities)
    expect(each.geometries).toEqual(first.geometries)
    expect(each.materials).toEqual(first.materials)
    expect(each.listeners).toEqual(first.listeners)
  }
  const mean = (from: number, to: number) =>
    samples.slice(from, to).reduce((total, each) => total + each.memory, 0) / (to - from)
  const growth = (mean(90, 100) - mean(10, 20)) / 2 ** 20
  console.log(
    JSON.stringify({
      crescimentoMiB: growth,
      replicas: first.replicas,
      geometrias: first.geometries,
      materiais: first.materials,
    }),
  )
  expect(growth).toBeLessThan(64)
}, 900_000)
