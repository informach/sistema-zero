import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../../tests/multiplayer/fixtures'
import { readTurtleFramePresentation } from '../../../runtime/python/multiplayer/turtleFramePresentation'
import { LabProblem } from './labInputs'
import {
  labTurtleDescriptor,
  labTurtlePresentation,
  pythonReleaseOpensMultiplayer,
} from './labPython'

function rules(): RulesArtifact {
  const checked = validateRules(familyRules('cooperative', 'game-2d'))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

describe('laboratório do Multiplayer: Turtle', () => {
  test('a apresentação sai das regras e passa na mesma conferência do quadro protegido', () => {
    const compiled = rules()
    const presentation = readTurtleFramePresentation(labTurtlePresentation(compiled), compiled)
    expect(presentation.appearance).toHaveLength(compiled.entities.length)
    compiled.entities.forEach((entity, index) => {
      const item = presentation.appearance[index]!
      expect(item.role).toBe(entity.owner === 'player' ? 'turtle' : 'marker')
    })
    expect(presentation.drawingBudget).toBe(0)
    // Movimento pela ação do painel; as ações sem argumento em Espaço e E.
    expect(presentation.controls.movement?.axes).toBe(2)
    for (const [key, action] of Object.entries(presentation.controls.keys)) {
      expect([' ', 'e']).toContain(key)
      expect(presentation.controls.buttons).toContain(action)
    }
  })

  test('o descritor é o da distribuição Python do projeto; sem distribuição, recusa', () => {
    const manifest = 'a'.repeat(64)
    expect(labTurtleDescriptor('1.2.0', manifest)).toEqual({
      engineId: 'python-turtle',
      language: 'python',
      engineVersion: '1.2.0',
      adapterVersion: expect.any(String),
      engineHash: manifest,
      protocolVersion: 1,
    })
    expect(() => labTurtleDescriptor('1.2.0', '')).toThrow(LabProblem)
    expect(() => labTurtleDescriptor('1.2.0', 'A'.repeat(64))).toThrow(LabProblem)
  })

  test('só a release Python que declara o Multiplayer desta versão abre o Turtle', async () => {
    const { createStudioRuntimeCatalog, createStudioRuntimeRelease } = await import(
      '@sistemazero/core/studio/runtime-catalog'
    )
    const { MULTIPLAYER_AUTHORING_VERSION } = await import(
      '@sistemazero/core/multiplayer/compiler-contract'
    )
    async function catalogWith(extensions: { id: string; versions: string[] }[]) {
      const release = await createStudioRuntimeRelease({
        manifestVersion: 1,
        profileId: 'python-lab',
        releaseId: 'r1',
        programmingLanguage: 'python',
        kinds: ['classic'],
        modes: ['blocks', 'bridge'],
        capabilities: ['edit', 'execute'],
        extensions,
        sourceTargets: ['browser'],
        requiredBrowserFeatures: [],
        artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
        python: { version: '3.14.2', packages: [], providedModules: [], features: [] },
      } as never)
      const catalog = await createStudioRuntimeCatalog({
        releases: [release],
        profiles: [
          {
            id: 'python-lab',
            languages: ['python'],
            kinds: ['classic'],
            modes: ['blocks', 'bridge'],
            levels: [],
            releases: [{ id: 'r1', manifestSha256: release.manifestSha256 }],
          },
        ],
      })
      return {
        catalog,
        runtime: {
          profileId: 'python-lab',
          releaseId: 'r1',
          manifestSha256: release.manifestSha256,
        },
      }
    }
    const turtle = { id: 'python-turtle', versions: ['1.0.0'] }
    const ok = await catalogWith([
      turtle,
      { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
    ])
    expect(pythonReleaseOpensMultiplayer(ok.catalog, ok.runtime)).toBe(true)
    const none = await catalogWith([turtle])
    expect(pythonReleaseOpensMultiplayer(none.catalog, none.runtime)).toBe(false)
    const old = await catalogWith([turtle, { id: 'multiplayer', versions: ['0.0.1'] }])
    expect(pythonReleaseOpensMultiplayer(old.catalog, old.runtime)).toBe(false)
    expect(pythonReleaseOpensMultiplayer(null, ok.runtime)).toBe(false)
    expect(pythonReleaseOpensMultiplayer(ok.catalog, { ...ok.runtime, releaseId: 'r2' })).toBe(
      false,
    )
  })
})
