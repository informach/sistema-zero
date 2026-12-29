import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { canonicalRulesBytes } from '@sistemazero/core/multiplayer'
import { world3dMapHashOf } from '../../world-3d/multiplayerMap'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { classicDocument, descriptor } from '../__tests__/harness'
import { flatWorld3dMap } from '../__tests__/world3dMap'
import { game3dAdvancedProjectScript } from '../adapters/__fixtures__/game3dAdvanced/rules'
import { world3dProjectScript } from '../adapters/__fixtures__/world3d/rules'
import {
  type CompilerServices,
  compilationMatchesProject,
  compileMultiplayerProject,
  isMoldaSceneRefusal,
  isWorldBudgetRefusal,
  MultiplayerWorldCaptureFailure,
} from './index'

const engine = descriptor('world-3d')
const kernelHash = 'c'.repeat(64)
const pythonParser = { parse: () => Promise.reject(new Error('JavaScript only')) }
function input() {
  return {
    project: classicDocument(
      world3dProjectScript('cooperative', flatWorld3dMap()),
      'world-3d',
      'bridge',
    ),
    descriptor: engine,
    kernelHash,
    minimumPlayers: 2 as const,
  }
}
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

test('fotos inválidas e sem a grade medida não recebem um artefato publicável', async () => {
  const { field: _field, ...unmeasured } = flatWorld3dMap()
  for (const photo of [
    { ...flatWorld3dMap(), terrain: { ...flatWorld3dMap().terrain, rows: 2.5 } },
    { ...flatWorld3dMap(), terrain: { ...flatWorld3dMap().terrain, sizeX: 600 } },
    unmeasured,
  ]) {
    const result = await compileMultiplayerProject(input(), {
      pythonParser,
      captureWorld3dCollisionMap: async () => photo,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('Invalid map accepted')
    expect(result.diagnostics[0]?.path).toStartWith('$.world')
  }
})

test('a identidade do terreno exige um único hash completo no formato publicado', () => {
  for (const ids of [
    ['terreno-'],
    ['terreno-abc'],
    [`terreno-${'a'.repeat(40)}`, `terreno-${'b'.repeat(40)}`],
  ])
    expect(world3dMapHashOf({ entities: ids.map((id) => ({ id })) })).toBeNull()
  expect(world3dMapHashOf({ entities: [{ id: `terreno-${'a'.repeat(40)}` }] })).toBe('a'.repeat(40))
})

test('Mundo 3D sem captura confiável não recebe recibo de publicação', async () => {
  const result = await compileMultiplayerProject(input(), { pythonParser })
  expect(result.ok).toBe(false)
  if (result.ok) throw new Error('Accepted a world without its map')
  expect(result.diagnostics[0]?.path).toBe('$.world')
})

test('o mapa entra antes do hash e do recibo, sem confiar numa foto enviada no projeto', async () => {
  const original = input()
  const name = original.project.name
  const services: CompilerServices = {
    pythonParser,
    async captureWorld3dCollisionMap(project, signal) {
      if (project.kind !== 'classic') throw new Error('Expected a classic document')
      expect(project.files).toEqual(original.project.files)
      expect(signal.aborted).toBe(false)
      project.name = 'Mutated port copy'
      return flatWorld3dMap()
    },
  }
  const result = await compileMultiplayerProject(original, services)
  if (!result.ok) throw new Error(JSON.stringify(result))
  expect(original.project.name).toBe(name)
  expect(result.world3dMap?.terrainHash).toMatch(/^[0-9a-f]{64}$/)
  expect(result.rules.entities.some((entity) => entity.id.startsWith('terreno-'))).toBe(true)
  expect(result.manifest.rulesHash).toBe(hash(canonicalRulesBytes(result.rules)))
  expect(await compilationMatchesProject(result, original.project, engine, kernelHash, 2)).toBe(
    true,
  )
  const forged = { ...result, world3dMap: undefined }
  expect(await compilationMatchesProject(forged, original.project, engine, kernelHash, 2)).toBe(
    false,
  )
  Object.assign(result, { world3dMap: undefined })
  expect(await compilationMatchesProject(result, original.project, engine, kernelHash, 2)).toBe(
    false,
  )
})

test('o limite do mapa recusa a publicação com lugar e sugestão', async () => {
  const photo: World3dCollisionMapExport = {
    ...flatWorld3dMap(),
    colliders: Array.from({ length: 600 }, (_, i) => ({ x: i / 100, z: 4, r: 0.3, ground: 0 })),
  }
  const result = await compileMultiplayerProject(input(), {
    pythonParser,
    captureWorld3dCollisionMap: async () => photo,
  })
  expect(result.ok).toBe(false)
  if (result.ok) throw new Error('Accepted an oversized world')
  expect(result.diagnostics[0]?.code).toBe('RULES_BUDGET_EXCEEDED')
  expect(result.diagnostics[0]?.path.startsWith('$.world')).toBe(true)
  expect(result.diagnostics[0]?.message).toContain('Tire')
  // MP-38: a sugestão vem junto do lugar (o quadro mais cheio), e a recusa é do mundo, não das regras.
  expect(result.diagnostics[0]?.message).toMatch(/Tire .* perto de x -?\d+, z -?\d+/)
  expect(isWorldBudgetRefusal(result.diagnostics)).toBe(true)
  expect(isWorldBudgetRefusal([{ code: 'RULES_BUDGET_EXCEEDED', path: '$.entities[0]' }])).toBe(
    false,
  )
  expect(isWorldBudgetRefusal([{ code: 'RULES_INVALID', path: '$.world' }])).toBe(false)
})

test('cancelamento encerra a espera de um fotógrafo que não coopera', async () => {
  const controller = new AbortController()
  let notify = () => {}
  const started = new Promise<void>((resolve) => {
    notify = resolve
  })
  const compilation = compileMultiplayerProject(input(), {
    pythonParser,
    signal: controller.signal,
    captureWorld3dCollisionMap: () => {
      notify()
      return new Promise<World3dCollisionMapExport>(() => {})
    },
  })
  await started
  controller.abort(new Error('Capture cancelled'))
  await expect(compilation).rejects.toThrow('Capture cancelled')
})

test('a falha da porta da foto sobe a quem compila: nunca vira regra nem diagnóstico do projeto', async () => {
  const reason = new Error('o ambiente da foto está fora do ar')
  const compilation = compileMultiplayerProject(input(), {
    pythonParser,
    captureWorld3dCollisionMap: async () => {
      throw reason
    },
  })
  const failure = await compilation.then(
    () => null,
    (error: unknown) => error,
  )
  expect(failure).toBeInstanceOf(MultiplayerWorldCaptureFailure)
  expect((failure as MultiplayerWorldCaptureFailure).reason).toBe(reason)
})

test('lote D: o cenário do Molda é recusado na compilação com o bloco, o lugar e o que trocar', async () => {
  // No Jogo 3D Avançado o cenário entra na partida desde a MP-37 (`moldaScene.test.ts`); aqui fica o
  // Mundo 3D, que continua recusado pelo motor.
  const sources = [
    [
      'world-3d',
      `${world3dProjectScript('cooperative', flatWorld3dMap())}\nSZWorld3D.loadScene("ilha-do-farol");`,
      'terreno do próprio Mundo 3D',
    ],
  ] as const
  for (const [engineId, source, swap] of sources) {
    let asked = false
    const result = await compileMultiplayerProject(
      {
        project: classicDocument(source, engineId, 'bridge'),
        descriptor: descriptor(engineId),
        kernelHash,
        minimumPlayers: 2,
      },
      {
        pythonParser,
        async captureWorld3dCollisionMap() {
          asked = true
          return flatWorld3dMap()
        },
      },
    )
    if (result.ok) throw new Error(`${engineId}: o cenário do Molda foi aceito`)
    expect(isMoldaSceneRefusal(result.diagnostics)).toBe(true)
    const [diagnostic] = result.diagnostics
    expect(diagnostic?.message).toContain('loadScene')
    expect(diagnostic?.message).toContain(swap)
    const location = (diagnostic as { location?: { start: number } }).location
    // O trecho é a chamada da última linha (o bloco de cenário).
    expect(location?.start).toBe(source.lastIndexOf('\n') + 1)
    // A recusa vem antes da foto do mundo: nenhum ambiente aprovado é chamado à toa.
    expect(asked).toBe(false)
  }
})

test('MP-37: no Jogo 3D Avançado o cenário não é mais recusado pelo motor; sem o leitor da cena, a falha é fechada', async () => {
  const source = `${game3dAdvancedProjectScript('cooperative')}\nSZGameKit3D.loadScene("campo");`
  const result = await compileMultiplayerProject(
    {
      project: classicDocument(source, 'game-3d-advanced', 'bridge'),
      descriptor: descriptor('game-3d-advanced'),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (result.ok) throw new Error('sem o leitor da cena, o cenário não pode entrar')
  expect(isMoldaSceneRefusal(result.diagnostics)).toBe(true)
  const [diagnostic] = result.diagnostics
  expect(diagnostic?.message).toContain('ambiente aprovado')
  expect(diagnostic?.message).not.toContain('Para jogar junto, troque o cenário')
  const location = (diagnostic as { location?: { start: number } }).location
  expect(location?.start).toBe(source.lastIndexOf('\n') + 1)
})
