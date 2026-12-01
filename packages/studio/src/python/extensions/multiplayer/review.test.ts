import { describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import cooperative from '../../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { pythonVisualToWorkspace, registerPythonBlocks } from '../../blocks/blockly'
import { pythonASTToVisual } from '../../blocks/projection'
import { preparePythonWorkspaceRestore } from '../../blocks/restoreWorkspace'
import type { PythonWorkspaceDraft } from '../../blocks/workspaceDraft'
import type { PythonParsedDocument } from '../../language/types'
import { pythonOfficialModulesFor } from '../../officialModules'
import {
  codecsFor,
  compilePython,
  pythonFixtureSource,
  pythonParser,
  throughBlocks,
  visualSummary,
} from './__tests__/harness'

/**
 * Regressões dos achados da revisão independente da MP-30 (um teste por achado). Cada um falhava
 * antes da correção correspondente.
 */
const BASE = pythonFixtureSource(cooperative)
const EXTRA_RULE = 'r.rules.define_objective(id="extra", target=3, initialProgress=0)'

describe('revisão da MP-30', () => {
  test('1. um arquivo multiplayer.py do aluno não desliga os blocos do complemento', () => {
    for (const paths of [
      ['main.py', 'multiplayer.py'],
      ['main.py', 'multiplayer/__init__.py'],
    ]) {
      const modules = pythonOfficialModulesFor({
        paths,
        entrypoint: 'main.py',
        extensionIds: ['python-pgzero', 'multiplayer'],
      })
      expect(modules.has('multiplayer'), paths.join(',')).toBe(true)
    }
  })

  test('1b. com multiplayer.py no projeto, `sz.*` continua virando blocos do Multiplayer', async () => {
    const tree = await pythonParser.parse(
      'x = sz.my_player()\nsz.request_action("coletar", [])',
      'main.py',
    )
    const projection = pythonASTToVisual(tree, {
      codecs: codecsFor('python-pgzero'),
      officialModules: pythonOfficialModulesFor({
        paths: ['main.py', 'multiplayer.py'],
        entrypoint: 'main.py',
        extensionIds: ['python-pgzero', 'multiplayer'],
      }),
    })
    const { codecIds, opaque } = visualSummary(projection)
    expect(opaque).toEqual([])
    expect(codecIds).toContain('sz_py_multiplayer_my_player')
    expect(codecIds).toContain('sz_py_multiplayer_request_action')
  })

  test('2. apelidos dinâmicos de sz são recusados, sem esquecer a regra em silêncio', async () => {
    for (const alias of [
      `r = __import__("sz")\n${EXTRA_RULE}`,
      `import importlib\nr = importlib.import_module("sz")\n${EXTRA_RULE}`,
      'import builtins\nbuiltins.sz.rules.define_objective(id="extra", target=3, initialProgress=0)',
      `import builtins\nr = getattr(builtins, "sz")\n${EXTRA_RULE}`,
      'import builtins as b\nb.sz.rules.define_objective(id="extra", target=3, initialProgress=0)',
      `import builtins as b\nr = getattr(b, "sz")\n${EXTRA_RULE}`,
      `from builtins import sz as r\n${EXTRA_RULE}`,
      `from builtins import sz\n${EXTRA_RULE}`,
    ]) {
      const result = await compilePython(`${BASE}\n${alias}`, 'python-pgzero')
      expect(result.ok, alias).toBe(false)
      if (!result.ok)
        expect(JSON.stringify(result.diagnostics), alias).toContain(
          'sem importar nem dar outro nome',
        )
    }
  })

  test('2b. `getattr` de um objeto do aluno com o nome sz não é confundido com o namespace', async () => {
    for (const line of [
      'from types import SimpleNamespace\nsprite = SimpleNamespace(sz=2)\ntamanho = getattr(sprite, "sz")',
      'import os as builtins_do_aluno\nvalor = getattr(builtins_do_aluno, "sz", 0)',
    ]) {
      const result = await compilePython(`${BASE}\n${line}`, 'python-pgzero')
      expect(JSON.stringify(result.ok ? [] : result.diagnostics), line).toBe('[]')
    }
  })

  test('3. rascunho salvo antes do complemento não reabre `sz.*` em bloco genérico', async () => {
    const source = 'sz.request_action("coletar", [7])\n'
    const tree = await pythonParser.parse(source, 'main.py')
    const before = codecsFor('python-pygame', false)
    registerPythonBlocks(before)
    const workspace = new Blockly.Workspace()
    try {
      const projection = pythonASTToVisual(tree, {
        codecs: before,
        officialModules: pythonOfficialModulesFor({
          paths: ['main.py'],
          entrypoint: 'main.py',
          extensionIds: ['python-pygame'],
        }),
      })
      expect(visualSummary(projection).codecIds).toContain('sz_py_method')
      const rootIds = pythonVisualToWorkspace(projection, workspace, before)
      const document: PythonParsedDocument = {
        version: 1,
        language: 'python',
        source,
        tree,
        diagnostics: [],
        tokens: [],
        identity: {
          projectId: 'project',
          instanceId: 'editor',
          path: 'main.py',
          revision: 'a'.repeat(64),
          generation: 1,
        },
      }
      const draft: PythonWorkspaceDraft = {
        kind: 'python-workspace-draft',
        version: 1,
        path: 'main.py',
        baseSource: source,
        generation: 'gesture',
        pending: false,
        rootIds,
        workspace: Blockly.serialization.workspaces.save(workspace),
      }
      // Sem o complemento, o rascunho abre como antes.
      expect(preparePythonWorkspaceRestore(draft, document, before).rootIds).toEqual(rootIds)
      // Com o complemento, ele é recusado e o editor projeta de novo a partir do código.
      expect(() =>
        preparePythonWorkspaceRestore(draft, document, codecsFor('python-pygame')),
      ).toThrow()
      expect(document.source).toBe(source)
    } finally {
      workspace.dispose()
    }
  })

  test('4. `from .sz import ...` é um módulo do aluno: não é recusado nem tratado como o namespace', async () => {
    const source = `${BASE}\nfrom .sz import ajuda`
    const result = await compilePython(source, 'python-pgzero')
    expect(JSON.stringify(result.ok ? [] : result.diagnostics)).not.toContain(
      'sem importar nem dar outro nome',
    )
    const back = await throughBlocks(source, 'python-pgzero')
    expect(back.same).toBe(true)
    // A linha é lida como qualquer import relativo, igual a um projeto sem o complemento.
    const line = 'from .sz import ajuda'
    const withCompanion = visualSummary((await throughBlocks(line, 'python-pgzero')).projection)
    const without = visualSummary((await throughBlocks(line, 'python-pgzero', false)).projection)
    expect(withCompanion).toEqual(without)
  })
})
