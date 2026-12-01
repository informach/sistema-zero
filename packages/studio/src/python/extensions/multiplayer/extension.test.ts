import { describe, expect, test } from 'bun:test'
import { PYGAME_EXTENSION } from '../../../runtime/python/pygame/contract'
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
    expect(PYTHON_EXTENSIONS.some((item) => item.id === 'multiplayer')).toBe(false)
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
})
