import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPythonBindingsSchema } from './python-bindings'
import { prepareStudioPythonMemberRoles } from './python-member-roles'
import { prepareStudioPythonNamespace } from './python-namespace'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'

// Controlled compile/namespace facts. SDK-native execution is a separate image gate.
function program(renamed = false, aliases = false, mutate = false) {
  const root = renamed ? 'play.py' : 'main.py'
  const helper = renamed ? 'calculo' : 'helper'
  const name = renamed ? 'juntar' : 'somar'
  const alias = renamed ? 'caixa' : 'ferramenta'
  const graph = (main: boolean) =>
    StudioPythonBindingsSchema.parse({
      version: 2,
      status: 'complete',
      issues: [],
      calls: [],
      scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
      imports: main
        ? [{ kind: 'module', scope: 's0', binding: 'b0', module: helper, bound: 'module' }]
        : [],
      symbols: [
        {
          id: 'b0',
          scope: 's0',
          name: main ? alias : name,
          kinds: [main ? 'import' : 'function'],
          reads: 0,
          writes: 1,
          definitions: [
            {
              kind: main ? 'import' : 'function',
              scope: 's0',
              category: main ? 'import' : 'function',
              tokens: [['shape', 'a'.repeat(64)]],
            },
          ],
        },
      ],
      namespace: {
        version: 1,
        all: null,
        issues: [],
        reservedImports: [],
        unstable: [],
        mutations: [],
        events: main ? [{ kind: 'import', index: 0 }] : [{ kind: 'binding', binding: 'b0' }],
      },
    })
  const main = graph(true)
  if (!main.namespace) throw new Error('Facts required')
  if (aliases) {
    main.symbols.push({ ...structuredClone(main.symbols[0]!), id: 'b1', name: 'ferramenta' })
    main.imports.push({
      kind: 'module',
      scope: 's0',
      binding: 'b1',
      module: helper,
      bound: 'module',
    })
    main.namespace.events.push({ kind: 'import', index: 1 })
  }
  if (mutate) main.namespace.events.push({ kind: 'mutation', path: [alias, name] })
  const files = [
    { path: root, bindings: main },
    { path: `${helper}.py`, bindings: graph(false) },
  ]
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: root,
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      modules: [],
      mainGlobals: [],
      builtins: [],
    },
  })
  return { files, namespace }
}
function prepare(options: { aliases?: boolean; mutate?: boolean; invalid?: boolean } = {}) {
  const current = program(true, options.aliases, options.mutate)
  const references = [program(), program()]
  const resolve = prepareStudioPythonMemberRoles({
    current,
    references,
    fileRole: (_owner, file) =>
      file === 'main.py' ? 'play.py' : file === 'helper.py' ? 'calculo.py' : undefined,
    declarationRole: (_owner, request) => ({
      status: 'mapped',
      file: 'calculo.py',
      name: 'juntar',
      binding: options.invalid ? 'b999' : request.binding,
    }),
  })
  return { resolve, current, references }
}

test('member paths map renamed module aliases and declarations without retaining author spelling', () => {
  const { resolve } = prepare()
  const request = { file: 'main.py', path: ['ferramenta', 'somar'] }
  expect(resolve(request)).toEqual({ module: '__main__', path: ['caixa', 'juntar'] })
  request.path[0] = 'changed'
  const target = resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })
  target.path[0] = 'changed'
  expect(resolve({ file: 'main.py', path: ['ferramenta', 'somar'] }).path).toEqual([
    'caixa',
    'juntar',
  ])
})

test('a first-level member uses the same verified storage mapping as a nested module path', () => {
  const { resolve } = prepare()
  expect(resolve({ file: 'helper.py', path: ['somar'] })).toEqual({
    module: 'calculo',
    path: ['juntar'],
  })
  expect(() => resolve({ file: 'helper.py', path: [] })).toThrow()
  expect(() => resolve({ file: 'helper.py', path: ['missing'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('an unknown final runtime value still maps its own storage for a negative execution control', () => {
  const { resolve, current } = prepare({ mutate: true })
  expect(current.namespace.lookup({ module: '__main__', path: ['caixa', 'juntar'] })).toMatchObject(
    { value: { kind: 'unknown' } },
  )
  expect(resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toEqual({
    module: '__main__',
    path: ['caixa', 'juntar'],
  })
})

test('two aliases to the same module are ambiguous even when one has an author name', () => {
  const { resolve } = prepare({ aliases: true })
  expect(() => resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('a mapped declaration must exist at the exact current storage and file', () => {
  const { resolve } = prepare({ invalid: true })
  expect(() => resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('missing or object-intermediate paths cannot become nominal fallbacks or absence verdicts', () => {
  const { resolve } = prepare()
  for (const path of [
    ['ferramenta', 'missing'],
    ['ferramenta', 'somar', 'x'],
    ['missing', 'somar'],
  ])
    expect(() => resolve({ file: 'main.py', path })).toThrow(ProjectSymbolResolutionError)
})

test('only bounded explicit member paths are admitted', () => {
  const { resolve } = prepare()
  for (const path of [[], ['ferramenta'], Array.from({ length: 33 }, () => 'x')])
    expect(() => resolve({ file: 'main.py', path })).toThrow()
})

function withFiles(source: ReturnType<typeof program>) {
  return {
    files: source.files,
    namespace: prepareStudioPythonNamespace({
      revision: 'b'.repeat(64),
      runtimeManifestSha256: 'a'.repeat(64),
      compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
      entrypoint: source.files[0]!.path,
      files: source.files,
      directories: [],
      sdk: {
        runtimeManifestSha256: 'a'.repeat(64),
        projectRevision: 'b'.repeat(64),
        modules: [],
        mainGlobals: [],
        builtins: [],
      },
    }),
  }
}

test('conflicting valid reference paths remain technical ambiguity instead of preferring the first model', () => {
  const source = program(true)
  const helper = source.files[1]!.bindings
  helper.symbols.push({ ...structuredClone(helper.symbols[0]!), id: 'b1', name: 'diferente' })
  helper.namespace!.events.push({ kind: 'binding', binding: 'b1' })
  const resolve = prepareStudioPythonMemberRoles({
    current: withFiles(source),
    references: [program(), program()],
    fileRole: (_owner, file) => (file === 'main.py' ? 'play.py' : 'calculo.py'),
    declarationRole: (owner) => ({
      status: 'mapped',
      file: 'calculo.py',
      name: owner === 0 ? 'juntar' : 'diferente',
      binding: owner === 0 ? 'b0' : 'b1',
    }),
  })
  expect(() => resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('a complete solution may witness a path legitimately absent from the initial snapshot', () => {
  const initial = program()
  initial.files[1]!.bindings.symbols[0]!.name = 'antes'
  const resolve = prepareStudioPythonMemberRoles({
    current: program(true),
    references: [withFiles(initial), program()],
    fileRole: (_owner, file) => (file === 'main.py' ? 'play.py' : 'calculo.py'),
    declarationRole: () => ({
      status: 'mapped',
      file: 'calculo.py',
      name: 'juntar',
      binding: 'b0',
    }),
  })
  expect(resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toEqual({
    module: '__main__',
    path: ['caixa', 'juntar'],
  })
})

test('two loaded instances of the current root file cannot be chosen by module spelling', () => {
  const source = program(true)
  const helper = source.files[1]!.bindings
  helper.symbols.push({
    ...structuredClone(source.files[0]!.bindings.symbols[0]!),
    id: 'b1',
    name: 'segunda_instancia',
  })
  helper.imports.push({
    kind: 'module',
    scope: 's0',
    binding: 'b1',
    module: 'play',
    bound: 'module',
  })
  helper.namespace!.events.push({ kind: 'import', index: 0 })
  const resolve = prepareStudioPythonMemberRoles({
    current: withFiles(source),
    references: [program()],
    fileRole: (_owner, file) => (file === 'main.py' ? 'play.py' : 'calculo.py'),
    declarationRole: () => ({
      status: 'mapped',
      file: 'calculo.py',
      name: 'juntar',
      binding: 'b0',
    }),
  })
  expect(() => resolve({ file: 'main.py', path: ['ferramenta', 'somar'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})
