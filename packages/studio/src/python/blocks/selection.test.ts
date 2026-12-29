import { expect, test } from 'bun:test'
import { PYTHON_PROGRAMMING_CODECS } from './catalog'
import { pythonCategoryLabel } from './paletteGroups'
import { pythonPaletteEntryLabel, pythonToolboxCategories } from './paletteToolbox'
import {
  describePythonCatalog,
  PYTHON_STARTER_BLOCK_IDS,
  searchPythonPalette,
  selectPythonPalette,
} from './selection'

const catalog = describePythonCatalog()
const approvedBlockIds = new Set(catalog.map((entry) => entry.id))
const installedExtensions = new Set<string>()

test('category curation expands the level but never overrides an explicit block list', () => {
  const category = catalog.find((entry) => entry.id === 'sz_py_class')!.path[1]!
  expect(
    selectPythonPalette({
      level: 1,
      allowCategories: [category],
      installedExtensions,
      approvedBlockIds,
    }).entries.some((entry) => entry.id === 'sz_py_class'),
  ).toBe(true)
  expect(
    selectPythonPalette({
      level: 1,
      allowCategories: [category],
      allowBlocks: ['sz_py_print'],
      installedExtensions,
      approvedBlockIds,
    }).entries.some((entry) => entry.id === 'sz_py_class'),
  ).toBe(false)
})

test('the starter palette has a bounded real dependency closure, with no empty category or Turtle', () => {
  const selection = selectPythonPalette({ level: 1, installedExtensions, approvedBlockIds })
  // The first palette covers variables, decisions, loops, functions, lists and sound.
  expect(selection.entries.length).toBeLessThanOrEqual(36)
  expect(selection.explicitIds).toHaveLength(PYTHON_STARTER_BLOCK_IDS.length)
  expect(selection.entries.every((entry) => entry.owner === 'programming')).toBe(true)
  expect(selection.entries.some((entry) => entry.id === 'sz_py_variable')).toBe(true)
  expect(selection.entries.some((entry) => entry.id === 'sz_py_text')).toBe(true)
  for (const entry of selection.entries)
    for (const id of entry.dependencies)
      expect(selection.entries.some((entry) => entry.id === id)).toBe(true)
})
test('admin selection includes the needed parameters and return without opening all advanced blocks', () => {
  const selection = selectPythonPalette({
    level: 1,
    allowBlocks: ['sz_py_function'],
    installedExtensions,
    approvedBlockIds,
  })
  expect(selection.entries.some((entry) => entry.id === 'sz_py_parameter')).toBe(true)
  expect(selection.entries.some((entry) => entry.id === 'sz_py_parameters')).toBe(true)
  expect(selection.entries.some((entry) => entry.id === 'sz_py_return')).toBe(true)
  expect(selection.entries.some((entry) => entry.id === 'sz_py_class')).toBe(false)
  expect(searchPythonPalette(selection, 'devolver resultado').map((entry) => entry.id)).toContain(
    'sz_py_return',
  )
})
test('unavailable, unknown and unapproved dependencies fail explicitly instead of widening authorization', () => {
  expect(() =>
    selectPythonPalette({
      level: 1,
      allowBlocks: ['sz_js_print'],
      installedExtensions,
      approvedBlockIds,
    }),
  ).toThrow('desconhecido')
  expect(() =>
    selectPythonPalette({
      level: 1,
      allowBlocks: ['sz_py_function'],
      installedExtensions,
      approvedBlockIds: new Set(['sz_py_function']),
    }),
  ).toThrow('indisponível')
  const extended = [
    ...catalog,
    { ...catalog[0]!, id: 'test_turtle', owner: 'python-turtle' as const, dependencies: [] },
  ]
  expect(() =>
    selectPythonPalette({
      level: 1,
      allowBlocks: ['test_turtle'],
      catalog: extended,
      installedExtensions,
      approvedBlockIds: new Set([...approvedBlockIds, 'test_turtle']),
    }),
  ).toThrow('indisponível')
  expect(
    selectPythonPalette({ level: 1, installedExtensions, approvedBlockIds: new Set() }).entries,
  ).toEqual([])
})
test('an empty admin selection uses the level policy and search cannot expose hidden blocks', () => {
  const empty = selectPythonPalette({
    level: 3,
    allowBlocks: [],
    installedExtensions,
    approvedBlockIds,
  })
  expect(empty).toEqual(selectPythonPalette({ level: 3, installedExtensions, approvedBlockIds }))
  const limited = selectPythonPalette({
    level: 1,
    allowBlocks: ['sz_py_print'],
    installedExtensions,
    approvedBlockIds,
  })
  expect(searchPythonPalette(limited, 'classe')).toEqual([])
  expect(searchPythonPalette(limited, 'saida').map((entry) => entry.id)).toContain('sz_py_print')
})

test('curated operations include the building blocks needed to create their receivers and context', () => {
  for (const [chosen, required] of [
    ['sz_py_list_append', ['sz_py_list', 'sz_py_assign']],
    ['sz_py_dict_keys', ['sz_py_dictionary', 'sz_py_assign']],
    ['sz_py_set_add', ['sz_py_set_create', 'sz_py_set', 'sz_py_assign']],
    ['sz_py_return', ['sz_py_function', 'sz_py_parameters', 'sz_py_parameter']],
    ['sz_py_break', ['sz_py_for', 'sz_py_range']],
    ['sz_py_len', ['sz_py_list']],
  ] as const) {
    const selection = selectPythonPalette({
      level: 1,
      allowBlocks: [chosen],
      installedExtensions,
      approvedBlockIds,
    })
    const ids = new Set(selection.entries.map((entry) => entry.id))
    for (const id of required) expect(ids.has(id), `${chosen} needs ${id}`).toBe(true)
    for (const entry of selection.entries)
      for (const id of entry.dependencies) expect(ids.has(id)).toBe(true)
  }
})

test('every shadow the palette shows is a declared dependency of its block', async () => {
  const { PYTHON_TURTLE_CODECS } = await import('../extensions/turtle/catalog')
  const { PYTHON_PGZERO_CODECS } = await import('../extensions/pgzero/catalog')
  const { pythonPaletteBlockState } = await import('./paletteBlocks')
  const { PYTHON_PROGRAMMING_CODECS } = await import('./catalog')
  for (const codecs of [
    PYTHON_PROGRAMMING_CODECS,
    [...PYTHON_TURTLE_CODECS, ...PYTHON_PROGRAMMING_CODECS],
    [...PYTHON_PGZERO_CODECS, ...PYTHON_PROGRAMMING_CODECS],
  ]) {
    const catalog = new Map(describePythonCatalog(codecs).map((entry) => [entry.id, entry]))
    const missing: string[] = []
    let checked = 0
    for (const codec of codecs) {
      if (codec.hidden) continue
      const declared = new Set(catalog.get(codec.id)?.dependencies)
      const queue = [pythonPaletteBlockState(codec, codecs)] as {
        type?: string
        inputs?: Record<string, { shadow: unknown } | { block: unknown }>
      }[]
      while (queue.length) {
        const state = queue.pop()!
        for (const input of Object.values(state.inputs ?? {})) {
          // A case or except starts as a real block (it holds commands); values as shadows.
          const shadow = ('shadow' in input ? input.shadow : input.block) as { type: string }
          checked++
          if (shadow.type !== codec.id && !declared.has(shadow.type))
            missing.push(`${codec.id} → ${shadow.type}`)
          queue.push(shadow)
        }
      }
    }
    expect(missing).toEqual([])
    // Not vacuous: the palette really nests shadows (a sound inside a call inside a print).
    expect(checked).toBeGreaterThan(100)
  }
})

test('a section stays presentation: it reaches the catalog and nests one level in the toolbox', () => {
  const base = PYTHON_PROGRAMMING_CODECS.filter((codec) =>
    ['sz_py_print', 'sz_py_text', 'sz_py_input'].includes(codec.id),
  )
  const codecs = base.map((codec) =>
    codec.id === 'sz_py_text' ? codec : { ...codec, section: 'Na sua tela' },
  )
  const entries = describePythonCatalog(codecs)
  const print = entries.find((entry) => entry.id === 'sz_py_print')!
  const text = entries.find((entry) => entry.id === 'sz_py_text')!
  expect(print.section).toBe('Na sua tela')
  expect(print.path).toHaveLength(2)
  // Without a section the entry is exactly as before.
  expect('section' in text).toBe(false)
  expect(describePythonCatalog(base).map((entry) => JSON.stringify(entry))).toContain(
    JSON.stringify(text),
  )
  const selection = { entries, explicitIds: [], dependencyIds: [] }
  expect(
    searchPythonPalette(selection, 'na sua tela')
      .map((entry) => entry.id)
      .sort(),
  ).toEqual(['sz_py_input', 'sz_py_print'])
  expect(pythonPaletteEntryLabel(print)).toBe(
    `${print.path[0]} › ${pythonCategoryLabel(print.owner, print.path[1]!)} › Na sua tela`,
  )
  expect(pythonPaletteEntryLabel(text)).toBe(
    `${text.path[0]} › ${pythonCategoryLabel(text.owner, text.path[1]!)}`,
  )
  const tree = pythonToolboxCategories(entries, (entry) => ({ kind: 'block', type: entry.id }))
  type Node = { kind: string; name?: string; colour?: string; type?: string; contents?: Node[] }
  const shape = (node: Node): unknown =>
    node.kind === 'block' ? node.type : { [node.name!]: (node.contents ?? []).map(shape) }
  const [group] = (tree as Node[]).map(shape) as Record<string, unknown[]>[]
  expect(tree).toHaveLength(1)
  expect(group![print.path[0]!]).toEqual(
    expect.arrayContaining([
      {
        [pythonCategoryLabel(print.owner, print.path[1]!)]: [
          { 'Na sua tela': ['sz_py_print', 'sz_py_input'] },
        ],
      },
      { [pythonCategoryLabel(text.owner, text.path[1]!)]: ['sz_py_text'] },
    ]),
  )
  // The section keeps its subcategory's colour, like the JavaScript extension sections.
  const subcategory = (tree as Node[])[0]!.contents!.find((node) =>
    node.contents?.some((child) => child.name === 'Na sua tela'),
  )!
  expect(subcategory.contents!.find((child) => child.name === 'Na sua tela')!.colour).toBe(
    subcategory.colour,
  )
})
