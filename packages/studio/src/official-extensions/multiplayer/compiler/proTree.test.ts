import { expect, test } from 'bun:test'
import { canonicalRulesBytes, type EngineDescriptor } from '@sistemazero/core/multiplayer'
import { compileFamilyRules, familyProject } from '../../../../tests/multiplayer/fixtures'
import {
  PRO_MULTIPLAYER_ENGINE_IDS,
  type ProMultiplayerEngineId,
  proMultiplayerCopyPaths,
  resolveProMultiplayerDescriptor,
} from '../../../modes/pro/multiplayerDescriptor'
import { convertClassicToProTree } from '../../../state/convertToPro'
import { flatWorld3dMap } from '../__tests__/world3dMap'
import { compileMultiplayerProject } from './index'

/**
 * MP-44: o compilador do servidor lê as regras de um projeto Pro convertido de verdade. As duas
 * cópias da plataforma (motor e Multiplayer), conferidas pelos bytes, ficam fora da leitura; o
 * motor da sala é o descritor dessas cópias, nunca um descritor que quem chama inventou.
 */

const KERNEL = 'c'.repeat(64)
const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}
const services = (engine: ProMultiplayerEngineId) => ({
  pythonParser: JS_ONLY_PARSER,
  ...(engine === 'world-3d' ? { captureWorld3dCollisionMap: async () => flatWorld3dMap() } : {}),
})

async function proProject(engine: ProMultiplayerEngineId) {
  const classic = familyProject('cooperative', engine)
  const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
  return {
    ...classic,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }
}

function resolved(project: Awaited<ReturnType<typeof proProject>>): EngineDescriptor {
  const result = resolveProMultiplayerDescriptor(project.tree, project)
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  return result.value
}

test('o descritor que não é o das cópias do Pro é recusado, sem ler as regras', async () => {
  const project = await proProject('game-2d')
  const invented: EngineDescriptor = { ...resolved(project), engineHash: 'b'.repeat(64) }
  const result = await compileMultiplayerProject(
    { project, descriptor: invented, kernelHash: KERNEL, minimumPlayers: 2 },
    services('game-2d'),
  )
  expect(result.ok).toBe(false)
  if (!result.ok) expect(result.diagnostics[0]!.message).toContain('não é o das cópias')
})

test('a cópia do motor alterada ou o Pro sem motor declarado não compilam', async () => {
  const altered = await proProject('game-3d')
  const descriptor = resolved(altered)
  const path = proMultiplayerCopyPaths('game-3d').engine
  const original = altered.tree[path]
  if (original?.kind !== 'file') throw new Error('Sem a cópia do motor.')
  altered.tree[path] = { kind: 'file', content: `${original.content}\n// edição da criança` }
  const before = structuredClone(altered.tree)
  const changed = await compileMultiplayerProject(
    { project: altered, descriptor, kernelHash: KERNEL, minimumPlayers: 2 },
    services('game-3d'),
  )
  expect(changed).toMatchObject({ ok: false, diagnostics: [{ code: 'ADAPTER_UNSUPPORTED' }] })
  expect(altered.tree).toEqual(before)

  const undeclared = await proProject('game-2d')
  const onlyMultiplayer = {
    ...undeclared,
    installedExtensions: undeclared.installedExtensions.filter(
      (extension) => extension.id === 'multiplayer',
    ),
  }
  const refused = await compileMultiplayerProject(
    {
      project: onlyMultiplayer,
      descriptor: resolved(undeclared),
      kernelHash: KERNEL,
      minimumPlayers: 2,
    },
    services('game-2d'),
  )
  expect(refused.ok).toBe(false)
})

test('o Pro convertido dá as mesmas regras do Clássico nos cinco motores', async () => {
  for (const engine of PRO_MULTIPLAYER_ENGINE_IDS) {
    const classic = await compileFamilyRules('cooperative', KERNEL, engine)
    const project = await proProject(engine)
    const descriptor = resolved(project)
    const pro = await compileMultiplayerProject(
      { project, descriptor, kernelHash: KERNEL, minimumPlayers: 2 },
      services(engine),
    )
    if (!pro.ok) throw new Error(`${engine}: ${JSON.stringify(pro.diagnostics)}`)
    expect(pro.manifest.engine).toEqual(descriptor)
    expect(canonicalRulesBytes(pro.declarationRules)).toEqual(
      canonicalRulesBytes(classic.declarationRules),
    )
    if (engine !== 'world-3d')
      expect(canonicalRulesBytes(pro.rules)).toEqual(canonicalRulesBytes(classic.rules))
    // Nenhuma posição do mapa de fontes aponta para as cópias da plataforma.
    const platform = Object.values(proMultiplayerCopyPaths(engine))
    expect(pro.sourceMap.some((entry) => platform.includes(entry.path))).toBe(false)
  }
})

test('um arquivo de declarações (.d.ts) nunca roda no jogo e não vira regra', async () => {
  const classic = await compileFamilyRules('cooperative', KERNEL, 'game-2d')
  const project = await proProject('game-2d')
  project.tree['src/regras.d.ts'] = {
    kind: 'file',
    content:
      "declare const extra: number\nmp.rules.configure({ formatVersion: 1, mode: 'turn-based' })\n",
  }
  const result = await compileMultiplayerProject(
    { project, descriptor: resolved(project), kernelHash: KERNEL, minimumPlayers: 2 },
    services('game-2d'),
  )
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  expect(canonicalRulesBytes(result.rules)).toEqual(canonicalRulesBytes(classic.rules))
})
