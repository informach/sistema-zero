import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { compareSemver, parseSdkReleaseManifest } from '@sistemazero/core/multiplayer/sdk-release'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  COMMITTED_KERNEL_HASH,
  COMMITTED_KERNEL_PUBLIC_PATH,
} from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject, familyRules } from '../../../../tests/multiplayer/fixtures'
import { findExtension } from '../../index'
import { simulatorCopy } from '../simulator/panelCopy'
import {
  isLabPythonEngine,
  LabProblem,
  labAppearance,
  labEngineDescriptor,
  labSourceKey,
  labSupport,
  loadCommittedKernel,
} from './labInputs'

const kernelFile = new URL(
  `../../../../../multiplayer-sim/kernel/multiplayer_sim-${COMMITTED_KERNEL_HASH}.wasm`,
  import.meta.url,
)

function rules(): RulesArtifact {
  const checked = validateRules(familyRules('cooperative', 'game-2d'))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

describe('laboratório do Multiplayer: insumos', () => {
  test('os motores com vínculo nativo em JavaScript abrem as quatro telas; o resto diz por quê', () => {
    const multiplayer = { id: 'multiplayer', version: '1.0.0' }
    const game2d = { id: 'game-2d', version: '2.1.0' }
    expect(labSupport({ installedExtensions: [game2d, multiplayer] })).toEqual({
      ok: true,
      engineId: 'game-2d',
    })
    expect(
      labSupport({
        installedExtensions: [{ id: 'game-2d-advanced', version: '1.0.0' }, multiplayer],
      }),
    ).toEqual({ ok: true, engineId: 'game-2d-advanced' })
    expect(
      labSupport({ installedExtensions: [{ id: 'game-3d', version: '1.0.0' }, multiplayer] }),
    ).toEqual({ ok: true, engineId: 'game-3d' })
    expect(
      labSupport({
        installedExtensions: [{ id: 'game-3d-advanced', version: '1.0.0' }, multiplayer],
      }),
    ).toEqual({ ok: true, engineId: 'game-3d-advanced' })
    expect(
      labSupport({ installedExtensions: [{ id: 'world-3d', version: '1.0.0' }, multiplayer] }),
    ).toEqual({ ok: true, engineId: 'world-3d' })
    // Dois motores principais: nenhum abre as quatro telas.
    expect(
      labSupport({
        installedExtensions: [
          { id: 'world-3d', version: '1.0.0' },
          { id: 'game-3d', version: '1.0.0' },
          multiplayer,
        ],
      }),
    ).toEqual({ ok: false, code: 'engine' })
    expect(labSupport({ installedExtensions: [game2d] })).toEqual({
      ok: false,
      code: 'not-installed',
    })
    expect(
      labSupport({ programmingLanguage: 'python', installedExtensions: [multiplayer] }),
    ).toEqual({ ok: false, code: 'python' })
    // MP-44: o Pro diz o motivo próprio, sem fingir que o motor não é aceito.
    expect(labSupport({ kind: 'pro', installedExtensions: [game2d, multiplayer] })).toEqual({
      ok: false,
      code: 'pro',
    })
  })

  test('MP-50: o Pro com as cópias do Estúdio abre as quatro telas; o resto diz por quê', async () => {
    const { proProject } = await import('../../../../tests/multiplayer/proTarget')
    for (const engine of ['game-2d', 'game-2d-advanced', 'game-3d', 'game-3d-advanced'] as const)
      expect(labSupport(await proProject('cooperative', engine))).toEqual({
        ok: true,
        engineId: engine,
      })
    // O Mundo 3D do Pro: a foto do mundo da partida ainda é do Clássico.
    expect(labSupport(await proProject('cooperative', 'world-3d'))).toEqual({
      ok: false,
      code: 'pro-world',
    })
    const project = await proProject('cooperative', 'game-2d')
    const copy = project.tree['public/sz-ext/game-2d.js']
    if (copy?.kind !== 'file') throw new Error('Sem a cópia do motor.')
    const altered = {
      ...project,
      tree: {
        ...project.tree,
        'public/sz-ext/game-2d.js': { kind: 'file', content: `${copy.content};` },
      },
    }
    expect(labSupport(altered)).toEqual({ ok: false, code: 'pro' })
  })

  test('no Python, o Turtle e o Pygame Zero clássicos abrem as quatro telas; os outros motores dizem por quê', () => {
    const multiplayer = { id: 'multiplayer', version: '1.0.0' }
    const python = (id: string, kind = 'classic') => ({
      kind,
      programmingLanguage: 'python',
      installedExtensions: [{ id, version: '1.0.0' }, multiplayer],
    })
    expect(labSupport(python('python-turtle'))).toEqual({ ok: true, engineId: 'python-turtle' })
    expect(labSupport(python('python-pgzero'))).toEqual({ ok: true, engineId: 'python-pgzero' })
    expect(labSupport(python('python-pygame'))).toEqual({ ok: true, engineId: 'python-pygame' })
    expect(isLabPythonEngine('python-turtle')).toBe(true)
    expect(isLabPythonEngine('python-pgzero')).toBe(true)
    expect(isLabPythonEngine('python-pygame')).toBe(true)
    expect(isLabPythonEngine('game-2d')).toBe(false)
    // O Raylib 2D e o 3D abrem as quatro telas (MP-42/MP-43); no Pro (Código), ainda não.
    for (const id of ['python-raylib-2d', 'python-raylib-3d'] as const) {
      expect(labSupport(python(id))).toEqual({ ok: true, engineId: id })
      expect(isLabPythonEngine(id)).toBe(true)
      expect(labSupport(python(id, 'pro'))).toEqual({ ok: false, code: 'python-pro' })
    }
    // Python sem extensão de tela não tem personagem para vincular.
    expect(
      labSupport({
        kind: 'classic',
        programmingLanguage: 'python',
        installedExtensions: [multiplayer],
      }),
    ).toEqual({ ok: false, code: 'python' })
    // O Pygame Zero "JavaScript" não existe.
    expect(labSupport({ installedExtensions: [{ id: 'python-pgzero' }, multiplayer] })).toEqual({
      ok: false,
      code: 'engine',
    })
    // O Pro (Código) tem frase própria: dizer "só com o Turtle" a quem usa o Turtle contradiz.
    expect(labSupport(python('python-turtle', 'pro'))).toEqual({ ok: false, code: 'python-pro' })
    expect(labSupport(python('python-pgzero', 'pro'))).toEqual({ ok: false, code: 'python-pro' })
    expect(labSupport(python('python-pygame', 'pro'))).toEqual({ ok: false, code: 'python-pro' })
    // O Turtle sem o Multiplayer não abre; e um Turtle "JavaScript" não existe.
    expect(
      labSupport({
        programmingLanguage: 'python',
        installedExtensions: [{ id: 'python-turtle' }],
      }),
    ).toEqual({ ok: false, code: 'not-installed' })
    expect(labSupport({ installedExtensions: [{ id: 'python-turtle' }, multiplayer] })).toEqual({
      ok: false,
      code: 'engine',
    })
  })

  test('a chave das fontes ignora data e revisão, mas muda com o código', () => {
    const project = familyProject('cooperative', 'game-2d')
    const later = { ...structuredClone(project), updatedAt: project.updatedAt + 1000 }
    expect(labSourceKey(later)).toBe(labSourceKey(project))
    const edited = structuredClone(project)
    edited.files['script.js'] += '\n// outra linha'
    expect(labSourceKey(edited)).not.toBe(labSourceKey(project))
  })

  test('carrega o kernel versionado e recusa bytes diferentes do qualificado', async () => {
    const bytes = new Uint8Array(await Bun.file(kernelFile).arrayBuffer())
    const requested: string[] = []
    const kernel = await loadCommittedKernel(async (url) => {
      requested.push(url)
      return new Response(bytes)
    })
    expect(requested).toEqual([COMMITTED_KERNEL_PUBLIC_PATH])
    expect(kernel.hash).toBe(COMMITTED_KERNEL_HASH)
    expect(kernel.bytes.byteLength).toBe(bytes.byteLength)

    const tampered = bytes.slice()
    const last = tampered.length - 1
    tampered[last] = (tampered[last] ?? 0) ^ 1
    const refused = await loadCommittedKernel(async () => new Response(tampered)).catch((e) => e)
    expect(refused).toBeInstanceOf(LabProblem)
    expect((refused as LabProblem).code).toBe('kernel-tampered')

    const missing = await loadCommittedKernel(async () => new Response('', { status: 404 })).catch(
      (e) => e,
    )
    expect((missing as LabProblem).code).toBe('kernel')

    const offline = await loadCommittedKernel(async () => {
      throw new TypeError('Failed to fetch')
    }).catch((e) => e)
    expect((offline as LabProblem).code).toBe('kernel')
  })

  test('MP-53: o kernel conferido é o atual do manifesto do lançamento; o alterado tem frase clara', async () => {
    const releases = new URL('../../../../../multiplayer-sim/releases/', import.meta.url)
    const versions = (await readdir(releases))
      .filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))
      .map((file) =>
        parseSdkReleaseManifest(JSON.parse(readFileSync(new URL(file, releases), 'utf8'))),
      )
      .sort((a, b) => compareSemver(a.version, b.version))
    expect(versions.at(-1)?.kernelHashes.current).toBe(COMMITTED_KERNEL_HASH)

    // Qualquer byte trocado (no começo, no meio ou no fim) é recusado antes de compilar.
    const bytes = new Uint8Array(await Bun.file(kernelFile).arrayBuffer())
    for (const index of [0, Math.floor(bytes.length / 2), bytes.length - 1]) {
      const tampered = bytes.slice()
      tampered[index] = (tampered[index] ?? 0) ^ 0x20
      const refused = (await loadCommittedKernel(async () => new Response(tampered)).catch(
        (e) => e,
      )) as LabProblem
      expect(refused.code).toBe('kernel-tampered')
      expect(refused.detail).toContain(COMMITTED_KERNEL_HASH.slice(0, 12))
    }
    const phrase = simulatorCopy('pt-BR')('lab.problem.kernel-tampered')
    expect(phrase).toContain('não é o desta versão')
    expect(phrase).toContain('Recarregue a página')
    expect(phrase).not.toBe(simulatorCopy('pt-BR')('lab.problem.kernel'))
    expect(simulatorCopy('en')('lab.problem.kernel-tampered')).toContain('Reload the page')
  })

  test('o descritor é o do motor que a prévia roda, com o hash do runtime completo', async () => {
    const descriptor = await labEngineDescriptor('game-2d', '2.0.0')
    const extension = findExtension('game-2d')
    const script = await extension?.runtime.loadBootstrapScript?.()
    if (!extension || !script) throw new Error('Jogo 2D sem runtime.')
    expect(descriptor).toEqual({
      engineId: 'game-2d',
      language: 'javascript',
      engineVersion: '2.0.0',
      adapterVersion: '1.0.0',
      engineHash: sha256Hex(new TextEncoder().encode(script)),
      protocolVersion: 1,
    })
  })

  test('a aparência segue o catálogo de entidades: tamanho do colisor e cor pelo dono', () => {
    const artifact = rules()
    const appearance = labAppearance(artifact, 'game-2d')
    expect(appearance).toHaveLength(artifact.entities.length)
    const assets = new Map(artifact.assets.map((asset) => [asset.id, asset]))
    for (const [index, entity] of artifact.entities.entries()) {
      const look = appearance[index]
      if (!look) throw new Error('Aparência ausente.')
      expect(look.w).toBeGreaterThan(0)
      expect(look.h).toBeGreaterThan(0)
      const asset = entity.colliders[0] ? assets.get(entity.colliders[0].assetId) : undefined
      if (asset?.kind === 'box') {
        // Px do palco: a mesma escala com que a ponte posiciona (12 px por unidade no Jogo 2D).
        expect(look.w).toBe(asset.halfExtents[0] * 2 * 12)
        expect(look.h).toBe(asset.halfExtents[1] * 2 * 12)
      }
      if (asset?.kind === 'sphere') expect(look.w).toBe(asset.radius * 2 * 12)
      if (entity.owner === 'player') expect(look.ownColor).toBeDefined()
      else expect(look.ownColor).toBeUndefined()
    }
    expect(artifact.entities.some((entity) => entity.owner === 'player')).toBe(true)
    // O Jogo 2D Avançado apresenta 16 px por unidade.
    const advanced = labAppearance(artifact, 'game-2d-advanced')
    for (const [index, look] of advanced.entries())
      expect(look.w).toBeCloseTo(((appearance[index]?.w ?? 0) / 12) * 16, 9)
  })

  test('o descritor do Jogo 2D Avançado usa o runtime completo dele', async () => {
    const descriptor = await labEngineDescriptor('game-2d-advanced', '1.4.0')
    const script = await findExtension('game-2d-advanced')?.runtime.loadBootstrapScript?.()
    if (!script) throw new Error('Jogo 2D Avançado sem runtime.')
    expect(descriptor.engineId).toBe('game-2d-advanced')
    expect(descriptor.engineVersion).toBe('1.4.0')
    expect(descriptor.engineHash).toBe(sha256Hex(new TextEncoder().encode(script)))
  })
})
