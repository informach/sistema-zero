import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  COMMITTED_KERNEL_HASH,
  COMMITTED_KERNEL_PUBLIC_PATH,
} from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject, familyRules } from '../../../../tests/multiplayer/fixtures'
import { findExtension } from '../../index'
import {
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
  test('só o Jogo 2D em JavaScript abre as quatro telas; o resto diz por quê', () => {
    const multiplayer = { id: 'multiplayer', version: '1.0.0' }
    const game2d = { id: 'game-2d', version: '2.1.0' }
    expect(labSupport({ installedExtensions: [game2d, multiplayer] })).toEqual({
      ok: true,
      engineId: 'game-2d',
    })
    expect(labSupport({ installedExtensions: [game2d] })).toEqual({
      ok: false,
      code: 'not-installed',
    })
    expect(
      labSupport({ programmingLanguage: 'python', installedExtensions: [multiplayer] }),
    ).toEqual({ ok: false, code: 'python' })
    expect(
      labSupport({ installedExtensions: [{ id: 'game-3d', version: '1.0.0' }, multiplayer] }),
    ).toEqual({ ok: false, code: 'engine' })
    expect(labSupport({ kind: 'pro', installedExtensions: [game2d, multiplayer] })).toEqual({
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
    expect((refused as LabProblem).code).toBe('kernel')

    const missing = await loadCommittedKernel(async () => new Response('', { status: 404 })).catch(
      (e) => e,
    )
    expect((missing as LabProblem).code).toBe('kernel')

    const offline = await loadCommittedKernel(async () => {
      throw new TypeError('Failed to fetch')
    }).catch((e) => e)
    expect((offline as LabProblem).code).toBe('kernel')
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
    const appearance = labAppearance(artifact)
    expect(appearance).toHaveLength(artifact.entities.length)
    const assets = new Map(artifact.assets.map((asset) => [asset.id, asset]))
    for (const [index, entity] of artifact.entities.entries()) {
      const look = appearance[index]
      if (!look) throw new Error('Aparência ausente.')
      expect(look.w).toBeGreaterThan(0)
      expect(look.h).toBeGreaterThan(0)
      const asset = entity.colliders[0] ? assets.get(entity.colliders[0].assetId) : undefined
      if (asset?.kind === 'box') {
        expect(look.w).toBe(asset.halfExtents[0] * 2)
        expect(look.h).toBe(asset.halfExtents[1] * 2)
      }
      if (entity.owner === 'player') expect(look.ownColor).toBeDefined()
      else expect(look.ownColor).toBeUndefined()
    }
    expect(artifact.entities.some((entity) => entity.owner === 'player')).toBe(true)
  })
})
