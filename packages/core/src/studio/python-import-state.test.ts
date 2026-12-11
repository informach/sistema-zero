import { expect, test } from 'bun:test'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { assertStudioPythonImportStateAccess } from './python-import-state'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

test('own module homonyms do not acquire an original-SDK identity from spelling', () => {
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'module', module: 'sys' },
      ['path', 'append'],
      false,
      () => false,
    ),
  ).not.toThrow()
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'module', module: 'sys' },
      ['path', 'append'],
      false,
      () => true,
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('canonical SDK values retain the import-state fence after a reexport or alias', () => {
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'external', module: 'sys', name: 'path' },
      ['append'],
      false,
      () => false,
    ),
  ).toThrow(ProjectSymbolResolutionError)
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'external', module: 'builtins', name: 'eval' },
      [],
      false,
      () => false,
    ),
  ).toThrow(ProjectSymbolResolutionError)
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'external', module: 'turtle', name: 'path' },
      ['append'],
      false,
      () => true,
    ),
  ).not.toThrow()
})

test('module import metadata remains fenced even for a project-owned module', () => {
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'module', module: 'helper' },
      ['child', '__spec__'],
      true,
      () => false,
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('SDK builtins writes are inconclusive while ordinary reads are not a grant', () => {
  const value = { kind: 'external', module: 'builtins', name: 'object' } as const
  expect(assertStudioPythonImportStateAccess(value, [], false, () => true)).toBeUndefined()
  expect(() => assertStudioPythonImportStateAccess(value, [], true, () => true)).toThrow(
    ProjectSymbolResolutionError,
  )
  expect(
    assertStudioPythonImportStateAccess({ kind: 'unknown' }, [], false, () => true),
  ).toBeUndefined()
})

test('import-state path work is bounded before traversing a supplied path', () => {
  expect(() =>
    assertStudioPythonImportStateAccess(
      { kind: 'unknown' },
      Array(limits.bindingDepth + 1).fill('x'),
      false,
      () => false,
    ),
  ).toThrow(ProjectStructureAnalysisLimitError)
})
