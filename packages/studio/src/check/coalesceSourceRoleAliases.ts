import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import type { ProjectRoleAlias, ProjectRoleDeclaration } from './projectRoleDeclaration'
import type { createProjectSymbolSyntax, ProjectJavaScriptIndex } from './projectSymbolSyntax'
import { sourceRoleSignature } from './sourceRoleSignature'

/** Equivalent private snapshots may rename a role without retaining Blockly IDs.
 * Merge only exact lexical signatures from disjoint author snapshots. Two
 * declarations coexisting in one snapshot remain distinct, however similar.
 */
export function coalesceSourceRoleAliases(
  original: ProjectRoleDeclaration[],
  aliases: ProjectRoleAlias[],
  syntax: ReturnType<typeof createProjectSymbolSyntax>,
) {
  if (!original.some((item) => item.native)) return
  const parent = new Map<ProjectRoleDeclaration, ProjectRoleDeclaration>()
  const representative = (item: ProjectRoleDeclaration): ProjectRoleDeclaration => {
    let current = item
    while (parent.has(current)) {
      const next = parent.get(current)
      if (!next) break
      current = next
    }
    return current
  }
  const ids = new Map(original.map((item, index) => [item, index]))
  const bindings = new Map<ProjectJavaScriptIndex, Map<object, Set<ProjectRoleDeclaration>>>()
  for (const alias of aliases) {
    const index = syntax.index(alias.project)
    let roles = bindings.get(index)
    if (!roles) {
      roles = new Map()
      bindings.set(index, roles)
    }
    const root = syntax.root(alias.project, alias.name, alias.native)
    const entries = roles.get(root.identity) ?? new Set<ProjectRoleDeclaration>()
    entries.add(alias.declaration)
    roles.set(root.identity, entries)
  }
  let remaining = 200_000,
    chars = 2_000_000,
    changed = true
  while (changed) {
    changed = false
    const groups = new Map<string, ProjectRoleDeclaration[]>()
    const owners = new Map<ProjectRoleDeclaration, Set<unknown>>()
    for (const alias of aliases) {
      const item = representative(alias.declaration)
      const projects = owners.get(item) ?? new Set<unknown>()
      projects.add(alias.project)
      owners.set(item, projects)
    }
    for (const item of original) {
      if (representative(item) !== item) continue
      const signature = sourceRoleSignature(item, {
        syntax,
        spend: (depth, text) => {
          if (--remaining < 0 || depth > 64) throw new ProjectStructureAnalysisLimitError()
          if (text) {
            chars -= text.length
            if (chars < 0) throw new ProjectStructureAnalysisLimitError()
          }
        },
        role: (index, identity) => {
          const roles = bindings.get(index)?.get(identity)
          if (!roles) return undefined
          const resolved = new Set([...roles].map(representative))
          const role = resolved.size === 1 ? resolved.values().next().value : undefined
          return role ? ids.get(role) : undefined
        },
      })
      if (!signature) continue
      const key = JSON.stringify([item.scope, item.kind, signature])
      const entries = groups.get(key) ?? []
      entries.push(item)
      groups.set(key, entries)
    }
    for (const group of groups.values()) {
      if (group.length < 2 || !group.some((item) => item.native)) continue
      const projects = new Set<unknown>()
      let disjoint = true
      for (const item of group)
        for (const project of owners.get(item) ?? []) {
          if (projects.has(project)) disjoint = false
          projects.add(project)
        }
      const first = group[0]
      if (!disjoint || !first) continue
      for (const item of group.slice(1)) parent.set(item, first)
      changed = true
    }
  }
  for (const alias of aliases) alias.declaration = representative(alias.declaration)
  const retained = original.filter((item) => representative(item) === item)
  original.length = 0
  for (const item of retained) original.push(item)
}
