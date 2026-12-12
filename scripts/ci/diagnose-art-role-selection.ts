import assert from 'node:assert/strict'
import fixture from '../../packages/studio/src/blockly/__tests__/fixtures/art-slot-role-roundtrip.json'
import { bindInitialProjectSymbolNames } from '../../packages/studio/src/check/initialProjectSymbols'
import type { ProjectRoleDeclaration } from '../../packages/studio/src/check/projectRoleDeclaration'
import { createProjectSymbolSyntax } from '../../packages/studio/src/check/projectSymbolSyntax'
import { sourceRoleConsumerSignatures } from '../../packages/studio/src/check/sourceRoleConsumers'

assert.equal(process.env.GITHUB_ACTIONS, 'true')
const names = ['personagem', 'chave', 'farol', 'barco', 'fundoAviso', 'aviso', 'temChave', 'ganhou']
const bound = bindInitialProjectSymbolNames(fixture.candidate, fixture.initial, fixture.references)
for (const name of names) {
  try {
    console.log(JSON.stringify({ name, selected: bound.emittedVariable(name) }))
  } catch (error) {
    console.log(JSON.stringify({ name, error: error instanceof Error ? error.name : 'Unknown' }))
  }
}
for (const [owner, project] of [
  ['initial', fixture.initial],
  ['candidate', fixture.candidate],
] as const) {
  const syntax = createProjectSymbolSyntax()
  const index = syntax.index(project)
  const roles = new Map<object, number>()
  for (const [id, name] of names.entries()) {
    const root = index.rootsNamed(name)
    if (root.length === 1 && root[0] && !['temChave', 'ganhou'].includes(name))
      roles.set(root[0].identity, id)
  }
  for (const name of ['temChave', 'ganhou']) {
    const node = project.ir.behavior.start.find((node) => 'name' in node && node.name === name)
    assert(node)
    const declaration: ProjectRoleDeclaration = {
      scope: 'project',
      kind: 'variable',
      type: 'var',
      name,
      id: null,
      field: 'name',
      node,
      project,
    }
    let nodes = 0
    const consumers = sourceRoleConsumerSignatures(declaration, {
      syntax,
      role: (_index, identity) => roles.get(identity),
      spend(depth) {
        assert(depth <= 64 && ++nodes < 200000)
      },
    })
    console.log(
      JSON.stringify({
        owner,
        name,
        roots: index.roots.map((root) => root.name),
        consumers: [...consumers],
        nodes,
      }),
    )
  }
}
