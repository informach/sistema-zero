import type { Project } from '#core'
import { behaviorStatements, statementIsExtension } from '#ir'
import { projectBlockTypes } from '../core/projectDocument'
import {
  programmingChildBodyEntries,
  programmingEmbeddedBodyEntries,
} from '../ir/programmingExecution'

/** Declaração instalada não equivale a uso: conferir nós, inclusive callbacks aninhados. */
export function hasMultiplayerReferences(project: Pick<Project, 'ir' | 'blocksState'>): boolean {
  if (projectBlockTypes(project.blocksState).some((type) => type.startsWith('multiplayer_')))
    return true
  if (!project.ir) return false
  const pending = [...behaviorStatements(project.ir)]
  const seen = new Set<object>()
  while (pending.length) {
    const statement = pending.pop()
    if (!statement) continue
    if (seen.has(statement))
      throw new Error('A estrutura dos blocos precisa ser conferida antes de remover a extensão.')
    seen.add(statement)
    if (statementIsExtension(statement, 'multiplayer')) return true
    for (const entry of [
      ...programmingChildBodyEntries(statement),
      ...programmingEmbeddedBodyEntries(statement),
    ]) {
      pending.push(...entry.body)
    }
  }
  return false
}
