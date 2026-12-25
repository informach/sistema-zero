import { describe, expect, test } from 'bun:test'
import { PGZERO_EXTENSION } from '../../../runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../../../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION, RAYLIB_3D_EXTENSION } from '../../../runtime/python/raylib/contract'
import { TURTLE_EXTENSION } from '../../../runtime/python/turtle/contract'
import { pythonEnvironmentFixture } from '../../../state/fixtures/pythonEnvironment'
import { createProjectStore } from '../../../state/projectStore'
import { attribute, call, expression, moduleNode, name, node, text } from '../../blocks/nodes'
import type { PythonAnalysisSession } from '../../language/session'
import type { PythonNode } from '../../language/types'
import { PYTHON_EXTENSIONS } from '../catalog'
import {
  changePythonExtension,
  PYTHON_MULTIPLAYER_EXTENSION,
  pythonExtensionCodeCheck,
  pythonExtensionInstallIssue,
} from '../operations'

function removalAnalysis(tree: PythonNode = moduleNode([])) {
  return {
    async run<T>(request: {
      execute(parser: Pick<PythonAnalysisSession, 'parse' | 'render'>): Promise<T>
    }) {
      return request.execute({
        parse: async (identity, source) => ({
          version: 1,
          language: 'python',
          identity,
          source,
          tree,
          tokens: [],
          diagnostics: [],
        }),
        render: async () => {
          throw new Error('Unexpected render')
        },
      })
    },
  }
}

const usingNamespace = moduleNode([
  expression(call(attribute(name('sz'), 'request_action'), [text('coletar')])),
])
const importingNamespace = moduleNode([
  node('Import', { names: [node('alias', { name: 'sz', asname: 'x' })] }),
])

describe('Multiplayer em projetos Python', () => {
  test('não é oferecido na loja de extensões Python', () => {
    expect(PYTHON_EXTENSIONS.map((item) => item.id)).not.toContain('multiplayer')
  })

  test('instalar exige um motor, a versão exata e a liberação da release (MP-22)', async () => {
    const { project, environment } = await pythonEnvironmentFixture('classic')
    // Sem motor: a composição da MP-02 recusa.
    const alone = { ...project, installedExtensions: [] }
    expect(pythonExtensionInstallIssue(alone, environment, PYTHON_MULTIPLAYER_EXTENSION)).toContain(
      'Multiplayer',
    )
    // Versão diferente da que o compilador exige.
    expect(
      pythonExtensionInstallIssue(alone, environment, { id: 'multiplayer', version: '0.9.0' }),
    ).toBe('Esta extensão Python ainda não está disponível.')
    // Com motor, a composição passa; a release de teste ainda não declara o complemento, então a
    // capacidade do ambiente recusa (sem contornar a dependência da MP-22).
    const withEngine = {
      ...project,
      installedExtensions: [{ ...PYGAME_EXTENSION, installedAt: 1 }],
    }
    expect(pythonExtensionInstallIssue(withEngine, environment, PYTHON_MULTIPLAYER_EXTENSION)).toBe(
      'Esta extensão não está liberada para este projeto.',
    )
  })

  for (const [label, tree] of [
    ['uso de sz', usingNamespace],
    ['import de sz', importingNamespace],
  ] as const) {
    test(`remover com ${label} no código é recusado e nada muda`, async () => {
      const { project, environment } = await pythonEnvironmentFixture('classic')
      const expected = {
        ...project,
        installedExtensions: [
          { ...PYGAME_EXTENSION, installedAt: 1 },
          { ...PYTHON_MULTIPLAYER_EXTENSION, installedAt: 2 },
        ],
      }
      const store = createProjectStore()
      store.getState().setProject(expected)
      expect(
        pythonExtensionCodeCheck(
          expected.installedExtensions,
          PYTHON_MULTIPLAYER_EXTENSION,
          'remove',
        ),
      ).toBe('multiplayer')
      await expect(
        changePythonExtension({
          store,
          expected,
          policy: () => ({ environment }),
          extension: PYTHON_MULTIPLAYER_EXTENSION,
          action: 'remove',
          analysis: removalAnalysis(tree),
        }),
      ).rejects.toThrow('Multiplayer ainda é usada')
      expect(store.getState().project).toBe(expected)
    })
  }

  test('remover sem uso tira só o complemento; remover o motor antes é recusado', async () => {
    const { project, environment } = await pythonEnvironmentFixture('classic')
    const expected = {
      ...project,
      installedExtensions: [
        { ...PYGAME_EXTENSION, installedAt: 1 },
        { ...PYTHON_MULTIPLAYER_EXTENSION, installedAt: 2 },
      ],
    }
    const store = createProjectStore()
    store.getState().setProject(expected)
    await expect(
      changePythonExtension({
        store,
        expected,
        policy: () => ({ environment }),
        extension: PYGAME_EXTENSION,
        action: 'remove',
        analysis: removalAnalysis(),
      }),
    ).rejects.toThrow()
    expect(store.getState().project).toBe(expected)
    await changePythonExtension({
      store,
      expected,
      policy: () => ({ environment }),
      extension: PYTHON_MULTIPLAYER_EXTENSION,
      action: 'remove',
      analysis: removalAnalysis(),
    })
    expect(store.getState().project?.installedExtensions.map((item) => item.id)).toEqual([
      PYGAME_EXTENSION.id,
    ])
  })

  // O caso positivo (MP-30): com a release que declara o Multiplayer, cada um dos cinco motores
  // aceita o complemento, e a instalação grava só ele, sem mexer no código da criança.
  for (const engine of [
    TURTLE_EXTENSION,
    PGZERO_EXTENSION,
    PYGAME_EXTENSION,
    RAYLIB_2D_EXTENSION,
    RAYLIB_3D_EXTENSION,
  ])
    test(`com a release certa, o Multiplayer entra no projeto com ${engine.id}`, async () => {
      const { project, environment } = await pythonEnvironmentFixture('classic', [], {
        multiplayer: true,
      })
      const expected = { ...project, installedExtensions: [{ ...engine, installedAt: 1 }] }
      expect(pythonExtensionInstallIssue(expected, environment, PYTHON_MULTIPLAYER_EXTENSION)).toBe(
        null,
      )
      // A lista da tarefa (aula ou biblioteca) sem o Multiplayer continua recusando.
      expect(
        pythonExtensionInstallIssue(expected, environment, PYTHON_MULTIPLAYER_EXTENSION, [
          engine.id,
        ]),
      ).toBe('Esta ferramenta não está liberada nesta tarefa.')
      const store = createProjectStore()
      store.getState().setProject(expected)
      await changePythonExtension({
        store,
        expected,
        policy: () => ({ environment }),
        extension: PYTHON_MULTIPLAYER_EXTENSION,
        action: 'install',
      })
      const saved = store.getState().project
      expect(saved?.installedExtensions.map(({ id, version }) => ({ id, version }))).toEqual([
        { id: engine.id, version: engine.version },
        { id: PYTHON_MULTIPLAYER_EXTENSION.id, version: PYTHON_MULTIPLAYER_EXTENSION.version },
      ])
      expect(saved && 'files' in saved ? saved.files : null).toEqual(expected.files)
    })
})
