import { PYTHON_PROGRAMMING_CODECS } from './blocks/catalog'
import { describePythonCatalog } from './blocks/selection'
import { PYTHON_MULTIPLAYER_CODECS } from './extensions/multiplayer/catalog'
import { PYTHON_PGZERO_CODECS } from './extensions/pgzero/catalog'
import { PYTHON_PYGAME_CODECS } from './extensions/pygame/catalog'
import { PYTHON_RAYLIB_2D_CODECS } from './extensions/raylib2d/catalog'
import { PYTHON_RAYLIB_3D_CODECS } from './extensions/raylib3d/catalog'
import { PYTHON_TURTLE_CODECS } from './extensions/turtle/catalog'

/** Course metadata only. Release approval and each learner's grants remain separate gates. */
const CATALOG = describePythonCatalog([
  ...PYTHON_TURTLE_CODECS,
  ...PYTHON_PGZERO_CODECS,
  ...PYTHON_PYGAME_CODECS,
  ...PYTHON_RAYLIB_2D_CODECS,
  ...PYTHON_RAYLIB_3D_CODECS,
  ...PYTHON_MULTIPLAYER_CODECS,
  ...PYTHON_PROGRAMMING_CODECS,
])
/** What an author can pick: hidden codecs are the other shape of a visible block. */
export const PYTHON_COURSE_BLOCKS = Object.freeze(CATALOG.filter((entry) => !entry.hidden))
// Approvals and saved lists may name a hidden codec (a release approves every codec it decodes).
const blocks = new Map(CATALOG.map((entry) => [entry.id, entry]))

export function isPythonCourseBlock(id: string): boolean {
  return blocks.has(id)
}

/**
 * The Multiplayer companion (MP-30): earned Multiplayer blocks still grant the companion, like any
 * extension (the blocks decide), but only next to an engine, behind the Multiplayer gate (the
 * team's lab or the child's rooms) and the release. On their own they open nothing.
 */
const MULTIPLAYER_OWNER = 'multiplayer'

/**
 * Whether an earned block opens free Python creation: a programming or engine block. A Multiplayer
 * block earned in a lesson or a library never does (adequação Família/Kids/Escola, MP-30).
 */
export function opensPythonCreation(id: string): boolean {
  const block = blocks.get(id)
  return block !== undefined && block.owner !== MULTIPLAYER_OWNER
}

/** An extension follows an earned block's declared owner, never its name or a JS equivalent. */
export function pythonCourseExtensionsForBlocks(ids: readonly string[]): string[] {
  const extensions = new Set<string>()
  for (const id of ids) {
    const block = blocks.get(id)
    if (block && block.owner !== 'programming') extensions.add(block.owner)
  }
  return [...extensions].sort()
}

/** Accepts a mixed course reward list; JavaScript keeps its existing validation contract. */
export function pythonCourseUnlockIssue(ids: readonly string[]): string | null {
  const python = ids.filter((id) => id.startsWith('sz_py_'))
  const selected = new Set(python)
  if (selected.size !== python.length) return 'Há blocos Python repetidos na recompensa do curso.'
  for (const id of python) {
    const block = blocks.get(id)
    if (!block) return `O bloco Python ${id} não pertence ao catálogo atual.`
    for (const dependency of block.dependencies) {
      if (!selected.has(dependency))
        return `Inclua ${blocks.get(dependency)?.title ?? dependency}, necessário para ${block.title}, na recompensa do curso.`
    }
  }
  return null
}

function requireBlock(id: string) {
  const block = blocks.get(id)
  if (!block) throw new Error(`O bloco Python ${id} não pertence ao catálogo atual.`)
  return block
}

/** Admin authoring helper: the returned companions must be shown and saved explicitly. */
export function pythonCourseBlockClosure(ids: readonly string[]): string[] {
  const selected = new Set<string>()
  function add(id: string) {
    if (selected.has(id)) return
    const block = requireBlock(id)
    selected.add(id)
    for (const dependency of block.dependencies) add(dependency)
  }
  for (const id of ids) add(id)
  return [...selected].sort()
}

/** Removing a companion also removes its consumers; unrelated selections stay untouched. */
export function removePythonCourseBlocks(
  ids: readonly string[],
  removedIds: readonly string[],
): string[] {
  const selected = new Set(ids)
  const removed = new Set(removedIds)
  for (const id of [...selected, ...removed]) requireBlock(id)
  let changed: boolean
  do {
    changed = false
    for (const id of selected) {
      if (
        removed.has(id) ||
        requireBlock(id).dependencies.some((dependency) => removed.has(dependency))
      ) {
        selected.delete(id)
        removed.add(id)
        changed = true
      }
    }
  } while (changed)
  return [...selected].sort()
}
