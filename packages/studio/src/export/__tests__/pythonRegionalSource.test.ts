import { expect, test } from 'bun:test'
import { PYTHON_PINTA_REGIONS_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { decodeProjectAsset } from '../../core/assetBinary'
import { PGZERO_EXTENSION } from '../../runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION } from '../../runtime/python/raylib/contract'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import { regionalSceneMaterial } from '../../testing/pintaRegionalMaterialFixture'
import { buildPythonSourceFiles } from '../pythonSource'

for (const kind of ['classic', 'pro'] as const)
  for (const engine of [PGZERO_EXTENSION, PYGAME_EXTENSION, RAYLIB_2D_EXTENSION]) {
    test(
      'fonte regional Python ' +
        kind +
        ' ' +
        engine.id +
        ' preserva programa, PNG e leitor portátil',
      async () => {
        const f = await pythonEnvironmentFixture(kind, [PYTHON_PINTA_REGIONS_FEATURE])
        const base = f.project.python.entrypoint.slice(
          0,
          f.project.python.entrypoint.lastIndexOf('/') + 1,
        )
        const material = { ...(await regionalSceneMaterial()), proPath: base + 'images/vila.png' }
        const project = await prepareEditableStudioProject({
          ...f.project,
          installedExtensions: [{ ...engine, installedAt: 1 }],
          assets: [material],
        })
        if (project?.programmingLanguage !== 'python') throw Error('Python fixture')
        const before = JSON.stringify(project)
        const result = await buildPythonSourceFiles(project, f.environment.catalog)
        expect(result.files[material.proPath]).toEqual(decodeProjectAsset(material.dataUrl).bytes)
        expect(typeof result.files[base + 'pinta.py']).toBe('string')
        const authored =
          project.kind === 'pro'
            ? Object.entries(project.tree).flatMap(([path, node]) =>
                node.kind === 'file' ? [[path, node.content]] : [],
              )
            : Object.entries(project.files)
        for (const [path, content] of authored) expect(result.files[path!]).toBe(content)
        const manifest = JSON.parse(result.files['.sistemazero/export-manifest.json'] as string)
        expect(manifest.generatedFiles).toContain(base + 'pinta.py')
        expect(manifest.runtime).toEqual(project.runtime)
        expect(manifest.desktopExecution).toBe('not-observed')
        expect(JSON.stringify(project)).toBe(before)
      },
    )
  }

test('fonte regional exige leitor quando a release é conhecida e preserva o original na recusa', async () => {
  const f = await pythonEnvironmentFixture('classic')
  const material = { ...(await regionalSceneMaterial()), proPath: 'images/vila.png' }
  const project = {
    ...f.project,
    installedExtensions: [{ ...PGZERO_EXTENSION, installedAt: 1 }],
    assets: [material],
  }
  const before = JSON.stringify(project)
  await expect(buildPythonSourceFiles(project, f.environment.catalog)).rejects.toThrow(
    'não declara o leitor',
  )
  expect(JSON.stringify(project)).toBe(before)
  const preserved = await buildPythonSourceFiles(project, null)
  expect(preserved.files[material.proPath]).toEqual(decodeProjectAsset(material.dataUrl).bytes)
  expect(preserved.warnings.join(' ')).toContain('não foi possível conferir')
})
